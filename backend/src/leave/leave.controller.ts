import { Controller, Get, Post, Body, Param, UseGuards, Request, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LeaveService } from './leave.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantId } from '../common/decorators/tenant.decorator';
import { CreateLeaveRequestDto } from './dto';

@ApiTags('leave')
@Controller('leave')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@ApiBearerAuth()
export class LeaveController {
  constructor(private readonly leaveService: LeaveService) {}

  @Post('requests')
  @Roles('EMPLOYEE', 'MANAGER', 'TENANT_ADMIN', 'HR_ADMIN')
  @ApiOperation({ summary: 'Create leave request' })
  create(
    @TenantId() tenantId: string,
    @Body() createDto: CreateLeaveRequestDto,
    @Request() req: any
  ) {
    return this.leaveService.createLeaveRequest(tenantId, createDto, req.user.id);
  }

  @Get('requests')
  @ApiOperation({ summary: 'Get leave requests' })
  getRequests(@TenantId() tenantId: string, @Query('employeeId') employeeId?: string) {
    return this.leaveService.getLeaveRequests(tenantId, employeeId);
  }

  @Post('requests/:id/approve')
  @Roles('MANAGER', 'TENANT_ADMIN', 'HR_ADMIN')
  @ApiOperation({ summary: 'Approve leave request' })
  approve(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() body: { comment?: string },
    @Request() req: any
  ) {
    return this.leaveService.approveLeaveRequest(tenantId, id, req.user.id, body.comment);
  }
}

