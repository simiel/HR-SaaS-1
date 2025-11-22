import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto, UpdateEmployeeDto } from './dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class EmployeesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService
  ) {}

  async create(tenantId: string, createEmployeeDto: CreateEmployeeDto, actorUserId: string) {
    // Generate employee code if not provided
    let employeeCode = createEmployeeDto.employeeCode;
    if (!employeeCode) {
      const lastEmployee = await this.prisma.employee.findFirst({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
      });
      const nextNumber = lastEmployee
        ? parseInt(lastEmployee.employeeCode.replace(/\D/g, '')) + 1 || 1
        : 1;
      employeeCode = `EMP${String(nextNumber).padStart(5, '0')}`;
    }

    // Check if employee code already exists
    const existing = await this.prisma.employee.findUnique({
      where: {
        tenantId_employeeCode: {
          tenantId,
          employeeCode,
        },
      },
    });

    if (existing) {
      throw new BadRequestException('Employee code already exists');
    }

    const employee = await this.prisma.employee.create({
      data: {
        tenantId,
        employeeCode,
        ...createEmployeeDto,
      },
      include: {
        department: true,
        jobPosition: true,
        manager: true,
      },
    });

    await this.auditService.log({
      tenantId,
      actorUserId,
      actionType: 'CREATE_EMPLOYEE',
      entityType: 'Employee',
      entityId: employee.id,
      newValue: employee,
    });

    return employee;
  }

  async findAll(tenantId: string, filters?: any) {
    const where: any = { tenantId };

    if (filters?.departmentId) {
      where.departmentId = filters.departmentId;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    return this.prisma.employee.findMany({
      where,
      include: {
        department: true,
        jobPosition: true,
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
      },
    });
  }

  async findOne(tenantId: string, id: string) {
    const employee = await this.prisma.employee.findFirst({
      where: {
        id,
        tenantId,
      },
      include: {
        department: true,
        jobPosition: true,
        team: true,
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
        directReports: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
        bankDetails: true,
        salaryStructure: {
          include: {
            items: {
              include: {
                earningType: true,
                deductionType: true,
              },
            },
          },
        },
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return employee;
  }

  async update(
    tenantId: string,
    id: string,
    updateEmployeeDto: UpdateEmployeeDto,
    actorUserId: string
  ) {
    const oldEmployee = await this.findOne(tenantId, id);

    const employee = await this.prisma.employee.update({
      where: { id },
      data: updateEmployeeDto,
      include: {
        department: true,
        jobPosition: true,
      },
    });

    await this.auditService.log({
      tenantId,
      actorUserId,
      actionType: 'UPDATE_EMPLOYEE',
      entityType: 'Employee',
      entityId: employee.id,
      oldValue: oldEmployee,
      newValue: employee,
    });

    return employee;
  }

  async remove(tenantId: string, id: string, actorUserId: string) {
    const employee = await this.findOne(tenantId, id);

    await this.prisma.employee.delete({
      where: { id },
    });

    await this.auditService.log({
      tenantId,
      actorUserId,
      actionType: 'DELETE_EMPLOYEE',
      entityType: 'Employee',
      entityId: id,
      oldValue: employee,
    });
  }
}

