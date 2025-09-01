import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Users, Calendar, Coins, Clock, CheckCircle, Trophy } from "lucide-react";
import { Stats, FaucetStatus } from "@/types/faucet";
import { Link } from "wouter";

export function StatsDashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ['/api/stats'],
    refetchInterval: 500, // Refresh every 0.5 seconds
  });

  const { data: faucetStatus, isLoading: statusLoading } = useQuery<FaucetStatus>({
    queryKey: ['/api/faucet/status'],
    refetchInterval: 500, // Refresh every 0.5 seconds
  });

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'active': return 'text-green-600';
      case 'low_balance': return 'text-yellow-600';
      case 'error': return 'text-red-600';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusIndicator = (status?: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'low_balance': return 'bg-yellow-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  if (statsLoading || statusLoading) {
    return (
      <div className="space-y-6">
        <Card className="bg-card shadow-sm">
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-muted rounded w-1/3"></div>
              <div className="space-y-2">
                <div className="h-3 bg-muted rounded"></div>
                <div className="h-3 bg-muted rounded w-5/6"></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Faucet Status Card */}
      <Card className="bg-card shadow-sm">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Faucet Status</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Coins className="w-4 h-4 text-muted-foreground mr-2" />
                <span className="text-muted-foreground">Balance</span>
              </div>
              <span className="font-bold text-lg" data-testid="text-faucet-balance">
                {faucetStatus?.balance ? `${parseFloat(faucetStatus.balance).toFixed(1)} SOM` : 'Loading...'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Clock className="w-4 h-4 text-muted-foreground mr-2" />
                <span className="text-muted-foreground">Status</span>
              </div>
              <span className={`font-medium ${getStatusColor(faucetStatus?.status)}`}>
                <span className={`w-2 h-2 rounded-full inline-block mr-2 ${getStatusIndicator(faucetStatus?.status)}`}></span>
                {faucetStatus?.status === 'active' ? 'Active' : 
                 faucetStatus?.status === 'low_balance' ? 'Low Balance' : 
                 faucetStatus?.status === 'error' ? 'Error' : 'Unknown'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <span className="w-4 h-4 text-muted-foreground mr-2">💧</span>
                <span className="text-muted-foreground">Per Claim</span>
              </div>
              <span className="font-semibold">
                {faucetStatus?.claimAmount || '0.5'} STT
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Requirements Card */}
      <Card className="bg-card shadow-sm">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Requirements</h3>
          <div className="space-y-3">
            <div className="flex items-start">
              <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5" />
              <div>
                <div className="font-medium text-foreground">98+ Transactions</div>
                <div className="text-sm text-muted-foreground">Minimum activity required for any claims</div>
              </div>
            </div>
            <div className="flex items-start">
              <span className="w-5 h-5 text-blue-500 mr-3 mt-0.5">👤</span>
              <div>
                <div className="font-medium text-foreground">Regular Users (98-999 tx)</div>
                <div className="text-sm text-muted-foreground">0.5 STT per claim, balance ≤6 STT</div>
              </div>
            </div>
            <div className="flex items-start">
              <span className="w-5 h-5 text-purple-500 mr-3 mt-0.5">⭐</span>
              <div>
                <div className="font-medium text-foreground">VIP Users (1000+ tx)</div>
                <div className="text-sm text-muted-foreground">2 STT per claim, balance ≤100 STT</div>
              </div>
            </div>
            <div className="flex items-start">
              <Clock className="w-5 h-5 text-blue-500 mr-3 mt-0.5" />
              <div>
                <div className="font-medium text-foreground">24 Hour Cooldown</div>
                <div className="text-sm text-muted-foreground">One claim per wallet per day</div>
              </div>
            </div>
            <div className="flex items-start">
              <span className="w-5 h-5 text-purple-500 mr-3 mt-0.5">🛡️</span>
              <div>
                <div className="font-medium text-foreground">Anti-Spam Protection</div>
                <div className="text-sm text-muted-foreground">IP and wallet tracking enabled</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Leaderboard Card */}
      <Card className="bg-card shadow-sm">
        <CardContent className="p-6">
          <div className="text-center">
            <Trophy className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Top Claimers</h3>
            <p className="text-muted-foreground text-sm mb-4">
              See who's leading the testnet token race
            </p>
            <Link href="/leaderboard">
              <Button className="w-full" data-testid="button-view-leaderboard">
                <Trophy className="w-4 h-4 mr-2" />
                View Leaderboard
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
