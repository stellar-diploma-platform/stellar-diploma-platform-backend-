import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Contract,
  Keypair,
  Networks,
  SorobanRpc,
  TransactionBuilder,
  BASE_FEE,
  nativeToScVal,
  Address,
  scValToNative,
  xdr,
} from '@stellar/stellar-sdk';

@Injectable()
export class BlockchainService {
  private readonly logger = new Logger(BlockchainService.name);
  private server: SorobanRpc.Server;
  private adminKeypair: Keypair;
  private network: string;
  private diplomaContractId: string;
  private registryContractId: string;

  constructor(private config: ConfigService) {
    this.server = new SorobanRpc.Server(config.get('STELLAR_RPC_URL'));
    this.adminKeypair = Keypair.fromSecret(config.get('ADMIN_SECRET_KEY'));
    this.network = config.get('STELLAR_NETWORK') === 'mainnet' ? Networks.PUBLIC : Networks.TESTNET;
    this.diplomaContractId = config.get('DIPLOMA_CONTRACT_ID');
    this.registryContractId = config.get('REGISTRY_CONTRACT_ID');
  }

  private async invokeContract(contractId: string, method: string, args: xdr.ScVal[]): Promise<any> {
    const account = await this.server.getAccount(this.adminKeypair.publicKey());
    const contract = new Contract(contractId);

    const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: this.network })
      .addOperation(contract.call(method, ...args))
      .setTimeout(30)
      .build();

    const simResult = await this.server.simulateTransaction(tx);
    if (SorobanRpc.Api.isSimulationError(simResult)) {
      throw new Error(`Simulation failed: ${simResult.error}`);
    }

    const preparedTx = SorobanRpc.assembleTransaction(tx, simResult).build();
    preparedTx.sign(this.adminKeypair);

    const sendResult = await this.server.sendTransaction(preparedTx);
    if (sendResult.status === 'ERROR') {
      throw new Error(`Transaction failed: ${sendResult.errorResult}`);
    }

    // Poll for confirmation
    let getResult = await this.server.getTransaction(sendResult.hash);
    while (getResult.status === SorobanRpc.Api.GetTransactionStatus.NOT_FOUND) {
      await new Promise((r) => setTimeout(r, 1000));
      getResult = await this.server.getTransaction(sendResult.hash);
    }

    if (getResult.status === SorobanRpc.Api.GetTransactionStatus.FAILED) {
      throw new Error('Transaction failed on-chain');
    }

    return getResult.returnValue ? scValToNative(getResult.returnValue) : null;
  }

  private async simulateContract(contractId: string, method: string, args: xdr.ScVal[]): Promise<any> {
    const account = await this.server.getAccount(this.adminKeypair.publicKey());
    const contract = new Contract(contractId);

    const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: this.network })
      .addOperation(contract.call(method, ...args))
      .setTimeout(30)
      .build();

    const simResult = await this.server.simulateTransaction(tx);
    if (SorobanRpc.Api.isSimulationError(simResult)) {
      throw new Error(`Simulation failed: ${simResult.error}`);
    }

    return simResult.result?.retval ? scValToNative(simResult.result.retval) : null;
  }

  // university_registry.register(university, name)
  async registerUniversity(walletAddress: string, name: string): Promise<void> {
    this.logger.log(`Registering university on-chain: ${walletAddress}`);
    await this.invokeContract(this.registryContractId, 'register', [
      new Address(walletAddress).toScVal(),
      nativeToScVal(name, { type: 'symbol' }),
    ]);
  }

  // university_registry.approve(university)
  async approveUniversity(walletAddress: string): Promise<void> {
    this.logger.log(`Approving university on-chain: ${walletAddress}`);
    await this.invokeContract(this.registryContractId, 'approve', [
      new Address(walletAddress).toScVal(),
    ]);
  }

  // university_registry.remove(university)
  async removeUniversity(walletAddress: string): Promise<void> {
    await this.invokeContract(this.registryContractId, 'remove', [
      new Address(walletAddress).toScVal(),
    ]);
  }

  // university_registry.is_approved(university) → bool
  async isUniversityApproved(walletAddress: string): Promise<boolean> {
    return this.simulateContract(this.registryContractId, 'is_approved', [
      new Address(walletAddress).toScVal(),
    ]);
  }

  // diploma_contract.mint(university, student, degree, metadata_uri) → token_id
  async mintDiploma(
    universityWallet: string,
    studentWallet: string,
    degree: string,
    metadataUri: string,
  ): Promise<number> {
    this.logger.log(`Minting diploma for student: ${studentWallet}`);
    const tokenId = await this.invokeContract(this.diplomaContractId, 'mint', [
      new Address(universityWallet).toScVal(),
      new Address(studentWallet).toScVal(),
      nativeToScVal(degree, { type: 'symbol' }),
      nativeToScVal(metadataUri, { type: 'string' }),
    ]);
    return Number(tokenId);
  }

  // diploma_contract.verify(token_id) → bool
  async verifyDiploma(tokenId: number): Promise<boolean> {
    return this.simulateContract(this.diplomaContractId, 'verify', [
      nativeToScVal(tokenId, { type: 'u64' }),
    ]);
  }

  // diploma_contract.revoke(university, token_id)
  async revokeDiploma(universityWallet: string, tokenId: number): Promise<void> {
    this.logger.log(`Revoking diploma token: ${tokenId}`);
    await this.invokeContract(this.diplomaContractId, 'revoke', [
      new Address(universityWallet).toScVal(),
      nativeToScVal(tokenId, { type: 'u64' }),
    ]);
  }

  // diploma_contract.get_diploma(token_id) → Diploma | null
  async getDiploma(tokenId: number): Promise<any> {
    return this.simulateContract(this.diplomaContractId, 'get_diploma', [
      nativeToScVal(tokenId, { type: 'u64' }),
    ]);
  }
}
