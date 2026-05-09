import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { 
  Activity, 
  Terminal, 
  History, 
  Shield, 
  Cpu, 
  Send, 
  RefreshCw,
  ExternalLink,
  Wallet,
  Settings,
  Layers,
  ChevronRight,
  Database,
  Coins,
  CircleDollarSign,
  X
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
    contract1: 'unverified' | 'verifying' | 'verified';
    contract2: 'unverified' | 'verifying' | 'verified';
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
    value: '0',
    name: 'None',
    loading: false,
    error: null,
    verification: {
      contract1: 'unverified',
      contract2: 'verified',
    },
    transactions: [
      { id: '1', hash: '0x3ef...a21', method: 'setName', sender: '0x742...f44', recipient: CONTRACT2_ADDRESS, value: 'Optimism Project Registry', status: 'confirmed', timestamp: Date.now() - 3600000 },
      { id: '2', hash: '0x1ab...f82', method: 'setValue', sender: '0x742...f44', recipient: CONTRACT1_ADDRESS, value: '452', status: 'confirmed', timestamp: Date.now() - 86400000 },
    ],
    customContracts: [],
  });

  const [newValue, setNewValue] = useState('');
  const [newName, setNewName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [stakingToken, setStakingToken] = useState<Token | null>(null);
  const [stakingAmount, setStakingAmount] = useState('');

  // Mock checking verification status
  const checkVerification = (address: string) => {
    // In a real app, you would query Etherscan API
    window.open(`https://optimistic.etherscan.io/address/${address}#code`, '_blank');
  };

  const handleVerify = async (contractKey: 'contract1' | 'contract2') => {
    const address = contractKey === 'contract1' ? CONTRACT1_ADDRESS : CONTRACT2_ADDRESS;
    const name = contractKey === 'contract1' ? 'Value Controller' : 'Identity Registry';

    setContractState(prev => ({
      ...prev,
      verification: { ...prev.verification, [contractKey]: 'verifying' }
    }));
    
    try {
      // 1. Submit for verification
      const submitRes = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address, name })
      });
      
      const { guid } = await submitRes.json();
      
      if (!guid) throw new Error('Failed to get GUID');

      // 2. Poll for status
      let attempts = 0;
      const poll = async () => {
        if (attempts > 10) throw new Error('Verification timed out');
        attempts++;
        
        const statusRes = await fetch(`/api/verify-status/${guid}`);
        const { result } = await statusRes.json();
        
        if (result === 'Pass') {
          setContractState(prev => ({
            ...prev,
            verification: { ...prev.verification, [contractKey]: 'verified' }
          }));
        } else if (result === 'Fail') {
          throw new Error('Verification failed on Etherscan');
        } else {
          // Keep polling
          setTimeout(poll, 2000);
        }
      };

      setTimeout(poll, 2000);

    } catch (err: any) {
      console.error(err);
      setContractState(prev => ({
        ...prev,
        error: `Verification failed: ${err.message}`,
        verification: { ...prev.verification, [contractKey]: 'unverified' }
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
        sender: '0x742...f44', // Mock sender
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
        sender: '0x742...f44', // Mock sender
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

          <button className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-sm">
            <Wallet size={16} />
            Connect Wallet
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' || activeTab === 'contracts' ? (
            <motion.div
              key="main-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="flex flex-col gap-10"
            >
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
                  { label: 'Contract1 State', value: contractState.value, color: 'red', icon: Database },
                  { label: 'Contract2 Label', value: contractState.name, color: 'purple', icon: Shield },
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

              {/* Main Interaction Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 space-y-8">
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
                          <div 
                            onClick={() => checkVerification(CONTRACT1_ADDRESS)}
                            className={`px-3 py-1 text-[10px] font-black uppercase rounded-lg border cursor-pointer transition-all ${
                              contractState.verification.contract1 === 'verified' 
                                ? 'bg-green-50 text-green-600 border-green-100 hover:bg-green-100' 
                                : contractState.verification.contract1 === 'verifying' 
                                ? 'bg-yellow-50 text-yellow-600 border-yellow-100 animate-pulse'
                                : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {contractState.verification.contract1 === 'verified' ? 'Verified' : contractState.verification.contract1 === 'verifying' ? 'Verifying...' : 'Unverified'}
                          </div>
                          {contractState.verification.contract1 === 'unverified' && (
                            <button 
                              onClick={() => handleVerify('contract1')}
                              className="text-[10px] text-blue-600 font-bold hover:underline"
                            >
                              Verify Now
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="bg-slate-50 rounded-2xl p-6 mb-8 border border-slate-100">
                        <div className="flex justify-between items-baseline mb-2">
                          <span className="text-xs font-black uppercase tracking-widest text-slate-400">Current State</span>
                          <span className="text-xs font-bold text-slate-400">uint256</span>
                        </div>
                        <div className="text-4xl font-black text-slate-900">
                          {contractState.loading ? "---" : contractState.value}
                        </div>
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
                            <p className="text-xs font-mono text-slate-400">Contract2: {CONTRACT2_ADDRESS.slice(0, 6)}...{CONTRACT2_ADDRESS.slice(-4)}</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                           <div 
                            onClick={() => checkVerification(CONTRACT2_ADDRESS)}
                            className={`px-3 py-1 text-[10px] font-black uppercase rounded-lg border cursor-pointer transition-all ${
                              contractState.verification.contract2 === 'verified' 
                                ? 'bg-green-50 text-green-600 border-green-100 hover:bg-green-100' 
                                : contractState.verification.contract2 === 'verifying' 
                                ? 'bg-yellow-50 text-yellow-600 border-yellow-100 animate-pulse'
                                : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {contractState.verification.contract2 === 'verified' ? 'Verified' : contractState.verification.contract2 === 'verifying' ? 'Verifying...' : 'Unverified'}
                          </div>
                          {contractState.verification.contract2 === 'unverified' && (
                            <button 
                              onClick={() => handleVerify('contract2')}
                              className="text-[10px] text-blue-600 font-bold hover:underline"
                            >
                              Verify Now
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="bg-slate-50 rounded-2xl p-6 mb-8 border border-slate-100">
                        <div className="flex justify-between items-baseline mb-2">
                          <span className="text-xs font-black uppercase tracking-widest text-slate-400">Current State</span>
                          <span className="text-xs font-bold text-slate-400">string</span>
                        </div>
                        <div className="text-2xl font-black text-slate-900 overflow-hidden text-ellipsis whitespace-nowrap">
                          {contractState.loading ? "---" : contractState.name}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="block text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Set New Identity</label>
                        <div className="relative">
                          <input 
                            type="text" 
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="Enter label string..."
                            className="w-full bg-slate-100 border border-slate-200 rounded-2xl px-5 py-4 text-slate-900 font-bold focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-600 transition-all placeholder:text-slate-400"
                          />
                          <button 
                            disabled={isProcessing || !newName}
                            onClick={handleUpdateName}
                            className="absolute right-2 top-2 bottom-2 bg-blue-600 text-white px-6 rounded-xl font-bold flex items-center gap-2 hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed group shadow-lg shadow-blue-500/20"
                          >
                            {isProcessing ? <RefreshCw className="animate-spin" size={18} /> : <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />}
                            <span>Update</span>
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium px-2 italic">
                          * Maximum 32 characters for gas efficiency.
                        </p>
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
          ) : activeTab === 'explorer' ? (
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
                  {MOCK_TOKENS.map((token) => (
                    <motion.div
                      key={token.id}
                      whileHover={{ scale: 1.01 }}
                      className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 ${token.color} rounded-xl flex items-center justify-center text-white shadow-lg`}>
                          <span className="font-black text-sm">{token.symbol}</span>
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900">{token.name}</h4>
                          <p className="text-sm font-bold text-slate-400">{token.balance} {token.symbol}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setStakingToken(token)}
                        className="px-6 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-[#ff0420] hover:text-white hover:border-[#ff0420] transition-all shadow-sm group-hover:shadow-md"
                      >
                        Stake
                      </button>
                    </motion.div>
                  ))}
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
                      {MOCK_TOKENS.map((token) => {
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
          ) : activeTab === 'import' ? (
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

                <form className="space-y-6" onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const name = formData.get('name') as string;
                  const address = formData.get('address') as string;
                  const abiStr = formData.get('abi') as string;

                  try {
                    const abi = JSON.parse(abiStr);
                    const newContract: CustomContract = {
                      id: Math.random().toString(36).substring(7),
                      name,
                      address,
                      abi
                    };
                    setContractState(prev => ({
                      ...prev,
                      customContracts: [...prev.customContracts, newContract]
                    }));
                    setActiveTab('contracts');
                  } catch (err) {
                    alert("Invalid JSON ABI");
                  }
                }}>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Alias Name</label>
                    <input 
                      name="name"
                      required
                      placeholder="e.g. My Custom Token"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 font-bold focus:outline-none focus:ring-4 focus:ring-red-100 transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Contract Address</label>
                    <input 
                      name="address"
                      required
                      placeholder="0x..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 font-mono font-bold focus:outline-none focus:ring-4 focus:ring-red-100 transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">JSON ABI</label>
                    <textarea 
                      name="abi"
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
          ) : activeTab === 'history' ? (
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
                  <button className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-sm font-bold bg-white hover:bg-slate-50 transition-all">
                    Export JSON
                  </button>
                  <button className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all">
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
                      {contractState.transactions.map((tx) => (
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
          ) : (
            <motion.div
              key="fallback"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-center min-h-[400px] bg-white rounded-[2rem] border-2 border-dashed border-slate-200"
            >
              <div className="text-center">
                <Terminal size={48} className="mx-auto text-slate-200 mb-4" />
                <h4 className="text-xl font-bold text-slate-900">Module Under Construction</h4>
                <p className="text-slate-400">This feature is scheduled for the next release.</p>
                <button onClick={() => setActiveTab('overview')} className="mt-4 px-6 py-2 bg-[#ff0420] text-white rounded-xl font-bold text-sm">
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
                    <button className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-[#ff0420] hover:text-black transition-colors uppercase">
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
                      sender: '0x742...f44',
                      recipient: 'Staking Pool V1',
                      value: `${stakingAmount} ${stakingToken.symbol}`,
                      status: 'confirmed',
                      timestamp: Date.now()
                    };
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
    </div>
  );
}
