import { Test, TestingModule } from '@nestjs/testing';
import { NormalizerService } from './normalizer.service';
import { Itinerary, FlightSegment } from '../../types';

describe('NormalizerService', () => {
  let service: NormalizerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [NormalizerService],
    }).compile();

    service = module.get<NormalizerService>(NormalizerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('normalizeSingle', () => {
    it('should normalize a basic itinerary', () => {
      const itinerary: Itinerary = {
        origin: 'otp',
        destination: 'jfk',
        price: 500,
        currency: 'usd',
        totalDuration: 600,
        stops: 1,
        segments: [
          {
            from: 'OTP',
            to: 'FRA',
            departure: '2024-06-01T10:00:00Z',
            arrival: '2024-06-01T12:00:00Z',
            airline: 'LH',
            flightNumber: 'LH1234',
            duration: 120,
          },
          {
            from: 'FRA',
            to: 'JFK',
            departure: '2024-06-01T14:00:00Z',
            arrival: '2024-06-01T20:00:00Z',
            airline: 'LH',
            flightNumber: 'LH400',
            duration: 480,
          },
        ],
        layovers: [2],
        isProtected: true,
        isSelfTransfer: false,
        bookingUrl: 'https://example.com',
      };

      const normalized = service.normalizeSingle(itinerary);

      expect(normalized.origin).toBe('OTP');
      expect(normalized.destination).toBe('JFK');
      expect(normalized.currency).toBe('USD');
      expect(normalized.segments).toHaveLength(2);
    });
  });

  describe('validate', () => {
    it('should validate a correct itinerary', () => {
      const itinerary: Itinerary = {
        origin: 'OTP',
        destination: 'JFK',
        price: 500,
        currency: 'USD',
        totalDuration: 600,
        stops: 1,
        segments: [
          {
            from: 'OTP',
            to: 'FRA',
            departure: '2024-06-01T10:00:00Z',
            arrival: '2024-06-01T12:00:00Z',
            airline: 'LH',
            flightNumber: 'LH1234',
            duration: 120,
          },
          {
            from: 'FRA',
            to: 'JFK',
            departure: '2024-06-01T14:00:00Z',
            arrival: '2024-06-01T20:00:00Z',
            airline: 'LH',
            flightNumber: 'LH400',
            duration: 480,
          },
        ],
        layovers: [2],
        isProtected: true,
        isSelfTransfer: false,
        bookingUrl: 'https://example.com',
      };

      const validation = service.validate(itinerary);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should detect broken segment chain', () => {
      const itinerary: Itinerary = {
        origin: 'OTP',
        destination: 'JFK',
        price: 500,
        currency: 'USD',
        totalDuration: 600,
        stops: 1,
        segments: [
          {
            from: 'OTP',
            to: 'FRA',
            departure: '2024-06-01T10:00:00Z',
            arrival: '2024-06-01T12:00:00Z',
            airline: 'LH',
            flightNumber: 'LH1234',
            duration: 120,
          },
          {
            from: 'CDG', // Wrong airport!
            to: 'JFK',
            departure: '2024-06-01T14:00:00Z',
            arrival: '2024-06-01T20:00:00Z',
            airline: 'LH',
            flightNumber: 'LH400',
            duration: 480,
          },
        ],
        layovers: [2],
        isProtected: true,
        isSelfTransfer: false,
        bookingUrl: 'https://example.com',
      };

      const validation = service.validate(itinerary);
      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
    });
  });
});

