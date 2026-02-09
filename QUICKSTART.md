# Quick Start Guide

## Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0
- MongoDB (local or Atlas)
- Redis (local or cloud)

## Installation

```bash
# Install dependencies for all workspaces
pnpm install
```

## Environment Setup

### Backend

1. Copy `backend/.env.example` to `backend/.env`
2. Configure:
   - `MONGODB_URI` - MongoDB connection string
   - `REDIS_HOST` and `REDIS_PORT` - Redis connection
   - `AMADEUS_CLIENT_ID` and `AMADEUS_CLIENT_SECRET` - Amadeus API credentials (optional)

### Frontend

1. Copy `frontend/.env.example` to `frontend/.env.local`
2. Set `NEXT_PUBLIC_API_URL` to your backend URL (default: `http://localhost:3001`)

## Running the Application

### Development Mode

```bash
# Run both backend and frontend
pnpm dev

# Or run separately:
cd backend && pnpm dev    # Backend on http://localhost:3001
cd frontend && pnpm dev   # Frontend on http://localhost:3000
```

### Production Build

```bash
pnpm build
```

## Testing the API

### Health Check

```bash
curl http://localhost:3001/health
curl http://localhost:3001/search/health
```

### Search Example

```bash
curl -X POST http://localhost:3001/search \
  -H "Content-Type: application/json" \
  -d '{
    "originPools": [
      {
        "country": "Romania",
        "airports": ["OTP", "CLJ"]
      }
    ],
    "destination": "ANY",
    "dateRange": {
      "startDate": "2024-06-01",
      "endDate": "2024-06-30"
    },
    "constraints": {
      "maxLayoverHours": 48,
      "minLayoverHours": 1.5,
      "maxStops": 2,
      "allowSelfTransfer": false
    }
  }'
```

## Project Structure

```
m-above/
├── backend/                 # NestJS API server
│   ├── src/
│   │   ├── modules/
│   │   │   ├── search/      # Search orchestration
│   │   │   ├── providers/   # API provider integrations
│   │   │   ├── normalizer/  # Itinerary normalization
│   │   │   ├── filters/     # Result filtering
│   │   │   ├── ranking/     # Result ranking
│   │   │   ├── cache/       # Caching layer
│   │   │   ├── config/      # Configuration
│   │   │   └── llm/         # LLM orchestrator (stub)
│   │   └── types/           # TypeScript types
│   └── package.json
├── frontend/                # Next.js web app
│   ├── app/                 # Next.js app directory
│   ├── components/          # React components
│   └── types/               # TypeScript types
└── ROADMAP.md              # Development roadmap
```

## Next Steps

1. **Configure API Providers**: Add your Amadeus and/or Kiwi API credentials
2. **Test Provider Integration**: Implement actual API calls (currently placeholders)
3. **Set up MongoDB**: Create database and collections
4. **Configure Redis**: Set up caching
5. **Review ROADMAP.md**: See detailed development plan

## Troubleshooting

### Backend won't start
- Check MongoDB connection
- Verify Redis is running
- Check environment variables

### Frontend can't connect to backend
- Verify `NEXT_PUBLIC_API_URL` is correct
- Check CORS settings in backend
- Ensure backend is running

### No search results
- Provider APIs are currently placeholders - implement actual API calls
- Check provider credentials are configured
- Review provider logs for errors

