/**
 * MySQL `date` columns come back from the driver as plain strings
 * ('1990-01-01'), not Date objects, even though TypeORM entities declare them
 * as `Date`. Calling .toISOString() on one therefore throws at runtime. These
 * helpers accept whatever the driver actually hands back.
 */

/** Format a date-only column as 'YYYY-MM-DD'. */
export const toDateOnlyString = (value: Date | string | null | undefined): string | null => {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  }

  // Driver strings are already 'YYYY-MM-DD', but may carry a time component.
  const text = String(value).trim();
  if (!text) return null;

  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? text.slice(0, 10) : parsed.toISOString().slice(0, 10);
};

/** Format a datetime/timestamp column as a full ISO string. */
export const toIsoString = (value: Date | string | null | undefined): string | null => {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
};
