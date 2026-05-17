import { Controller, Get, Param, Patch, Delete, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { UniversityService } from './university.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('universities')
@Controller('universities')
export class UniversityController {
  constructor(private universityService: UniversityService) {}

  // Public: list all approved universities
  @Get()
  findAll() {
    return this.universityService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.universityService.findOne(id);
  }

  // Admin: approve a university (on-chain + DB)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch(':id/approve')
  approve(@Param('id') id: string) {
    return this.universityService.approve(id);
  }

  // Admin: remove accreditation
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete(':id/accreditation')
  remove(@Param('id') id: string) {
    return this.universityService.remove(id);
  }

  // University: own stats
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me/stats')
  stats(@Request() req) {
    return this.universityService.getStats(req.user.id);
  }
}
