# How to Run the App

## Quick Start (Easiest)

### Option 1: Use the start script (Windows)
```bash
start.bat
```

### Option 2: Use the start script (Mac/Linux)
```bash
chmod +x start.sh
./start.sh
```

### Option 3: Use Node.js start script
```bash
node start.js
```

### Option 4: Manual start
```bash
# Install dependencies (first time only)
pnpm install

# Start both backend and frontend
pnpm dev
```

## What Happens

1. **Dependencies are installed** (if needed)
2. **Environment files are created** automatically with defaults
3. **Backend starts** on http://localhost:3001
4. **Frontend starts** on http://localhost:3000

## Access the App

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

## Notes

- **MongoDB & Redis are optional** - The app will work without them for basic testing
- **In-memory cache** is used if Redis is not available
- **Provider APIs are placeholders** - Searches will return empty results until you implement real API calls

## Troubleshooting

### Port already in use
- Change `PORT=3001` in `backend/.env` for backend
- Change port in `frontend/.env.local` for frontend

### MongoDB connection error
- The app will still run, just ignore the warning
- Or install MongoDB: https://www.mongodb.com/try/download/community

### Redis connection error
- The app uses in-memory cache automatically
- Or install Redis: https://redis.io/download

### pnpm not found
```bash
npm install -g pnpm
```

