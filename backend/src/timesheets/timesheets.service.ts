import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTimesheetDto } from './dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class TimesheetsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService
  ) {}

  async create(tenantId: string, createDto: CreateTimesheetDto, submittedById: string) {
    const timesheet = await this.prisma.timesheet.create({
      data: {
        tenantId,
        employeeId: createDto.employeeId,
        periodStart: new Date(createDto.periodStart),
        periodEnd: new Date(createDto.periodEnd),
        hoursWorked: createDto.hoursWorked,
        overtimeHours: createDto.overtimeHours || 0,
        submittedById,
        status: 'PENDING',
      },
    });

    await this.auditService.log({
      tenantId,
      actorUserId: submittedById,
      actionType: 'CREATE_TIMESHEET',
      entityType: 'Timesheet',
      entityId: timesheet.id,
      newValue: timesheet,
    });

    return timesheet;
  }

  async findAll(tenantId: string, employeeId?: string) {
    const where: any = { tenantId };
    if (employeeId) {
      where.employeeId = employeeId;
    }

    return this.prisma.timesheet.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

