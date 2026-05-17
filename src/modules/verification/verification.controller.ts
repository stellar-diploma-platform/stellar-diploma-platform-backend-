import { Controller, Get, Param, ParseIntPipe, Ip } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { VerificationService } from './verification.service';

@ApiTags('verification')
@Controller('verify')
export class VerificationController {
  constructor(private verificationService: VerificationService) {}

  // Public endpoint — no auth required
  // GET /api/v1/verify/:tokenId
  @Get(':tokenId')
  verify(@Param('tokenId', ParseIntPipe) tokenId: number, @Ip() ip: string) {
    return this.verificationService.verify(tokenId, ip);
  }
}
