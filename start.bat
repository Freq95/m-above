@echo off
echo 🚀 Starting M-Above Flight Search Platform...
echo.

REM Check if pnpm is installed
where pnpm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ pnpm is not installed. Please install it first:
    echo    npm install -g pnpm
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo 📦 Installing dependencies...
    call pnpm install
)

REM Create .env files if they don't exist
if not exist "backend\.env" (
    echo 📝 Creating backend\.env...
    (
        echo PORT=3001
        echo NODE_ENV=development
        echo # MongoDB is optional - leave empty to skip connection
        echo # MONGODB_URI=mongodb://localhost:27017/m-above
        echo MONGODB_URI=
        echo REDIS_HOST=localhost
        echo REDIS_PORT=6379
        echo REDIS_PASSWORD=
        echo AMADEUS_CLIENT_ID=
        echo AMADEUS_CLIENT_SECRET=
        echo AMADEUS_BASE_URL=https://api.amadeus.com
        echo # For test environment, use: AMADEUS_BASE_URL=https://test.api.amadeus.com
    ) > backend\.env
)

if not exist "frontend\.env.local" (
    echo 📝 Creating frontend\.env.local...
    echo NEXT_PUBLIC_API_URL=http://localhost:3001 > frontend\.env.local
)

echo.
echo ✅ Configuration ready!
echo.
echo ⚠️  Note: MongoDB and Redis are optional for basic testing.
echo    The app will use in-memory cache if Redis is not available.
echo.
echo 🌐 Starting servers...
echo    Backend: http://localhost:3001
echo    Frontend: http://localhost:3000
echo.

REM Start both servers
call pnpm dev

