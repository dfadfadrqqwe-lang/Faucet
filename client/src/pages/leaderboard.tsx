import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Trophy, Medal, Award } from "lucide-react";

interface LeaderboardEntry {
  walletAddress: string;
  totalClaims: number;
  totalAmount: string;
  lastClaimAt: Date | null;
}

export function Leaderboard() {
  const { data: leaderboard, isLoading } = useQuery<LeaderboardEntry[]>({
    queryKey: ['/api/leaderboard'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const formatTimeAgo = (date: Date | null) => {
    if (!date) return 'Never';
    
    const now = new Date();
    const dateObj = new Date(date);
    const diffMs = now.getTime() - dateObj.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Trophy className="w-5 h-5 text-yellow-500" />;
      case 2: return <Medal className="w-5 h-5 text-gray-400" />;
      case 3: return <Award className="w-5 h-5 text-amber-600" />;
      default: return <span className="w-5 h-5 flex items-center justify-center text-sm font-semibold text-muted-foreground">#{rank}</span>;
    }
  };

  const getRankBadge = (rank: number) => {
    if (rank <= 10) return "default";
    if (rank <= 100) return "secondary";
    return "outline";
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">🏆 Leaderboard</h1>
          <p className="text-muted-foreground text-lg">
            Top 1000 wallets by total STT tokens claimed from the Somnia Testnet Faucet
          </p>
        </div>

        <Card className="bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-yellow-500" />
              Top Claimers
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6">
                <div className="animate-pulse space-y-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex items-center space-x-4">
                      <div className="h-10 w-10 bg-muted rounded-full"></div>
                      <div className="h-4 bg-muted rounded w-1/4"></div>
                      <div className="h-4 bg-muted rounded w-1/6"></div>
                      <div className="h-4 bg-muted rounded w-1/6"></div>
                      <div className="h-4 bg-muted rounded w-1/4"></div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Rank</th>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Wallet Address</th>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Total Claims</th>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Total STT</th>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Last Claim</th>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Explorer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard && leaderboard.length > 0 ? (
                      leaderboard.map((entry, index) => {
                        const rank = index + 1;
                        return (
                          <tr 
                            key={entry.walletAddress} 
                            className={`border-b border-border hover:bg-muted/30 ${
                              rank <= 3 ? 'bg-muted/20' : ''
                            }`}
                            data-testid={`row-leaderboard-${rank}`}
                          >
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                {getRankIcon(rank)}
                                <Badge variant={getRankBadge(rank)} className="text-xs">
                                  #{rank}
                                </Badge>
                              </div>
                            </td>
                            <td className="p-4">
                              <span className="font-mono text-sm">
                                {entry.walletAddress.slice(0, 8)}...{entry.walletAddress.slice(-6)}
                              </span>
                            </td>
                            <td className="p-4">
                              <span className="font-semibold">{entry.totalClaims}</span>
                            </td>
                            <td className="p-4">
                              <span className="font-semibold text-primary">
                                {parseFloat(entry.totalAmount).toFixed(2)} STT
                              </span>
                            </td>
                            <td className="p-4">
                              <span className="text-muted-foreground text-sm">
                                {formatTimeAgo(entry.lastClaimAt)}
                              </span>
                            </td>
                            <td className="p-4">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-3 text-xs"
                                onClick={() => window.open(`https://shannon-explorer.somnia.network/address/${entry.walletAddress}`, '_blank')}
                                data-testid={`button-explorer-${rank}`}
                              >
                                <ExternalLink className="w-3 h-3 mr-1" />
                                View
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-muted-foreground">
                          No claims yet - be the first!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-8 text-center">
          <p className="text-muted-foreground text-sm">
            Rankings are updated in real-time based on total STT tokens claimed.
            <br />
            Only successful claims are counted. Maximum 1000 entries shown.
          </p>
        </div>
      </div>
    </div>
  );
}