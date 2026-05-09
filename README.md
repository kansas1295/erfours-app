# Optimism Dashboard

A specialized dashboard for interacting with smart contracts on the Optimism network.

## Features

- **Protocol Overview**: Real-time stats on network throughput and gas savings.
- **Contract Controllers**: Directly interact with deployed contracts (Value Controller and Identity Registry).
- **Verification Flow**: Integrated simulation of the Etherscan contract verification process.
- **Transaction History**: Audit trail of all actions performed through the dashboard.
- **Responsive Design**: Built with Tailwind CSS and Framer Motion for a polished experience.

## Getting Started

### Prerequisites

- Node.js (v18+)
- npm

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

### Development

The project uses a custom Express server with Vite middleware to handle both API routes and frontend assets.

Run the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:3000`.

### Environment Variables

Copy `.env.example` to `.env` and fill in the required values:
- `ETHERSCAN_API_KEY`: Your Etherscan API key for contract verification.

## Deployment

The app is container-ready and follows the standard Node.js deployment patterns.

1. Build the frontend:
   ```bash
   npm run build
   ```
2. Start the production server:
   ```bash
   npm start
   ```

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Framer Motion, Lucide React.
- **Backend**: Node.js, Express, tsx.
- **Styling**: Tailwind CSS.
- **Build Tool**: Vite.
