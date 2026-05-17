import { Module } from '@nestjs/common';
import { DiplomaService } from './diploma.service';
import { DiplomaController } from './diploma.controller';
import { BlockchainModule } from '../../blockchain/blockchain.module';
import { MetadataModule } from '../../metadata/metadata.module';

@Module({
  imports: [BlockchainModule, MetadataModule],
  providers: [DiplomaService],
  controllers: [DiplomaController],
})
export class DiplomaModule {}
