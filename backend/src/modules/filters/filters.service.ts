import { Injectable } from '@nestjs/common';
import { Itinerary, SearchConstraints, DEFAULT_CONSTRAINTS } from '../../types';

@Injectable()
export class FiltersService {
  /**
   * Apply all filters to itineraries
   * For dashboard search, we're very lenient - only filter truly broken data
   * User constraints (max stops, layovers) are applied but ranking handles the rest
   */
  filter(
    itineraries: Itinerary[],
    constraints: SearchConstraints = {},
  ): Itinerary[] {
    const mergedConstraints = { ...DEFAULT_CONSTRAINTS, ...constraints };

    // For dashboard search, be very lenient with constraints
    // Only apply strict filters if explicitly requested
    const isStrictMode = constraints.maxStops !== undefined && constraints.maxStops < 2;

    // Debug: Track which filter is rejecting items
    let afterMaxLayover = 0;
    let afterMinLayover = 0;
    let afterMaxStops = 0;
    let afterSelfTransfer = 0;
    let afterBaggage = 0;
    let afterInconsistent = 0;

    const result = itineraries
      .filter(itinerary => {
        // Max layover: only filter if extremely long (unless strict mode)
        // For Google search, use the provided constraints directly (they're already lenient)
        const maxLayover = mergedConstraints.maxLayoverHours ?? 48;
        const pass = this.filterMaxLayover(itinerary, maxLayover);
        if (pass) afterMaxLayover++;
        return pass;
      })
      .filter(itinerary => {
        // Min layover: only filter if too short for connection (unless strict mode)
        // For Google search, use the provided constraints directly
        const minLayover = mergedConstraints.minLayoverHours ?? 0.5;
        const pass = this.filterMinLayover(itinerary, minLayover);
        if (pass) afterMinLayover++;
        return pass;
      })
      .filter(itinerary => {
        // Max stops: apply user constraint
        const pass = this.filterMaxStops(itinerary, mergedConstraints.maxStops ?? 10);
        if (pass) afterMaxStops++;
        return pass;
      })
      .filter(itinerary => {
        // Self-transfer: apply user preference
        const pass = this.filterSelfTransfer(itinerary, mergedConstraints.allowSelfTransfer ?? true);
        if (pass) afterSelfTransfer++;
        return pass;
      })
      .filter(itinerary => {
        // Baggage: always pass (not implemented)
        const pass = this.filterBaggage(itinerary, mergedConstraints.baggage ?? 'cabin');
        if (pass) afterBaggage++;
        return pass;
      })
      .filter(itinerary => {
        // Inconsistent: only filter truly broken data
        const pass = this.filterInconsistent(itinerary);
        if (pass) afterInconsistent++;
        return pass;
      });

    // Log filter statistics
    if (itineraries.length > 0) {
      const filteredOut = itineraries.length - result.length;
      if (filteredOut > 0) {
        console.log(`[Filters] Filtered out ${filteredOut} of ${itineraries.length} itineraries:`);
        console.log(`  After maxLayover: ${afterMaxLayover} (removed ${itineraries.length - afterMaxLayover})`);
        console.log(`  After minLayover: ${afterMinLayover} (removed ${afterMaxLayover - afterMinLayover})`);
        console.log(`  After maxStops: ${afterMaxStops} (removed ${afterMinLayover - afterMaxStops})`);
        console.log(`  After selfTransfer: ${afterSelfTransfer} (removed ${afterMaxStops - afterSelfTransfer})`);
        console.log(`  After baggage: ${afterBaggage} (removed ${afterSelfTransfer - afterBaggage})`);
        console.log(`  After inconsistent: ${afterInconsistent} (removed ${afterBaggage - afterInconsistent})`);
        
        // Log airlines that were filtered out
        const airlinesBefore = new Set<string>();
        const airlinesAfter = new Set<string>();
        itineraries.forEach(it => it.segments.forEach(seg => airlinesBefore.add(seg.airline)));
        result.forEach(it => it.segments.forEach(seg => airlinesAfter.add(seg.airline)));
        const removedAirlines = Array.from(airlinesBefore).filter(a => !airlinesAfter.has(a));
        if (removedAirlines.length > 0) {
          console.log(`  ✈️ Airlines removed by filters: ${removedAirlines.join(', ')}`);
        }
      }
    }

    return result;
  }

  /**
   * Filter out itineraries with layovers exceeding maxLayoverHours
   * For round trips, the "layover" between outbound and return is actually the trip duration,
   * not a connection layover, so we should ignore it
   */
  private filterMaxLayover(itinerary: Itinerary, maxLayoverHours: number): boolean {
    if (itinerary.layovers.length === 0) return true;
    
    // For round trips, filter out the last layover (which is the trip duration, not a connection)
    const isRoundTrip = itinerary.metadata?.tripType === 'round-trip' || 
                        itinerary.destination === itinerary.origin;
    
    if (isRoundTrip && itinerary.layovers.length > 0) {
      // Only check connection layovers, not the trip duration
      // The last layover is the time between return and outbound (trip duration)
      const connectionLayovers = itinerary.layovers.slice(0, -1);
      if (connectionLayovers.length === 0) return true;
      return connectionLayovers.every(layover => layover <= maxLayoverHours);
    }
    
    return itinerary.layovers.every(layover => layover <= maxLayoverHours);
  }

