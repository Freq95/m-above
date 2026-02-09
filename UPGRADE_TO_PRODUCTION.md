# How to Upgrade Amadeus Credentials to Production

## ⚠️ Current Status

**Note:** As of January 2026, Amadeus's production upgrade flow may be temporarily unavailable. If you see the message "Due to technical issues the go to production flow is currently down. Please try again later," this is an issue on Amadeus's side.

**Workaround:** Continue using the test environment for now. The test environment still provides flight data, though with limited airline coverage.

## Overview

Your current credentials are for the **test environment** (`test.api.amadeus.com`). To access production data with full airline coverage (including low-cost carriers like easyJet, Ryanair, etc.), you need to upgrade to **production credentials**.

## Step-by-Step Upgrade Process

### 1. Log into Amadeus Developer Portal

1. Go to https://developers.amadeus.com/
2. Click **"Sign In"** and log in with your account
3. Navigate to **"My Self-Service Workspace"**

### 2. Check Your Current App Status

1. In your workspace, find your existing app
2. Check if it shows:
   - **"Test"** environment (current)
   - **"Production"** environment (what you need)

### 3. Request Production Access

⚠️ **If you see "Due to technical issues the go to production flow is currently down":**
- This is a temporary issue on Amadeus's side
- Check back in a few days
- Continue using test environment in the meantime
- Monitor Amadeus status: https://developers.amadeus.com/status

**Option A: Upgrade Existing App (Recommended)**
1. Click on your existing app
2. Look for **"Upgrade to Production"** or **"Request Production Access"** button
3. If the button is disabled or shows an error, the flow is temporarily unavailable
4. Fill out the production access request form (when available):
   - **Use Case:** Describe your application (e.g., "Flight search platform for personal use")
   - **Business Information:** Provide basic business details
   - **Expected Volume:** Estimate your API usage
   - **Terms & Conditions:** Accept production terms

**Option B: Create New Production App**
1. Click **"Create New App"**
2. Choose **"Production"** instead of "Self-Service" (test)
3. If this option is unavailable, the upgrade flow is down
4. Fill out the same information as above (when available)

### 4. Wait for Approval

- ⏱️ **Processing Time:** Usually 1-3 business days
- 📧 **Email Notification:** You'll receive an email when approved
- ✅ **Status Check:** Check your app status in the dashboard

### 5. Get Production Credentials

Once approved:
1. Go back to **"My Self-Service Workspace"**
2. Click on your production app
3. Copy the **Production Client ID** and **Production Client Secret**
   - ⚠️ **Important:** These are different from your test credentials!

### 6. Update Your Configuration

Update `backend/.env` with your new production credentials:

```env
AMADEUS_CLIENT_ID=your_production_client_id_here
AMADEUS_CLIENT_SECRET=your_production_client_secret_here
AMADEUS_BASE_URL=https://api.amadeus.com
```

**Key Changes:**
- ✅ Use **production Client ID** (different from test)
- ✅ Use **production Client Secret** (different from test)
- ✅ Set `AMADEUS_BASE_URL=https://api.amadeus.com` (production URL)

### 7. Restart Your Backend

```bash
# Stop current backend (Ctrl+C)
cd backend
pnpm dev
```

### 8. Verify Production Access

1. **Check Logs:** Should show successful OAuth token from `api.amadeus.com`
2. **Run a Search:** Try searching for routes that include low-cost carriers
3. **Check Results:** Should see more airlines including easyJet, Ryanair, Wizz Air, etc.

## Differences: Test vs Production

| Feature | Test Environment | Production Environment |
|---------|------------------|------------------------|
| **Base URL** | `https://test.api.amadeus.com` | `https://api.amadeus.com` |
| **Credentials** | Test Client ID/Secret | Production Client ID/Secret |
| **Airline Coverage** | Limited (major airlines) | Full (all airlines including LCCs) |
| **Data** | Sample/test data | Real-time live data |
| **Approval Required** | ❌ No (instant) | ✅ Yes (1-3 days) |
| **Cost** | Free | Free (self-service tier) |
| **Quotas** | Lower limits | Higher limits |

## Troubleshooting

### "Client credentials are invalid" (401 Error)

**Cause:** Using test credentials with production URL (or vice versa)

**Fix:**
- If using test credentials → Set `AMADEUS_BASE_URL=https://test.api.amadeus.com`
- If using production credentials → Set `AMADEUS_BASE_URL=https://api.amadeus.com`
- Make sure credentials match the environment URL

### "Production access not approved yet"

**Cause:** Application still pending approval

**Fix:**
- Wait for email notification from Amadeus
- Check app status in dashboard
- Contact Amadeus support if waiting > 3 business days

### "No low-cost carriers in results"

**Possible Causes:**
1. Still using test environment (limited data)
2. Production credentials not yet approved
3. Route doesn't have LCC coverage

**Fix:**
- Verify you're using production URL: `https://api.amadeus.com`
- Check that production credentials are approved
- Try different routes (e.g., Paris-Milan, London-Barcelona)

## Quick Reference

**Test Environment (Current):**
```env
AMADEUS_BASE_URL=https://test.api.amadeus.com
# Use test credentials
```

**Production Environment (After Upgrade):**
```env
AMADEUS_BASE_URL=https://api.amadeus.com
# Use production credentials
```

## Need Help?

- **Amadeus Support:** https://developers.amadeus.com/support
- **Documentation:** https://developers.amadeus.com/self-service/apis-docs
- **Community:** https://developers.amadeus.com/community

## Summary

1. ✅ Request production access in Amadeus dashboard (when available)
2. ⏱️ Wait for approval (1-3 days) - or wait for Amadeus to fix the upgrade flow
3. 📋 Copy production Client ID and Secret (once approved)
4. 🔧 Update `backend/.env` with production credentials
5. 🔄 Restart backend
6. ✈️ Enjoy full airline coverage!

## Current Workaround

**While production upgrade is unavailable:**
- ✅ Continue using test environment: `AMADEUS_BASE_URL=https://test.api.amadeus.com`
- ✅ Test environment still works and provides flight data
- ⚠️ Limited airline coverage (may not include all low-cost carriers)
- 🔄 Check back periodically for production upgrade availability
- 📧 Monitor Amadeus status page for updates

