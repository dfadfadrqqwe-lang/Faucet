import { ethers } from 'ethers';

export class Web3Service {
  private provider: ethers.JsonRpcProvider;
  private faucetWallet: ethers.Wallet;

  constructor() {
    const rpcUrl = process.env.SOMNIA_RPC_URL || 'https://dream-rpc.somnia.network';
    const privateKey = process.env.FAUCET_PRIVATE_KEY;
    
    if (!privateKey) {
      throw new Error('FAUCET_PRIVATE_KEY environment variable is required');
    }

    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.faucetWallet = new ethers.Wallet(privateKey, this.provider);
  }

  async getWalletTransactionCount(walletAddress: string): Promise<number> {
    try {
      return await this.provider.getTransactionCount(walletAddress);
    } catch (error) {
      console.error('Error getting transaction count:', error);
      throw new Error('Failed to get wallet transaction count');
    }
  }

  async getWalletBalance(walletAddress: string): Promise<string> {
    try {
      const balance = await this.provider.getBalance(walletAddress);
      return ethers.formatEther(balance);
    } catch (error) {
      console.error('Error getting wallet balance:', error);
      throw new Error('Failed to get wallet balance');
    }
  }

  async getFaucetBalance(): Promise<string> {
    try {
      const balance = await this.provider.getBalance(this.faucetWallet.address);
      return ethers.formatEther(balance);
    } catch (error) {
      console.error('Error getting faucet balance:', error);
      throw new Error('Failed to get faucet balance');
    }
  }

  async sendTokens(toAddress: string, amount: string): Promise<string> {
    try {
      const tx = await this.faucetWallet.sendTransaction({
        to: toAddress,
        value: ethers.parseEther(amount),
        gasLimit: 21000,
      });

      await tx.wait();
      return tx.hash;
    } catch (error) {
      console.error('Error sending tokens:', error);
      throw new Error('Failed to send tokens');
    }
  }

  async validateWalletAddress(address: string): Promise<boolean> {
    return ethers.isAddress(address);
  }

  getFaucetAddress(): string {
    return this.faucetWallet.address;
  }
}

export const web3Service = new Web3Service();
