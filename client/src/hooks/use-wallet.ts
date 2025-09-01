import { useState, useEffect } from 'react';
import { walletService } from '@/lib/web3';
import { WalletStatus } from '@/types/faucet';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export function useWallet() {
  const [walletStatus, setWalletStatus] = useState<WalletStatus>({
    connected: false,
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Check eligibility query
  const { data: eligibilityData, refetch: refetchEligibility } = useQuery({
    queryKey: ['/api/faucet/check-eligibility'],
    enabled: false,
  });

  // Connect wallet mutation
  const connectMutation = useMutation({
    mutationFn: async () => {
      const address = await walletService.connectWallet();
      await walletService.switchToSomniaNetwork();
      return address;
    },
    onSuccess: async (address) => {
      setWalletStatus(prev => ({ ...prev, connected: true, address }));
      toast({
        title: "Wallet Connected",
        description: `Connected to ${address.slice(0, 6)}...${address.slice(-4)}`,
      });
      
      // Check eligibility
      await checkEligibility(address);
    },
    onError: (error) => {
      toast({
        title: "Connection Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Check eligibility mutation
  const eligibilityMutation = useMutation({
    mutationFn: async (walletAddress: string) => {
      const response = await apiRequest('POST', '/api/faucet/check-eligibility', { walletAddress });
      return response.json();
    },
    onSuccess: (data) => {
      setWalletStatus(prev => ({
        ...prev,
        transactionCount: data.transactionCount,
        walletBalance: data.walletBalance,
        isEligible: data.isEligible,
        nextClaimTime: data.nextClaimTime ? new Date(data.nextClaimTime) : undefined,
        eligibilityReason: data.reason,
        detailedReason: data.detailedReason,
        isVip: data.isVip,
        claimAmount: data.claimAmount,
      }));
    },
    onError: (error) => {
      toast({
        title: "Eligibility Check Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const checkEligibility = async (address: string) => {
    eligibilityMutation.mutate(address);
  };

  // Auto-connect on page load
  useEffect(() => {
    const autoConnect = async () => {
      try {
        const address = await walletService.getConnectedAddress();
        if (address) {
          setWalletStatus(prev => ({ ...prev, connected: true, address }));
          await checkEligibility(address);
          
          // Set up periodic eligibility checks every 30 seconds to ensure database sync
          const intervalId = setInterval(() => {
            checkEligibility(address);
          }, 30000);
          
          // Cleanup interval when component unmounts or wallet changes
          return () => clearInterval(intervalId);
        }
      } catch (error) {
        // Silently fail auto-connect
      }
    };

    autoConnect();

    // Listen for account changes
    walletService.onAccountsChanged((accounts) => {
      if (accounts.length === 0) {
        setWalletStatus({ connected: false });
      } else {
        setWalletStatus(prev => ({ ...prev, address: accounts[0] }));
        checkEligibility(accounts[0]);
      }
    });

    walletService.onChainChanged(() => {
      // Refresh page on chain change to reset state
      window.location.reload();
    });

    return () => {
      walletService.removeListeners();
    };
  }, []);

  return {
    walletStatus,
    connectWallet: () => connectMutation.mutate(),
    checkEligibility,
    isConnecting: connectMutation.isPending,
    isCheckingEligibility: eligibilityMutation.isPending,
  };
}
