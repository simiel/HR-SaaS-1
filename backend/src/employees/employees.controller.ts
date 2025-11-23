import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EmployeesService } from './employees.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantId } from '../common/decorators/tenant.decorator';
import { CreateEmployeeDto, UpdateEmployeeDto } from './dto';

@ApiTags('employees')
@Controller('employees')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@ApiBearerAuth()
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  @Roles('TENANT_ADMIN', 'HR_ADMIN')
  @ApiOperation({ summary: 'Create a new employee' })
  create(
    @TenantId() tenantId: string,
    @Body() createEmployeeDto: CreateEmployeeDto,
    @Request() req: any
  ) {
    return this.employeesService.create(tenantId, createEmployeeDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all employees' })
  findAll(@TenantId() tenantId: string, @Query() filters: any) {
    return this.employeesService.findAll(tenantId, filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get employee by ID' })
  findOne(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.employeesService.findOne(tenantId, id);
  }

  @Patch(':id')
  @Roles('TENANT_ADMIN', 'HR_ADMIN')
  @ApiOperation({ summary: 'Update employee' })
  update(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() updateEmployeeDto: UpdateEmployeeDto,
    @Request() req: any
  ) {
    return this.employeesService.update(tenantId, id, updateEmployeeDto, req.user.id);
  }

  @Delete(':id')
  @Roles('TENANT_ADMIN', 'HR_ADMIN')
  @ApiOperation({ summary: 'Delete employee' })
  remove(@TenantId() tenantId: string, @Param('id') id: string, @Request() req: any) {
    return this.employeesService.remove(tenantId, id, req.user.id);
  }
}

