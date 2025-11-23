import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePayrollRunDto } from './dto';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class PayrollService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private notificationsService: NotificationsService
  ) {}

  async createPayrollRun(
    tenantId: string,
    createDto: CreatePayrollRunDto,
    createdById: string
  ) {
    const payrollConfig = await this.prisma.payrollConfig.findUnique({
      where: { tenantId },
    });

    if (!payrollConfig) {
      throw new NotFoundException('Payroll configuration not found');
    }

    // Get all active employees
    const employees = await this.prisma.employee.findMany({
      where: {
        tenantId,
        status: 'ACTIVE',
      },
      include: {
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

    if (employees.length === 0) {
      throw new BadRequestException('No active employees found');
    }

    // Create payroll run
    const payrollRun = await this.prisma.payrollRun.create({
      data: {
        tenantId,
        periodStart: new Date(createDto.periodStart),
        periodEnd: new Date(createDto.periodEnd),
        payDate: new Date(createDto.payDate),
        status: 'DRAFT',
        createdById,
      },
    });

    let totalGross = new Decimal(0);
    let totalNet = new Decimal(0);
    let totalTax = new Decimal(0);
    let totalDeductions = new Decimal(0);

    // Process each employee
    for (const employee of employees) {
      if (!employee.salaryStructure) {
        continue; // Skip employees without salary structure
      }

      const { grossEarnings, deductions, taxAmount, netPay } =
        await this.calculatePayroll(employee, payrollConfig, createDto);

      // Create payslip
      const payslip = await this.prisma.payslip.create({
        data: {
          payrollRunId: payrollRun.id,
          employeeId: employee.id,
          grossEarnings,
          totalDeductions: deductions,
          taxAmount,
          netPay,
          periodStart: new Date(createDto.periodStart),
          periodEnd: new Date(createDto.periodEnd),
          payDate: new Date(createDto.payDate),
        },
      });

      // Create payroll items for earnings
      for (const item of employee.salaryStructure.items.filter((i: any) => i.type === 'EARNING')) {
        const amount = item.percentage
          ? employee.salaryStructure.baseSalary.mul(item.percentage).div(100)
          : item.amount;

        await this.prisma.payrollItem.create({
          data: {
            payslipId: payslip.id,
            employeeId: employee.id,
            type: 'EARNING',
            earningTypeId: item.earningTypeId,
            description: item.earningType?.name || 'Earning',
            amount,
            isTaxable: item.earningType?.isTaxable || false,
          },
        });
      }

      // Create payroll items for deductions
      for (const item of employee.salaryStructure.items.filter((i: any) => i.type === 'DEDUCTION')) {
        const amount = item.percentage
          ? employee.salaryStructure.baseSalary.mul(item.percentage).div(100)
          : item.amount;

        await this.prisma.payrollItem.create({
          data: {
            payslipId: payslip.id,
            employeeId: employee.id,
            type: 'DEDUCTION',
            deductionTypeId: item.deductionTypeId,
            description: item.deductionType?.name || 'Deduction',
            amount,
            isTaxable: false,
          },
        });
      }

      totalGross = totalGross.add(grossEarnings);
      totalNet = totalNet.add(netPay);
      totalTax = totalTax.add(taxAmount);
      totalDeductions = totalDeductions.add(deductions);
    }

    // Update payroll run totals
    await this.prisma.payrollRun.update({
      where: { id: payrollRun.id },
      data: {
        totalGross,
        totalNet,
        totalTax,
        totalDeductions,
      },
    });

    await this.auditService.log({
      tenantId,
      actorUserId: createdById,
      actionType: 'CREATE_PAYROLL_RUN',
      entityType: 'PayrollRun',
      entityId: payrollRun.id,
      newValue: payrollRun,
    });

    return payrollRun;
  }

  private async calculatePayroll(employee: any, payrollConfig: any, period: any) {
    const baseSalary = employee.salaryStructure.baseSalary;
    let grossEarnings = new Decimal(0);
    let deductions = new Decimal(0);

    // Calculate earnings
    for (const item of employee.salaryStructure.items.filter((i: any) => i.type === 'EARNING')) {
      const amount = item.percentage
        ? baseSalary.mul(item.percentage).div(100)
        : item.amount;
      grossEarnings = grossEarnings.add(amount);
    }

    // Get statutory configs
    const statutoryConfigs = await this.prisma.statutoryConfig.findMany({
      where: {
        tenantId: payrollConfig.tenantId,
        isActive: true,
      },
    });

    // Calculate statutory deductions (e.g., SSNIT, PAYE)
    let statutoryDeductions = new Decimal(0);
    let taxableIncome = grossEarnings;

    for (const config of statutoryConfigs) {
      if (config.type === 'SOCIAL_SECURITY') {
        // Employee contribution (e.g., 5.5% of basic salary, capped)
        const configData = config.config as any;
        const rate = new Decimal(configData.employeeRate || 5.5);
        const cap = configData.cap ? new Decimal(configData.cap) : null;
        const base = cap && baseSalary.gt(cap) ? cap : baseSalary;
        const contribution = base.mul(rate).div(100);
        statutoryDeductions = statutoryDeductions.add(contribution);
        taxableIncome = taxableIncome.sub(contribution);
      }
    }

    // Calculate PAYE (tax)
    let taxAmount = new Decimal(0);
    const payeConfig = statutoryConfigs.find((c) => c.type === 'TAX');
    if (payeConfig) {
      const taxBands = (payeConfig.config as any).taxBands || [];
      let remainingIncome = taxableIncome;

      for (const band of taxBands) {
        if (remainingIncome.lte(0)) break;

        const bandMin = new Decimal(band.min || 0);
        const bandMax = band.max ? new Decimal(band.max) : null;
        const rate = new Decimal(band.rate || 0);

        if (remainingIncome.gt(bandMin)) {
          const taxableInBand = bandMax
            ? Decimal.min(remainingIncome.sub(bandMin), bandMax.sub(bandMin))
            : remainingIncome.sub(bandMin);
          const taxInBand = taxableInBand.mul(rate).div(100);
          taxAmount = taxAmount.add(taxInBand);
          remainingIncome = remainingIncome.sub(taxableInBand);
        }
      }

      // Apply reliefs
      const reliefs = (payeConfig.config as any).reliefs || [];
      for (const relief of reliefs) {
        taxAmount = Decimal.max(0, taxAmount.sub(new Decimal(relief.amount || 0)));
      }
    }

    // Calculate other deductions
    for (const item of employee.salaryStructure.items.filter((i: any) => i.type === 'DEDUCTION')) {
      const amount = item.percentage
        ? baseSalary.mul(item.percentage).div(100)
        : item.amount;
      deductions = deductions.add(amount);
    }

    deductions = deductions.add(statutoryDeductions);
    const netPay = grossEarnings.sub(deductions).sub(taxAmount);

    return {
      grossEarnings,
      deductions,
      taxAmount,
      netPay,
    };
  }

  async finalizePayrollRun(tenantId: string, runId: string, approvedById: string) {
    const payrollRun = await this.prisma.payrollRun.findFirst({
      where: {
        id: runId,
        tenantId,
      },
    });

    if (!payrollRun) {
      throw new NotFoundException('Payroll run not found');
    }

    if (payrollRun.status !== 'DRAFT') {
      throw new BadRequestException('Payroll run is not in draft status');
    }

    await this.prisma.payrollRun.update({
      where: { id: runId },
      data: {
        status: 'COMPLETED',
        approvedById,
        approvedAt: new Date(),
      },
    });

    // Notify all employees
    const payslips = await this.prisma.payslip.findMany({
      where: { payrollRunId: runId },
      include: {
        employee: {
          include: {
            user: true,
          },
        },
      },
    });

    for (const payslip of payslips) {
      if (payslip.employee.user) {
        await this.notificationsService.create({
          tenantId,
          recipientId: payslip.employee.user.id,
          type: 'PAYSLIP_AVAILABLE',
          title: 'Payslip Available',
          body: `Your payslip for ${payslip.periodStart.toLocaleDateString()} - ${payslip.periodEnd.toLocaleDateString()} is now available`,
          link: `/payslips/${payslip.id}`,
        });
      }
    }

    await this.auditService.log({
      tenantId,
      actorUserId: approvedById,
      actionType: 'FINALIZE_PAYROLL_RUN',
      entityType: 'PayrollRun',
      entityId: runId,
      newValue: { status: 'COMPLETED' },
    });

    return payrollRun;
  }

  async getPayslips(tenantId: string, employeeId?: string) {
    const payrollRuns = await this.prisma.payrollRun.findMany({
      where: { tenantId },
      select: { id: true },
    });

    const payrollRunIds = payrollRuns.map((r) => r.id);

    const where: any = {
      payrollRunId: { in: payrollRunIds },
    };

    if (employeeId) {
      where.employeeId = employeeId;
    }

    const payslips = await this.prisma.payslip.findMany({
      where,
      include: {
        payrollRun: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
        items: {
          include: {
            earningType: true,
            deductionType: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return payslips;
  }

  async getPayrollRuns(tenantId: string) {
    return this.prisma.payrollRun.findMany({
      where: { tenantId },
      include: {
        createdBy: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        approvedBy: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        _count: {
          select: {
            payslips: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

