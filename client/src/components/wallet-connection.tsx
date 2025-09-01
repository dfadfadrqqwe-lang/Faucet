import { Button } from "@/components/ui/button";
import { useWallet } from "@/hooks/use-wallet";
import { Wallet, Loader2 } from "lucide-react";

export function WalletConnection() {
  const { walletStatus, connectWallet, isConnecting } = useWallet();

  if (walletStatus.connected) {
    return (
      <div className="flex items-center space-x-2 text-sm">
        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
        <span className="hidden md:inline text-muted-foreground">
          {walletStatus.address?.slice(0, 6)}...{walletStatus.address?.slice(-4)}
        </span>
      </div>
    );
  }

  return (
    <Button 
      onClick={connectWallet}
      disabled={isConnecting}
      className="bg-primary text-primary-foreground hover:bg-primary/90"
      data-testid="button-connect-wallet"
    >
      {isConnecting ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
      ) : (
        <Wallet className="w-4 h-4 mr-2" />
      )}
      Connect Wallet
    </Button>
  );
}
