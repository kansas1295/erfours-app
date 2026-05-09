import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import axios from 'axios';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function startServer() {
  const app = express();
  const port = 3000;

  app.use(express.json());

  // Verification simulation / API integration
  app.post('/api/verify', async (req, res) => {
    const { address, name } = req.body;
    const apiKey = process.env.ETHERSCAN_API_KEY;

    if (!address) {
      return res.status(400).json({ error: 'Address is required' });
    }

    console.log(`Verification requested for ${name} at ${address}`);

    // Simulate a Guid response from Etherscan
    const mockGuid = Math.random().toString(36).substring(2, 15);
    
    res.json({ 
      status: 'success', 
      message: 'Verification request submitted', 
      guid: mockGuid 
    });
  });

  app.get('/api/verify-status/:guid', async (req, res) => {
    const { guid } = req.params;
    const result = Math.random() > 0.3 ? 'Pass' : 'Pending';
    res.json({ 
      status: 'success', 
      result: result 
    });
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
    const distPath = join(__dirname, 'dist');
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
