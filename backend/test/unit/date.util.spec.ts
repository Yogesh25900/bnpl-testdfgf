import { toDateOnlyString, toIsoString } from '../../src/common/utils/date.util';

/**
 * Regression cover for the crash that took down /users/me and /admin/kyc:
 * the MySQL driver hands back `date` columns as plain strings, so calling
 * .toISOString() on an entity field typed `Date` threw at runtime.
 */
describe('date.util', () => {
  describe('toDateOnlyString', () => {
    it('passes through a driver string as YYYY-MM-DD', () => {
      // This is literally what the driver returned for id_issued_at.
      expect(toDateOnlyString('2026-04-30' as any)).toBe('2026-04-30');
    });

    it('formats a real Date as YYYY-MM-DD', () => {
      expect(toDateOnlyString(new Date('2026-04-30T00:00:00.000Z'))).toBe('2026-04-30');
    });

    it('strips a time component from a datetime string', () => {
      expect(toDateOnlyString('2026-04-30T15:04:05.000Z' as any)).toBe('2026-04-30');
    });

    it('returns null for null, undefined and empty input', () => {
      expect(toDateOnlyString(null)).toBeNull();
      expect(toDateOnlyString(undefined)).toBeNull();
      expect(toDateOnlyString('   ' as any)).toBeNull();
    });

    it('returns null for an invalid Date rather than throwing', () => {
      expect(toDateOnlyString(new Date('nonsense'))).toBeNull();
    });
  });

  describe('toIsoString', () => {
    it('formats a datetime string as a full ISO timestamp', () => {
      expect(toIsoString('2026-05-29T04:24:08.000Z' as any)).toBe('2026-05-29T04:24:08.000Z');
    });
  });
});
