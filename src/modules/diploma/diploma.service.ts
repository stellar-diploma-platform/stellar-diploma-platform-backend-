import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BlockchainService } from '../../blockchain/blockchain.service';
import { MetadataService } from '../../metadata/metadata.service';
import { IssueDiplomaDto } from './dto/diploma.dto';

@Injectable()
export class DiplomaService {
  constructor(
    private prisma: PrismaService,
    private blockchain: BlockchainService,
    private metadata: MetadataService,
  ) {}

  async issue(universityId: string, dto: IssueDiplomaDto) {
    const university = await this.prisma.university.findUnique({ where: { id: universityId } });
    if (!university) throw new NotFoundException('University not found');
    if (!university.accredited) throw new ForbiddenException('University not accredited');

    // 1. Upload metadata to IPFS
    const metadataJson = {
      name: `${dto.degree} - ${dto.studentName}`,
      description: 'Official Soulbound Diploma NFT',
      attributes: [
        { trait_type: 'Institution', value: university.name },
        { trait_type: 'Degree', value: dto.degree },
        { trait_type: 'Major', value: dto.major ?? '' },
        { trait_type: 'Student', value: dto.studentName },
        { trait_type: 'Issue Date', value: new Date().toISOString() },
      ],
    };
    const { ipfsHash, ipfsUri } = await this.metadata.uploadJson(metadataJson);

    // 2. Mint on-chain
    const tokenId = await this.blockchain.mintDiploma(
      university.walletAddress,
      dto.studentWallet,
      dto.degree,
      ipfsUri,
    );

    // 3. Store in DB
    const diploma = await this.prisma.diploma.create({
      data: {
        tokenId: BigInt(tokenId),
        studentWallet: dto.studentWallet,
        studentName: dto.studentName,
        degree: dto.degree,
        major: dto.major,
        metadataHash: ipfsHash,
        metadataUri: ipfsUri,
        universityId,
      },
    });

    return { ...diploma, tokenId: diploma.tokenId.toString() };
  }

  async revoke(universityId: string, tokenId: number) {
    const diploma = await this.prisma.diploma.findUnique({ where: { tokenId: BigInt(tokenId) } });
    if (!diploma) throw new NotFoundException('Diploma not found');
    if (diploma.universityId !== universityId) throw new ForbiddenException('Not your diploma');
    if (diploma.revoked) throw new BadRequestException('Already revoked');

    const university = await this.prisma.university.findUnique({ where: { id: universityId } });
    await this.blockchain.revokeDiploma(university.walletAddress, tokenId);

    const updated = await this.prisma.diploma.update({
      where: { tokenId: BigInt(tokenId) },
      data: { revoked: true },
    });
    return { ...updated, tokenId: updated.tokenId.toString() };
  }

  async findByUniversity(universityId: string) {
    const diplomas = await this.prisma.diploma.findMany({
      where: { universityId },
      orderBy: { issuedAt: 'desc' },
    });
    return diplomas.map((d) => ({ ...d, tokenId: d.tokenId.toString() }));
  }

  async batchIssue(universityId: string, records: IssueDiplomaDto[]) {
    const results = [];
    for (const record of records) {
      try {
        const diploma = await this.issue(universityId, record);
        results.push({ success: true, ...diploma });
      } catch (err) {
        results.push({ success: false, studentWallet: record.studentWallet, error: err.message });
      }
    }
    return results;
  }
}
