#!/bin/bash

echo "🚀 Starting M-Above Flight Search Platform..."
echo ""

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo "❌ pnpm is not installed. Please install it first:"
    echo "   npm install -g pnpm"
    exit 1
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    pnpm install
fi

# Create .env files if they don't exist
if [ ! -f "backend/.env" ]; then
    echo "📝 Creating backend/.env..."
    cat > backend/.env << EOF
PORT=3001
NODE_ENV=development
# MongoDB is optional - leave empty to skip connection
# MONGODB_URI=mongodb://localhost:27017/m-above
MONGODB_URI=
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
AMADEUS_CLIENT_ID=
AMADEUS_CLIENT_SECRET=
AMADEUS_BASE_URL=https://api.amadeus.com
# For test environment, use: AMADEUS_BASE_URL=https://test.api.amadeus.com
EOF
fi

if [ ! -f "frontend/.env.local" ]; then
    echo "📝 Creating frontend/.env.local..."
    echo "NEXT_PUBLIC_API_URL=http://localhost:3001" > frontend/.env.local
fi

echo ""
echo "✅ Configuration ready!"
echo ""
echo "⚠️  Note: MongoDB and Redis are optional for basic testing."
echo "   The app will use in-memory cache if Redis is not available."
echo ""
echo "🌐 Starting servers..."
echo "   Backend: http://localhost:3001"
echo "   Frontend: http://localhost:3000"
echo ""

# Start both servers
pnpm dev

