import { WalletConnection } from "@/components/wallet-connection";
import { ClaimSection } from "@/components/claim-section";
import { ClaimsChart } from "@/components/claims-chart";
import { RecentActivity } from "@/components/recent-activity";
import { StatsDashboard } from "@/components/stats-dashboard";
import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Users, Calendar, Coins } from "lucide-react";
import { Stats } from "@/types/faucet";

export default function Home() {
  const { data: stats, isLoading } = useQuery<Stats>({
    queryKey: ['/api/stats'],
    refetchInterval: 500, // Refresh every 0.5 seconds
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

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-primary-foreground text-sm">💧</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Somnia Testnet Faucet</h1>
                <p className="text-sm text-muted-foreground">Get test tokens for development</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="hidden md:flex items-center space-x-2 text-sm text-muted-foreground">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                <span>Network: Somnia Testnet</span>
              </div>
              <WalletConnection />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="grid lg:grid-cols-3 gap-8 mb-12">
          <div className="lg:col-span-2">
            <ClaimSection />
          </div>
          <div>
            <StatsDashboard />
          </div>
        </div>

        {/* Stats Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Faucet Analytics</h2>
              <p className="text-muted-foreground">Real-time statistics and usage trends</p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="bg-card shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-muted-foreground text-sm font-medium">Total Claims</p>
                    <p className="text-3xl font-bold text-foreground" data-testid="text-total-claims">
                      {isLoading ? '...' : formatNumber(stats?.totalClaims || 0)}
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
                      {isLoading ? '...' : formatNumber(stats?.uniqueWallets || 0)}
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
                      {isLoading ? '...' : (stats?.todayClaims || 0)}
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
                      {isLoading ? '...' : `${formatTokens(stats?.tokensDistributed || '0')}`}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Coins className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Claims Chart */}
          <ClaimsChart />
        </div>

        {/* Recent Activity */}
        <RecentActivity />
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-6 h-6 bg-primary rounded flex items-center justify-center">
                  <span className="text-primary-foreground text-xs">💧</span>
                </div>
                <span className="font-semibold text-foreground">Somnia Testnet Faucet</span>
              </div>
              <p className="text-muted-foreground text-sm">
                Secure and reliable test token distribution for the Somnia blockchain ecosystem.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground">Documentation</a></li>
                <li><a href="#" className="hover:text-foreground">API Reference</a></li>
                <li><a href="#" className="hover:text-foreground">Support</a></li>
                <li><a href="#" className="hover:text-foreground">Status Page</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">Security</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div>Faucet Wallet:</div>
                <div className="font-mono text-xs bg-muted px-2 py-1 rounded break-all">
                  0x9dda8bf548669e939359acce2b61df18dfbb0f88
                </div>
              </div>
            </div>
          </div>
          <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
            <p>© 2024 Somnia Testnet Faucet. Built for developers, by developers.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
