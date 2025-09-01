import { storage } from '../storage';
import { web3Service } from './web3';

export class FaucetService {
  private readonly CLAIM_AMOUNT = "0.5"; // 0.5 SOM tokens
  private readonly MIN_TRANSACTIONS = 98;
  private readonly COOLDOWN_HOURS = 24;
  private readonly MAX_BALANCE = 6; // 6 STT maximum balance

  async checkEligibility(walletAddress: string): Promise<{
    isEligible: boolean;
    reason?: string;
    transactionCount?: number;
    walletBalance?: string;
    nextClaimTime?: Date;
  }> {
    // Validate wallet address format
    if (!web3Service.validateWalletAddress(walletAddress)) {
      return { isEligible: false, reason: 'Invalid wallet address format' };
    }

    // Check transaction count
    const transactionCount = await web3Service.getWalletTransactionCount(walletAddress);
    
    if (transactionCount < this.MIN_TRANSACTIONS) {
      return {
        isEligible: false,
        reason: `Wallet needs ${this.MIN_TRANSACTIONS - transactionCount} more transactions`,
        transactionCount,
      };
    }

    // Check wallet balance (must not exceed 6 STT)
    const walletBalance = await web3Service.getWalletBalance(walletAddress);
    const balanceNum = parseFloat(walletBalance);
    
    if (balanceNum > this.MAX_BALANCE) {
      return {
        isEligible: false,
        reason: `Wallet balance (${balanceNum.toFixed(2)} STT) exceeds maximum allowed (${this.MAX_BALANCE} STT)`,
        transactionCount,
        walletBalance,
      };
    }

    // Check cooldown period
    const eligibility = await storage.getWalletEligibility(walletAddress);
    if (eligibility?.lastClaimAt) {
      const cooldownEnd = new Date(eligibility.lastClaimAt);
      cooldownEnd.setHours(cooldownEnd.getHours() + this.COOLDOWN_HOURS);
      
      if (new Date() < cooldownEnd) {
        return {
          isEligible: false,
          reason: 'Wallet is in cooldown period',
          transactionCount,
          walletBalance,
          nextClaimTime: cooldownEnd,
        };
      }
    }

    // Update eligibility record
    await storage.upsertWalletEligibility({
      walletAddress,
      transactionCount,
      isEligible: true,
    });

    return { isEligible: true, transactionCount, walletBalance };
  }

  async processClaim(walletAddress: string, ipAddress: string): Promise<{
    success: boolean;
    claimId?: string;
    transactionHash?: string;
    error?: string;
  }> {
    try {
      // Check eligibility first
      const eligibilityCheck = await this.checkEligibility(walletAddress);
      if (!eligibilityCheck.isEligible) {
        return { success: false, error: eligibilityCheck.reason };
      }

      // Check faucet balance
      const faucetBalance = await web3Service.getFaucetBalance();
      if (parseFloat(faucetBalance) < parseFloat(this.CLAIM_AMOUNT)) {
        return { success: false, error: 'Insufficient faucet balance' };
      }

      // Create claim record
      const claim = await storage.createClaim({
        walletAddress,
        amount: this.CLAIM_AMOUNT,
        ipAddress,
      });

      try {
        // Send tokens
        const transactionHash = await web3Service.sendTokens(walletAddress, this.CLAIM_AMOUNT);
        
        // Update claim status
        await storage.updateClaimStatus(claim.id, 'success', transactionHash);
        
        // Update last claim time
        await storage.upsertWalletEligibility({
          walletAddress,
          transactionCount: eligibilityCheck.transactionCount!,
          isEligible: false, // Set to false to enforce cooldown
        });

        // Update last claim time specifically
        const eligibility = await storage.getWalletEligibility(walletAddress);
        if (eligibility) {
          await storage.upsertWalletEligibility({
            walletAddress,
            transactionCount: eligibility.transactionCount,
            isEligible: false,
          });
        }

        // Update daily stats
        await this.updateDailyStats();

        return {
          success: true,
          claimId: claim.id,
          transactionHash,
        };
      } catch (error) {
        // Update claim status with error
        await storage.updateClaimStatus(
          claim.id,
          'failed',
          undefined,
          error instanceof Error ? error.message : 'Unknown error'
        );
        
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Transaction failed',
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      };
    }
  }

  private async updateDailyStats(): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const totalStats = await storage.getTotalStats();
    
    await storage.upsertDailyStats({
      date: today,
      totalClaims: totalStats.todayClaims,
      uniqueWallets: totalStats.uniqueWallets,
      tokensDistributed: totalStats.tokensDistributed,
    });
  }

  async getFaucetStatus(): Promise<{
    balance: string;
    status: 'active' | 'low_balance' | 'error';
    claimAmount: string;
  }> {
    try {
      const balance = await web3Service.getFaucetBalance();
      const balanceNum = parseFloat(balance);
      
      return {
        balance,
        status: balanceNum < parseFloat(this.CLAIM_AMOUNT) * 10 ? 'low_balance' : 'active',
        claimAmount: this.CLAIM_AMOUNT,
      };
    } catch (error) {
      return {
        balance: '0',
        status: 'error',
        claimAmount: this.CLAIM_AMOUNT,
      };
    }
  }
}

export const faucetService = new FaucetService();
