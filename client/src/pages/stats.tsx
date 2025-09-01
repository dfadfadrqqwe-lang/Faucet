import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Users, Calendar, Coins, Trophy, ArrowLeft, Activity, BarChart3 } from "lucide-react";
import { Link } from "wouter";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from "recharts";
import { Stats } from "@/types/faucet";

interface LeaderboardEntry {
  walletAddress: string;
  totalClaims: number;
  totalAmount: string;
  lastClaimAt: Date | null;
}

export default function StatsPage() {
  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ['/api/stats'],
    refetchInterval: 5000,
  });

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<LeaderboardEntry[]>({
    queryKey: ['/api/leaderboard'],
    refetchInterval: 10000,
  });

  const { data: chartData, isLoading: chartLoading } = useQuery({
    queryKey: ['/api/stats/chart'],
    refetchInterval: 30000,
  });

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const formatTokens = (tokens: string) => {
    const num = parseFloat(tokens);
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toFixed(1);
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatDate = (date: Date | null) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="flex items-center space-x-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Claim</span>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-foreground">Faucet Statistics</h1>
            </div>
          </div>
        </div>
      </header>
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Card className="bg-card shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm font-medium">Total Claims</p>
                  <p className="text-3xl font-bold text-foreground" data-testid="text-total-claims">
                    {statsLoading ? '...' : formatNumber(stats?.totalClaims || 0)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm font-medium">Unique Wallets</p>
                  <p className="text-3xl font-bold text-foreground" data-testid="text-unique-wallets">
                    {statsLoading ? '...' : formatNumber(stats?.uniqueWallets || 0)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm font-medium">Today's Claims</p>
                  <p className="text-3xl font-bold text-foreground" data-testid="text-daily-claims">
                    {statsLoading ? '...' : (stats?.todayClaims || 0)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm font-medium">Tokens Distributed</p>
                  <p className="text-3xl font-bold text-foreground" data-testid="text-tokens-distributed">
                    {statsLoading ? '...' : `${formatTokens(stats?.tokensDistributed || '0')} STT`}
                  </p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Coins className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card className="bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-lg">
                <Activity className="w-5 h-5 mr-2 text-blue-600" />
                Daily Claims
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[200px]">
                {chartLoading ? (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    Loading chart...
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={Array.isArray(chartData) ? chartData : []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="date" 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                      />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '6px'
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="totalClaims" 
                        stroke="hsl(var(--primary))" 
                        fill="hsl(var(--primary))" 
                        fillOpacity={0.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-lg">
                <BarChart3 className="w-5 h-5 mr-2 text-green-600" />
                Tokens Distributed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[200px]">
                {chartLoading ? (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    Loading chart...
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={Array.isArray(chartData) ? chartData : []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="date" 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                      />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '6px'
                        }}
                      />
                      <Bar 
                        dataKey="tokensDistributed" 
                        fill="hsl(var(--primary))" 
                        opacity={0.8}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Leaderboard */}
        <Card className="bg-card shadow-sm">
          <CardContent className="p-0">
            <div className="p-6 border-b border-border">
              <div className="flex items-center">
                <Trophy className="w-6 h-6 text-yellow-600 mr-3" />
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Top Claimers</h2>
                  <p className="text-muted-foreground">Most active faucet users</p>
                </div>
              </div>
            </div>
            
            <div className="max-h-[600px] overflow-y-auto">
              {leaderboardLoading ? (
                <div className="p-8 text-center text-muted-foreground">Loading leaderboard...</div>
              ) : !leaderboard || leaderboard.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">No data available</div>
              ) : (
                <div className="divide-y divide-border">
                  {leaderboard.map((entry, index) => (
                    <div key={entry.walletAddress} className="p-4 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                            <span className="text-sm font-semibold text-primary">
                              {index + 1}
                            </span>
                          </div>
                          <div>
                            <div className="font-mono text-sm text-foreground">
                              {formatAddress(entry.walletAddress)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Last claim: {formatDate(entry.lastClaimAt)}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-semibold text-foreground">
                            {formatTokens(entry.totalAmount)} STT
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {entry.totalClaims} claims
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}