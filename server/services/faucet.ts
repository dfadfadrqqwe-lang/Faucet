import { storage } from '../storage';
import { web3Service } from './web3';

export class FaucetService {
  private readonly CLAIM_AMOUNT_REGULAR = "0.5"; // 0.5 STT tokens
  private readonly CLAIM_AMOUNT_VIP = "1"; // 1 STT tokens for VIP
  private readonly MIN_TRANSACTIONS = 98;
  private readonly VIP_TRANSACTIONS = 1000; // VIP tier threshold
  private readonly COOLDOWN_HOURS = 24;
  private readonly MAX_BALANCE = 6; // 6 STT maximum balance for regular users
  private readonly VIP_MAX_BALANCE = 200; // 200 STT maximum balance for VIP users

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
      return {
        isEligible: false,
        reason: "Wallet not eligible for claims",
        detailedReason: "Your wallet doesn't meet the requirements for claiming test tokens. Please use your wallet more and try again later.",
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
        reason: "Sufficient balance detected",
        detailedReason: "Your wallet already has enough test tokens. Please use your existing tokens before claiming more.",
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
          reason: `Please wait ${hoursLeft}h before next claim`,
          detailedReason: `You can claim again in ${hoursLeft} hour(s). Please wait before making another claim.`,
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
      console.log('🔒 Security Checkpoint 1: Validating wallet address format');
      if (!walletAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
        return { success: false, error: 'Invalid wallet address format' };
      }

      console.log('🔒 Security Checkpoint 2: Checking wallet eligibility');
      const eligibilityCheck = await this.checkEligibility(walletAddress);
      if (!eligibilityCheck.isEligible) {
        return { success: false, error: eligibilityCheck.reason };
      }

      console.log('🔒 Security Checkpoint 3: Verifying cooldown period');
      // Double-check cooldown in claim process
      const eligibility = await storage.getWalletEligibility(walletAddress);
      if (eligibility?.lastClaimAt) {
        const cooldownEnd = new Date(eligibility.lastClaimAt);
        cooldownEnd.setHours(cooldownEnd.getHours() + this.COOLDOWN_HOURS);
        if (new Date() < cooldownEnd) {
          return { success: false, error: 'Please wait before making another claim' };
        }
      }

      console.log('🔒 Security Checkpoint 4: Verifying faucet balance');
      const claimAmount = eligibilityCheck.claimAmount || this.CLAIM_AMOUNT_REGULAR;
      const faucetBalance = await web3Service.getFaucetBalance();
      if (parseFloat(faucetBalance) < parseFloat(claimAmount)) {
        return { success: false, error: 'Insufficient faucet balance' };
      }

      console.log('🔒 Security Checkpoint 5: Checking for duplicate claim attempts');
      // Check if there's any pending claim for this wallet
      const recentClaims = await storage.getRecentClaims();
      const pendingClaim = recentClaims.find(claim => 
        claim.walletAddress === walletAddress && 
        claim.status === 'pending' &&
        new Date().getTime() - new Date(claim.createdAt).getTime() < 300000 // 5 minutes
      );
      if (pendingClaim) {
        return { success: false, error: 'A claim is already being processed for this wallet' };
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
        
        // Update last claim time with cooldown - CRITICAL FOR PERSISTENCE
        await storage.upsertWalletEligibility({
          walletAddress,
          transactionCount: eligibilityCheck.transactionCount!,
          isEligible: false, // Set to false to enforce cooldown
          lastClaimAt: new Date(), // Explicitly set the claim timestamp
        });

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
        status: balanceNum < parseFloat(this.CLAIM_AMOUNT_REGULAR) * 10 ? 'low_balance' : 'active',
        claimAmount: this.CLAIM_AMOUNT_REGULAR,
      };
    } catch (error) {
      return {
        balance: '0',
        status: 'error',
        claimAmount: this.CLAIM_AMOUNT_REGULAR,
      };
    }
  }
}

export const faucetService = new FaucetService();
