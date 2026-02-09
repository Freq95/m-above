const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting M-Above Flight Search Platform...\n');

// Create .env files if they don't exist
if (!fs.existsSync('backend/.env')) {
  console.log('📝 Creating backend/.env...');
  fs.writeFileSync('backend/.env', `PORT=3001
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
`);
}

if (!fs.existsSync('frontend/.env.local')) {
  console.log('📝 Creating frontend/.env.local...');
  fs.writeFileSync('frontend/.env.local', 'NEXT_PUBLIC_API_URL=http://localhost:3001\n');
}

console.log('✅ Configuration ready!\n');
console.log('⚠️  Note: MongoDB and Redis are optional for basic testing.');
console.log('   The app will use in-memory cache if Redis is not available.\n');
console.log('🌐 Starting servers...');
console.log('   Backend: http://localhost:3001');
console.log('   Frontend: http://localhost:3000\n');

// Start backend
const backend = spawn('pnpm', ['--filter', 'backend', 'dev'], {
  stdio: 'inherit',
  shell: true,
});

// Start frontend
const frontend = spawn('pnpm', ['--filter', 'frontend', 'dev'], {
  stdio: 'inherit',
  shell: true,
});

// Handle exit
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down servers...');
  backend.kill();
  frontend.kill();
  process.exit();
});

