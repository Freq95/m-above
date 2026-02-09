# ✅ Amadeus API Integration - Ready to Use!

## Status: Fully Implemented

The project is **ready to use Amadeus API** as soon as you add your credentials!

## What's Implemented

✅ **OAuth2 Authentication**
- Automatic token fetching
- Token refresh logic
- Error handling

✅ **Flight Offers Search API**
- Full integration with `/v2/shopping/flight-offers`
- Supports origin, destination, dates
- Returns detailed itineraries with segments

✅ **Flight Inspiration Search API**
- Full integration with `/v1/shopping/flight-destinations`
- Used for Phase 1 exploration
- Finds cheap destinations from origin

✅ **Response Normalization**
- Converts Amadeus format to unified Itinerary model
- Handles segments, layovers, pricing
- Detects protected connections and self-transfers

✅ **Error Handling**
- Graceful fallback to Mock provider
- Detailed error logging
- Debug information

## Quick Setup (3 Steps)

### 1. Get Amadeus Credentials

1. Go to https://developers.amadeus.com/
2. Click **"Register"** and create a free account
3. Verify your email
4. Go to **"My Self-Service Workspace"**
5. Click **"Create New App"**
6. Choose **"Self-Service"** (free tier)
7. Copy your **Client ID** and **Client Secret**

### 2. Add to backend/.env

```env
AMADEUS_CLIENT_ID=your_client_id_here
AMADEUS_CLIENT_SECRET=your_client_secret_here
AMADEUS_BASE_URL=https://api.amadeus.com  # Production (default)
# For test environment: AMADEUS_BASE_URL=https://test.api.amadeus.com
```

### 3. Restart Backend

```bash
# Stop current backend (Ctrl+C)
cd backend
pnpm dev
```

## That's It! 🎉

Once you restart, the system will:
- ✅ Automatically detect Amadeus credentials
- ✅ Fetch OAuth tokens
- ✅ Start returning real flight data
- ✅ Use Flight Inspiration Search for exploration
- ✅ Use Flight Offers Search for detailed searches

## Testing

1. **Check Debug Section:**
   - Should show `Amadeus available: true`
   - Should show OAuth token fetched successfully

2. **Run a Search:**
   - Use any origin (e.g., OTP, CLJ, BUD)
   - Set destination to "ANY" for exploration
   - Or set specific destination (e.g., JFK, LHR)
   - You'll get real flight data from Amadeus test environment!

## API Endpoints Used

Based on [Amadeus Quick Start Guide](https://developers.amadeus.com/self-service/apis-docs/guides/developer-guides/quick-start/):

1. **OAuth Token:**
   ```
   POST /v1/security/oauth2/token
   ```

2. **Flight Inspiration Search (Exploration):**
   ```
   GET /v1/shopping/flight-destinations?origin=PAR&maxPrice=200
   ```

3. **Flight Offers Search (Deep Search):**
   ```
   GET /v2/shopping/flight-offers?originLocationCode=PAR&destinationLocationCode=JFK&departureDate=2024-06-01
   ```

## Production Environment (Default)

- **Base URL:** `https://api.amadeus.com` (default)
- **Full airline coverage** including low-cost carriers
- **Real-time data** with complete flight inventory
- Requires account setup and API access approval

## Test Environment

For initial testing:
1. Set `AMADEUS_BASE_URL=https://test.api.amadeus.com` in `backend/.env`
2. **Note:** Test environment has limited airline data and may not include low-cost carriers (easyJet, Ryanair, etc.)
3. Production environment has complete data including all airlines

## Troubleshooting

### "Amadeus available: false"
- Check credentials are in `backend/.env`
- Restart backend after adding credentials
- No quotes around values

### "OAuth token failed"
- Verify Client ID and Secret are correct
- Check you're using test environment URL
- Ensure account is activated

### "No results returned"
- Test environment has limited data
- Try different airports/dates
- Check API quotas in Amadeus dashboard

## All Kiwi References Removed ✅

- ❌ Kiwi provider deleted
- ❌ All Kiwi config removed
- ❌ All Kiwi references cleaned up
- ✅ Only Amadeus + Mock providers remain

