import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { faucetService } from "./services/faucet";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Faucet status endpoint
  app.get("/api/faucet/status", async (req, res) => {
    try {
      const status = await faucetService.getFaucetStatus();
      res.json(status);
    } catch (error) {
      res.status(500).json({ error: "Failed to get faucet status" });
    }
  });

  // Check wallet eligibility
  app.post("/api/faucet/check-eligibility", async (req, res) => {
    try {
      const { walletAddress } = z.object({
        walletAddress: z.string().min(1, "Wallet address is required"),
      }).parse(req.body);

      const eligibility = await faucetService.checkEligibility(walletAddress);
      res.json(eligibility);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to check eligibility" });
      }
    }
  });

  // Process claim
  app.post("/api/faucet/claim", async (req, res) => {
    try {
      const { walletAddress } = z.object({
        walletAddress: z.string().min(1, "Wallet address is required"),
      }).parse(req.body);

      const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
      const result = await faucetService.processClaim(walletAddress, ipAddress);
      
      if (result.success) {
        res.json({
          success: true,
          claimId: result.claimId,
          transactionHash: result.transactionHash,
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.error,
        });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to process claim" });
      }
    }
  });

  // Get stats
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getTotalStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Failed to get stats" });
    }
  });

  // Get chart data
  app.get("/api/stats/chart", async (req, res) => {
    try {
      const days = parseInt(req.query.days as string) || 7;
      const chartData = await storage.getStatsForPeriod(days);
      res.json(chartData);
    } catch (error) {
      res.status(500).json({ error: "Failed to get chart data" });
    }
  });

  // Get recent claims
  app.get("/api/claims/recent", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const recentClaims = await storage.getRecentClaims(limit);
      res.json(recentClaims);
    } catch (error) {
      res.status(500).json({ error: "Failed to get recent claims" });
    }
  });

  // Get leaderboard - top 1000 wallets by total claim amount
  app.get("/api/leaderboard", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 1000, 1000);
      const leaderboard = await storage.getLeaderboard(limit);
      res.json(leaderboard);
    } catch (error) {
      res.status(500).json({ error: "Failed to get leaderboard" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
