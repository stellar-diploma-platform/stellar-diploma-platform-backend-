import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BlockchainService } from '../../blockchain/blockchain.service';

@Injectable()
export class VerificationService {
  constructor(private prisma: PrismaService, private blockchain: BlockchainService) {}

  async verify(tokenId: number, ipAddress?: string) {
    // Fast on-chain check
    const isValid = await this.blockchain.verifyDiploma(tokenId);

    // Log the verification attempt
    await this.prisma.verificationLog.create({
      data: { tokenId: BigInt(tokenId), ipAddress },
    });

    if (!isValid) {
      return { valid: false, message: 'Invalid or revoked diploma' };
    }

    // Fetch full details from DB (faster than on-chain read)
    const diploma = await this.prisma.diploma.findUnique({
      where: { tokenId: BigInt(tokenId) },
      include: { university: { select: { name: true, walletAddress: true, accredited: true } } },
    });

    if (!diploma) throw new NotFoundException('Diploma record not found');

    return {
      valid: true,
      diploma: {
        tokenId: diploma.tokenId.toString(),
        studentName: diploma.studentName,
        studentWallet: diploma.studentWallet,
        degree: diploma.degree,
        major: diploma.major,
        metadataUri: diploma.metadataUri,
        issuedAt: diploma.issuedAt,
        revoked: diploma.revoked,
        university: diploma.university,
      },
    };
  }
}
