import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTenantDto, UpdateTenantDto } from './dto';
import * as argon2 from 'argon2';

@Injectable()
export class TenantsService {
  constructor(private prisma: PrismaService) {}

  async create(createTenantDto: CreateTenantDto) {
    // Check if slug is already taken
    const existing = await this.prisma.tenant.findUnique({
      where: { slug: createTenantDto.slug },
    });

    if (existing) {
      throw new BadRequestException('Tenant slug already exists');
    }

    const hashedPassword = await argon2.hash(createTenantDto.adminPassword);

    const tenant = await this.prisma.tenant.create({
      data: {
        name: createTenantDto.name,
        slug: createTenantDto.slug,
        industry: createTenantDto.industry,
        country: createTenantDto.country || 'GH',
        timezone: createTenantDto.timezone || 'Africa/Accra',
        status: createTenantDto.status || 'TRIAL',
        billingPlan: createTenantDto.billingPlan || 'trial',
        maxUsers: createTenantDto.maxUsers || 50,
        users: {
          create: {
            email: createTenantDto.adminEmail,
            password: hashedPassword,
            firstName: createTenantDto.adminFirstName,
            lastName: createTenantDto.adminLastName,
            userRoles: {
              create: {
                role: {
                  connectOrCreate: {
                    where: {
                      tenantId_code: {
                        tenantId: '', // Will be set after tenant creation
                        code: 'TENANT_ADMIN',
                      },
                    },
                    create: {
                      tenantId: '', // Will be set after tenant creation
                      name: 'Tenant Admin',
                      code: 'TENANT_ADMIN',
                      permissions: ['*'],
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    // Create default roles for tenant
    await this.createDefaultRoles(tenant.id);

    // Update the admin user's role
    const adminRole = await this.prisma.role.findFirst({
      where: {
        tenantId: tenant.id,
        code: 'TENANT_ADMIN',
      },
    });

    if (adminRole) {
      const adminUser = await this.prisma.user.findFirst({
        where: {
          tenantId: tenant.id,
          email: createTenantDto.adminEmail,
        },
      });

      if (adminUser) {
        await this.prisma.userRole.create({
          data: {
            userId: adminUser.id,
            roleId: adminRole.id,
          },
        });
      }
    }

    return tenant;
  }

  private async createDefaultRoles(tenantId: string) {
    const defaultRoles = [
      {
        name: 'Tenant Admin',
        code: 'TENANT_ADMIN',
        permissions: ['*'],
      },
      {
        name: 'HR Admin',
        code: 'HR_ADMIN',
        permissions: ['employees.*', 'leave.*', 'users.*'],
      },
      {
        name: 'Payroll Officer',
        code: 'PAYROLL_OFFICER',
        permissions: ['payroll.*', 'employees.read'],
      },
      {
        name: 'Manager',
        code: 'MANAGER',
        permissions: ['employees.read', 'leave.approve', 'timesheets.approve'],
      },
      {
        name: 'Employee',
        code: 'EMPLOYEE',
        permissions: ['profile.read', 'leave.request', 'timesheets.create', 'payslips.read'],
      },
      {
        name: 'Auditor',
        code: 'AUDITOR',
        permissions: ['reports.read', 'audit.read'],
      },
    ];

    for (const roleData of defaultRoles) {
      await this.prisma.role.create({
        data: {
          tenantId,
          ...roleData,
        },
      });
    }
  }

  async findAll() {
    return this.prisma.tenant.findMany({
      include: {
        _count: {
          select: {
            users: true,
            employees: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
            employees: true,
            payrollRuns: true,
          },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return tenant;
  }

  async findBySlug(slug: string) {
    return this.prisma.tenant.findUnique({
      where: { slug },
    });
  }

  async update(id: string, updateTenantDto: UpdateTenantDto) {
    await this.findOne(id);

    return this.prisma.tenant.update({
      where: { id },
      data: updateTenantDto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.tenant.delete({
      where: { id },
    });
  }
}

