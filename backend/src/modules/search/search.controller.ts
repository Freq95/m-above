import { Controller, Get, Post, Body, Query, ValidationPipe } from '@nestjs/common';
import { SearchService } from './search.service';
import { DashboardSearchService } from './dashboard-search.service';
import { GoogleSearchService } from './google-search.service';
import { ProvidersService } from '../providers/providers.service';
import { SearchRequest, SearchResult, DashboardSearchRequest, GoogleSearchRequest } from '../../types';
import { IsString, IsArray, ValidateNested, IsOptional, IsObject, IsNumber, Min, Max, IsEnum, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

class OriginPoolDto {
  @IsString()
  country: string;

  @IsArray()
  @IsString({ each: true })
  airports: string[];
}

class DateRangeDto {
  @IsString()
  startDate: string;

  @IsString()
  endDate: string;

  @IsOptional()
  flexibility?: number;
}

class SearchConstraintsDto {
  @IsOptional()
  maxLayoverHours?: number;

  @IsOptional()
  minLayoverHours?: number;

  @IsOptional()
  maxStops?: number;

  @IsOptional()
  allowSelfTransfer?: boolean;

  @IsOptional()
  baggage?: 'none' | 'cabin' | 'checked';
}

class SearchRequestDto implements SearchRequest {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OriginPoolDto)
  originPools: OriginPoolDto[];

  @IsString()
  destination: string;

  @ValidateNested()
  @Type(() => DateRangeDto)
  dateRange: DateRangeDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => SearchConstraintsDto)
  constraints?: SearchConstraintsDto;
}

class DashboardSearchRequestDto implements DashboardSearchRequest {
  @IsString()
  origin: string;

  @IsString()
  destination: string;

  @IsString()
  targetDate: string;

  @IsOptional()
  @IsNumber()
  @Min(3)
  @Max(30)
  minTripDays?: number;

  @IsOptional()
  @IsNumber()
  @Min(3)
  @Max(30)
  maxTripDays?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => SearchConstraintsDto)
  constraints?: SearchConstraintsDto;
}

class GoogleSearchRequestDto implements GoogleSearchRequest {
  @IsString()
  origin: string;

  @IsString()
  destination: string;

  @IsString()
  departureDate: string;

  @IsOptional()
  @IsString()
  returnDate?: string;

  @IsEnum(['round-trip', 'one-way'])
  tripType: 'round-trip' | 'one-way';

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(9)
  passengers?: number;

  @IsOptional()
  @IsEnum(['economy', 'business', 'first'])
  class?: 'economy' | 'business' | 'first';

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(3)
  maxStops?: number;
}

@Controller('search')
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
    private readonly dashboardSearchService: DashboardSearchService,
    private readonly googleSearchService: GoogleSearchService,
    private readonly providersService: ProvidersService,
  ) {}

  @Post()
  async search(@Body(ValidationPipe) request: SearchRequestDto): Promise<SearchResult> {
    return this.searchService.search(request);
  }

  @Get('health')
  health() {
    return { status: 'ok', service: 'search' };
  }

  @Get('test-amadeus')
  async testAmadeus() {
    // Quick test endpoint using PAR (Paris) - known working airport
    // Using dates closer to now (test environment might have issues with far future dates)
    const testRequest: SearchRequest = {
      originPools: [{ country: 'France', airports: ['PAR'] }],
      destination: 'ANY',
      dateRange: {
        startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days from now
        endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 14 days from now
      },
      constraints: {
        maxLayoverHours: 48,
        minLayoverHours: 1.5,
        maxStops: 2,
        allowSelfTransfer: false,
      },
    };

    try {
      const result = await this.searchService.search(testRequest);
      return {
        success: true,
        message: 'Amadeus API test with PAR (Paris)',
        result: {
          totalResults: result.metadata.totalResults,
          candidatesFound: result.metadata.debug?.phase1?.candidatesFound || 0,
          amadeusAvailable: result.metadata.debug?.steps?.some((s: string) => s.includes('Amadeus available: true')),
          debug: result.metadata.debug,
        },
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        stack: error.stack,
      };
    }
  }

  @Post('dashboard')
  async dashboardSearch(@Body(ValidationPipe) request: DashboardSearchRequestDto): Promise<SearchResult> {
    return this.dashboardSearchService.search(request);
  }

  @Get('locations')
  async searchLocations(@Query('q') query: string, @Query('limit') limit?: string) {
    if (!query || query.trim().length < 2) {
      return { locations: [] };
    }

    const maxResults = limit ? parseInt(limit, 10) : 10;
    const locations = await this.providersService.searchLocations(query.trim(), maxResults);
    
    return { locations };
  }

  @Post('google')
  async googleSearch(@Body(ValidationPipe) request: GoogleSearchRequestDto): Promise<SearchResult> {
    return this.googleSearchService.search(request);
  }
}

