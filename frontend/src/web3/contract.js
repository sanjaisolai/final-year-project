import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI, NETWORK } from './config';

/** Returns a MetaMask-backed signer (triggers connect prompt if needed). */
export async function getSigner() {
  if (!window.ethereum) throw new Error('MetaMask is not installed.');
  const provider = new ethers.BrowserProvider(window.ethereum);
  return provider.getSigner();
}

/**
 * Returns an ethers.js Contract instance connected to the IP Registry contract.
 * Throws if MetaMask is unavailable or the contract constants are not configured.
 */
export async function getContract() {
  const signer = await getSigner();
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
}

/** Requests wallet accounts and returns the first address. */
export async function connectWallet() {
  if (!window.ethereum) throw new Error('MetaMask is not installed.');
  const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
  return accounts[0];
}

/** Switches MetaMask to the configured network if not already on it. */
export async function ensureNetwork() {
  if (!window.ethereum) return;
  const targetChainIdHex = '0x' + NETWORK.chainId.toString(16);
  const currentChainId   = await window.ethereum.request({ method: 'eth_chainId' });
  if (currentChainId !== targetChainIdHex) {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: targetChainIdHex }],
    });
  }
}
