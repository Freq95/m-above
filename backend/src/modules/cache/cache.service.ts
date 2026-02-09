import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { AppConfigService } from '../config/config.service';

@Injectable()
export class CacheService {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private configService: AppConfigService,
  ) {}

  /**
   * Generate cache key for search requests
   */
  generateSearchKey(request: any): string {
    const key = JSON.stringify({
      origins: request.originPools?.map((p: any) => `${p.country}:${p.airports.sort().join(',')}`).sort(),
      destination: request.destination,
      dateRange: request.dateRange,
      constraints: request.constraints,
    });
    return `search:${Buffer.from(key).toString('base64').substring(0, 100)}`;
  }

  /**
   * Generate cache key for exploration phase
   */
  generateExplorationKey(origins: string[], dateRange: any): string {
    const key = JSON.stringify({ origins: origins.sort(), dateRange });
    return `explore:${Buffer.from(key).toString('base64').substring(0, 100)}`;
  }

  async get<T>(key: string): Promise<T | undefined> {
    return this.cacheManager.get<T>(key);
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    const cacheTtl = ttl || 3600; // 1 hour default
    await this.cacheManager.set(key, value, cacheTtl * 1000);
  }

  async del(key: string): Promise<void> {
    await this.cacheManager.del(key);
  }

  async reset(): Promise<void> {
    await this.cacheManager.reset();
  }
}

