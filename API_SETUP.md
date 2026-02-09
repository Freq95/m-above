# API Provider Setup Guide

## Current Status

The flight search platform is ready to use **Amadeus for Developers** API. Once you add your API credentials, the system will automatically start fetching real flight data.

## Available Providers

### Amadeus for Developers (Recommended)

**Why Amadeus?**
- ✅ Free test/sandbox environment
- ✅ No MAU requirements for testing
- ✅ Industry standard API
- ✅ Good documentation
- ✅ OAuth authentication
- ✅ Ready to use - just add credentials!

**Setup:**
1. Sign up at https://developers.amadeus.com/
2. Click "Register" and create a free account
3. Go to "My Self-Service Workspace"
4. Click "Create New App"
5. Choose "Self-Service" (free tier)
6. Copy your **Client ID** and **Client Secret**

7. Add to `backend/.env`:
   ```env
   AMADEUS_CLIENT_ID=your_client_id_here
   AMADEUS_CLIENT_SECRET=your_client_secret_here
   AMADEUS_BASE_URL=https://api.amadeus.com  # Production environment (default)
   # For test environment, use: AMADEUS_BASE_URL=https://test.api.amadeus.com
   ```

8. Restart the backend:
   ```bash
   # Stop current backend (Ctrl+C)
   cd backend
   pnpm dev
   ```

**API Documentation:** 
- Quick Start: https://developers.amadeus.com/self-service/apis-docs/guides/developer-guides/quick-start/
- Flight Offers Search: https://developers.amadeus.com/self-service/category/air/api-doc/flight-offers-search
- Flight Inspiration Search: https://developers.amadeus.com/self-service/category/air/api-doc/flight-inspiration-search

**Production Environment (Default):**
- Base URL: `https://api.amadeus.com`
- Real-time data with full airline coverage
- Includes low-cost carriers (easyJet, Ryanair, etc.)
- Requires account setup and approval
- Higher quotas

**Test Environment:**
- Base URL: `https://test.api.amadeus.com`
- Set `AMADEUS_BASE_URL=https://test.api.amadeus.com` in `.env`
- Limited airline data (may not include low-cost carriers)
- Free tier available
- Good for initial testing

## Quick Start

1. **Get API Credentials:**
   - Go to https://developers.amadeus.com/
   - Register and create a free account
   - Create a new app in "My Self-Service Workspace"
   - Copy your **Client ID** and **Client Secret**

2. **Configure:**
   ```bash
   # Edit backend/.env
   AMADEUS_CLIENT_ID=your_client_id_here
   AMADEUS_CLIENT_SECRET=your_client_secret_here
   AMADEUS_BASE_URL=https://api.amadeus.com  # Production (default)
   # Or for testing: AMADEUS_BASE_URL=https://test.api.amadeus.com
   ```

3. **Restart backend:**
   ```bash
   # Stop current backend (Ctrl+C)
   cd backend
   pnpm dev
   ```

4. **Test:**
   - Run a search in the frontend
   - Check debug section - should show `Amadeus available: true`
   - You should see real flight data from Amadeus test environment

## Implementation Status

### ✅ Ready to Use
- ✅ OAuth2 token authentication implemented
- ✅ Flight Offers Search API integration
- ✅ Flight Inspiration Search API integration (for exploration)
- ✅ Response normalization
- ✅ Error handling
- ✅ Token refresh logic

### How It Works

1. **OAuth Token:** Automatically fetches and refreshes access tokens
2. **Exploration (Phase 1):** Uses Flight Inspiration Search to find cheap destinations
3. **Deep Search (Phase 2):** Uses Flight Offers Search for detailed itineraries
4. **Normalization:** Converts Amadeus response format to unified Itinerary model

## Testing Without API Keys

If you don't have Amadeus credentials yet:
- Set `ENABLE_MOCK_PROVIDER=true` in `backend/.env`
- Mock provider will return sample data
- Note: Mock provider is disabled by default in production mode

## Debug Information

When you run a search, check the debug section to see:
- Which providers are available
- OAuth token status
- API call results
- Any errors that occurred
- Step-by-step execution flow

## Troubleshooting

### "Amadeus available: false"
- Check that `AMADEUS_CLIENT_ID` and `AMADEUS_CLIENT_SECRET` are set in `backend/.env`
- Restart backend after adding credentials
- Verify credentials format (no quotes, no spaces)

### "OAuth token failed"
- Verify your Client ID and Secret are correct
- Check that you're using the test environment URL
- Ensure your Amadeus account is activated

### "Provider returned 0 itineraries"
- Check API rate limits (test environment has quotas)
- Verify search parameters (dates, airports)
- Check Amadeus API status
- Review error details in debug section

### "API call failed"
- Check internet connection
- Verify API endpoint URLs
- Check API key permissions
- Review error details in debug section

## Next Steps

1. **Get Amadeus credentials** (see Quick Start above)
2. **Add credentials to backend/.env**
3. **Restart backend**
4. **Test with real searches**

The system is fully ready - just add your credentials and it will work!
