# M-Above: Flight Search Platform

A production-ready flight search platform optimized for multi-origin searches, flexible dates, stopovers, and intelligent itinerary ranking.

## Features

- **Multi-origin search** (e.g., Romania, Hungary, Serbia)
- **Flexible date ranges** with ± flexibility
- **Stopover support** (up to 48 hours)
- **Multi-stop itineraries** (max 2-3 stops)
- **Self-transfer detection** (protected vs unprotected connections)
- **Price-first ranking** with intelligent scoring
- **2-phase search** (exploration + deep search)
- **Redis caching** for performance
- **Clean API layer** with NestJS
- **LLM-ready orchestration** layer

## Architecture

```
m-above/
├── backend/          # NestJS API server
├── frontend/         # Next.js web application
└── shared/           # Shared types and utilities
```

## Tech Stack

- **Backend**: Node.js + TypeScript + NestJS
- **Frontend**: Next.js + TypeScript
- **Database**: MongoDB
- **Cache**: Redis
- **Package Manager**: pnpm
- **Deployment**: Vercel

## Getting Started

### Quick Start (Easiest Way)

**Windows:**
```bash
start.bat
```

**Mac/Linux:**
```bash
chmod +x start.sh
./start.sh
```

**Or use Node.js:**
```bash
node start.js
```

**Or manually:**
```bash
pnpm install
pnpm dev
```

### Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0
- MongoDB (optional - app works without it)
- Redis (optional - uses in-memory cache if not available)

### What Gets Created Automatically

- `backend/.env` - Backend configuration
- `frontend/.env.local` - Frontend configuration

### Access the App

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

See [RUN.md](./RUN.md) for detailed instructions.

## Project Structure

See [ROADMAP.md](./ROADMAP.md) for detailed architecture and next steps.

