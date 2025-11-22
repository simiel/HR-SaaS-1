import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../common/logger';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private usersService: UsersService
  ) {}

  async validateUser(email: string, password: string, tenantSlug?: string): Promise<any> {
    // Try platform user first
    const platformUser = await this.prisma.platformUser.findUnique({
      where: { email },
    });

    if (platformUser) {
      const isPasswordValid = await argon2.verify(platformUser.password, password);
      if (!isPasswordValid) {
        return null;
      }
      return {
        id: platformUser.id,
        email: platformUser.email,
        platformRole: platformUser.role,
        type: 'platform',
      };
    }

    // Try tenant user
    if (!tenantSlug) {
      throw new BadRequestException('Tenant slug required for tenant users');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const user = await this.prisma.user.findUnique({
      where: {
        tenantId_email: {
          tenantId: tenant.id,
          email,
        },
      },
      include: {
        userRoles: {
          include: {
            role: true,
          },
        },
        tenant: true,
      },
    });

    if (!user) {
      return null;
    }

    const isPasswordValid = await argon2.verify(user.password, password);
    if (!isPasswordValid) {
      return null;
    }

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      id: user.id,
      email: user.email,
      tenantId: user.tenantId,
      tenant: user.tenant,
      roles: user.userRoles.map((ur) => ur.role.code),
      type: 'tenant',
    };
  }

  async login(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      ...(user.tenantId && { tenantId: user.tenantId }),
      ...(user.platformRole && { platformRole: user.platformRole }),
      type: 'access',
    };

    const refreshPayload = {
      sub: user.id,
      email: user.email,
      ...(user.tenantId && { tenantId: user.tenantId }),
      ...(user.platformRole && { platformRole: user.platformRole }),
      type: 'refresh',
    };

    return {
      accessToken: this.jwtService.sign(payload),
      refreshToken: this.jwtService.sign(refreshPayload, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
      }),
      user: {
        id: user.id,
        email: user.email,
        ...(user.tenantId && { tenantId: user.tenantId }),
        ...(user.platformRole && { platformRole: user.platformRole }),
        ...(user.roles && { roles: user.roles }),
      },
    };
  }

  async refreshToken(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      ...(user.tenantId && { tenantId: user.tenantId }),
      ...(user.platformRole && { platformRole: user.platformRole }),
      type: 'access',
    };

    return {
      accessToken: this.jwtService.sign(payload),
    };
  }

  async requestPasswordReset(email: string, tenantSlug?: string): Promise<void> {
    let user: any = null;
    let userType: 'platform' | 'tenant' = 'platform';

    // Check platform users
    const platformUser = await this.prisma.platformUser.findUnique({
      where: { email },
    });

    if (platformUser) {
      user = platformUser;
      userType = 'platform';
    } else if (tenantSlug) {
      // Check tenant users
      const tenant = await this.prisma.tenant.findUnique({
        where: { slug: tenantSlug },
      });

      if (!tenant) {
        // Don't reveal if tenant exists or not for security
        return;
      }

      const tenantUser = await this.prisma.user.findUnique({
        where: {
          tenantId_email: {
            tenantId: tenant.id,
            email,
          },
        },
      });

      if (tenantUser) {
        user = tenantUser;
        userType = 'tenant';
      }
    }

    if (!user) {
      // Don't reveal if user exists for security
      return;
    }

    // Generate reset token
    const token = uuidv4();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // 1 hour expiry

    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        userType: userType === 'platform' ? 'PLATFORM_USER' : 'USER',
        token,
        expiresAt,
      },
    });

    // TODO: Send email with reset link
    logger.info(`Password reset token generated for ${email}: ${token}`);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { token },
    });

    if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const hashedPassword = await argon2.hash(newPassword);

    if (resetToken.userType === 'PLATFORM_USER') {
      await this.prisma.platformUser.update({
        where: { id: resetToken.userId },
        data: { password: hashedPassword },
      });
    } else {
      await this.prisma.user.update({
        where: { id: resetToken.userId },
        data: { password: hashedPassword },
      });
    }

    // Mark token as used
    await this.prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    });
  }
}

