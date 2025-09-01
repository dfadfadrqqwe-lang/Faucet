# Overview

This is a **Somnia Testnet Faucet** - a web application that distributes test tokens to developers for testing purposes on the Somnia blockchain network. The application validates wallet eligibility based on transaction history and implements rate limiting to prevent abuse. Users can connect their MetaMask wallets, check eligibility, and claim test tokens with a modern, responsive interface.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React + TypeScript**: Built with React 18 using functional components and hooks for state management
- **Shadcn/ui Components**: Utilizes a comprehensive design system with Radix UI primitives for accessibility
- **TailwindCSS**: CSS framework with custom design tokens and dark mode support
- **React Query**: Handles API state management, caching, and synchronization with automatic refetching
- **Wouter**: Lightweight client-side routing solution
- **Vite**: Development server and build tool with HMR support

## Backend Architecture
- **Express.js**: RESTful API server with middleware for logging, error handling, and request parsing
- **TypeScript**: Full type safety across the entire backend codebase
- **Modular Services**: Clean separation between web3 operations, database storage, and business logic
- **Error Handling**: Centralized error handling with proper HTTP status codes and user-friendly messages

## Database Design
- **PostgreSQL**: Primary database with connection pooling via Neon serverless
- **Drizzle ORM**: Type-safe database operations with schema validation
- **Schema Structure**:
  - `users`: Basic user authentication (username/password)
  - `claims`: Token claim records with transaction tracking
  - `walletEligibility`: Cached wallet validation data with transaction counts
  - `faucetStats`: Daily aggregated statistics for analytics

## Web3 Integration
- **Ethers.js**: Blockchain interaction library for both frontend and backend
- **MetaMask Integration**: Wallet connection with automatic network switching to Somnia testnet
- **Transaction Validation**: Real-time checking of wallet transaction counts for eligibility
- **Token Distribution**: Automated token transfers with proper error handling and retry logic

## Business Logic
- **Eligibility System**: Requires minimum 98 transactions for regular users, 1000+ for VIP status
- **Rate Limiting**: 24-hour cooldown period between claims per wallet
- **Amount Control**: 0.5 STT for regular users, 1 STT for VIP users
- **Balance Limits**: Regular users max 6 STT, VIP users max 200 STT
- **Status Tracking**: Real-time monitoring of faucet balance and operational status
- **Security**: No eligibility criteria exposed on frontend to prevent abuse

## Security & Validation
- **Input Validation**: Zod schemas for all API endpoints and form inputs
- **IP Tracking**: Logs IP addresses for claim monitoring and abuse prevention
- **Wallet Validation**: Ethereum address format verification
- **Error Boundaries**: Graceful error handling throughout the application

# External Dependencies

## Database Services
- **Neon Database**: Serverless PostgreSQL with connection pooling
- **Drizzle Kit**: Database migrations and schema management

## Blockchain Infrastructure
- **Somnia Network**: Target blockchain for token distribution
- **Ethereum JSON-RPC**: Standard blockchain communication protocol
- **MetaMask**: Required wallet provider for user interactions

## Development Tools
- **Replit**: Development environment with specific plugins and runtime error handling
- **ESBuild**: Fast bundling for production builds
- **PostCSS**: CSS processing with Autoprefixer for browser compatibility

## UI Libraries
- **Recharts**: Data visualization for claims analytics and statistics
- **React Hook Form**: Form management with validation
- **Lucide React**: Consistent icon library throughout the interface
- **Date-fns**: Date manipulation and formatting utilities