import { IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class IssueDiplomaDto {
  @ApiProperty({ example: 'GABCD...STUDENT_WALLET' })
  @IsString()
  studentWallet: string;

  @ApiProperty({ example: 'John Doe' })
  @IsString()
  studentName: string;

  @ApiProperty({ example: 'BSc', description: 'Max 9 chars (Soroban Symbol limit)' })
  @IsString()
  @MaxLength(9)
  degree: string;

  @ApiPropertyOptional({ example: 'Computer Science' })
  @IsOptional()
  @IsString()
  major?: string;
}

export class RevokeDiplomaDto {
  @ApiProperty({ example: 1 })
  tokenId: number;
}
