import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'MIT University' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'admin@mit.edu' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'securepassword' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: 'GABCD...STELLAR_WALLET_ADDRESS' })
  @IsString()
  walletAddress: string;
}

export class LoginDto {
  @ApiProperty({ example: 'admin@mit.edu' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'securepassword' })
  @IsString()
  password: string;
}
