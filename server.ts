import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import axios from 'axios';

// Compatible with both CommonJS (production build) and ES Modules (development tsx)
const currentDirname = typeof __dirname !== 'undefined'
  ? __dirname
  : (typeof import.meta !== 'undefined' && import.meta.url ? dirname(fileURLToPath(import.meta.url)) : process.cwd());

async function startServer() {
  const app = express();
  const port = 3000;

  app.use(express.json());

  // Helper to resolve API endpoint and explorer keys
  const getNetworkDetails = (networkId?: string) => {
    switch (networkId) {
      case 'tenderly':
        return {
          apiUrl: 'https://api.etherscan.io/api',
          apiKey: process.env.ETHERSCAN_API_KEY,
          name: 'Tenderly Virtual Explorer'
        };
      case 'optimism':
        return {
          apiUrl: 'https://api-optimistic.etherscan.io/api',
          apiKey: process.env.OPTIMISTIC_ETHERSCAN_API_KEY || process.env.ETHERSCAN_API_KEY,
          name: 'Optimistic Etherscan'
        };
      case 'arbitrum':
        return {
          apiUrl: 'https://api.arbiscan.io/api',
          apiKey: process.env.ARBISCAN_API_KEY || process.env.ETHERSCAN_API_KEY,
          name: 'Arbiscan'
        };
      case 'base':
        return {
          apiUrl: 'https://api.basescan.org/api',
          apiKey: process.env.BASESCAN_API_KEY || process.env.ETHERSCAN_API_KEY,
          name: 'Basescan'
        };
      case 'polygon':
        return {
          apiUrl: 'https://api.polygonscan.com/api',
          apiKey: process.env.POLYGON_API_KEY || process.env.ETHERSCAN_API_KEY,
          name: 'Polygonscan'
        };
      case 'ethereum':
      default:
        return {
          apiUrl: 'https://api.etherscan.io/api',
          apiKey: process.env.ETHERSCAN_API_KEY,
          name: 'Etherscan'
        };
    }
  };

  // Verification simulation / API integration
  app.post('/api/verify', async (req, res) => {
    const { address, name, network } = req.body;
    const { apiUrl, apiKey, name: explorerName } = getNetworkDetails(network);

    if (!address) {
      return res.status(400).json({ error: 'Address is required' });
    }

    if (!apiKey) {
      // Fallback to simulation if no API key is provided
      const mockGuid = Math.random().toString(36).substring(2, 15);
      return res.json({ 
        status: 'success', 
        message: `Simulation: API Key missing, falling back to mock verification on ${explorerName}`, 
        guid: mockGuid 
      });
    }

    try {
      // In a real scenario, this might involve submitting source code.
      const response = await axios.get(apiUrl, {
        params: {
          module: 'contract',
          action: 'getsourcecode',
          address: address,
          apikey: apiKey
        }
      });

      if (response.data.status === '1' && response.data.result[0].ABI !== 'Contract source code not verified') {
        return res.json({ 
          status: 'success', 
          message: `Already verified on ${explorerName}`, 
          verified: true 
        });
      }

      res.json({ 
        status: 'success', 
        message: `Contract is not verified on ${explorerName}`, 
        verified: false,
        guid: 'not-needed-already-checked'
      });

    } catch (error: any) {
      console.error('Explorer API Error:', error.message);
      res.status(500).json({ error: `Failed to communicate with ${explorerName} API` });
    }
  });

  app.get('/api/verify-status/:address', async (req, res) => {
    const { address } = req.params;
    const { network } = req.query;
    const { apiUrl, apiKey } = getNetworkDetails(network as string | undefined);

    if (!apiKey) {
      const result = Math.random() > 0.3 ? 'Pass' : 'Pending';
      return res.json({ status: 'success', result: result });
    }

    try {
      const response = await axios.get(apiUrl, {
        params: {
          module: 'contract',
          action: 'getsourcecode',
          address: address,
          apikey: apiKey
        }
      });

      if (response.data.status === '1' && response.data.result[0].ABI !== 'Contract source code not verified') {
        res.json({ status: 'success', result: 'Pass' });
      } else {
        res.json({ status: 'success', result: 'Fail' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to check status' });
    }
  });

  // API routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', network: 'optimism' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = join(currentDirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(join(distPath, 'index.html'));
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
