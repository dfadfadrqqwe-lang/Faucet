import { 
  users, claims, walletEligibility, faucetStats,
  type User, type InsertUser,
  type Claim, type InsertClaim,
  type WalletEligibility, type InsertWalletEligibility,
  type FaucetStats, type InsertFaucetStats
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, sql, count } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Claims
  createClaim(claim: InsertClaim): Promise<Claim>;
  updateClaimStatus(id: string, status: string, transactionHash?: string, errorMessage?: string): Promise<void>;
  getClaimsByWallet(walletAddress: string, since?: Date): Promise<Claim[]>;
  getRecentClaims(limit?: number): Promise<Claim[]>;
  
  // Wallet Eligibility
  getWalletEligibility(walletAddress: string): Promise<WalletEligibility | undefined>;
  upsertWalletEligibility(eligibility: InsertWalletEligibility & { walletAddress: string }): Promise<WalletEligibility>;
  
  // Stats
  getDailyStats(date: string): Promise<FaucetStats | undefined>;
  upsertDailyStats(stats: InsertFaucetStats & { date: string }): Promise<FaucetStats>;
  getStatsForPeriod(days: number): Promise<FaucetStats[]>;
  getTotalStats(): Promise<{
    totalClaims: number;
    uniqueWallets: number;
    tokensDistributed: string;
    todayClaims: number;
  }>;
  
  // Leaderboard
  getLeaderboard(limit?: number): Promise<{
    walletAddress: string;
    totalClaims: number;
    totalAmount: string;
    lastClaimAt: Date | null;
  }[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createClaim(claim: InsertClaim): Promise<Claim> {
    const [newClaim] = await db
      .insert(claims)
      .values(claim)
      .returning();
    return newClaim;
  }

  async updateClaimStatus(id: string, status: string, transactionHash?: string, errorMessage?: string): Promise<void> {
    await db
      .update(claims)
      .set({
        status,
        transactionHash,
        errorMessage,
        processedAt: new Date(),
      })
      .where(eq(claims.id, id));
  }

  async getClaimsByWallet(walletAddress: string, since?: Date): Promise<Claim[]> {
    if (since) {
      return db
        .select()
        .from(claims)
        .where(and(
          eq(claims.walletAddress, walletAddress),
          gte(claims.createdAt, since)
        ));
    }
    
    return db
      .select()
      .from(claims)
      .where(eq(claims.walletAddress, walletAddress));
  }

  async getRecentClaims(limit = 20): Promise<Claim[]> {
    return db
      .select()
      .from(claims)
      .orderBy(desc(claims.createdAt))
      .limit(limit);
  }

  async getWalletEligibility(walletAddress: string): Promise<WalletEligibility | undefined> {
    const [eligibility] = await db
      .select()
      .from(walletEligibility)
      .where(eq(walletEligibility.walletAddress, walletAddress));
    return eligibility || undefined;
  }

  async upsertWalletEligibility(eligibility: InsertWalletEligibility & { walletAddress: string }): Promise<WalletEligibility> {
    const updateSet: any = {
      transactionCount: eligibility.transactionCount,
      isEligible: eligibility.isEligible,
      lastChecked: new Date(),
    };
    
    // If lastClaimAt is provided, include it in the update
    if (eligibility.lastClaimAt) {
      updateSet.lastClaimAt = eligibility.lastClaimAt;
    }
    
    const insertData = {
      walletAddress: eligibility.walletAddress,
      transactionCount: eligibility.transactionCount,
      isEligible: eligibility.isEligible,
      lastClaimAt: eligibility.lastClaimAt || null,
    };
    
    const [result] = await db
      .insert(walletEligibility)
      .values(insertData)
      .onConflictDoUpdate({
        target: walletEligibility.walletAddress,
        set: updateSet,
      })
      .returning();
    return result;
  }

  async getDailyStats(date: string): Promise<FaucetStats | undefined> {
    const [stats] = await db
      .select()
      .from(faucetStats)
      .where(eq(faucetStats.date, date));
    return stats || undefined;
  }

  async upsertDailyStats(stats: InsertFaucetStats & { date: string }): Promise<FaucetStats> {
    const [result] = await db
      .insert(faucetStats)
      .values(stats)
      .onConflictDoUpdate({
        target: faucetStats.date,
        set: {
          totalClaims: stats.totalClaims,
          uniqueWallets: stats.uniqueWallets,
          tokensDistributed: stats.tokensDistributed,
        },
      })
      .returning();
    return result;
  }

  async getStatsForPeriod(days: number): Promise<FaucetStats[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    return db
      .select()
      .from(faucetStats)
      .where(gte(faucetStats.createdAt, startDate))
      .orderBy(faucetStats.date);
  }

  async getTotalStats(): Promise<{
    totalClaims: number;
    uniqueWallets: number;
    tokensDistributed: string;
    todayClaims: number;
  }> {
    const today = new Date().toISOString().split('T')[0];
    
    // Get total claims
    const totalClaimsResult = await db
      .select({ count: count() })
      .from(claims)
      .where(eq(claims.status, 'success'));
    
    // Get unique wallets
    const uniqueWalletsResult = await db
      .select({ count: sql`COUNT(DISTINCT wallet_address)` })
      .from(claims)
      .where(eq(claims.status, 'success'));
    
    // Get total tokens distributed
    const tokensResult = await db
      .select({ total: sql`COALESCE(SUM(CAST(amount AS DECIMAL)), 0)` })
      .from(claims)
      .where(eq(claims.status, 'success'));
    
    // Get today's claims
    const todayClaimsResult = await db
      .select({ count: count() })
      .from(claims)
      .where(and(
        eq(claims.status, 'success'),
        gte(claims.createdAt, new Date(today))
      ));

    return {
      totalClaims: totalClaimsResult[0]?.count || 0,
      uniqueWallets: Number(uniqueWalletsResult[0]?.count) || 0,
      tokensDistributed: String(tokensResult[0]?.total) || "0",
      todayClaims: todayClaimsResult[0]?.count || 0,
    };
  }

  async getLeaderboard(limit: number = 1000): Promise<{
    walletAddress: string;
    totalClaims: number;
    totalAmount: string;
    lastClaimAt: Date | null;
  }[]> {
    const leaderboardResult = await db
      .select({
        walletAddress: claims.walletAddress,
        totalClaims: count(),
        totalAmount: sql`COALESCE(SUM(CAST(amount AS DECIMAL)), 0)`,
        lastClaimAt: sql`MAX(created_at)`,
      })
      .from(claims)
      .where(eq(claims.status, 'success'))
      .groupBy(claims.walletAddress)
      .orderBy(sql`SUM(CAST(amount AS DECIMAL)) DESC`, sql`COUNT(*) DESC`)
      .limit(limit);

    return leaderboardResult.map(row => ({
      walletAddress: row.walletAddress,
      totalClaims: row.totalClaims,
      totalAmount: String(row.totalAmount),
      lastClaimAt: row.lastClaimAt ? new Date(row.lastClaimAt as string) : null,
    }));
  }
}

export const storage = new DatabaseStorage();
