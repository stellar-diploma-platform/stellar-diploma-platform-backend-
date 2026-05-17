import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BlockchainService } from '../../blockchain/blockchain.service';

@Injectable()
export class UniversityService {
  constructor(private prisma: PrismaService, private blockchain: BlockchainService) {}

  async findAll() {
    return this.prisma.university.findMany({
      select: { id: true, name: true, email: true, walletAddress: true, accredited: true, status: true, createdAt: true },
    });
  }

  async findOne(id: string) {
    const uni = await this.prisma.university.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, walletAddress: true, accredited: true, status: true, createdAt: true },
    });
    if (!uni) throw new NotFoundException('University not found');
    return uni;
  }

  async approve(id: string) {
    const uni = await this.prisma.university.findUnique({ where: { id } });
    if (!uni) throw new NotFoundException('University not found');

    // Register + approve on-chain
    await this.blockchain.registerUniversity(uni.walletAddress, uni.name);
    await this.blockchain.approveUniversity(uni.walletAddress);

    return this.prisma.university.update({
      where: { id },
      data: { accredited: true, status: 'APPROVED' },
      select: { id: true, name: true, accredited: true, status: true },
    });
  }

  async remove(id: string) {
    const uni = await this.prisma.university.findUnique({ where: { id } });
    if (!uni) throw new NotFoundException('University not found');

    await this.blockchain.removeUniversity(uni.walletAddress);

    return this.prisma.university.update({
      where: { id },
      data: { accredited: false, status: 'REMOVED' },
      select: { id: true, name: true, accredited: true, status: true },
    });
  }

  async getStats(universityId: string) {
    const [total, revoked] = await Promise.all([
      this.prisma.diploma.count({ where: { universityId } }),
      this.prisma.diploma.count({ where: { universityId, revoked: true } }),
    ]);
    return { total, active: total - revoked, revoked };
  }
}
