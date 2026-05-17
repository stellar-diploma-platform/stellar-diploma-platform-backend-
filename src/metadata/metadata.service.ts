import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import FormData from 'form-data';

@Injectable()
export class MetadataService {
  private readonly logger = new Logger(MetadataService.name);
  private readonly pinataApiKey: string;
  private readonly pinataSecretKey: string;
  private readonly gateway: string;

  constructor(private config: ConfigService) {
    this.pinataApiKey = config.get('PINATA_API_KEY');
    this.pinataSecretKey = config.get('PINATA_SECRET_KEY');
    this.gateway = config.get('PINATA_GATEWAY', 'https://gateway.pinata.cloud');
  }

  async uploadJson(metadata: object): Promise<{ ipfsHash: string; ipfsUri: string }> {
    this.logger.log('Uploading metadata to IPFS via Pinata');
    const response = await axios.post(
      'https://api.pinata.cloud/pinning/pinJSONToIPFS',
      { pinataContent: metadata },
      {
        headers: {
          pinata_api_key: this.pinataApiKey,
          pinata_secret_api_key: this.pinataSecretKey,
        },
      },
    );
    const ipfsHash: string = response.data.IpfsHash;
    return { ipfsHash, ipfsUri: `ipfs://${ipfsHash}` };
  }

  async uploadFile(buffer: Buffer, filename: string): Promise<{ ipfsHash: string; ipfsUri: string }> {
    const form = new FormData();
    form.append('file', buffer, { filename });

    const response = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', form, {
      headers: {
        ...form.getHeaders(),
        pinata_api_key: this.pinataApiKey,
        pinata_secret_api_key: this.pinataSecretKey,
      },
    });
    const ipfsHash: string = response.data.IpfsHash;
    return { ipfsHash, ipfsUri: `ipfs://${ipfsHash}` };
  }

  getGatewayUrl(ipfsHash: string): string {
    return `${this.gateway}/ipfs/${ipfsHash}`;
  }
}
