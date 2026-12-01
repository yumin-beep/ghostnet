/**
 * Unit tests for check-content pure functions
 * Tests Hangul detection, network brand detection, and phone number validation
 */

import { describe, it, expect } from 'vitest';

/**
 * Check content for Hangul characters (U+AC00 to U+D7AF)
 * (duplicated from check-content.mjs for testing)
 */
function hasHangul(str: string): boolean {
  return /[\uAC00-\uD7AF]/.test(str);
}

/**
 * Check for Korean network brand names
 */
function hasRealNetworkNames(str: string): boolean {
  const brands = /\b(Hitel|Chollian|Nownuri|Unitel|hitel|chollian|nownuri|unitel)\b/;
  return brands.test(str);
}

/**
 * Check for phone number patterns (real Korean formats)
 */
function hasRealPhoneNumbers(str: string): boolean {
  const realPatterns = /\b(02|031|032|033|041|042|043|051|052|053|054|055|061|062|063|064|070|010|011|016|017|018|019)-\d{3,4}-\d{4}\b/;
  return realPatterns.test(str);
}

describe('Hangul detection', () => {
  it('should detect Hangul syllables', () => {
    expect(hasHangul('안녕하세요')).toBe(true);
  });

  it('should detect mixed Hangul and English', () => {
    expect(hasHangul('Hello 안녕 World')).toBe(true);
  });

  it('should not flag English text', () => {
    expect(hasHangul('Hello World')).toBe(false);
  });

  it('should not flag numbers', () => {
    expect(hasHangul('1234567890')).toBe(false);
  });

  it('should not flag ASCII symbols', () => {
    expect(hasHangul('!@#$%^&*()')).toBe(false);
  });

  it('should detect individual Hangul characters', () => {
    // 가 is U+AC00 (start of Hangul syllables block)
    expect(hasHangul('가')).toBe(true);
  });
});

describe('Network brand detection', () => {
  it('should detect Hitel (uppercase)', () => {
    expect(hasRealNetworkNames('Connect to Hitel')).toBe(true);
  });

  it('should detect hitel (lowercase)', () => {
    expect(hasRealNetworkNames('Connect to hitel')).toBe(true);
  });

  it('should detect Chollian', () => {
    expect(hasRealNetworkNames('The Chollian network')).toBe(true);
  });

  it('should detect Nownuri', () => {
    expect(hasRealNetworkNames('Nownuri was big')).toBe(true);
  });

  it('should detect Unitel', () => {
    expect(hasRealNetworkNames('Unitel services')).toBe(true);
  });

  it('should not flag GhostNet', () => {
    expect(hasRealNetworkNames('Welcome to GhostNet')).toBe(false);
  });

  it('should not flag partial matches', () => {
    expect(hasRealNetworkNames('hitchel or cholliana')).toBe(false);
  });
});

describe('Phone number detection', () => {
  it('should detect Seoul number (02)', () => {
    expect(hasRealPhoneNumbers('Call 02-1234-5678')).toBe(true);
  });

  it('should detect Incheon number (032)', () => {
    expect(hasRealPhoneNumbers('Contact 032-123-4567')).toBe(true);
  });

  it('should detect mobile 010', () => {
    expect(hasRealPhoneNumbers('Mobile: 010-9876-5432')).toBe(true);
  });

  it('should detect mobile 011', () => {
    expect(hasRealPhoneNumbers('Call 011-1234-5678')).toBe(true);
  });

  it('should not flag fictional numbers', () => {
    expect(hasRealPhoneNumbers('555-0131')).toBe(false);
  });

  it('should not flag partial patterns', () => {
    expect(hasRealPhoneNumbers('02-123 and 4567')).toBe(false);
  });

  it('should not flag random digit sequences', () => {
    expect(hasRealPhoneNumbers('1234567890')).toBe(false);
  });
});
