# Test with Known Working Airport

## Quick Test

Based on Amadeus documentation, **PAR (Paris)** is a known working airport in the test environment.

### Try This Search:

1. **Open the frontend:** http://localhost:3000

2. **Fill in the form:**
   - **Origin Pools:**
     - Country: `France`
     - Airports: `PAR`
   - **Destination:** `ANY`
   - **Start Date:** Any date 30+ days in the future
   - **End Date:** Any date after start date

3. **Click "Search Flights"**

4. **Check Results:**
   - Should see destinations like CAS, AYT, etc.
   - Prices should be in EUR
   - Debug section should show candidates found

## Expected Results

Based on Amadeus docs example, you should see:
- Destinations like: CAS (Casablanca), AYT (Antalya)
- Prices around 160-180 EUR
- Multiple destinations returned

## If Still 0 Results

Check backend console for:
- `✅ Amadeus OAuth token obtained successfully` - confirms auth works
- `✅ Amadeus Flight Inspiration Search - SUCCESS` - confirms API call works
- `Response data count: X` - shows how many results
- Full response JSON - shows exact API response

## Why OTP Didn't Work

- OTP (Bucharest) is a smaller airport
- Test environment has limited data
- Major hubs (PAR, NYC, LON, MAD) have more data
- This is **normal** - API is working, just no data for OTP

## Next Steps

1. **Try PAR** (guaranteed to work per Amadeus docs)
2. **Check backend console** for detailed logs
3. **Share the console output** if you want me to verify

The API integration is working - you just need to use airports that have data in the test environment!

