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

    // Create tenant first
    const tenant = await this.prisma.tenant.create({
      data: {
        name: createTenantDto.name,
        slug: createTenantDto.slug,
        industry: createTenantDto.industry,
        country: createTenantDto.country || 'GH',
        timezone: createTenantDto.timezone || 'Africa/Accra',
        status: (createTenantDto.status as any) || 'TRIAL',
        billingPlan: createTenantDto.billingPlan || 'trial',
        maxUsers: createTenantDto.maxUsers || 50,
      },
    });

    // Create default roles for tenant
    await this.createDefaultRoles(tenant.id);

    // Get the admin role
    const adminRole = await this.prisma.role.findFirst({
      where: {
        tenantId: tenant.id,
        code: 'TENANT_ADMIN',
      },
    });

    if (!adminRole) {
      throw new Error('Failed to create admin role');
    }

    // Create admin user
    const adminUser = await this.prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: createTenantDto.adminEmail,
        password: hashedPassword,
        firstName: createTenantDto.adminFirstName,
        lastName: createTenantDto.adminLastName,
        userRoles: {
          create: {
            roleId: adminRole.id,
          },
        },
      },
    });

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

    const updateData: any = {};
    if (updateTenantDto.name !== undefined) updateData.name = updateTenantDto.name;
    if (updateTenantDto.industry !== undefined) updateData.industry = updateTenantDto.industry;
    if (updateTenantDto.country !== undefined) updateData.country = updateTenantDto.country;
    if (updateTenantDto.timezone !== undefined) updateData.timezone = updateTenantDto.timezone;
    if (updateTenantDto.status !== undefined) updateData.status = updateTenantDto.status as any;
    if (updateTenantDto.billingPlan !== undefined) updateData.billingPlan = updateTenantDto.billingPlan;
    if (updateTenantDto.maxUsers !== undefined) updateData.maxUsers = updateTenantDto.maxUsers;

    return this.prisma.tenant.update({
      where: { id },
      data: updateData,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.tenant.delete({
      where: { id },
    });
  }
}

