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
              <Link href="/stats" className="text-muted-foreground hover:text-foreground transition-colors flex items-center space-x-2">
                <BarChart3 className="w-4 h-4" />
                <span>Stats</span>
              </Link>
              <WalletConnection />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Claim Section */}
        <div className="max-w-2xl mx-auto mb-16">
          <ClaimSection />
        </div>

        {/* Simple Stats */}
        <div className="text-center text-muted-foreground">
          <p className="text-sm">
            {isLoading ? 'Loading...' : `${formatNumber(stats?.totalClaims || 0)} total claims · ${formatNumber(stats?.uniqueWallets || 0)} wallets served`}
          </p>
        </div>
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
