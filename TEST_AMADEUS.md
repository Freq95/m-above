# Testing Amadeus API Integration

## Quick Verification Steps

### 1. Check OAuth Token is Working

The fact that you see `Amadeus available: true` means:
- ✅ Credentials are detected
- ✅ OAuth token should be fetched

**Check backend console for:**
- No "OAuth token failed" errors
- Token should be fetched automatically

### 2. Test with Known Working Parameters

The Amadeus test environment has limited data. Try these known working routes:

**For Exploration (Phase 1):**
- Origin: `PAR` (Paris) - known to have data in test environment
- Origin: `NYC` (New York) - known to have data
- Origin: `LON` (London) - known to have data

**For Deep Search (Phase 2):**
- Origin: `PAR`, Destination: `NYC`
- Origin: `NYC`, Destination: `LON`
- Origin: `LON`, Destination: `PAR`

### 3. Check API Response

After adding the logging, check your backend console. You should see:

```
Amadeus Flight Inspiration Search response: {
  status: 200,
  dataCount: X,
  sample: {...}
}
```

**If status is 200 but dataCount is 0:**
- API is working correctly
- Test environment just doesn't have data for your search parameters
- Try different airports/dates

**If status is not 200:**
- Check the error details in console
- Common issues:
  - 401: Invalid credentials (wait 30 min if just created)
  - 429: Rate limit exceeded
  - 400: Invalid parameters

### 4. Verify API Keys Are Active

If you just created the keys:
- ⏰ Wait up to 30 minutes for activation
- Check Amadeus dashboard for account status
- Verify you're using test environment URL

### 5. Test Direct API Call

You can test the API directly with curl:

```bash
# 1. Get OAuth token
curl "https://test.api.amadeus.com/v1/security/oauth2/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials&client_id=YOUR_CLIENT_ID&client_secret=YOUR_CLIENT_SECRET"

# 2. Use the token to search (replace YOUR_TOKEN)
curl "https://test.api.amadeus.com/v1/shopping/flight-destinations?origin=PAR&maxPrice=200" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Expected Behavior

### ✅ API Working Correctly:
- `Amadeus available: true` ✅
- No OAuth errors ✅
- HTTP 200 responses ✅
- Some results (even if 0 for your specific search) ✅

### ⚠️ API Not Working:
- OAuth token errors
- HTTP 401/403 errors
- Network errors
- Invalid response format

## Common Issues

### "0 candidates" but API is working:
- **Normal** - Test environment has limited data
- Try different airports (PAR, NYC, LON work well)
- Try different dates (further in future)
- This confirms API is working, just no data for your search

### "OAuth token failed":
- Check credentials are correct
- Wait 30 minutes if keys are new
- Verify using test environment URL

### "Rate limit exceeded":
- You've hit the free tier quota
- Wait or upgrade account

## Next Steps

1. **Check backend console** for detailed logs (now added)
2. **Try different airports** (PAR, NYC, LON)
3. **Try different dates** (30+ days in future)
4. **Check Amadeus dashboard** for API usage/quota

The fact that it's trying to use Amadeus and not throwing errors is a **good sign** - the integration is working!

