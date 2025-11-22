import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  async validate(payload: any) {
    // Payload contains: { sub: userId, email, tenantId?, platformRole?, type: 'access' }
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid token type');
    }

    // If platform user
    if (payload.platformRole) {
      const platformUser = await this.prisma.platformUser.findUnique({
        where: { id: payload.sub },
      });

      if (!platformUser || !platformUser.isActive) {
        throw new UnauthorizedException('User not found or inactive');
      }

      return {
        id: platformUser.id,
        email: platformUser.email,
        platformRole: platformUser.role,
        type: 'platform',
      };
    }

    // If tenant user
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        userRoles: {
          include: {
            role: true,
          },
        },
        tenant: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User not found or inactive');
    }

    // Check tenant status
    if (user.tenant.status !== 'ACTIVE' && user.tenant.status !== 'TRIAL') {
      throw new UnauthorizedException('Tenant is not active');
    }

    return {
      id: user.id,
      email: user.email,
      tenantId: user.tenantId,
      tenant: user.tenant,
      roles: user.userRoles.map((ur) => ur.role.code),
      type: 'tenant',
    };
  }
}

