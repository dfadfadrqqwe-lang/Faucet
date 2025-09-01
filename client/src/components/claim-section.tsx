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
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-foreground mb-6">Claim Test Tokens</h2>
          <div className="text-lg text-muted-foreground space-y-2">
            <p><span className="font-semibold">Regular-</span> 98&lt;299tx</p>
            <p><span className="font-semibold">VIP users</span> 300+</p>
          </div>
        </div>


        {/* Wallet Status */}
        {walletStatus.connected && (
          <div className="text-center mb-8">
            <div className="inline-flex items-center space-x-3 bg-muted rounded-full px-6 py-3">
              <StatusIcon className={`w-5 h-5 ${eligibilityStatus.color}`} />
              <span className={`font-medium ${eligibilityStatus.color}`} data-testid="text-eligibility-status">
                {walletStatus.isVip ? 'VIP User' : 'Regular User'} - {eligibilityStatus.text}
              </span>
            </div>
          </div>
        )}

        {/* Claim Button */}
        <div className="text-center">
          <Button
            onClick={() => claimMutation.mutate()}
            disabled={!walletStatus.connected || !walletStatus.isEligible || claimMutation.isPending || (walletStatus.nextClaimTime && new Date() < walletStatus.nextClaimTime)}
            className="bg-primary text-primary-foreground px-12 py-6 text-xl font-semibold hover:bg-primary/90 disabled:opacity-50 min-w-[200px]"
            data-testid="button-claim-tokens"
          >
            {claimMutation.isPending ? (
              <Loader2 className="w-6 h-6 mr-3 animate-spin" />
            ) : (
              <Coins className="w-6 h-6 mr-3" />
            )}
            Claim Tokens
          </Button>
        </div>

        {/* Status Messages */}
        {lastClaimResult && (
          <div className="mt-8">
            {lastClaimResult.success ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center" data-testid="message-success">
                <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-3" />
                <div className="text-green-700 font-medium mb-2">Tokens claimed successfully!</div>
                <div className="font-mono text-sm bg-green-100 px-4 py-2 rounded inline-block">
                  {lastClaimResult.transactionHash}
                </div>
              </div>
            ) : (
              <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center" data-testid="message-error">
                <AlertTriangle className="w-8 h-8 text-red-500 mx-auto mb-3" />
                <div className="text-red-700 font-medium">
                  {lastClaimResult.error}
                  {lastClaimResult.error?.includes('Cooldown') && (
                    <div className="text-sm mt-2 opacity-75">
                      24-hour cooldown period applies to prevent abuse
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Simplified Eligibility Feedback */}
        {walletStatus.connected && !walletStatus.isEligible && walletStatus.eligibilityReason && (
          <div className="mt-8">
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-6 text-center">
              <AlertTriangle className="w-8 h-8 text-orange-500 mx-auto mb-3" />
              <div className="text-orange-800 font-medium">
                {walletStatus.eligibilityReason}
                {walletStatus.eligibilityReason?.includes('Cooldown') && (
                  <div className="text-sm mt-2 opacity-75">
                    24-hour cooldown period applies to prevent abuse
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
