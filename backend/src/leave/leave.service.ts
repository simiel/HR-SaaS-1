import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeaveRequestDto } from './dto';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class LeaveService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private notificationsService: NotificationsService
  ) {}

  async createLeaveRequest(
    tenantId: string,
    createDto: CreateLeaveRequestDto,
    requestedById: string
  ) {
    const employee = await this.prisma.employee.findUnique({
      where: { id: createDto.employeeId },
      include: { manager: true },
    });

    if (!employee || employee.tenantId !== tenantId) {
      throw new NotFoundException('Employee not found');
    }

    // Calculate days
    const startDate = new Date(createDto.startDate);
    const endDate = new Date(createDto.endDate);
    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    // Check leave balance
    const leaveType = await this.prisma.leaveType.findUnique({
      where: { id: createDto.leaveTypeId },
    });

    if (!leaveType || leaveType.tenantId !== tenantId) {
      throw new NotFoundException('Leave type not found');
    }

    const currentYear = new Date().getFullYear();
    const balance = await this.prisma.leaveBalance.findUnique({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: employee.id,
          leaveTypeId: leaveType.id,
          year: currentYear,
        },
      },
    });

    if (!balance || balance.balance.toNumber() < days) {
      throw new BadRequestException('Insufficient leave balance');
    }

    const leaveRequest = await this.prisma.leaveRequest.create({
      data: {
        tenantId,
        employeeId: employee.id,
        leaveTypeId: leaveType.id,
        startDate,
        endDate,
        days,
        reason: createDto.reason,
        requestedById,
        status: 'PENDING',
      },
    });

    // Create approval request
    const approvalRequest = await this.prisma.approvalRequest.create({
      data: {
        tenantId,
        type: 'LEAVE_REQUEST',
        targetEntityType: 'LeaveRequest',
        targetEntityId: leaveRequest.id,
        requestedById,
        currentStatus: 'PENDING',
        totalSteps: 1,
      },
    });

    // Notify manager
    if (employee.managerId) {
      const manager = await this.prisma.user.findFirst({
        where: { id: employee.managerId },
      });

      if (manager) {
        await this.notificationsService.create({
          tenantId,
          recipientId: manager.id,
          type: 'APPROVAL_REQUEST_CREATED',
          title: 'New Leave Request',
          body: `${employee.firstName} ${employee.lastName} has requested ${days} days of ${leaveType.name}`,
          link: `/leave/requests/${leaveRequest.id}`,
        });
      }
    }

    await this.auditService.log({
      tenantId,
      actorUserId: requestedById,
      actionType: 'CREATE_LEAVE_REQUEST',
      entityType: 'LeaveRequest',
      entityId: leaveRequest.id,
      newValue: leaveRequest,
    });

    return leaveRequest;
  }

  async approveLeaveRequest(
    tenantId: string,
    requestId: string,
    approverId: string,
    comment?: string
  ) {
    const leaveRequest = await this.prisma.leaveRequest.findUnique({
      where: { id: requestId },
      include: { employee: true, leaveType: true },
    });

    if (!leaveRequest || leaveRequest.tenantId !== tenantId) {
      throw new NotFoundException('Leave request not found');
    }

    if (leaveRequest.status !== 'PENDING') {
      throw new BadRequestException('Leave request is not pending');
    }

    // Update leave balance
    const currentYear = new Date().getFullYear();
    await this.prisma.leaveBalance.update({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: leaveRequest.employeeId,
          leaveTypeId: leaveRequest.leaveTypeId,
          year: currentYear,
        },
      },
      data: {
        used: { increment: leaveRequest.days },
        balance: { decrement: leaveRequest.days },
      },
    });

    // Update leave request
    await this.prisma.leaveRequest.update({
      where: { id: requestId },
      data: { status: 'APPROVED' },
    });

    // Update approval request
    const approvalRequest = await this.prisma.approvalRequest.findFirst({
      where: {
        tenantId,
        targetEntityType: 'LeaveRequest',
        targetEntityId: requestId,
      },
    });

    if (approvalRequest) {
      await this.prisma.approvalHistory.create({
        data: {
          approvalRequestId: approvalRequest.id,
          step: 0,
          status: 'APPROVED',
          approverId,
          comment,
        },
      });

      await this.prisma.approvalRequest.update({
        where: { id: approvalRequest.id },
        data: { currentStatus: 'APPROVED', currentStep: 1 },
      });
    }

    // Notify employee
    const employeeUser = await this.prisma.user.findFirst({
      where: { id: leaveRequest.employeeId },
    });

    if (employeeUser) {
      await this.notificationsService.create({
        tenantId,
        recipientId: employeeUser.id,
        type: 'LEAVE_REQUEST_STATUS_CHANGED',
        title: 'Leave Request Approved',
        body: `Your ${leaveRequest.leaveType.name} request has been approved`,
        link: `/leave/requests/${leaveRequest.id}`,
      });
    }

    await this.auditService.log({
      tenantId,
      actorUserId: approverId,
      actionType: 'APPROVE_LEAVE_REQUEST',
      entityType: 'LeaveRequest',
      entityId: requestId,
      newValue: { status: 'APPROVED' },
    });

    return leaveRequest;
  }

  async getLeaveRequests(tenantId: string, employeeId?: string) {
    const where: any = { tenantId };
    if (employeeId) {
      where.employeeId = employeeId;
    }

    return this.prisma.leaveRequest.findMany({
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
        leaveType: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

