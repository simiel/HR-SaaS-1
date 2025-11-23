import { Controller, Get, Post, Body, Param, UseGuards, Request, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PayrollService } from './payroll.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantId } from '../common/decorators/tenant.decorator';
import { CreatePayrollRunDto } from './dto';

@ApiTags('payroll')
@Controller('payroll')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@ApiBearerAuth()
export class PayrollController {
  constructor(private readonly payrollService: PayrollService) {}

  @Post('runs')
  @Roles('PAYROLL_OFFICER', 'TENANT_ADMIN', 'HR_ADMIN')
  @ApiOperation({ summary: 'Create payroll run' })
  createPayrollRun(
    @TenantId() tenantId: string,
    @Body() createDto: CreatePayrollRunDto,
    @Request() req: any
  ) {
    return this.payrollService.createPayrollRun(tenantId, createDto, req.user.id);
  }

  @Post('runs/:id/finalize')
  @Roles('PAYROLL_OFFICER', 'TENANT_ADMIN', 'HR_ADMIN')
  @ApiOperation({ summary: 'Finalize payroll run' })
  finalize(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Request() req: any
  ) {
    return this.payrollService.finalizePayrollRun(tenantId, id, req.user.id);
  }

  @Get('runs')
  @Roles('PAYROLL_OFFICER', 'TENANT_ADMIN', 'HR_ADMIN')
  @ApiOperation({ summary: 'Get payroll runs' })
  getPayrollRuns(@TenantId() tenantId: string) {
    return this.payrollService.getPayrollRuns(tenantId);
  }

  @Get('payslips')
  @ApiOperation({ summary: 'Get payslips' })
  getPayslips(@TenantId() tenantId: string, @Query('employeeId') employeeId?: string) {
    return this.payrollService.getPayslips(tenantId, employeeId);
  }
}

