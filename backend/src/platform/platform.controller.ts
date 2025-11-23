import { Controller, Get, Post, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PlatformService } from './platform.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('platform')
@Controller('platform')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PlatformController {
  constructor(private readonly platformService: PlatformService) {}

  @Get('dashboard')
  @Roles('PLATFORM_SUPER_ADMIN', 'PLATFORM_SUPPORT')
  @ApiOperation({ summary: 'Get platform dashboard' })
  getDashboard() {
    return this.platformService.getDashboard();
  }

  @Post('tenants/:id/impersonate')
  @Roles('PLATFORM_SUPER_ADMIN')
  @ApiOperation({ summary: 'Impersonate tenant admin (for support)' })
  impersonate(@Request() req: any, @Param('id') id: string) {
    return this.platformService.impersonateTenant(req.user.id, id);
  }
}

