# Dashboard Search Logic - Explained Simply

## What the Search Does (Step by Step)

Imagine you want to fly from **Paris (TSR)** to **Dubai (DXB)** and back. You need to be in Dubai on **April 23rd**, and you want to see trips that are 3-6 days long.

### The Search Process:

1. **First, try direct flights (0 stops)**
   - Search: "TSR → DXB, no stops, arrive before April 23"
   - Search: "DXB → TSR, no stops, depart after April 23"
   - Try this for 3-day trips, 4-day trips, 5-day trips, 6-day trips
   - For each trip length, try many different departure dates

2. **Then, try 1-stop flights**
   - Same process, but flights can have 1 stop

3. **Then, try 2-stop flights**
   - Same process, but flights can have 2 stops

4. **Finally, try 3-stop flights**
   - Same process, but flights can have 3 stops

5. **Combine everything**
   - Take every outbound flight and match it with every return flight
   - Create round-trip options

6. **Filter and rank**
   - Remove flights that don't meet your criteria (too long layovers, etc.)
   - Sort by price (cheapest first)
   - Show top 15

---

## Problems We Could Face

### Problem 1: **Too Many Searches = Slow & Expensive**

**What happens:**
- For 0 stops: 4 trip durations × 10 departure dates = 40 outbound searches + 40 return searches = **80 API calls**
- For 1 stop: Another 80 API calls
- For 2 stops: Another 80 API calls  
- For 3 stops: Another 80 API calls
- **Total: 320 API calls!**

**Why this is bad:**
- Each API call takes 1-3 seconds
- Total time: 5-15 minutes per search
- API providers charge per call (costs money)
- User has to wait a long time

**Real example:**
- You search for 3-6 day trips
- System tries 4 trip lengths × 4 stop counts = 16 combinations
- Each combination tries 10 different departure dates
- That's 160+ searches just for outbound, 160+ for return = **320+ API calls**

---

### Problem 2: **Combinatorial Explosion**

**What happens:**
- Outbound search finds 50 flights
- Return search finds 50 flights
- System creates: 50 × 50 = **2,500 round-trip combinations**
- For each stop count and trip duration, this multiplies

**Why this is bad:**
- System has to process thousands of combinations
- Most combinations are bad (expensive, long layovers)
- Takes time to filter and rank all of them
- Memory usage goes up

**Real example:**
- 0 stops: 20 outbound × 20 return = 400 combinations
- 1 stop: 50 outbound × 50 return = 2,500 combinations
- 2 stops: 100 outbound × 100 return = 10,000 combinations
- **Total: 12,900 combinations to process!**

---

### Problem 3: **Date Window Too Narrow**

**Current logic:**
- Outbound must arrive **before** target date (April 23)
- Return must depart **after** target date (April 23)
- Tries dates up to 7 days before target

**What could go wrong:**
- Best flight might depart 10 days before target (not tried)
- Best return might be 5 days after target (not tried)
- System misses cheaper options outside the window

**Real example:**
- You want to be in Dubai on April 23
- System only tries departures from April 16-22
- But a flight on April 14 might be much cheaper!
- System never finds it

---

### Problem 4: **Early Stopping Might Miss Better Options**

**Current logic:**
- If we find 50+ direct flights, stop searching higher stop counts

**What could go wrong:**
- Direct flights might be expensive (€1,500)
- 1-stop flights might be much cheaper (€800)
- But we stopped after finding 50 direct flights
- We never check 1-stop flights
- User sees expensive results

**Real example:**
- 0 stops: Found 60 flights, cheapest is €1,200 → Stop searching
- 1 stop: Would have found flights, cheapest is €600 → Never checked!
- User only sees expensive direct flights

---

### Problem 5: **Wrong Destination Display**

**What happens:**
- You search: TSR → DXB
- Outbound flight: TSR → DXB (correct)
- Return flight: DXB → TSR (correct)
- But system shows: TSR → OTP (wrong!)

**Why this happens:**
- System combines flights incorrectly
- Uses return flight's destination (TSR) instead of outbound's destination (DXB)
- Display logic gets confused

**Real example:**
- You want to go to Dubai
- System shows you flights to Bucharest (OTP)
- You're confused: "I didn't search for that!"

---

### Problem 6: **Stops Count Confusion**

**Current logic:**
- If outbound has 0 stops and return has 3 stops
- System shows: "3 stops" (the maximum)

**Why this is confusing:**
- User thinks: "I searched for direct flights, why do I see 3 stops?"
- Actually: Outbound is direct (0 stops), return has 3 stops
- But display shows the maximum, not the sum

**Real example:**
- Outbound: TSR → DXB (direct, 0 stops) ✅
- Return: DXB → TSR (3 stops) ❌
- Display: "3 stops" (misleading!)
- User: "I wanted direct flights!"

---

### Problem 7: **Filtering Removes Good Results**

**What happens:**
- System finds 1,000 good flights
- Applies filters (max layover 24h, max 3 stops)
- Only 15 flights pass the filters
- But those 15 might not be the cheapest!

**Why this is bad:**
- A flight with 25-hour layover might be €400 cheaper
- But it gets filtered out (layover too long)
- User never sees the cheaper option
- System shows expensive flights that pass filters

**Real example:**
- Flight A: €500, 25h layover → Filtered out (layover > 24h)
- Flight B: €900, 2h layover → Shown (passes filters)
- User pays €400 more because of strict filtering

---

### Problem 8: **No Prioritization of Price**

**Current logic:**
- Searches all stop counts equally
- Then ranks by price at the end

**What could go wrong:**
- System spends time finding expensive 3-stop flights
- While cheaper 1-stop flights exist
- But we search 3-stop flights first (because of loop order)
- User waits longer for worse results

**Real example:**
- 0 stops: €1,200 (found in 2 minutes)
- 1 stop: €600 (found in 5 minutes, but we already searched 2-3 stops)
- User sees expensive results first

---

### Problem 9: **API Rate Limits**

**What happens:**
- Flight API providers limit how many requests you can make
- Example: 100 requests per minute
- Our search makes 320 requests
- Takes 4+ minutes, might hit rate limit

**Why this is bad:**
- API starts rejecting requests
- Search fails or returns incomplete results
- User sees error or missing flights

**Real example:**
- You search for 3-6 day trips
- System makes 200 requests in first minute
- API says: "Too many requests, wait 1 minute"
- Search takes 10+ minutes instead of 5

---

### Problem 10: **Duplicate Results**

**What happens:**
- Same flight combination created multiple times
- Different departure dates create same route
- System shows duplicate results

**Why this is bad:**
- User sees same flight 3-4 times
- Wastes space in top 15 results
- Real unique options get pushed out

**Real example:**
- Flight: TSR → DXB → TSR, €800
- Created from: April 20 departure
- Created from: April 21 departure (same flight, different date)
- Both shown in results (duplicates)

---

## Summary: Main Issues

1. **Too slow**: 320+ API calls takes 5-15 minutes
2. **Too expensive**: Each API call costs money
3. **Misses good options**: Date window too narrow, early stopping
4. **Shows wrong info**: Destination, stops count confusion
5. **Filters too strict**: Removes cheaper options
6. **No smart prioritization**: Searches expensive options first

---

## What We Should Do Instead

1. **Smart search order**: Search cheapest options first (direct, then 1-stop)
2. **Wider date windows**: Try more departure dates
3. **Better early stopping**: Check if cheaper options exist before stopping
4. **Smarter filtering**: Don't filter out much cheaper options
5. **Cache results**: Don't search same route twice
6. **Limit combinations**: Don't combine every outbound with every return
7. **Better display**: Show correct destination, accurate stops count

