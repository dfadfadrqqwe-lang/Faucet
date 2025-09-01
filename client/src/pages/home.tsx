import { WalletConnection } from "@/components/wallet-connection";
import { ClaimSection } from "@/components/claim-section";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { BarChart3 } from "lucide-react";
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
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
                <span className="text-white text-lg">💧</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Somnia Testnet Faucet</h1>
                <p className="text-sm text-muted-foreground">Get test tokens for development</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="hidden md:flex items-center space-x-2 text-sm text-muted-foreground">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                <span>Network: Somnia Testnet</span>
              </div>
              <Link href="/stats" className="text-muted-foreground hover:text-foreground transition-colors flex items-center space-x-2">
                <BarChart3 className="w-4 h-4" />
                <span>Stats</span>
              </Link>
              <WalletConnection />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Main Claim Section */}
        <div className="max-w-3xl mx-auto mb-20">
          <ClaimSection />
        </div>

        {/* Simple Stats */}
        <div className="text-center">
          <div className="inline-flex items-center space-x-8 bg-card/60 backdrop-blur-sm border border-border/50 rounded-2xl px-8 py-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-foreground">{isLoading ? '...' : formatNumber(stats?.totalClaims || 0)}</div>
              <div className="text-sm text-muted-foreground">Total Claims</div>
            </div>
            <div className="w-px h-8 bg-border"></div>
            <div className="text-center">
              <div className="text-2xl font-bold text-foreground">{isLoading ? '...' : formatNumber(stats?.uniqueWallets || 0)}</div>
              <div className="text-sm text-muted-foreground">Wallets Served</div>
            </div>
          </div>
        </div>
      </main>

    </div>
  );
}
