export interface WalletStatus {
  connected: boolean;
  address?: string;
  transactionCount?: number;
  walletBalance?: string;
  isEligible?: boolean;
  nextClaimTime?: Date;
  eligibilityReason?: string;
  detailedReason?: string;
  isVip?: boolean;
  claimAmount?: string;
}

export interface FaucetStatus {
  balance: string;
  status: 'active' | 'low_balance' | 'error';
  claimAmount: string;
}

export interface ClaimResult {
  success: boolean;
  claimId?: string;
  transactionHash?: string;
  error?: string;
}

export interface Stats {
  totalClaims: number;
  uniqueWallets: number;
  tokensDistributed: string;
  todayClaims: number;
}

export interface ChartData {
  date: string;
  totalClaims: number;
  uniqueWallets: number;
  tokensDistributed: string;
}

export interface RecentClaim {
  id: string;
  walletAddress: string;
  amount: string;
  status: string;
  transactionHash?: string;
  createdAt: string;
}
