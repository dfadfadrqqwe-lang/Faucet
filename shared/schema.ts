import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const claims = pgTable("claims", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  walletAddress: text("wallet_address").notNull(),
  amount: decimal("amount", { precision: 18, scale: 8 }).notNull(),
  transactionHash: text("transaction_hash"),
  ipAddress: text("ip_address"),
  status: text("status").notNull().default("pending"), // pending, success, failed
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  processedAt: timestamp("processed_at"),
});

export const walletEligibility = pgTable("wallet_eligibility", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  walletAddress: text("wallet_address").notNull().unique(),
  transactionCount: integer("transaction_count").notNull(),
  isEligible: boolean("is_eligible").notNull(),
  lastChecked: timestamp("last_checked").defaultNow().notNull(),
  lastClaimAt: timestamp("last_claim_at"),
});

export const faucetStats = pgTable("faucet_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: text("date").notNull().unique(), // YYYY-MM-DD format
  totalClaims: integer("total_claims").notNull().default(0),
  uniqueWallets: integer("unique_wallets").notNull().default(0),
  tokensDistributed: decimal("tokens_distributed", { precision: 18, scale: 8 }).notNull().default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertClaimSchema = createInsertSchema(claims).pick({
  walletAddress: true,
  amount: true,
  ipAddress: true,
});

export const insertWalletEligibilitySchema = createInsertSchema(walletEligibility).pick({
  walletAddress: true,
  transactionCount: true,
  isEligible: true,
  lastClaimAt: true,
});

export const insertFaucetStatsSchema = createInsertSchema(faucetStats).pick({
  date: true,
  totalClaims: true,
  uniqueWallets: true,
  tokensDistributed: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertClaim = z.infer<typeof insertClaimSchema>;
export type Claim = typeof claims.$inferSelect;
export type InsertWalletEligibility = z.infer<typeof insertWalletEligibilitySchema>;
export type WalletEligibility = typeof walletEligibility.$inferSelect;
export type InsertFaucetStats = z.infer<typeof insertFaucetStatsSchema>;
export type FaucetStats = typeof faucetStats.$inferSelect;
