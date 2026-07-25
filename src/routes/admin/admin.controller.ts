import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { RolesGuard } from 'src/core/guards/roles.guard';
import { Roles } from 'src/core/decorator/roles.decorator';
import { Role } from 'src/core/enum/roles.enum';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('cover-frame')
  @Roles(Role.Admin)
  async getCoverFrame(@Query('page') page?: string) {
    const pageNumber = page ? parseInt(page, 10) : 1;
    return this.adminService.getCoverFrame(pageNumber);
  }
}
