import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { 
  Activity, 
  Terminal, 
  History, 
  Shield, 
  Cpu, 
  Send, 
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  Wallet,
  Settings,
  Layers,
  ChevronRight,
  Database,
  Coins,
  CircleDollarSign,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  XCircle,
  Plus,
  Key,
  Copy,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- Constants & ABIs ---
const CONTRACT1_ADDRESS = "0xF03441E04F1f602e8Eb3ab80735a79880CA05AE6"; // Example address
const CONTRACT2_ADDRESS = "0x742d35Cc6634C0532925a3b844Bc454e4438f44e"; // Example address

const CONTRACT1_ABI = [
  "function value() public view returns (uint256)",
  "function setValue(uint256 _value) public"
];

const CONTRACT2_ABI = [
  "function name() public view returns (string)",
  "function setName(string memory _name) public"
];

// --- Types ---
interface Transaction {
  id: string;
  hash: string;
  method: string;
  sender: string;
  recipient: string;
  value: string;
  status: 'pending' | 'confirmed' | 'failed';
  timestamp: number;
}

interface CustomContract {
  id: string;
  name: string;
  address: string;
  abi: any[];
}

interface ContractState {
  value: string;
  name: string;
  loading: boolean;
  error: string | null;
  verification: {
    contract1: 'unverified' | 'verifying' | 'verified' | 'failed';
    contract2: 'unverified' | 'verifying' | 'verified' | 'failed';
  };
  verificationStep: {
    contract1: number;
    contract2: number;
  };
  verificationMessages: {
    contract1: string;
    contract2: string;
  };
  transactions: Transaction[];
  customContracts: CustomContract[];
}

interface Token {
  id: string;
  symbol: string;
  name: string;
  balance: string;
  color: string;
  apr: number;
}

const MOCK_TOKENS: Token[] = [
  { id: '1', symbol: 'OP', name: 'Optimism', balance: '1,250.00', color: 'bg-[#ff0420]', apr: 12.5 },
  { id: '2', symbol: 'ETH', name: 'Ethereum', balance: '4.52', color: 'bg-blue-500', apr: 4.2 },
  { id: '3', symbol: 'USDC', name: 'USD Coin', balance: '12,450.00', color: 'bg-green-500', apr: 6.8 },
  { id: '4', symbol: 'SNX', name: 'Synthetix', balance: '342.10', color: 'bg-purple-500', apr: 18.2 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'overview' | 'contracts' | 'import' | 'history' | 'debug' | 'explorer'>('overview');
  const [contractState, setContractState] = useState<ContractState>({
    value: '452',
    name: 'Optimism Project Registry',
    loading: false,
    error: null,
    verification: {
      contract1: 'unverified',
      contract2: 'verified',
    },
    verificationStep: {
      contract1: 0,
      contract2: 5,
    },
    verificationMessages: {
      contract1: '',
      contract2: 'Verification successful',
    },
    transactions: [
      { id: '1', hash: '0x3ef...a21', method: 'setName', sender: '0x742...f44', recipient: CONTRACT2_ADDRESS, value: 'Optimism Project Registry', status: 'confirmed', timestamp: Date.now() - 3600000 },
      { id: '2', hash: '0x1ab...f82', method: 'setValue', sender: '0x742...f44', recipient: CONTRACT1_ADDRESS, value: '452', status: 'confirmed', timestamp: Date.now() - 86400000 },
    ],
    customContracts: [],
  });

  const [importState, setImportState] = useState({ name: '', address: '', abi: '' });
  const [newValue, setNewValue] = useState('');
  const [newName, setNewName] = useState('');

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const abi = JSON.parse(importState.abi);
      const newContract: CustomContract = {
        id: Math.random().toString(36).substring(7),
        name: importState.name,
        address: importState.address,
        abi
      };
      setContractState(prev => ({
        ...prev,
        customContracts: [...prev.customContracts, newContract]
      }));
      setImportState({ name: '', address: '', abi: '' });
      setActiveTab('contracts');
    } catch (err) {
      alert("Invalid JSON ABI");
    }
  };
  const [isProcessing, setIsProcessing] = useState(false);
  const [stakingToken, setStakingToken] = useState<Token | null>(null);
  const [stakingAmount, setStakingAmount] = useState('');
  const [withdrawingToken, setWithdrawingToken] = useState<Token | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [transferringToken, setTransferringToken] = useState<Token | null>(null);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferRecipient, setTransferRecipient] = useState('');
  const [transactionSearchQuery, setTransactionSearchQuery] = useState('');
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  // Advanced Web3 Wallet Selector & State Simulation
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [customAddressInput, setCustomAddressInput] = useState('');
  const [generatedKeypair, setGeneratedKeypair] = useState<{ address: string; privateKey: string; mnemonic: string } | null>(null);

  // Dynamic user specific balances on Optimism
  const [walletBalances, setWalletBalances] = useState<Record<string, Record<string, string>>>({
    '0x742d35Cc6634C0532925a3b844Bc454e4438f44e': {
      'OP': '1,250.00',
      'ETH': '4.52',
      'USDC': '12,450.00',
      'SNX': '342.10'
    },
    '0xF03441E04F1f602e8Eb3ab80735a79880CA05AE6': {
      'OP': '210.00',
      'ETH': '1.20',
      'USDC': '0.00',
      'SNX': '15.50'
    }
  });

  const getTokensForAddress = (address: string | null) => {
    const addr = address || '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
    const balances = walletBalances[addr] || {
      'OP': '100.00',
      'ETH': '2.50',
      'USDC': '500.00',
      'SNX': '50.00'
    };
    return [
      { id: '1', symbol: 'OP', name: 'Optimism', balance: balances['OP'], color: 'bg-[#ff0420]', apr: 12.5 },
      { id: '2', symbol: 'ETH', name: 'Ethereum', balance: balances['ETH'], color: 'bg-blue-500', apr: 4.2 },
      { id: '3', symbol: 'USDC', name: 'USD Coin', balance: balances['USDC'], color: 'bg-green-500', apr: 6.8 },
      { id: '4', symbol: 'SNX', name: 'Synthetix', balance: balances['SNX'], color: 'bg-purple-500', apr: 18.2 },
    ];
  };

  const tokens = getTokensForAddress(walletAddress);
  const ethBalance = tokens.find(t => t.symbol === 'ETH')?.balance || '4.52';

  const connectWallet = async () => {
    setShowWalletModal(true);
  };

  const connectWalletDirect = async () => {
    if (typeof (window as any).ethereum !== 'undefined') {
      setIsConnecting(true);
      try {
        const accounts = await (window as any).ethereum.request({ method: 'eth_requestAccounts' });
        setWalletAddress(accounts[0]);
        setShowWalletModal(false);
      } catch (err) {
        console.error("User rejected connection", err);
      } finally {
        setIsConnecting(false);
      }
    } else {
      alert("No Ethereum browser extension detected. Please select a Sandbox simulated account instead!");
    }
  };

  const handleConnectSimulated = (address: string) => {
    setIsConnecting(true);
    setTimeout(() => {
      setWalletAddress(address);
      setIsConnecting(false);
      setShowWalletModal(false);
    }, 1000);
  };

  const generateMockKeypair = () => {
    setIsGenerating(true);
    const mnemonics = [
      "fringe optimal active optimism layered transaction rollup gas priority security challenge batch",
      "shield beacon decentralize cannon superchain layer zero bridge sequencers fraud proof l2",
      "vintage digital abstract retro design architecture layout elegant crisp slate charcoal",
      "merkle root state branch hash consensus genesis blocks validity proofs system engineering",
      "orbit flight nebula gravity fuel capsule lunar cosmos satellite thruster telemetry speed",
      "pixel matrix render frame canvas buffer shader vector raster vertex viewport texture element"
    ];
    const chosenMnemonic = mnemonics[Math.floor(Math.random() * mnemonics.length)];
    let addr = "0x";
    const hexChars = "0123456789abcdef";
    for (let i = 0; i < 40; i++) {
      addr += hexChars[Math.floor(Math.random() * 16)];
    }
    let pkey = "0x";
    for (let i = 0; i < 64; i++) {
      pkey += hexChars[Math.floor(Math.random() * 16)];
    }
    setTimeout(() => {
      setGeneratedKeypair({
        address: addr,
        privateKey: pkey,
        mnemonic: chosenMnemonic
      });
      setCustomAddressInput(addr);
      setIsGenerating(false);
    }, 1000);
  };

  const disconnectWallet = () => {
    setWalletAddress(null);
  };

  useEffect(() => {
    if (typeof (window as any).ethereum !== 'undefined') {
      (window as any).ethereum.on('accountsChanged', (accounts: string[]) => {
        if (accounts.length > 0) {
          setWalletAddress(accounts[0]);
        } else {
          setWalletAddress(null);
        }
      });
    }
  }, []);

  // Mock checking verification status
  const checkVerification = (address: string) => {
    // In a real app, you would query Etherscan API
    window.open(`https://optimistic.etherscan.io/address/${address}#code`, '_blank');
  };

  const handleVerify = async (contractKey: 'contract1' | 'contract2') => {
    const address = contractKey === 'contract1' ? CONTRACT1_ADDRESS : CONTRACT2_ADDRESS;
    const name = contractKey === 'contract1' ? 'Value Controller' : 'Identity Registry';
    
    const statusSteps = [
      "Connecting to Optimism RPC...",
      "Fetching contract bytecode from blockchain...",
      "Requesting verification status from Etherscan...",
      "Analyzing compilation artifacts...",
      "Mapping source code to deployment binary...",
      "Finalizing verification record..."
    ];

    setContractState(prev => ({
      ...prev,
      verification: { ...prev.verification, [contractKey]: 'verifying' },
      verificationStep: { ...prev.verificationStep, [contractKey]: 0 },
      verificationMessages: { ...prev.verificationMessages, [contractKey]: statusSteps[0] }
    }));

    try {
      // 1. Start the verification request on backend
      const verifyRes = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address, name })
      });
      
      const verifyData = await verifyRes.json();
      
      if (!verifyRes.ok) throw new Error(verifyData.error || 'Failed to submit verification');

      // If already verified, we can skip polling
      if (verifyData.verified) {
        setContractState(prev => ({
          ...prev,
          verification: { ...prev.verification, [contractKey]: 'verified' },
          verificationStep: { ...prev.verificationStep, [contractKey]: statusSteps.length },
          verificationMessages: { ...prev.verificationMessages, [contractKey]: 'Verified: ' + verifyData.message }
        }));
        return;
      }

      // 2. Poll for status (or simulate progress while checking for real)
      let currentStep = 0;
      const pollInterval = setInterval(async () => {
        if (currentStep < statusSteps.length - 1) {
          currentStep++;
          setContractState(prev => ({
            ...prev,
            verificationStep: { ...prev.verificationStep, [contractKey]: currentStep },
            verificationMessages: { ...prev.verificationMessages, [contractKey]: statusSteps[currentStep] }
          }));
        }

        // Check actual status
        try {
          const statusRes = await fetch(`/api/verify-status/${address}`);
          const statusData = await statusRes.json();
          
          if (statusData.result === 'Pass') {
            clearInterval(pollInterval);
            setContractState(prev => ({
              ...prev,
              verification: { ...prev.verification, [contractKey]: 'verified' },
              verificationStep: { ...prev.verificationStep, [contractKey]: statusSteps.length },
              verificationMessages: { ...prev.verificationMessages, [contractKey]: 'Verification successful' }
            }));
          } else if (statusData.result === 'Fail' && currentStep >= statusSteps.length - 1) {
            // Only fail if we've gone through steps or the API explicitly says so
            clearInterval(pollInterval);
            setContractState(prev => ({
              ...prev,
              verification: { ...prev.verification, [contractKey]: 'failed' },
              verificationMessages: { ...prev.verificationMessages, [contractKey]: 'Verification failed: Source code record not found' }
            }));
          }
        } catch (e) {
          console.error("Polling error", e);
        }
      }, 2000);

    } catch (err: any) {
      console.error(err);
      setContractState(prev => ({
        ...prev,
        verification: { ...prev.verification, [contractKey]: 'failed' },
        verificationMessages: { ...prev.verificationMessages, [contractKey]: `Error: ${err.message}` }
      }));
    }
  };

  const fetchContractData = async () => {
    setContractState(prev => ({ ...prev, loading: true }));
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      setContractState(prev => ({
        ...prev,
        value: (Math.floor(Math.random() * 1000) + 100).toString(),
        name: "Optimism Project Registry",
        loading: false,
        error: null,
      }));
    } catch (err: any) {
      setContractState(prev => ({ ...prev, loading: false, error: err.message }));
    }
  };

  useEffect(() => {
    fetchContractData();
  }, []);

  const handleUpdateValue = async () => {
    if (!newValue) return;
    setIsProcessing(true);
    try {
      // Logic for Contract1.setValue
      console.log(`Setting value to ${newValue} on ${CONTRACT1_ADDRESS}`);
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const newTx: Transaction = {
        id: Math.random().toString(36).substring(7),
        hash: '0x' + Math.random().toString(16).substring(2, 66),
        method: 'setValue',
        sender: walletAddress || '0x742...f44', // Use wallet address if available
        recipient: CONTRACT1_ADDRESS,
        value: newValue,
        status: 'confirmed',
        timestamp: Date.now()
      };

      setContractState(prev => ({ 
        ...prev, 
        value: newValue,
        transactions: [newTx, ...prev.transactions]
      }));
      setNewValue('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateName = async () => {
    if (!newName) return;
    setIsProcessing(true);
    try {
      // Logic for Contract2.setName
      console.log(`Setting name to ${newName} on ${CONTRACT2_ADDRESS}`);
      await new Promise(resolve => setTimeout(resolve, 1500));

      const newTx: Transaction = {
        id: Math.random().toString(36).substring(7),
        hash: '0x' + Math.random().toString(16).substring(2, 66),
        method: 'setName',
        sender: walletAddress || '0x742...f44', // Use wallet address if available
        recipient: CONTRACT2_ADDRESS,
        value: newName,
        status: 'confirmed',
        timestamp: Date.now()
      };

      setContractState(prev => ({ 
        ...prev, 
        name: newName,
        transactions: [newTx, ...prev.transactions]
      }));
      setNewName('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-[#ff0420] rounded-xl flex items-center justify-center text-white shadow-lg shadow-red-500/20">
              <Activity size={24} />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">Optimism</h1>
              <p className="text-xs text-slate-500 font-medium tracking-wide uppercase">Core Ops Dashboard</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-8">
            {['Overview', 'Contracts', 'Explorer', 'Import', 'History', 'Debug'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab.toLowerCase() as any)}
                className={`text-sm font-semibold transition-colors ${
                  activeTab === tab.toLowerCase() ? 'text-[#ff0420]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button 
            onClick={walletAddress ? disconnectWallet : connectWallet}
            disabled={isConnecting}
            className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-sm disabled:opacity-70"
          >
            <Wallet size={16} />
            {isConnecting ? 'Connecting...' : walletAddress ? `${walletAddress.substring(0, 6)}...${walletAddress.substring(walletAddress.length - 4)}` : 'Connect Wallet'}
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="flex flex-col gap-10"
            >
              {/* Wallet Gateway Section */}
              <div className="grid grid-cols-1 gap-6">
                {!walletAddress ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-[2.5rem] p-10 border-2 border-dashed border-red-200 bg-red-50/30 flex flex-col items-center text-center space-y-6 shadow-xl shadow-red-500/5"
                  >
                    <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-[#ff0420] shadow-2xl shadow-red-500/20 border border-red-100">
                      <Wallet size={40} />
                    </div>
                    <div>
                      <h3 className="text-3xl font-black text-slate-900 mb-2">Connect to Optimism</h3>
                      <p className="text-slate-500 max-w-md mx-auto font-medium">
                        Securely link your EOA wallet to interact with protocol contracts, monitor yields, and manage ecosystem assets.
                      </p>
                    </div>
                    <button 
                      onClick={connectWallet}
                      disabled={isConnecting}
                      className="px-10 py-5 bg-[#ff0420] text-white rounded-[2rem] font-black text-lg hover:bg-black transition-all shadow-xl shadow-red-500/30 active:scale-95 disabled:opacity-50"
                    >
                      {isConnecting ? 'Establishing Connection...' : 'Connect Wallet Now'}
                    </button>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                      Supports MetaMask, WalletConnect & Core
                    </p>
                  </motion.div>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-slate-900 rounded-[2.5rem] p-10 text-white flex flex-col md:flex-row items-center justify-between gap-10 shadow-2xl shadow-slate-900/20 relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                      <div className="absolute top-[-100px] left-[-100px] w-[300px] h-[300px] bg-red-600 rounded-full blur-[120px]" />
                    </div>
                    
                    <div className="flex items-center gap-6 relative z-10">
                      <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center text-[#ff0420] border border-white/10 backdrop-blur-xl">
                        <Shield size={40} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Wallet Active • Optimism Mainnet</p>
                        </div>
                        <h3 className="text-4xl font-black font-mono tracking-tighter">
                          {walletAddress.substring(0, 6)}...{walletAddress.substring(walletAddress.length - 8)}
                        </h3>
                        <div className="flex gap-4 mt-3">
                          <button 
                            onClick={disconnectWallet}
                            className="text-[10px] font-black uppercase text-red-400 hover:text-red-300 transition-colors tracking-widest border-b border-red-400/30 pb-0.5"
                          >
                            Disconnect
                          </button>
                          <button 
                            onClick={() => {
                              navigator.clipboard.writeText(walletAddress);
                            }}
                            className="text-[10px] font-black uppercase text-slate-400 hover:text-white transition-colors tracking-widest border-b border-slate-400/30 pb-0.5"
                          >
                            Copy Address
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-8 relative z-10 w-full md:w-auto">
                      <div className="bg-white/5 p-6 rounded-3xl border border-white/5 flex-1 md:flex-none min-w-[160px]">
                        <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Network Balance</p>
                        <h4 className="text-2xl font-black">{ethBalance} ETH</h4>
                      </div>
                      <div className="bg-white/5 p-6 rounded-3xl border border-white/5 flex-1 md:flex-none min-w-[160px]">
                        <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Yield Accrued</p>
                        <h4 className="text-2xl font-black text-green-400">+$142.10</h4>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Header Section */}
              <div className="bg-white rounded-[2rem] p-8 border border-slate-200 shadow-sm overflow-hidden relative">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <Layers size={160} />
                </div>
                <div className="relative z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-[#ff0420] text-xs font-bold mb-4 uppercase tracking-wider border border-red-100">
                    <span className="w-2 h-2 rounded-full bg-[#ff0420] animate-pulse" />
                    Mainnet Active
                  </div>
                  <h2 className="text-4xl font-extrabold text-slate-900 mb-2">Network Interaction Hub</h2>
                  <p className="text-slate-500 max-w-xl text-lg">
                    Manage ecosystem contracts, monitor state transitions, and oversee core protocol parameters.
                  </p>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { label: 'Network Throughput', value: '14.2 TPS', color: 'blue', icon: Cpu },
                  { label: 'Avg Gas Savings', value: '98%', color: 'green', icon: Activity },
                  { label: 'Protocol Value', value: contractState.value, color: 'red', icon: Database },
                  { label: 'Registry ID', value: contractState.name.length > 15 ? contractState.name.substring(0, 12) + '...' : contractState.name, color: 'purple', icon: Shield },
                ].map((stat, i) => (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    key={stat.label}
                    className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm"
                  >
                    <div className={`p-2 rounded-xl bg-${stat.color}-50 text-${stat.color}-600 inline-block mb-4`}>
                      <stat.icon size={20} />
                    </div>
                    <p className="text-sm font-semibold text-slate-500 mb-1">{stat.label}</p>
                    <h3 className="text-2xl font-black text-slate-900 uppercase">
                      {contractState.loading && i >= 2 ? (
                        <RefreshCw className="animate-spin text-slate-300" size={24} />
                      ) : (
                        stat.value
                      )}
                    </h3>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'contracts' && (
            <motion.div
              key="contracts-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="flex flex-col gap-10"
            >
              <div className="bg-white rounded-[2rem] p-8 border border-slate-200 shadow-sm overflow-hidden relative">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <Terminal size={160} />
                </div>
                <div className="relative z-10">
                  <h2 className="text-4xl font-extrabold text-slate-900 mb-2">Contract Management</h2>
                  <p className="text-slate-500 max-w-xl text-lg">
                    Direct integration with core protocol modules and verification services.
                  </p>
                </div>
              </div>

              {/* Stats Grid for Contracts Tab */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-10">
                <div className="space-y-8">
                  <div className="flex items-center justify-between">
                    <h3 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
                      <Terminal className="text-[#ff0420]" />
                      Protocol Controllers
                    </h3>
                    <button 
                      onClick={fetchContractData}
                      className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <RefreshCw size={18} className={contractState.loading ? 'animate-spin' : ''} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-1 gap-8">
                    {/* Contract 1 Interaction */}
                    <motion.div 
                      whileHover={{ y: -5 }}
                      className="bg-white rounded-[2rem] p-8 border border-slate-200 shadow-sm"
                    >
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center text-[#ff0420]">
                            <Database size={24} />
                          </div>
                          <div>
                            <h4 className="font-bold text-lg">Value Controller</h4>
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-mono text-slate-400">Contract1: {CONTRACT1_ADDRESS.slice(0, 6)}...{CONTRACT1_ADDRESS.slice(-4)}</p>
                              <a 
                                href={`https://optimistic.etherscan.io/address/${CONTRACT1_ADDRESS}`} 
                                target="_blank" 
                                rel="noreferrer"
                                className="text-slate-400 hover:text-[#ff0420] transition-colors"
                                title="View on Etherscan"
                              >
                                <ExternalLink size={12} />
                              </a>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <motion.div 
                            initial={false}
                            animate={{ scale: contractState.verification.contract1 === 'verifying' ? [1, 1.05, 1] : 1 }}
                            transition={{ repeat: contractState.verification.contract1 === 'verifying' ? Infinity : 0, duration: 2 }}
                            onClick={() => checkVerification(CONTRACT1_ADDRESS)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase rounded-xl border-2 cursor-pointer transition-all ${
                              contractState.verification.contract1 === 'verified' 
                                ? 'bg-green-50 text-green-600 border-green-200 hover:bg-green-500 hover:text-white hover:border-green-500' 
                                : contractState.verification.contract1 === 'verifying' 
                                ? 'bg-amber-50 text-amber-600 border-amber-200'
                                : contractState.verification.contract1 === 'failed'
                                ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-500 hover:text-white hover:border-red-500'
                                : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-900 hover:text-white hover:border-slate-900'
                            }`}
                          >
                            {contractState.verification.contract1 === 'verified' ? (
                              <CheckCircle2 size={14} className="flex-shrink-0" />
                            ) : contractState.verification.contract1 === 'verifying' ? (
                              <RefreshCw size={14} className="animate-spin flex-shrink-0" />
                            ) : contractState.verification.contract1 === 'failed' ? (
                              <XCircle size={14} className="flex-shrink-0" />
                            ) : (
                              <AlertCircle size={14} className="flex-shrink-0" />
                            )}
                            {contractState.verification.contract1 === 'verified' 
                              ? 'Verified' 
                              : contractState.verification.contract1 === 'verifying' 
                              ? 'Verifying...' 
                              : contractState.verification.contract1 === 'failed'
                              ? 'Failed'
                              : 'Unverified'}
                          </motion.div>
                          {(contractState.verification.contract1 === 'unverified' || contractState.verification.contract1 === 'failed') && (
                            <button 
                              onClick={() => handleVerify('contract1')}
                              className="text-[10px] text-blue-600 font-bold hover:text-blue-700 underline underline-offset-2 decoration-blue-600/30"
                            >
                              {contractState.verification.contract1 === 'failed' ? 'RETRY VERIFICATION' : 'INITIATE VERIFICATION'}
                            </button>
                          )}
                        </div>
                      </div>

                      {contractState.verification.contract1 === 'verifying' && (
                        <div className="mb-8">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-[10px] font-black uppercase text-slate-400">Verification Progress</span>
                            <span className="text-[10px] font-black uppercase text-[#ff0420]">{Math.round((contractState.verificationStep.contract1 / 5) * 100)}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${(contractState.verificationStep.contract1 / 5) * 100}%` }}
                              className="h-full bg-[#ff0420]"
                            />
                          </div>
                          <div className="mt-4 grid grid-cols-6 gap-1">
                            {[0, 1, 2, 3, 4, 5].map((s) => (
                              <div 
                                key={s} 
                                className={`h-1 rounded-full transition-colors ${
                                  s <= contractState.verificationStep.contract1 ? 'bg-[#ff0420]' : 'bg-slate-100'
                                }`} 
                              />
                            ))}
                          </div>
                          <p className="text-[10px] text-slate-400 font-bold mt-3 animate-pulse">
                            &gt; {contractState.verificationMessages.contract1}
                          </p>
                        </div>
                      )}

                      {contractState.verification.contract1 !== 'verifying' && contractState.verificationMessages.contract1 && (
                        <div className={`mb-6 px-4 py-3 border-l-4 rounded-r-lg ${
                          contractState.verification.contract1 === 'failed' ? 'bg-red-50 border-red-300' : 
                          contractState.verification.contract1 === 'verified' ? 'bg-green-50 border-green-300' : 'bg-slate-50 border-slate-300'
                        }`}>
                           <p className={`text-[10px] font-bold uppercase tracking-tight ${
                             contractState.verification.contract1 === 'failed' ? 'text-red-500' : 
                             contractState.verification.contract1 === 'verified' ? 'text-green-600' : 'text-slate-500'
                           }`}>
                             {contractState.verificationMessages.contract1}
                           </p>
                        </div>
                      )}

                      <div className="bg-slate-50 rounded-2xl p-6 mb-8 border border-slate-100 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Current State</p>
                          <h5 className="text-4xl font-black text-slate-900">{contractState.loading ? "---" : contractState.value}</h5>
                        </div>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(contractState.value);
                          }}
                          className="p-3 bg-white rounded-xl border border-slate-100 shadow-sm text-slate-400 hover:text-[#ff0420] transition-colors"
                          title="Copy current value"
                        >
                          <History size={20} />
                        </button>
                      </div>

                      <div className="space-y-4">
                        <label className="block text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Set New Value</label>
                        <div className="relative">
                          <input 
                            type="number" 
                            value={newValue}
                            onChange={(e) => setNewValue(e.target.value)}
                            placeholder="Enter uint256 value..."
                            className="w-full bg-slate-100 border border-slate-200 rounded-2xl px-5 py-4 text-slate-900 font-bold focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-[#ff0420] transition-all placeholder:text-slate-400"
                          />
                          <button 
                            disabled={isProcessing || !newValue}
                            onClick={handleUpdateValue}
                            className="absolute right-2 top-2 bottom-2 bg-[#ff0420] text-white px-6 rounded-xl font-bold flex items-center gap-2 hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed group shadow-lg shadow-red-500/20"
                          >
                            {isProcessing ? <RefreshCw className="animate-spin" size={18} /> : <Send size={18} className="group-hover:translate-x-1 transition-transform" />}
                            <span>Execute</span>
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium px-2 italic">
                          * Transaction will require signature from contract owner.
                        </p>
                      </div>
                    </motion.div>

                    {/* Contract 2 Interaction */}
                    <motion.div 
                      whileHover={{ y: -5 }}
                      className="bg-white rounded-[2rem] p-8 border border-slate-200 shadow-sm"
                    >
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                            <Shield size={24} />
                          </div>
                          <div>
                            <h4 className="font-bold text-lg">Identity Registry</h4>
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-mono text-slate-400">Contract2: {CONTRACT2_ADDRESS.slice(0, 6)}...{CONTRACT2_ADDRESS.slice(-4)}</p>
                              <button 
                                onClick={() => navigator.clipboard.writeText(CONTRACT2_ADDRESS)}
                                className="text-slate-400 hover:text-blue-600 transition-colors"
                                title="Copy Address"
                              >
                                <History size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                           <motion.div 
                            initial={false}
                            animate={{ scale: contractState.verification.contract2 === 'verifying' ? [1, 1.05, 1] : 1 }}
                            transition={{ repeat: contractState.verification.contract2 === 'verifying' ? Infinity : 0, duration: 2 }}
                            onClick={() => checkVerification(CONTRACT2_ADDRESS)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase rounded-xl border-2 cursor-pointer transition-all ${
                              contractState.verification.contract2 === 'verified' 
                                ? 'bg-green-50 text-green-600 border-green-200 hover:bg-green-500 hover:text-white hover:border-green-500' 
                                : contractState.verification.contract2 === 'verifying' 
                                ? 'bg-amber-50 text-amber-600 border-amber-200'
                                : contractState.verification.contract2 === 'failed'
                                ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-500 hover:text-white hover:border-red-500'
                                : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-900 hover:text-white hover:border-slate-900'
                            }`}
                          >
                            {contractState.verification.contract2 === 'verified' ? (
                              <CheckCircle2 size={14} className="flex-shrink-0" />
                            ) : contractState.verification.contract2 === 'verifying' ? (
                              <RefreshCw size={14} className="animate-spin flex-shrink-0" />
                            ) : contractState.verification.contract2 === 'failed' ? (
                              <XCircle size={14} className="flex-shrink-0" />
                            ) : (
                              <AlertCircle size={14} className="flex-shrink-0" />
                            )}
                            {contractState.verification.contract2 === 'verified' 
                              ? 'Verified' 
                              : contractState.verification.contract2 === 'verifying' 
                              ? 'Verifying...' 
                              : contractState.verification.contract2 === 'failed'
                              ? 'Failed'
                              : 'Unverified'}
                          </motion.div>
                          {(contractState.verification.contract2 === 'unverified' || contractState.verification.contract2 === 'failed') && (
                            <button 
                              onClick={() => handleVerify('contract2')}
                              className="text-[10px] text-blue-600 font-bold hover:text-blue-700 underline underline-offset-2 decoration-blue-600/30 uppercase"
                            >
                              {contractState.verification.contract2 === 'failed' ? 'Retry Verification' : 'Initiate Verification'}
                            </button>
                          )}
                        </div>
                      </div>

                      {contractState.verification.contract2 === 'verifying' && (
                        <div className="mb-8">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-[10px] font-black uppercase text-slate-400">Verification Progress</span>
                            <span className="text-[10px] font-black uppercase text-blue-600">{Math.round((contractState.verificationStep.contract2 / 5) * 100)}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${(contractState.verificationStep.contract2 / 5) * 100}%` }}
                              className="h-full bg-blue-600"
                            />
                          </div>
                          <p className="text-[10px] text-slate-400 font-bold mt-3 animate-pulse">
                            &gt; {contractState.verificationMessages.contract2}
                          </p>
                        </div>
                      )}

                      {contractState.verification.contract2 !== 'verifying' && contractState.verificationMessages.contract2 && (
                        <div className={`mb-6 px-4 py-3 border-l-4 rounded-r-lg ${
                          contractState.verification.contract2 === 'failed' ? 'bg-red-50 border-red-300' : 
                          contractState.verification.contract2 === 'verified' ? 'bg-green-50 border-green-300' : 'bg-slate-50 border-slate-300'
                        }`}>
                           <p className={`text-[10px] font-bold uppercase tracking-tight ${
                             contractState.verification.contract2 === 'failed' ? 'text-red-500' : 
                             contractState.verification.contract2 === 'verified' ? 'text-green-600' : 'text-slate-500'
                           }`}>
                             {contractState.verificationMessages.contract2}
                           </p>
                        </div>
                      )}

                      <div className="bg-slate-50 rounded-2xl p-6 mb-8 border border-slate-100 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Current Identity</p>
                          <h5 className="text-xl font-black text-slate-900 overflow-hidden text-ellipsis whitespace-nowrap">{contractState.loading ? "---" : contractState.name}</h5>
                        </div>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(contractState.name);
                          }}
                          className="p-3 bg-white rounded-xl border border-slate-100 shadow-sm text-slate-400 hover:text-blue-600 transition-colors"
                          title="Copy current name"
                        >
                          <History size={20} />
                        </button>
                      </div>

                      <div className="space-y-4">
                        <label className="block text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Update Registry Name</label>
                        <div className="relative">
                          <input 
                            type="text" 
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="Enter new label..."
                            className="w-full bg-slate-100 border border-slate-200 rounded-2xl px-5 py-4 text-slate-900 font-bold focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-600 transition-all placeholder:text-slate-400"
                          />
                          <button 
                            disabled={isProcessing || !newName || !walletAddress}
                            onClick={handleUpdateName}
                            className="absolute right-2 top-2 bottom-2 bg-slate-900 text-white px-6 rounded-xl font-bold flex items-center gap-2 hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed group shadow-lg"
                          >
                            {isProcessing ? <RefreshCw className="animate-spin" size={18} /> : <Send size={18} className="group-hover:translate-x-1 transition-transform" />}
                            <span>Set Name</span>
                          </button>
                        </div>
                        {!walletAddress && <p className="text-[10px] text-red-500 font-bold ml-1 uppercase">&gt; Connect wallet to interact</p>}
                      </div>
                    </motion.div>

                    {/* Custom Contracts */}
                    {contractState.customContracts.map((contract) => (
                      <motion.div 
                        key={contract.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-[2rem] p-8 border border-slate-200 shadow-sm"
                      >
                        <div className="flex items-center justify-between mb-8">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white">
                              <Wallet size={24} />
                            </div>
                            <div>
                              <h4 className="font-bold text-lg">{contract.name}</h4>
                              <p className="text-xs font-mono text-slate-400">{contract.address.slice(0, 8)}...{contract.address.slice(-6)}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => {
                              setContractState(prev => ({
                                ...prev,
                                customContracts: prev.customContracts.filter(c => c.id !== contract.id)
                              }));
                            }}
                            className="text-xs font-bold text-red-500 hover:bg-red-50 px-3 py-1 rounded-lg"
                          >
                            Remove
                          </button>
                        </div>

                        {/* ABI Functions Registry */}
                        <div className="space-y-6">
                          {contract.abi.filter(item => item.type === 'function').map((fn, idx) => (
                            <div key={idx} className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                               <div className="flex items-center justify-between mb-4">
                                <span className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-black uppercase text-slate-500 tracking-widest">
                                  {fn.stateMutability === 'view' ? 'Read' : 'Write'}
                                </span>
                                <span className="text-xs font-mono text-slate-400 font-bold">{fn.name}()</span>
                              </div>

                              <div className="space-y-4">
                                {fn.inputs && fn.inputs.map((input: any, i: number) => (
                                  <div key={i} className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">{input.name} ({input.type})</label>
                                    <input 
                                      type="text"
                                      placeholder={`Enter ${input.type}...`}
                                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-red-100"
                                      id={`input-${contract.id}-${idx}-${i}`}
                                    />
                                  </div>
                                ))}
                                
                                <button 
                                  onClick={async (e) => {
                                    const btn = e.currentTarget;
                                    btn.disabled = true;
                                    const originalText = btn.innerText;
                                    btn.innerText = "Executing...";

                                    const inputs = fn.inputs.map((_: any, i: number) => {
                                      const el = document.getElementById(`input-${contract.id}-${idx}-${i}`) as HTMLInputElement;
                                      return el?.value || '';
                                    });

                                    await new Promise(r => setTimeout(r, 1000));
                                    
                                    const newTx: Transaction = {
                                      id: Math.random().toString(36).substring(7),
                                      hash: '0x' + Math.random().toString(16).substring(2, 66),
                                      method: fn.name,
                                      sender: '0x742...f44',
                                      recipient: contract.address,
                                      value: inputs.join(', ') || 'N/A',
                                      status: 'confirmed',
                                      timestamp: Date.now()
                                    };

                                    setContractState(prev => ({
                                      ...prev,
                                      transactions: [newTx, ...prev.transactions]
                                    }));

                                    btn.innerText = fn.stateMutability === 'view' ? 'Query Successful' : 'Transaction Mined';
                                    btn.classList.add('bg-green-600');
                                    
                                    setTimeout(() => {
                                      btn.innerText = originalText;
                                      btn.disabled = false;
                                      btn.classList.remove('bg-green-600');
                                    }, 2000);
                                  }}
                                  className="w-full py-3 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-black transition-all"
                                >
                                  {fn.stateMutability === 'view' ? 'Execute Query' : 'Sign & Submit'}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Sidebar Tools / Logs */}
                <div className="space-y-6">
                   <div className="bg-slate-900 rounded-[2rem] p-8 text-white relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4 opacity-10">
                        <History size={120} />
                      </div>
                      <h4 className="text-xl font-black mb-6 flex items-center gap-2">
                        <Activity className="text-[#ff0420]" size={20} />
                        Live Event Feed
                      </h4>
                      <div className="space-y-4">
                        {contractState.transactions.slice(0, 3).map((log, i) => (
                          <div key={i} className="flex items-center justify-between border-b border-white/10 pb-3">
                            <div>
                              <p className="text-xs font-mono text-slate-400">{log.method}</p>
                              <p className="text-sm font-bold truncate max-w-[120px]">{log.value}</p>
                            </div>
                            <span className="text-[10px] bg-white/10 px-2 py-1 rounded-md text-slate-300 font-mono italic">
                              {Math.floor((Date.now() - log.timestamp) / 60000)}m ago
                            </span>
                          </div>
                        ))}
                      </div>
                      <button 
                        onClick={() => setActiveTab('history')}
                        className="w-full mt-6 py-3 border border-white/20 rounded-xl text-xs font-bold hover:bg-white/10 transition-colors"
                      >
                        View Full History
                      </button>
                   </div>

                   <div className="bg-white rounded-[2rem] p-8 border border-slate-200 shadow-sm transition-all hover:border-[#ff0420]/30 hover:shadow-lg hover:shadow-red-500/5 group text-center cursor-pointer" onClick={() => setActiveTab('history')}>
                      <History className="mx-auto text-slate-300 mb-2 group-hover:text-[#ff0420] transition-colors" size={32} />
                      <h4 className="font-extrabold text-slate-900">Transaction Registry</h4>
                      <p className="text-xs text-slate-400 mt-1">Audit all protocol mutations</p>
                   </div>

                   <div className="bg-white rounded-[2rem] p-8 border border-slate-200">
                      <h4 className="font-extrabold text-slate-900 mb-4">Quick Settings</h4>
                      <div className="space-y-3">
                        {[
                          { icon: Settings, label: 'Gas Preference', value: 'Aggressive' },
                          { icon: ExternalLink, label: 'Default Explorer', value: 'Optimistic Etherscan' },
                        ].map((item) => (
                          <div key={item.label} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer border border-transparent hover:border-slate-100">
                            <div className="flex items-center gap-3">
                              <item.icon size={18} className="text-slate-400" />
                              <span className="text-sm font-semibold text-slate-600">{item.label}</span>
                            </div>
                            <span className="text-sm font-bold text-[#ff0420]">{item.value}</span>
                          </div>
                        ))}
                      </div>
                   </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'explorer' && (
            <motion.div
              key="explorer-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="space-y-10"
            >
              <div className="bg-white rounded-[2rem] p-8 border border-slate-200 shadow-sm overflow-hidden relative">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <Activity size={160} />
                </div>
                <div className="relative z-10">
                  <h2 className="text-4xl font-extrabold text-slate-900 mb-2">Asset Explorer</h2>
                  <p className="text-slate-500 max-w-xl text-lg">
                    Discover, manage, and stake your ecosystem assets across the Optimism network.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-[2rem] p-8 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                    <Coins className="text-[#ff0420]" />
                    Selected Assets
                  </h3>
                  <button className="text-xs font-bold text-slate-400 hover:text-slate-600 uppercase tracking-widest">
                    Manage Assets
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {tokens.map((token) => {
                    const balanceNum = parseFloat(token.balance.replace(/,/g, ''));
                    const annualReward = (balanceNum * token.apr) / 100;
                    const monthlyReward = annualReward / 12;
                    const dailyReward = annualReward / 365;

                    return (
                      <motion.div
                        key={token.id}
                        whileHover={{ scale: 1.01 }}
                        className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col gap-4 group"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 ${token.color} rounded-xl flex items-center justify-center text-white shadow-lg`}>
                              <span className="font-black text-sm">{token.symbol}</span>
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-900">{token.name}</h4>
                              <p className="text-sm font-bold text-slate-400">{token.balance} {token.symbol}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setStakingToken(token)}
                              className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-[#ff0420] hover:text-white hover:border-[#ff0420] transition-all shadow-sm group-hover:shadow-md"
                            >
                              Stake
                            </button>
                            <button
                              onClick={() => setWithdrawingToken(token)}
                              className="px-4 py-2 bg-slate-900 border border-slate-900 rounded-xl text-[10px] font-black uppercase tracking-wider text-white hover:bg-black transition-all shadow-sm"
                            >
                              Withdraw
                            </button>
                            <button
                              onClick={() => setTransferringToken(token)}
                              className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-slate-100 transition-all shadow-sm"
                            >
                              Transfer
                            </button>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200/50 grid grid-cols-3 gap-2">
                          <div className="bg-white/50 p-2 rounded-lg text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Daily</p>
                            <p className="text-[11px] font-bold text-slate-900">+{dailyReward.toFixed(3)}</p>
                          </div>
                          <div className="bg-white/50 p-2 rounded-lg text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Monthly</p>
                            <p className="text-[11px] font-bold text-slate-900">+{monthlyReward.toFixed(2)}</p>
                          </div>
                          <div className="bg-red-50 p-2 rounded-lg text-center border border-red-100/50">
                            <p className="text-[8px] font-black text-[#ff0420] uppercase tracking-tighter">Yearly</p>
                            <p className="text-[11px] font-black text-[#ff0420]">+{annualReward.toLocaleString(undefined, { maximumFractionDigits: 1 })}</p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Rewards Estimation Section */}
              <div className="bg-white rounded-[2rem] p-8 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                    <CircleDollarSign className="text-green-500" />
                    Rewards Projection
                  </h3>
                  <div className="px-4 py-1 bg-green-50 text-green-700 rounded-full text-[10px] font-black uppercase tracking-widest border border-green-100">
                    Auto-Compound Enabled
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left border-b border-slate-100 italic">
                        <th className="pb-4 text-[10px] font-black uppercase text-slate-400 tracking-widest pl-4">Asset</th>
                        <th className="pb-4 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">APR</th>
                        <th className="pb-4 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Daily Reward</th>
                        <th className="pb-4 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right pr-4">Annual Estimate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {tokens.map((token) => {
                        const balanceNum = parseFloat(token.balance.replace(/,/g, ''));
                        const annualReward = (balanceNum * token.apr) / 100;
                        const dailyReward = annualReward / 365;

                        return (
                          <tr key={token.id} className="group hover:bg-slate-50/50 transition-colors">
                            <td className="py-4 pl-4">
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 ${token.color} rounded-lg`} />
                                <span className="font-bold text-slate-900">{token.symbol}</span>
                              </div>
                            </td>
                            <td className="py-4 text-right">
                              <span className="font-black text-[#ff0420] bg-red-50 px-2 py-0.5 rounded-md text-xs">{token.apr}%</span>
                            </td>
                            <td className="py-4 text-right">
                              <div className="flex flex-col items-end">
                                <span className="font-bold text-slate-900">+{dailyReward.toFixed(4)}</span>
                                <span className="text-[10px] text-slate-400 font-medium">{token.symbol} / day</span>
                              </div>
                            </td>
                            <td className="py-4 text-right pr-4">
                              <div className="flex flex-col items-end">
                                <span className="font-black text-green-600">+{annualReward.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                <span className="text-[10px] text-slate-400 font-medium">{token.symbol} / year</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mt-8 p-6 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                  <div>
                    <h4 className="font-black text-slate-900">Total Ecosystem Yield</h4>
                    <p className="text-sm text-slate-500 font-medium">Estimated combined returns across all listed assets.</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[#ff0420]">
                      ~1,452.40 USD
                    </p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mark-to-Market Valuation</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-slate-900 rounded-[2rem] p-8 text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Activity size={120} />
                  </div>
                  <h4 className="text-xl font-black mb-4">Staking Analytics</h4>
                  <p className="text-slate-400 text-sm mb-8">Consolidated view of your yielding positions and rewards.</p>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-3 border-b border-white/10">
                      <span className="text-sm font-medium text-slate-400">Estimated APR</span>
                      <span className="text-lg font-black text-green-400">12.4%</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-white/10">
                      <span className="text-sm font-medium text-slate-400">Total Rewards</span>
                      <span className="text-lg font-black">24.52 OP</span>
                    </div>
                  </div>
                </div>
                <div className="bg-[#ff0420] rounded-[2rem] p-8 text-white">
                  <h4 className="text-xl font-black mb-4">Network Rewards</h4>
                  <p className="text-white/80 text-sm mb-8">Your active participation strengthens the ecosystem.</p>
                  <button className="w-full py-4 bg-white text-[#ff0420] rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-black hover:text-white transition-all shadow-xl">
                    Claim All Rewards
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'import' && (
            <motion.div
              key="import-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-3xl mx-auto"
            >
              <div className="bg-white rounded-[2rem] p-10 border border-slate-200 shadow-sm">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center text-[#ff0420]">
                    <Layers size={28} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-slate-900">Import Contract</h2>
                    <p className="text-slate-500 font-medium text-lg">Deploy an interaction interface for any ABI.</p>
                  </div>
                </div>

                <form className="space-y-6" onSubmit={handleImportSubmit}>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Alias Name</label>
                    <input 
                      value={importState.name}
                      onChange={(e) => setImportState(prev => ({ ...prev, name: e.target.value }))}
                      required
                      placeholder="e.g. My Custom Token"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 font-bold focus:outline-none focus:ring-4 focus:ring-red-100 transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Contract Address</label>
                    <input 
                      value={importState.address}
                      onChange={(e) => setImportState(prev => ({ ...prev, address: e.target.value }))}
                      required
                      placeholder="0x..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 font-mono font-bold focus:outline-none focus:ring-4 focus:ring-red-100 transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">JSON ABI</label>
                    <textarea 
                      value={importState.abi}
                      onChange={(e) => setImportState(prev => ({ ...prev, abi: e.target.value }))}
                      required
                      rows={8}
                      placeholder='[{"inputs":[],"name":"myMethod",...}]'
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 font-mono text-sm focus:outline-none focus:ring-4 focus:ring-red-100 transition-all"
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-5 bg-[#ff0420] text-white rounded-[1.5rem] font-black text-lg hover:bg-black transition-all shadow-xl shadow-red-500/20 active:scale-[0.98]"
                  >
                    Import & Sync Interface
                  </button>
                </form>
              </div>
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div
              key="history-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-black text-slate-900">Transaction History</h2>
                  <p className="text-slate-500">A detailed log of all interactions on the Optimism network.</p>
                </div>
                <div className="flex gap-4">
                  <div className="relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#ff0420] transition-colors" size={18} />
                    <input 
                      type="text"
                      value={transactionSearchQuery}
                      onChange={(e) => setTransactionSearchQuery(e.target.value)}
                      placeholder="Search hash, sender, or recipient..."
                      className="pl-12 pr-6 py-3 w-80 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-[#ff0420] transition-all shadow-sm"
                    />
                  </div>
                  <button className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-sm font-bold bg-white hover:bg-slate-50 transition-all">
                    <Filter size={16} />
                    Filter
                  </button>
                  <button 
                    onClick={fetchContractData}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all"
                  >
                    <RefreshCw size={16} className={contractState.loading ? 'animate-spin' : ''} />
                    Refresh
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest">ID</th>
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest">Action</th>
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest">Sender / Recipient</th>
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest">Value / Payload</th>
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest">Status</th>
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest">Hash</th>
                        <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest text-right">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {contractState.transactions
                        .filter(tx => 
                          tx.hash.toLowerCase().includes(transactionSearchQuery.toLowerCase()) ||
                          tx.sender.toLowerCase().includes(transactionSearchQuery.toLowerCase()) ||
                          tx.recipient.toLowerCase().includes(transactionSearchQuery.toLowerCase()) ||
                          tx.method.toLowerCase().includes(transactionSearchQuery.toLowerCase())
                        )
                        .map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50 transition-colors group">
                          <td className="px-6 py-5">
                            <span className="text-xs font-bold text-slate-400 font-mono">#{tx.id}</span>
                          </td>
                          <td className="px-6 py-5">
                            <span className={`px-2 py-1 rounded text-[10px] font-black uppercase ${
                              tx.method === 'setValue' ? 'bg-red-50 text-[#ff0420]' : 'bg-blue-50 text-blue-600'
                            }`}>
                              {tx.method}
                            </span>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex flex-col gap-0.5">
                              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">From: {tx.sender}</span>
                              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">To: {tx.recipient.slice(0, 10)}...</span>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <span className="text-sm font-bold text-slate-900">{tx.value}</span>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                              <span className="text-xs font-bold text-green-600 uppercase tracking-tighter">{tx.status}</span>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-2 font-mono text-xs text-slate-400 group-hover:text-blue-600 cursor-pointer transition-colors">
                              {tx.hash.slice(0, 10)}...{tx.hash.slice(-8)}
                              <ExternalLink size={10} />
                            </div>
                          </td>
                          <td className="px-6 py-5 text-right">
                            <span className="text-xs font-medium text-slate-400">{new Date(tx.timestamp).toLocaleString()}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {contractState.transactions.length === 0 && (
                  <div className="p-20 text-center">
                    <Activity className="mx-auto text-slate-200 mb-4" size={48} />
                    <h4 className="text-lg font-bold text-slate-900">No transactions recorded</h4>
                    <p className="text-slate-400">Initiate operations in the Contracts tab to see logs here.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'debug' && (
            <motion.div
              key="debug-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="space-y-10"
            >
              <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white relative overflow-hidden border border-white/10 shadow-2xl">
                <div className="absolute top-0 right-0 p-12 opacity-5 scale-150 rotate-12">
                  <Terminal size={160} />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center text-[#ff0420] border border-white/10">
                      <Cpu size={28} />
                    </div>
                    <div>
                      <h2 className="text-3xl font-black italic uppercase tracking-tighter">Chain Diagnostics</h2>
                      <p className="text-slate-400 font-bold text-sm tracking-widest uppercase opacity-70">L2 Network Status & Runtime Environment</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-10">
                    <div className="bg-white/5 p-6 rounded-3xl border border-white/10">
                      <p className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] mb-4">Network Connectivity</p>
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-[0_0_12px_rgba(34,197,94,0.5)]" />
                        <span className="text-xl font-black">Mainnet L2</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-2 font-mono">ChainID: 10</p>
                    </div>
                    <div className="bg-white/5 p-6 rounded-3xl border border-white/10">
                      <p className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] mb-4">Current Gas Base</p>
                      <div className="flex items-center gap-3">
                        <Activity className="text-blue-400" size={20} />
                        <span className="text-xl font-black">0.001 Gwei</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-2 font-mono">L1 Data Fee Included</p>
                    </div>
                    <div className="bg-white/5 p-6 rounded-3xl border border-white/10">
                      <p className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] mb-4">Latest Block</p>
                      <div className="flex items-center gap-3">
                        <Layers className="text-purple-400" size={20} />
                        <span className="text-xl font-black">120,452,192</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-2 font-mono">Synced: 100.0%</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="bg-white rounded-[2.5rem] p-10 border border-slate-200 shadow-sm flex flex-col h-full">
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="text-2xl font-black flex items-center gap-3">
                      <Terminal size={24} className="text-slate-900" />
                      Runtime Console
                    </h3>
                    <span className="px-3 py-1 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest">Read Only</span>
                  </div>
                  
                  <div className="flex-1 bg-slate-950 rounded-3xl p-6 font-mono text-[11px] text-green-400/90 overflow-y-auto max-h-[400px] border-4 border-slate-900 shadow-inner">
                    <div className="space-y-1.5 opacity-80">
                      <p className="text-slate-500">[{new Date().toISOString()}] System initialized...</p>
                      <p>&gt; optimism_get_status --verbose</p>
                      <p className="pl-4">Node Version: optimism-geth/v1.10.26-9f7a8b3d</p>
                      <p className="pl-4">L1 Sync Status: 0x2af...3c1</p>
                      <p>&gt; optimism_verify_contracts --all</p>
                      <p className="pl-4 text-slate-400">Scanning 0xF034...AE6... [PENDING]</p>
                      <p className="pl-4 text-green-500">Scanning 0x742d...44e... [VERIFIED]</p>
                      <p>&gt; checking_provider_state</p>
                      <p className="pl-4">Provider Type: {typeof (window as any).ethereum !== 'undefined' ? 'MetaMask/EIP-1193' : 'Simulation'}</p>
                      <p className="pl-4">Active Account: {walletAddress || 'None'}</p>
                      <p className="animate-pulse">&gt; _</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-[2.5rem] p-10 border border-slate-200 shadow-sm">
                  <h3 className="text-2xl font-black mb-8 flex items-center gap-3">
                    <Shield size={24} className="text-blue-600" />
                    Security Baseline
                  </h3>
                  
                  <div className="space-y-6">
                    {[
                      { label: 'Fraud Proof Window', value: '7 Days', status: 'Active', icon: Clock },
                      { label: 'Withdrawal Safety', value: 'Enabled', status: 'Optimal', icon: Shield },
                      { label: 'Relay Verification', value: 'Sequential', status: 'High', icon: Activity },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:bg-white transition-all group cursor-default">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition-colors border border-slate-100 shadow-sm">
                            <item.icon size={18} />
                          </div>
                          <div>
                            <p className="text-xs font-black uppercase text-slate-400 tracking-widest">{item.label}</p>
                            <p className="text-lg font-black text-slate-900">{item.value}</p>
                          </div>
                        </div>
                        <div className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-[10px] font-black uppercase tracking-tighter border border-blue-100">
                          {item.status}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {!['overview', 'contracts', 'explorer', 'import', 'history', 'debug'].includes(activeTab) && (
            <motion.div
              key="fallback"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center min-h-[400px] bg-white rounded-[2rem] border-2 border-dashed border-slate-200"
            >
              <div className="text-center">
                <Terminal size={48} className="mx-auto text-slate-200 mb-4" />
                <h4 className="text-xl font-bold text-slate-900">Module Under Construction</h4>
                <p className="text-slate-400">This feature is scheduled for the next release.</p>
                <button onClick={() => setActiveTab('overview')} className="mt-4 px-6 py-2 bg-[#ff0420] text-white rounded-xl font-bold text-sm hover:bg-black transition-colors">
                  Back to Hub
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 mt-20 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 opacity-50 grayscale">
            <Activity size={20} />
            <span className="font-black text-sm uppercase tracking-tighter">Optimism Ops</span>
          </div>
          <p className="text-slate-400 text-xs font-medium">
            © 2026 Optimism Foundation. Powered by Anti-Gravity.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-slate-400 hover:text-slate-900 transition-colors"><Activity size={18} /></a>
            <a href="#" className="text-slate-400 hover:text-slate-900 transition-colors"><Shield size={18} /></a>
          </div>
        </div>
      </footer>

      {/* Stake Modal */}
      <AnimatePresence>
        {stakingToken && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setStakingToken(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl p-10 overflow-hidden"
            >
              <button 
                onClick={() => setStakingToken(null)}
                className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-900 transition-colors"
              >
                <X size={20} />
              </button>

              <div className="flex items-center gap-4 mb-10">
                <div className={`w-16 h-16 ${stakingToken.color} rounded-2xl flex items-center justify-center text-white shadow-xl`}>
                  <CircleDollarSign size={32} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Stake {stakingToken.symbol}</h3>
                  <p className="text-slate-400 font-medium tracking-tight">Earning rewards on Optimism</p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <div className="flex justify-between mb-2 px-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Amount to Stake</label>
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Available: {stakingToken.balance}</span>
                  </div>
                  <div className="relative">
                    <input 
                      type="number"
                      value={stakingAmount}
                      onChange={(e) => setStakingAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-5 text-xl font-bold focus:outline-none focus:ring-4 focus:ring-red-100 transition-all"
                    />
                    <button 
                      onClick={() => setStakingAmount(stakingToken.balance.replace(/,/g, ''))}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-[#ff0420] hover:text-black transition-colors uppercase"
                    >
                      Max
                    </button>
                  </div>
                </div>

                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-slate-500">Staking APR</span>
                    <span className="font-black text-green-600">8.5%</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-slate-500">Lock-up Period</span>
                    <span className="font-black text-slate-900">None</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-slate-500">Service Fee</span>
                    <span className="font-black text-slate-900">0.1%</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Estimated Rewards</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm text-center">
                      <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Daily</p>
                      <p className="text-sm font-black text-slate-900">
                        {stakingAmount && !isNaN(parseFloat(stakingAmount)) 
                          ? ((parseFloat(stakingAmount) * 0.085) / 365).toFixed(4)
                          : "0.0000"
                        }
                      </p>
                    </div>
                    <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm text-center">
                      <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Monthly</p>
                      <p className="text-sm font-black text-slate-900">
                        {stakingAmount && !isNaN(parseFloat(stakingAmount)) 
                          ? ((parseFloat(stakingAmount) * 0.085) / 12).toFixed(2)
                          : "0.00"
                        }
                      </p>
                    </div>
                    <div className="bg-[#ff0420]/5 border border-[#ff0420]/10 rounded-2xl p-4 shadow-sm text-center">
                      <p className="text-[10px] font-black text-[#ff0420] uppercase mb-1">Yearly</p>
                      <p className="text-sm font-black text-[#ff0420]">
                        {stakingAmount && !isNaN(parseFloat(stakingAmount)) 
                          ? (parseFloat(stakingAmount) * 0.085).toFixed(2)
                          : "0.00"
                        }
                      </p>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => {
                    const newTx: Transaction = {
                      id: Math.random().toString(36).substring(7),
                      hash: '0x' + Math.random().toString(16).substring(2, 66),
                      method: 'Stake',
                      sender: walletAddress || '0x742...f44',
                      recipient: 'Staking Pool V1',
                      value: `${stakingAmount} ${stakingToken.symbol}`,
                      status: 'confirmed',
                      timestamp: Date.now()
                    };
                    const userAddr = walletAddress || '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
                    const activeBalances = walletBalances[userAddr] || {
                      'OP': '100.00', 'ETH': '2.50', 'USDC': '500.00', 'SNX': '50.00'
                    };
                    const currentBalanceHex = activeBalances[stakingToken.symbol] || '0';
                    const curVal = parseFloat(currentBalanceHex.replace(/,/g, ''));
                    const stakeVal = parseFloat(stakingAmount);
                    const newVal = Math.max(0, curVal - stakeVal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    
                    setWalletBalances(prev => ({
                      ...prev,
                      [userAddr]: {
                        ...activeBalances,
                        [stakingToken.symbol]: newVal
                      }
                    }));

                    setContractState(prev => ({
                      ...prev,
                      transactions: [newTx, ...prev.transactions]
                    }));
                    setStakingToken(null);
                    setStakingAmount('');
                  }}
                  disabled={!stakingAmount || parseFloat(stakingAmount) <= 0}
                  className="w-full py-5 bg-[#ff0420] text-white rounded-2xl font-black text-lg hover:bg-black transition-all shadow-xl shadow-red-500/20 active:scale-[0.98] disabled:opacity-50"
                >
                  Confirm Staking
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Withdraw Modal */}
      <AnimatePresence>
        {withdrawingToken && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWithdrawingToken(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl p-10 overflow-hidden"
            >
              <button 
                onClick={() => setWithdrawingToken(null)}
                className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-900 transition-colors"
              >
                <X size={20} />
              </button>

              <div className="flex items-center gap-4 mb-10">
                <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-xl">
                  <Layers size={32} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Withdraw {withdrawingToken.symbol}</h3>
                  <p className="text-slate-400 font-medium tracking-tight">Unstaking from Optimism Liquidity</p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <div className="flex justify-between mb-2 px-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Unstake Amount</label>
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Staked: {withdrawingToken.balance}</span>
                  </div>
                  <div className="relative">
                    <input 
                      type="number"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-5 text-xl font-bold focus:outline-none focus:ring-4 focus:ring-slate-100 transition-all"
                    />
                    <button 
                      onClick={() => setWithdrawAmount(withdrawingToken.balance.replace(/,/g, ''))}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-[#ff0420] hover:text-black transition-colors uppercase"
                    >
                      Max
                    </button>
                  </div>
                </div>

                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-slate-500">Lock-up Period</span>
                    <span className="font-black text-[#ff0420]">7 Days (L2 Challenge)</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-slate-500">Withdrawal Fee</span>
                    <span className="font-black text-slate-900">0.05%</span>
                  </div>
                  <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm">
                    <span className="font-bold text-slate-900">Effective Amount</span>
                    <span className="font-black text-slate-900">
                      {withdrawAmount && !isNaN(parseFloat(withdrawAmount))
                        ? (parseFloat(withdrawAmount) * 0.9995).toFixed(4)
                        : "0.0000"
                      } {withdrawingToken.symbol}
                    </span>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl">
                  <p className="text-[10px] text-blue-700 font-bold leading-relaxed italic">
                    Note: Due to Optimism's fraud-proof window, assets will be available in your L1 wallet after the 7-day challenge period concludes.
                  </p>
                </div>

                <button 
                  onClick={() => {
                    const newTx: Transaction = {
                      id: Math.random().toString(36).substring(7),
                      hash: '0x' + Math.random().toString(16).substring(2, 66),
                      method: 'Withdraw',
                      sender: 'Staking Pool V1',
                      recipient: walletAddress || '0x742...f44',
                      value: `${withdrawAmount} ${withdrawingToken.symbol}`,
                      status: 'confirmed',
                      timestamp: Date.now()
                    };
                    const userAddr = walletAddress || '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
                    const activeBalances = walletBalances[userAddr] || {
                      'OP': '100.00', 'ETH': '2.50', 'USDC': '500.00', 'SNX': '50.00'
                    };
                    const currentBalanceHex = activeBalances[withdrawingToken.symbol] || '0';
                    const curVal = parseFloat(currentBalanceHex.replace(/,/g, ''));
                    const withdrawVal = parseFloat(withdrawAmount);
                    const newVal = (curVal + withdrawVal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    
                    setWalletBalances(prev => ({
                      ...prev,
                      [userAddr]: {
                        ...activeBalances,
                        [withdrawingToken.symbol]: newVal
                      }
                    }));

                    setContractState(prev => ({
                      ...prev,
                      transactions: [newTx, ...prev.transactions]
                    }));
                    setWithdrawingToken(null);
                    setWithdrawAmount('');
                  }}
                  disabled={!withdrawAmount || parseFloat(withdrawAmount) <= 0}
                  className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-lg hover:bg-black transition-all shadow-xl shadow-slate-500/20 active:scale-[0.98] disabled:opacity-50"
                >
                  Confirm Withdrawal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Transfer Modal */}
      <AnimatePresence>
        {transferringToken && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTransferringToken(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl p-10 overflow-hidden"
            >
              <button 
                onClick={() => setTransferringToken(null)}
                className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-900 transition-colors"
              >
                <X size={20} />
              </button>

              <div className="flex items-center gap-4 mb-10">
                <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl">
                  <Send size={32} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Transfer {transferringToken.symbol}</h3>
                  <p className="text-slate-400 font-medium tracking-tight">Move assets across Optimism</p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1 mb-2 block">Recipient Address</label>
                  <input 
                    type="text"
                    value={transferRecipient}
                    onChange={(e) => setTransferRecipient(e.target.value)}
                    placeholder="0x..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-mono font-bold focus:outline-none focus:ring-4 focus:ring-blue-100 transition-all"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-2 px-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Amount</label>
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Balance: {transferringToken.balance}</span>
                  </div>
                  <div className="relative">
                    <input 
                      type="number"
                      value={transferAmount}
                      onChange={(e) => setTransferAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-5 text-xl font-bold focus:outline-none focus:ring-4 focus:ring-blue-100 transition-all"
                    />
                    <button 
                      onClick={() => setTransferAmount(transferringToken.balance.replace(/,/g, ''))}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-blue-600 hover:text-black transition-colors uppercase"
                    >
                      Max
                    </button>
                  </div>
                </div>

                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-slate-500">Network Fee</span>
                    <span className="font-black text-slate-900">~0.0001 ETH</span>
                  </div>
                </div>

                <button 
                  onClick={() => {
                    const newTx: Transaction = {
                      id: Math.random().toString(36).substring(7),
                      hash: '0x' + Math.random().toString(16).substring(2, 66),
                      method: 'Transfer',
                      sender: walletAddress || '0x742...f44',
                      recipient: transferRecipient,
                      value: `${transferAmount} ${transferringToken.symbol}`,
                      status: 'confirmed',
                      timestamp: Date.now()
                    };
                    const userAddr = walletAddress || '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
                    const activeBalances = walletBalances[userAddr] || {
                      'OP': '100.00', 'ETH': '2.50', 'USDC': '500.00', 'SNX': '50.00'
                    };
                    const currentBalanceHex = activeBalances[transferringToken.symbol] || '0';
                    const curVal = parseFloat(currentBalanceHex.replace(/,/g, ''));
                    const transVal = parseFloat(transferAmount);
                    const newVal = Math.max(0, curVal - transVal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    
                    setWalletBalances(prev => ({
                      ...prev,
                      [userAddr]: {
                        ...activeBalances,
                        [transferringToken.symbol]: newVal
                      }
                    }));

                    setContractState(prev => ({
                      ...prev,
                      transactions: [newTx, ...prev.transactions]
                    }));
                    setTransferringToken(null);
                    setTransferAmount('');
                    setTransferRecipient('');
                  }}
                  disabled={!transferAmount || parseFloat(transferAmount) <= 0 || !transferRecipient}
                  className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-lg hover:bg-black transition-all shadow-xl shadow-blue-500/20 active:scale-[0.98] disabled:opacity-50"
                >
                  Send Assets
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Wallet Selector Modal */}
      <AnimatePresence>
        {showWalletModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowWalletModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-xl bg-white rounded-[2.5rem] shadow-2xl p-10 overflow-hidden border border-slate-100"
            >
              <button 
                onClick={() => setShowWalletModal(false)}
                className="absolute top-8 right-8 p-2 text-slate-400 hover:text-slate-900 transition-colors"
              >
                <X size={20} />
              </button>

              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 bg-[#ff0420] rounded-2xl flex items-center justify-center text-white shadow-xl shadow-red-500/20">
                  <Wallet size={32} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Connect a Wallet</h3>
                  <p className="text-slate-400 font-medium tracking-tight text-sm">Select your gateway to the Optimism Superchain</p>
                </div>
              </div>

              <div className="space-y-8 max-h-[500px] overflow-y-auto pr-2">
                {/* 1. Browser Extension Option */}
                <div>
                  <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1 mb-3">Detected Web3 Provider</h4>
                  <button 
                    onClick={connectWalletDirect}
                    className="w-full p-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-3xl flex items-center justify-between text-left transition-all hover:border-[#ff0420]/30 group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center border border-slate-200 group-hover:border-[#ff0420]/30 transition-all">
                        <Coins className="text-[#ff0420]" size={24} />
                      </div>
                      <div>
                        <p className="font-extrabold text-slate-900">Injected Browser Wallet</p>
                        <p className="text-xs text-slate-400 font-medium">MetaMask, OKX, Coinbase, Rabby</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${typeof (window as any).ethereum !== 'undefined' ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
                      <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider">
                        {typeof (window as any).ethereum !== 'undefined' ? 'Detected' : 'Offline'}
                      </span>
                    </div>
                  </button>
                </div>

                {/* 2. Sandbox Emulator Options */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between pl-1">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Simulated Dev Sandbox</h4>
                    <span className="px-2.5 py-0.5 bg-yellow-50 text-yellow-700 rounded-full text-[9px] font-black uppercase tracking-widest border border-yellow-100">
                      Iframe Safe
                    </span>
                  </div>

                  {/* Persona selectors */}
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => handleConnectSimulated('0x742d35Cc6634C0532925a3b844Bc454e4438f44e')}
                      className="p-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-3xl text-left transition-all hover:border-red-400 flex flex-col justify-between h-[120px]"
                    >
                      <div>
                        <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center text-[#ff0420] text-sm font-bold mb-2">🐋</div>
                        <span className="font-bold text-slate-900 block text-sm">Alpha Whale</span>
                      </div>
                      <span className="text-xs font-mono text-slate-500">0x742d...4e</span>
                    </button>

                    <button 
                      onClick={() => handleConnectSimulated('0xF03441E04F1f602e8Eb3ab80735a79880CA05AE6')}
                      className="p-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-3xl text-left transition-all hover:border-blue-400 flex flex-col justify-between h-[120px]"
                    >
                      <div>
                        <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 text-sm font-bold mb-2">⚙️</div>
                        <span className="font-bold text-slate-900 block text-sm">Optimism Dev</span>
                      </div>
                      <span className="text-xs font-mono text-slate-500">0xF034...66</span>
                    </button>
                  </div>

                  {/* Seed generator option */}
                  <div className="p-6 bg-slate-50/50 border border-slate-200 rounded-3xl space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-600 uppercase tracking-wide">Generate Test Account</span>
                      <button 
                        onClick={generateMockKeypair}
                        disabled={isGenerating}
                        className="text-xs font-black text-[#ff0420] hover:text-black transition-colors uppercase tracking-widest flex items-center gap-1.5"
                      >
                        <RefreshCw size={12} className={isGenerating ? 'animate-spin' : ''} />
                        {isGenerating ? 'Generating...' : 'Regenerate'}
                      </button>
                    </div>

                    {generatedKeypair ? (
                      <div className="space-y-4">
                        <div className="bg-white border border-slate-200/60 p-4 rounded-2xl text-xs font-mono space-y-3 shadow-inner">
                          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                            <div>
                              <p className="text-[10px] font-black text-slate-400 uppercase mb-0.5 tracking-wider">Mnemonic Seed</p>
                              <p className="text-slate-600 leading-relaxed font-semibold">{generatedKeypair.mnemonic}</p>
                            </div>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(generatedKeypair.mnemonic);
                              }}
                              className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors"
                            >
                              <Copy size={14} />
                            </button>
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase mb-0.5 tracking-wider">Private Key</p>
                            <p className="text-slate-500 truncate max-w-[280px] font-bold">{generatedKeypair.privateKey}</p>
                          </div>
                        </div>

                        <button 
                          onClick={() => handleConnectSimulated(generatedKeypair.address)}
                          className="w-full py-3 bg-[#ff0420] text-white rounded-2xl text-xs font-black uppercase tracking-wider hover:bg-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-500/10"
                        >
                          <Plus size={14} />
                          Use Generated Account ({generatedKeypair.address.substring(0, 6)}...{generatedKeypair.address.substring(36)})
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={generateMockKeypair}
                        disabled={isGenerating}
                        className="w-full py-4 border border-dashed border-slate-300 hover:border-[#ff0420] rounded-2xl text-xs font-black text-slate-500 hover:text-[#ff0420] uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
                      >
                        <Key size={14} />
                        Instantiate Ephemeral Account
                      </button>
                    )}
                  </div>

                  {/* Custom manual 0x address entry */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1 block">Custom Address Simulator</label>
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        value={customAddressInput}
                        onChange={(e) => setCustomAddressInput(e.target.value)}
                        placeholder="0x..."
                        className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-red-100 transition-all"
                      />
                      <button 
                        onClick={() => {
                          if (customAddressInput.startsWith('0x') && customAddressInput.length === 42) {
                            handleConnectSimulated(customAddressInput);
                          } else {
                            alert('Please enter a valid Ethereum address starting with 0x (42 characters length).');
                          }
                        }}
                        className="px-5 bg-slate-900 hover:bg-black text-white text-xs font-black uppercase tracking-widest rounded-2xl transition-all"
                      >
                        Link
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
