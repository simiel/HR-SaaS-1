import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class PlatformService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService
  ) {}

  async getDashboard() {
    const tenants = await this.prisma.tenant.findMany();
    const activeTenants = tenants.filter((t) => t.status === 'ACTIVE').length;
    const totalEmployees = await this.prisma.employee.count();

    return {
      totalTenants: tenants.length,
      activeTenants,
      totalEmployees,
      recentTenants: tenants.slice(0, 5),
    };
  }

  async impersonateTenant(platformUserId: string, tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    // Find tenant admin user
    const adminRole = await this.prisma.role.findFirst({
      where: {
        tenantId,
        code: 'TENANT_ADMIN',
      },
    });

    if (!adminRole) {
      throw new NotFoundException('Tenant admin role not found');
    }

    const adminUser = await this.prisma.user.findFirst({
      where: {
        tenantId,
        userRoles: {
          some: {
            roleId: adminRole.id,
          },
        },
      },
    });

    if (!adminUser) {
      throw new NotFoundException('Tenant admin user not found');
    }

    // Log impersonation
    await this.auditService.log({
      platformActorId: platformUserId,
      actorType: 'PLATFORM_USER',
      actionType: 'IMPERSONATE_TENANT',
      entityType: 'Tenant',
      entityId: tenantId,
      metadata: {
        impersonatedUserId: adminUser.id,
      },
    });

    return {
      message: 'Impersonation successful',
      tenantId,
      userId: adminUser.id,
      email: adminUser.email,
    };
  }
}

