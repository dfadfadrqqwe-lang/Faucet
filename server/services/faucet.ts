import { storage } from '../storage';
import { web3Service } from './web3';

export class FaucetService {
  private readonly CLAIM_AMOUNT_REGULAR = "0.5"; // 0.5 STT tokens
  private readonly CLAIM_AMOUNT_VIP = "2"; // 2 STT tokens for VIP
  private readonly MIN_TRANSACTIONS = 98;
  private readonly VIP_TRANSACTIONS = 1000; // VIP tier threshold
  private readonly COOLDOWN_HOURS = 24;
  private readonly MAX_BALANCE = 6; // 6 STT maximum balance for regular users
  private readonly VIP_MAX_BALANCE = 100; // 100 STT maximum balance for VIP users

  async checkEligibility(walletAddress: string): Promise<{
    isEligible: boolean;
    reason?: string;
    transactionCount?: number;
    walletBalance?: string;
    nextClaimTime?: Date;
    isVip?: boolean;
    claimAmount?: string;
    detailedReason?: string;
  }> {
    // Validate wallet address format
    if (!web3Service.validateWalletAddress(walletAddress)) {
      return { isEligible: false, reason: 'Invalid wallet address format' };
    }

    // Check transaction count and determine tier
    const transactionCount = await web3Service.getWalletTransactionCount(walletAddress);
    const isVip = transactionCount >= this.VIP_TRANSACTIONS;
    const claimAmount = isVip ? this.CLAIM_AMOUNT_VIP : this.CLAIM_AMOUNT_REGULAR;
    
    if (transactionCount < this.MIN_TRANSACTIONS) {
      const needed = this.MIN_TRANSACTIONS - transactionCount;
      return {
        isEligible: false,
        reason: `Need ${needed} more transactions (${transactionCount}/${this.MIN_TRANSACTIONS})`,
        detailedReason: `Your wallet has ${transactionCount} transactions but needs at least ${this.MIN_TRANSACTIONS} to be eligible for the faucet. Please make ${needed} more transactions and try again.`,
        transactionCount,
        isVip: false,
        claimAmount: this.CLAIM_AMOUNT_REGULAR,
      };
    }

    // Check wallet balance with different limits for VIP and regular users
    const walletBalance = await web3Service.getWalletBalance(walletAddress);
    const balanceNum = parseFloat(walletBalance);
    const maxAllowed = isVip ? this.VIP_MAX_BALANCE : this.MAX_BALANCE;
    
    if (balanceNum > maxAllowed) {
      return {
        isEligible: false,
        reason: `Balance too high: ${balanceNum.toFixed(2)}/${maxAllowed} STT`,
        detailedReason: isVip 
          ? `VIP wallets (300+ transactions) can have up to ${this.VIP_MAX_BALANCE} STT, but your wallet has ${balanceNum.toFixed(2)} STT. Please use some tokens first.`
          : `Regular wallets (98-299 transactions) can have up to ${this.MAX_BALANCE} STT, but your wallet has ${balanceNum.toFixed(2)} STT. Please use some tokens first.`,
        transactionCount,
        walletBalance,
        isVip,
        claimAmount,
      };
    }

    // Check cooldown period
    const eligibility = await storage.getWalletEligibility(walletAddress);
    if (eligibility?.lastClaimAt) {
      const cooldownEnd = new Date(eligibility.lastClaimAt);
      cooldownEnd.setHours(cooldownEnd.getHours() + this.COOLDOWN_HOURS);
      
      if (new Date() < cooldownEnd) {
        const hoursLeft = Math.ceil((cooldownEnd.getTime() - new Date().getTime()) / (1000 * 60 * 60));
        return {
          isEligible: false,
          reason: `Cooldown: ${hoursLeft}h remaining`,
          detailedReason: `You can claim again in ${hoursLeft} hour(s). Each wallet can only claim once every 24 hours to prevent abuse.`,
          transactionCount,
          walletBalance,
          isVip,
          claimAmount,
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

    return { 
      isEligible: true, 
      transactionCount, 
      walletBalance,
      isVip,
      claimAmount,
      reason: isVip ? `VIP Eligible: Claim ${claimAmount} STT` : `Eligible: Claim ${claimAmount} STT`,
      detailedReason: isVip 
        ? `Congratulations! Your wallet qualifies for VIP status with ${transactionCount} transactions. You can claim ${claimAmount} STT.`
        : `Your wallet is eligible to claim ${claimAmount} STT with ${transactionCount} transactions.`
    };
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

      // Check faucet balance with dynamic claim amount
      const claimAmount = eligibilityCheck.claimAmount || this.CLAIM_AMOUNT_REGULAR;
      const faucetBalance = await web3Service.getFaucetBalance();
      if (parseFloat(faucetBalance) < parseFloat(claimAmount)) {
        return { success: false, error: 'Insufficient faucet balance' };
      }

      // Create claim record
      const claim = await storage.createClaim({
        walletAddress,
        amount: claimAmount,
        ipAddress,
      });

      try {
        // Send tokens
        const transactionHash = await web3Service.sendTokens(walletAddress, claimAmount);
        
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
