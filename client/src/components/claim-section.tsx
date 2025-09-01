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
    <Card className="bg-card shadow-lg border-0">
      <CardContent className="p-12">
        <div className="text-center mb-16">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Coins className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-5xl font-bold text-foreground mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Claim Test Tokens</h2>
          <p className="text-xl text-muted-foreground max-w-md mx-auto">
            Get test tokens for development and testing on Somnia blockchain
          </p>
        </div>


        {/* Wallet Status */}
        {walletStatus.connected && (
          <div className="text-center mb-12">
            <div className="inline-flex items-center space-x-3 bg-muted/50 backdrop-blur-sm rounded-2xl px-8 py-4 border border-border/50">
              <StatusIcon className={`w-6 h-6 ${eligibilityStatus.color}`} />
              <span className={`font-semibold ${eligibilityStatus.color} text-lg`} data-testid="text-eligibility-status">
                {eligibilityStatus.text}
              </span>
            </div>
          </div>
        )}

        {/* Claim Button */}
        <div className="text-center">
          <Button
            onClick={() => claimMutation.mutate()}
            disabled={!walletStatus.connected || !walletStatus.isEligible || claimMutation.isPending || (walletStatus.nextClaimTime && new Date() < walletStatus.nextClaimTime)}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-16 py-8 text-2xl font-bold rounded-2xl shadow-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:transform-none min-w-[280px]"
            data-testid="button-claim-tokens"
          >
            {claimMutation.isPending ? (
              <Loader2 className="w-8 h-8 mr-4 animate-spin" />
            ) : (
              <Coins className="w-8 h-8 mr-4" />
            )}
            {walletStatus.isVip ? 'Claim 1 STT' : 'Claim 0.5 STT'}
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