  /**
   * Filter out itineraries with layovers below minLayoverHours
   * For round trips, ignore the trip duration layover
   */
  private filterMinLayover(itinerary: Itinerary, minLayoverHours: number): boolean {
    if (itinerary.layovers.length === 0) return true;
    
    // For round trips, filter out the last layover (which is the trip duration, not a connection)
    const isRoundTrip = itinerary.metadata?.tripType === 'round-trip' || 
                        itinerary.destination === itinerary.origin;
    
    if (isRoundTrip && itinerary.layovers.length > 0) {
      // Only check connection layovers, not the trip duration
      const connectionLayovers = itinerary.layovers.slice(0, -1);
      if (connectionLayovers.length === 0) return true;
      return connectionLayovers.every(layover => layover >= minLayoverHours);
    }
    
    return itinerary.layovers.every(layover => layover >= minLayoverHours);
  }

  /**
   * Filter out itineraries exceeding maxStops
   */
  private filterMaxStops(itinerary: Itinerary, maxStops: number): boolean {
    return itinerary.stops <= maxStops;
  }

  /**
   * Filter self-transfer based on allowSelfTransfer flag
   */
  private filterSelfTransfer(itinerary: Itinerary, allowSelfTransfer: boolean): boolean {
    if (allowSelfTransfer) return true;
    return !itinerary.isSelfTransfer;
  }

  /**
   * Filter by baggage requirements
   * NOTE: This is a placeholder - actual baggage filtering requires provider-specific data
   */
  private filterBaggage(itinerary: Itinerary, baggage: 'none' | 'cabin' | 'checked'): boolean {
    // TODO: Implement actual baggage filtering based on provider data
    // For now, all itineraries pass
    return true;
  }

  /**
   * Filter out inconsistent/invalid itineraries
   * VERY LENIENT - only filters out truly broken data
   * Price ranking will handle the rest
   */
  private filterInconsistent(itinerary: Itinerary): boolean {
    // Only filter out completely broken itineraries
    
    // Must have at least one segment
    if (itinerary.segments.length === 0) return false;

    // Must have valid origin
    if (!itinerary.origin || itinerary.origin.trim() === '') return false;

    // Must have valid destination
    if (!itinerary.destination || itinerary.destination.trim() === '') return false;

    // Must have valid price
    if (!itinerary.price || itinerary.price <= 0 || !isFinite(itinerary.price)) return false;

    // Check if this is a round trip (destination equals origin)
    const isRoundTrip = itinerary.destination === itinerary.origin;

    // For round trips, be very lenient - only check basic structure
    if (isRoundTrip) {
      // Just verify we have segments and they're not completely broken
      // Allow any time gaps, any airport connections (ranking will sort by quality)
      return true;
    }

    // For one-way trips, do minimal validation
    // Verify first segment starts at origin
    if (itinerary.segments[0]?.from !== itinerary.origin) {
      // Allow if close enough (data quality issue, not invalid)
      return true;
    }

    // Verify last segment ends at destination
    const lastSegmentTo = itinerary.segments[itinerary.segments.length - 1]?.to;
    if (lastSegmentTo !== itinerary.destination) {
      // Allow if close enough (data quality issue, not invalid)
      return true;
    }

    // Only filter out if segments are completely broken (arrival before departure in same connection)
    for (let i = 0; i < itinerary.segments.length - 1; i++) {
      const current = itinerary.segments[i];
      const next = itinerary.segments[i + 1];

      // Only check if segments are in the same connection (not round trip gap)
      // If airports match, it's a connection - check time
      if (current.to === next.from) {
        const arrivalTime = new Date(current.arrival).getTime();
        const departureTime = new Date(next.departure).getTime();
        // Only filter if arrival is significantly after departure (more than 1 hour)
        // This catches truly broken data, not just timezone issues
        if (arrivalTime > departureTime + 3600000) { // 1 hour buffer
          return false;
        }
      }
    }

    return true;
  }

  /**
   * Add warnings to itineraries based on constraints
   */
  addWarnings(itinerary: Itinerary, constraints: SearchConstraints): Itinerary {
    const warnings: string[] = [];

    if (itinerary.isSelfTransfer) {
      warnings.push('Self-transfer: You may need to collect baggage and re-check in');
    }

    // Check for long layovers
    const longLayovers = itinerary.layovers.filter(l => l > 12);
    if (longLayovers.length > 0) {
      warnings.push(`Long layover(s): ${longLayovers.map(l => `${l.toFixed(1)}h`).join(', ')}`);
    }

    // Check for overnight layovers
    const overnightLayovers = itinerary.layovers.filter(l => l > 8);
    if (overnightLayovers.length > 0) {
      warnings.push('Overnight layover(s) - consider accommodation');
    }

    // Check for many stops
    if (itinerary.stops > 2) {
      warnings.push(`Multiple stops (${itinerary.stops}) - consider direct flights`);
    }

    return {
      ...itinerary,
      warnings,
    };
  }
}

