import { BadRequestException } from '@nestjs/common';

/**
 * Normalize a Nepali phone number to +977XXXXXXXXXX.
 *
 * Shared so that a number created by an admin and a number that requests an OTP
 * normalize identically — otherwise the OTP would be keyed to a different string
 * than the one stored on the user, and login would silently never match.
 */
export const normalizeNepaliPhone = (phone: string): string => {
  let normalized = (phone || '').replace(/\D/g, '');

  if (normalized.startsWith('977')) {
    normalized = normalized.substring(3);
  } else if (normalized.startsWith('01')) {
    normalized = normalized.substring(1);
  } else if (normalized.startsWith('1')) {
    normalized = normalized.substring(1);
  }

  if (normalized.length === 10 && (normalized.startsWith('98') || normalized.startsWith('97'))) {
    return `+977${normalized}`;
  }

  throw new BadRequestException('Invalid Nepali phone number format.');
};
