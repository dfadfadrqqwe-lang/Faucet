import { ethers } from 'ethers';

export class WalletService {
  private provider: ethers.BrowserProvider | null = null;

  async connectWallet(): Promise<string> {
    if (typeof window.ethereum === 'undefined') {
      throw new Error('MetaMask is not installed. Please install MetaMask to continue.');
    }

    try {
      // Request account access
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      
      this.provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await this.provider.getSigner();
      const address = await signer.getAddress();
      
      return address;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to connect wallet: ${error.message}`);
      }
      throw new Error('Failed to connect wallet');
    }
  }

  async getConnectedAddress(): Promise<string | null> {
    if (typeof window.ethereum === 'undefined') {
      return null;
    }

    try {
      this.provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await this.provider.listAccounts();
      return accounts.length > 0 ? accounts[0].address : null;
    } catch (error) {
      return null;
    }
  }

  async switchToSomniaNetwork(): Promise<void> {
    if (typeof window.ethereum === 'undefined') {
      throw new Error('MetaMask is not installed');
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x29a' }], // Somnia testnet chain ID
      });
    } catch (switchError: any) {
      // This error code indicates that the chain has not been added to MetaMask
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: '0x29a',
              chainName: 'Somnia Testnet',
              rpcUrls: ['https://dream-rpc.somnia.network'],
              nativeCurrency: {
                name: 'SOM',
                symbol: 'SOM',
                decimals: 18,
              },
              blockExplorerUrls: ['https://explorer.somnia.network'],
            }],
          });
        } catch (addError) {
          throw new Error('Failed to add Somnia network to MetaMask');
        }
      } else {
        throw new Error('Failed to switch to Somnia network');
      }
    }
  }

  onAccountsChanged(callback: (accounts: string[]) => void): void {
    if (typeof window.ethereum !== 'undefined') {
      window.ethereum.on('accountsChanged', callback);
    }
  }

  onChainChanged(callback: (chainId: string) => void): void {
    if (typeof window.ethereum !== 'undefined') {
      window.ethereum.on('chainChanged', callback);
    }
  }

  removeListeners(): void {
    if (typeof window.ethereum !== 'undefined') {
      window.ethereum.removeAllListeners('accountsChanged');
      window.ethereum.removeAllListeners('chainChanged');
    }
  }
}

export const walletService = new WalletService();

// Extend Window interface for TypeScript
declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: any[] }) => Promise<any>;
      on: (event: string, callback: (...args: any[]) => void) => void;
      removeAllListeners: (event: string) => void;
    };
  }
}
