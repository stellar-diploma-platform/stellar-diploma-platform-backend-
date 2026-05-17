import {
  Controller, Post, Get, Patch, Body, Param, UseGuards,
  Request, UseInterceptors, UploadedFile, ParseIntPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { parse } from 'csv-parse/sync';
import { DiplomaService } from './diploma.service';
import { IssueDiplomaDto } from './dto/diploma.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('diplomas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('diplomas')
export class DiplomaController {
  constructor(private diplomaService: DiplomaService) {}

  @Post()
  issue(@Request() req, @Body() dto: IssueDiplomaDto) {
    return this.diplomaService.issue(req.user.id, dto);
  }

  @Get()
  findAll(@Request() req) {
    return this.diplomaService.findByUniversity(req.user.id);
  }

  @Patch(':tokenId/revoke')
  revoke(@Request() req, @Param('tokenId', ParseIntPipe) tokenId: number) {
    return this.diplomaService.revoke(req.user.id, tokenId);
  }

  @Post('batch')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async batchUpload(@Request() req, @UploadedFile() file: Express.Multer.File) {
    const records: IssueDiplomaDto[] = parse(file.buffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
    return this.diplomaService.batchIssue(req.user.id, records);
  }
}
