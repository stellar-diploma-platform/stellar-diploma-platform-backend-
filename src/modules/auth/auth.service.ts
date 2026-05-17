import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async register(dto: RegisterDto) {
    const exists = await this.prisma.university.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already registered');

    const walletExists = await this.prisma.university.findUnique({
      where: { walletAddress: dto.walletAddress },
    });
    if (walletExists) throw new ConflictException('Wallet address already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const university = await this.prisma.university.create({
      data: { name: dto.name, email: dto.email, passwordHash, walletAddress: dto.walletAddress },
    });

    return { message: 'Registration successful. Awaiting accreditation approval.', id: university.id };
  }

  async login(dto: LoginDto) {
    const university = await this.prisma.university.findUnique({ where: { email: dto.email } });
    if (!university) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, university.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const token = this.jwt.sign({ sub: university.id, email: university.email });
    return {
      access_token: token,
      university: {
        id: university.id,
        name: university.name,
        email: university.email,
        walletAddress: university.walletAddress,
        accredited: university.accredited,
        status: university.status,
      },
    };
  }
}
