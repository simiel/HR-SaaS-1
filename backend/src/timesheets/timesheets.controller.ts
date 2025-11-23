import { Controller, Get, Post, Body, UseGuards, Request, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TimesheetsService } from './timesheets.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { TenantId } from '../common/decorators/tenant.decorator';
import { CreateTimesheetDto } from './dto';

@ApiTags('timesheets')
@Controller('timesheets')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@ApiBearerAuth()
export class TimesheetsController {
  constructor(private readonly timesheetsService: TimesheetsService) {}

  @Post()
  @ApiOperation({ summary: 'Create timesheet' })
  create(
    @TenantId() tenantId: string,
    @Body() createDto: CreateTimesheetDto,
    @Request() req: any
  ) {
    return this.timesheetsService.create(tenantId, createDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get timesheets' })
  findAll(@TenantId() tenantId: string, @Query('employeeId') employeeId?: string) {
    return this.timesheetsService.findAll(tenantId, employeeId);
  }
}

