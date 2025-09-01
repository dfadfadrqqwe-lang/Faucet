import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { RecentClaim } from "@/types/faucet";
import { ExternalLink } from "lucide-react";

export function RecentActivity() {
  const { data: recentClaims, isLoading } = useQuery<RecentClaim[]>({
    queryKey: ['/api/claims/recent'],
    refetchInterval: 500, // Refresh every 0.5 seconds
  });

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium";
    
    switch (status) {
      case 'success':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'pending':
        return `${baseClasses} bg-yellow-100 text-yellow-800`;
      case 'failed':
        return `${baseClasses} bg-red-100 text-red-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  };

  const getStatusIndicator = (status: string) => {
    switch (status) {
      case 'success': return 'bg-green-500';
      case 'pending': return 'bg-yellow-500';
      case 'failed': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <Card className="bg-card shadow-sm">
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Recent Claims</h3>
            <p className="text-muted-foreground text-sm">Latest token distributions</p>
          </div>
          <Button variant="secondary" size="sm" data-testid="button-view-all">
            View All
          </Button>
        </div>
      </div>
      
      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-6">
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center space-x-4">
                  <div className="h-4 bg-muted rounded w-1/4"></div>
                  <div className="h-4 bg-muted rounded w-1/6"></div>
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
                  <th className="text-left p-4 text-sm font-medium text-muted-foreground">Wallet</th>
                  <th className="text-left p-4 text-sm font-medium text-muted-foreground">Amount</th>
                  <th className="text-left p-4 text-sm font-medium text-muted-foreground">Time</th>
                  <th className="text-left p-4 text-sm font-medium text-muted-foreground">Status</th>
                  <th className="text-left p-4 text-sm font-medium text-muted-foreground">Tx Hash</th>
                </tr>
              </thead>
              <tbody>
                {recentClaims && recentClaims.length > 0 ? (
                  recentClaims.map((claim) => (
                    <tr key={claim.id} className="border-b border-border hover:bg-muted/30" data-testid={`row-claim-${claim.id}`}>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm">
                            {claim.walletAddress.slice(0, 6)}...{claim.walletAddress.slice(-4)}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-xs"
                            onClick={() => window.open(`https://shannon-explorer.somnia.network/address/${claim.walletAddress}`, '_blank')}
                          >
                            <ExternalLink className="w-3 h-3" />
                          </Button>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="font-semibold">{claim.amount} STT</span>
                      </td>
                      <td className="p-4">
                        <span className="text-muted-foreground text-sm">
                          {formatTimeAgo(claim.createdAt)}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={getStatusBadge(claim.status)}>
                          <span className={`w-2 h-2 rounded-full inline-block mr-1 ${getStatusIndicator(claim.status)}`}></span>
                          {claim.status.charAt(0).toUpperCase() + claim.status.slice(1)}
                        </span>
                      </td>
                      <td className="p-4">
                        {claim.transactionHash ? (
                          <a 
                            href={`https://shannon-explorer.somnia.network/tx/${claim.transactionHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-xs text-primary hover:underline flex items-center"
                            data-testid={`link-tx-${claim.id}`}
                          >
                            {claim.transactionHash.slice(0, 8)}...{claim.transactionHash.slice(-6)}
                            <ExternalLink className="w-3 h-3 ml-1" />
                          </a>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-muted-foreground">
                      No claims yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
