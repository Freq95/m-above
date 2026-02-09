import { Injectable } from '@nestjs/common';
import { Itinerary, RankingWeights, DEFAULT_RANKING_WEIGHTS } from '../../types';
import { AppConfigService } from '../config/config.service';

@Injectable()
export class RankingService {
  private weights: RankingWeights;

  constructor(private configService: AppConfigService) {
    this.weights = this.configService.defaultRankingWeights;
  }

  /**
   * Rank itineraries by score
   */
  rank(itineraries: Itinerary[], customWeights?: RankingWeights): Itinerary[] {
    if (itineraries.length === 0) return [];

    const weights = customWeights || this.weights;

    // Calculate min/max for normalization
    const prices = itineraries.map(i => i.price);
    const durations = itineraries.map(i => i.totalDuration);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const minDuration = Math.min(...durations);
    const maxDuration = Math.max(...durations);

    // Calculate scores
    const scored = itineraries.map(itinerary => {
      const score = this.calculateScore(itinerary, weights, {
        minPrice,
        maxPrice,
        minDuration,
        maxDuration,
      });

      const reasons = this.generateReasons(itinerary, weights, {
        minPrice,
        maxPrice,
        minDuration,
        maxDuration,
      });

      return {
        ...itinerary,
        score,
        reasons,
      };
    });

    // Sort by score (lower is better)
    return scored.sort((a, b) => (a.score || 0) - (b.score || 0));
  }

  /**
   * Calculate ranking score for an itinerary
   */
  private calculateScore(
    itinerary: Itinerary,
    weights: RankingWeights,
    normalization: {
      minPrice: number;
      maxPrice: number;
      minDuration: number;
      maxDuration: number;
    },
  ): number {
    // Normalize price (0-1, where 0 is cheapest)
    const priceRange = normalization.maxPrice - normalization.minPrice;
    const normalizedPrice = priceRange > 0
      ? (itinerary.price - normalization.minPrice) / priceRange
      : 0;

    // Normalize duration (0-1, where 0 is fastest)
    const durationRange = normalization.maxDuration - normalization.minDuration;
    const normalizedDuration = durationRange > 0
      ? (itinerary.totalDuration - normalization.minDuration) / durationRange
      : 0;

    // Calculate penalties
    const stopsPenalty = itinerary.stops * (weights.stopsPenalty ?? 50);

    // Count overnight layovers (> 8 hours)
    const overnightCount = itinerary.layovers.filter(l => l > 8).length;
    const overnightPenalty = overnightCount * (weights.overnightPenalty ?? 30);

    // Calculate long layover penalty (> 12 hours)
    const longLayoverHours = itinerary.layovers
      .filter(l => l > 12)
      .reduce((sum, l) => sum + (l - 12), 0);
    const layoverPenalty = longLayoverHours * (weights.layoverPenalty ?? 10);

    // Self-transfer penalty
    const selfTransferPenalty = itinerary.isSelfTransfer ? 0.1 : 0;

    // Calculate total score
    const score =
      weights.priceWeight * normalizedPrice +
      weights.durationWeight * normalizedDuration +
      stopsPenalty +
      overnightPenalty +
      layoverPenalty +
      selfTransferPenalty;

    return score;
  }

  /**
   * Generate reasons for ranking
   */
  private generateReasons(
    itinerary: Itinerary,
    weights: RankingWeights,
    normalization: {
      minPrice: number;
      maxPrice: number;
      minDuration: number;
      maxDuration: number;
    },
  ): string[] {
    const reasons: string[] = [];

    // Price reasons
    const priceRange = normalization.maxPrice - normalization.minPrice;
    if (priceRange > 0) {
      const pricePercentile = ((itinerary.price - normalization.minPrice) / priceRange) * 100;
      if (pricePercentile < 20) {
        reasons.push('Very competitive price');
      } else if (pricePercentile < 40) {
        reasons.push('Good price');
      }
    }

    // Duration reasons
    const durationRange = normalization.maxDuration - normalization.minDuration;
    if (durationRange > 0) {
      const durationPercentile = ((itinerary.totalDuration - normalization.minDuration) / durationRange) * 100;
      if (durationPercentile < 20) {
        reasons.push('Fast journey');
      }
    }

    // Stops reasons
    if (itinerary.stops === 0) {
      reasons.push('Direct flight');
    } else if (itinerary.stops === 1) {
      reasons.push('Single stop');
    }

    // Connection reasons
    if (itinerary.isProtected && !itinerary.isSelfTransfer) {
      reasons.push('Protected connection');
    }

    // Layover reasons
    const shortLayovers = itinerary.layovers.filter(l => l >= 1.5 && l <= 4);
    if (shortLayovers.length > 0) {
      reasons.push('Efficient layovers');
    }

    return reasons;
  }

  /**
   * Bucket itineraries into cheapest, best value, fastest
   */
  bucket(itineraries: Itinerary[]): {
    cheapest: Itinerary[];
    bestValue: Itinerary[];
    fastest: Itinerary[];
  } {
    if (itineraries.length === 0) {
      return {
        cheapest: [],
        bestValue: [],
        fastest: [],
      };
    }

    // Rank by score
    const ranked = this.rank(itineraries);

    // Cheapest: sort by price
    const cheapest = [...itineraries].sort((a, b) => a.price - b.price).slice(0, 3);

    // Best value: top ranked
    const bestValue = ranked.slice(0, 3);

    // Fastest: sort by duration
    const fastest = [...itineraries].sort((a, b) => a.totalDuration - b.totalDuration).slice(0, 3);

    return {
      cheapest,
      bestValue,
      fastest,
    };
  }
}

