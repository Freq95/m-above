import { Injectable } from '@nestjs/common';
import { Itinerary, FlightSegment } from '../../types';

@Injectable()
export class NormalizerService {
  /**
   * Normalize itineraries from different providers into unified format
   */
  normalize(itineraries: Itinerary[]): Itinerary[] {
    return itineraries.map(itinerary => this.normalizeSingle(itinerary));
  }

  /**
   * Normalize a single itinerary
   */
  normalizeSingle(itinerary: Itinerary): Itinerary {
    // Ensure all required fields are present
    const normalized: Itinerary = {
      ...itinerary,
      origin: itinerary.origin?.toUpperCase() || '',
      destination: itinerary.destination?.toUpperCase() || '',
      price: Math.max(0, itinerary.price || 0),
      currency: itinerary.currency?.toUpperCase() || 'USD',
      totalDuration: Math.max(0, itinerary.totalDuration || 0),
      stops: Math.max(0, itinerary.stops || 0),
      segments: this.normalizeSegments(itinerary.segments || []),
      layovers: this.calculateLayovers(itinerary.segments || []),
      isProtected: itinerary.isProtected ?? true,
      isSelfTransfer: itinerary.isSelfTransfer ?? false,
      bookingUrl: itinerary.bookingUrl || '',
      provider: itinerary.provider || 'unknown',
    };

    // Recalculate stops if segments are available
    if (normalized.segments.length > 0) {
      normalized.stops = Math.max(0, normalized.segments.length - 1);
    }

    // Recalculate total duration if segments are available
    if (normalized.segments.length > 0 && normalized.totalDuration === 0) {
      normalized.totalDuration = this.calculateTotalDuration(normalized.segments);
    }

    // Detect self-transfer if not already set
    if (!normalized.isSelfTransfer && normalized.segments.length > 1) {
      normalized.isSelfTransfer = this.detectSelfTransfer(normalized.segments);
    }

    // Detect protected connection if not already set
    if (normalized.segments.length > 1) {
      normalized.isProtected = !normalized.isSelfTransfer;
    }

    return normalized;
  }

  /**
   * Normalize flight segments
   */
  private normalizeSegments(segments: FlightSegment[]): FlightSegment[] {
    return segments
      .filter(seg => seg && seg.from && seg.to)
      .map(seg => ({
        from: seg.from.toUpperCase(),
        to: seg.to.toUpperCase(),
        departure: seg.departure,
        arrival: seg.arrival,
        airline: seg.airline?.toUpperCase() || '',
        flightNumber: seg.flightNumber || '',
        duration: seg.duration || this.calculateSegmentDuration(seg.departure, seg.arrival),
      }))
      .sort((a, b) => new Date(a.departure).getTime() - new Date(b.departure).getTime());
  }

  /**
   * Calculate layover durations from segments
   */
  private calculateLayovers(segments: FlightSegment[]): number[] {
    const layovers: number[] = [];

    for (let i = 0; i < segments.length - 1; i++) {
      const current = segments[i];
      const next = segments[i + 1];

      if (current.arrival && next.departure) {
        const layoverMs = new Date(next.departure).getTime() - new Date(current.arrival).getTime();
        const layoverHours = layoverMs / (1000 * 60 * 60);
        layovers.push(layoverHours);
      }
    }

    return layovers;
  }

  /**
   * Calculate total duration from segments
   */
  private calculateTotalDuration(segments: FlightSegment[]): number {
    if (segments.length === 0) return 0;

    const firstDeparture = new Date(segments[0].departure);
    const lastArrival = new Date(segments[segments.length - 1].arrival);

    return Math.round((lastArrival.getTime() - firstDeparture.getTime()) / (1000 * 60));
  }

  /**
   * Calculate segment duration
   */
  private calculateSegmentDuration(departure: string, arrival: string): number {
    const dep = new Date(departure);
    const arr = new Date(arrival);
    return Math.round((arr.getTime() - dep.getTime()) / (1000 * 60));
  }

  /**
   * Detect self-transfer connections
   */
  private detectSelfTransfer(segments: FlightSegment[]): boolean {
    if (segments.length <= 1) return false;

    // Check for different carriers (likely self-transfer)
    const carriers = new Set(segments.map(s => s.airline));
    if (carriers.size > 1) {
      // Check layover duration - long layovers suggest self-transfer
      const layovers = this.calculateLayovers(segments);
      const hasLongLayover = layovers.some(l => l > 12); // > 12 hours suggests self-transfer
      if (hasLongLayover) return true;
    }

    // Check for airport changes (different airports in same city)
    // This is simplified - full implementation would check airport codes
    for (let i = 0; i < segments.length - 1; i++) {
      const arrivalAirport = segments[i].to;
      const departureAirport = segments[i + 1].from;
      
      if (arrivalAirport !== departureAirport) {
        // Could be same city different airport (e.g., LHR -> LGW)
        // For now, mark as potential self-transfer
        return true;
      }
    }

    return false;
  }

  /**
   * Validate itinerary consistency
   */
  validate(itinerary: Itinerary): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!itinerary.origin) errors.push('Missing origin');
    if (!itinerary.destination) errors.push('Missing destination');
    if (itinerary.price <= 0) errors.push('Invalid price');
    if (itinerary.segments.length === 0) errors.push('No segments');
    
    // Validate segment chain
    for (let i = 0; i < itinerary.segments.length - 1; i++) {
      const current = itinerary.segments[i];
      const next = itinerary.segments[i + 1];
      
      if (current.to !== next.from) {
        errors.push(`Segment chain broken: ${current.to} -> ${next.from}`);
      }
      
      if (new Date(current.arrival) >= new Date(next.departure)) {
        errors.push(`Invalid segment timing: arrival ${current.arrival} >= departure ${next.departure}`);
      }
    }

    // Validate origin/destination match segments
    if (itinerary.segments.length > 0) {
      if (itinerary.origin !== itinerary.segments[0].from) {
        errors.push(`Origin mismatch: ${itinerary.origin} vs ${itinerary.segments[0].from}`);
      }
      if (itinerary.destination !== itinerary.segments[itinerary.segments.length - 1].to) {
        errors.push(`Destination mismatch: ${itinerary.destination} vs ${itinerary.segments[itinerary.segments.length - 1].to}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

