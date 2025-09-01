import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useWallet } from "@/hooks/use-wallet";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Coins, Clock, CheckCircle, AlertTriangle, Loader2 } from "lucide-react";
import { ClaimResult } from "@/types/faucet";

export function ClaimSection() {
  const { walletStatus, checkEligibility } = useWallet();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [lastClaimResult, setLastClaimResult] = useState<ClaimResult | null>(null);

  const claimMutation = useMutation({
    mutationFn: async () => {
      if (!walletStatus.address) {
        throw new Error("Wallet not connected");
      }
      
      const response = await apiRequest('POST', '/api/faucet/claim', {
        walletAddress: walletStatus.address,
      });
      return response.json();
    },
    onSuccess: (data: ClaimResult) => {
      setLastClaimResult(data);
      if (data.success) {
        toast({
          title: "Tokens Claimed Successfully!",
          description: `Transaction hash: ${data.transactionHash?.slice(0, 10)}...`,
        });
        
        // Refresh eligibility and stats
        if (walletStatus.address) {
          checkEligibility(walletStatus.address);
        }
        queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
        queryClient.invalidateQueries({ queryKey: ['/api/claims/recent'] });
      } else {
        toast({
          title: "Claim Failed",
          description: data.error,
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Claim Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const formatNextClaimTime = (nextClaimTime?: Date) => {
    if (!nextClaimTime) return "Ready Now";
    
    const now = new Date();
    const diff = nextClaimTime.getTime() - now.getTime();
    
    if (diff <= 0) return "Ready Now";
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  const getEligibilityStatus = () => {
    if (!walletStatus.connected) {
      return { icon: Clock, color: "text-muted-foreground", text: "Connect Wallet", indicator: "bg-gray-400" };
    }
    
    if (walletStatus.isEligible) {
      return { icon: CheckCircle, color: "text-green-600", text: "Eligible", indicator: "bg-green-500" };
    }
    
    return { icon: AlertTriangle, color: "text-red-600", text: "Not Eligible", indicator: "bg-red-500" };
  };

  const eligibilityStatus = getEligibilityStatus();
  const StatusIcon = eligibilityStatus.icon;

  return (
    <Card className="bg-card shadow-sm">
      <CardContent className="p-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-4">Claim Test Tokens</h2>
          <p className="text-muted-foreground text-lg">
            Get Somnia testnet tokens for development and testing. 
            Regular users (98-999 tx): 0.5 STT, balance ≤6 STT. VIP users (1000+ tx): 2 STT, balance ≤100 STT. 24-hour cooldown applies.
          </p>
        </div>

        {/* Wallet Status Section */}
        <div className="bg-muted rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">Wallet Status</h3>
            <div className={`w-2 h-2 rounded-full ${eligibilityStatus.indicator}`}></div>
          </div>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Connected Wallet:</span>
              <span className="font-mono text-sm bg-card px-3 py-1 rounded" data-testid="text-wallet-address">
                {walletStatus.address ? 
                  `${walletStatus.address.slice(0, 6)}...${walletStatus.address.slice(-4)}` : 
                  'Not connected'
                }
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Transaction Count:</span>
              <span className="font-semibold" data-testid="text-transaction-count">
                {walletStatus.transactionCount ?? 'N/A'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Wallet Balance:</span>
              <span className="font-semibold" data-testid="text-wallet-balance">
                {walletStatus.walletBalance ? `${parseFloat(walletStatus.walletBalance).toFixed(2)} STT` : 'N/A'}
              </span>
            </div>
            {walletStatus.connected && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">User Tier:</span>
                <span className={`font-semibold ${walletStatus.isVip ? 'text-purple-600' : 'text-blue-600'}`} data-testid="text-user-tier">
                  {walletStatus.isVip ? '🌟 VIP User' : '👤 Regular User'}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Eligibility:</span>
              <div className="flex items-center">
                <StatusIcon className={`w-4 h-4 mr-2 ${eligibilityStatus.color}`} />
                <span className={`font-medium ${eligibilityStatus.color}`} data-testid="text-eligibility-status">
                  {eligibilityStatus.text}
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Next Claim Available:</span>
              <span className="font-medium" data-testid="text-next-claim-time">
                {formatNextClaimTime(walletStatus.nextClaimTime)}
              </span>
            </div>
          </div>
        </div>

        {/* Claim Button */}
        <div className="text-center">
          <Button
            onClick={() => claimMutation.mutate()}
            disabled={!walletStatus.connected || !walletStatus.isEligible || claimMutation.isPending}
            className="bg-primary text-primary-foreground px-8 py-4 text-lg font-semibold hover:bg-primary/90 disabled:opacity-50 w-full sm:w-auto"
            data-testid="button-claim-tokens"
          >
            {claimMutation.isPending ? (
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            ) : (
              <Coins className="w-5 h-5 mr-2" />
            )}
            Claim Test Tokens
          </Button>
          <p className="text-sm text-muted-foreground mt-3">
            You will receive {walletStatus.claimAmount || '0.5'} STT from: 
            <span className="font-mono text-xs bg-muted px-2 py-1 rounded ml-1">
              0x9dda8bf548669e939359acce2b61df18dfbb0f88
            </span>
          </p>
        </div>

        {/* Status Messages */}
        {lastClaimResult && (
          <div className="mt-6">
            {lastClaimResult.success ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4" data-testid="message-success">
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span className="text-green-700 font-medium">Tokens claimed successfully! Transaction hash: </span>
                  <span className="font-mono text-xs bg-green-100 px-2 py-1 rounded ml-2">
                    {lastClaimResult.transactionHash?.slice(0, 10)}...
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4" data-testid="message-error">
                <div className="flex items-center">
                  <AlertTriangle className="w-5 h-5 text-red-500 mr-2" />
                  <span className="text-red-700 font-medium">{lastClaimResult.error}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Enhanced Eligibility Feedback */}
        {walletStatus.connected && walletStatus.eligibilityReason && (
          <div className="mt-6">
            <div className={`rounded-lg p-4 border ${
              walletStatus.isEligible 
                ? 'bg-green-50 border-green-200' 
                : 'bg-orange-50 border-orange-200'
            }`}>
              <div className="flex items-start">
                <div className={`w-5 h-5 mt-0.5 mr-3 ${
                  walletStatus.isEligible ? 'text-green-500' : 'text-orange-500'
                }`}>
                  {walletStatus.isEligible ? '✅' : '⚠️'}
                </div>
                <div className="flex-1">
                  <div className={`font-medium ${
                    walletStatus.isEligible ? 'text-green-800' : 'text-orange-800'
                  }`}>
                    {walletStatus.eligibilityReason}
                  </div>
                  {walletStatus.detailedReason && (
                    <div className={`text-sm mt-1 ${
                      walletStatus.isEligible ? 'text-green-700' : 'text-orange-700'
                    }`}>
                      {walletStatus.detailedReason}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
