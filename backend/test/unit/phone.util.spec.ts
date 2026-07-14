import { BadRequestException } from '@nestjs/common';
import { normalizeNepaliPhone } from '../../src/common/utils/phone.util';

/**
 * Admin-created users and the OTP service must normalize identically. If they
 * drift, the OTP is keyed to a different string than the one stored on the user
 * and login silently never matches — so pin the contract down here.
 */
describe('normalizeNepaliPhone', () => {
  it('adds the +977 country code to a bare 10-digit mobile', () => {
    expect(normalizeNepaliPhone('9812345678')).toBe('+9779812345678');
  });

  it('is idempotent for an already-normalized number', () => {
    expect(normalizeNepaliPhone('+9779812345678')).toBe('+9779812345678');
  });

  it('ignores spaces, dashes and parentheses', () => {
    expect(normalizeNepaliPhone(' (98) 1234-5678 ')).toBe('+9779812345678');
  });

  it('accepts both 98 and 97 mobile prefixes', () => {
    expect(normalizeNepaliPhone('9712345678')).toBe('+9779712345678');
  });

  it('rejects a number that is not a valid Nepali mobile', () => {
    // Landline prefix, too short, and empty must all be refused rather than
    // silently stored in a shape the OTP flow can never match.
    expect(() => normalizeNepaliPhone('1234567890')).toThrow(BadRequestException);
    expect(() => normalizeNepaliPhone('98123')).toThrow(BadRequestException);
    expect(() => normalizeNepaliPhone('')).toThrow(BadRequestException);
  });
});
