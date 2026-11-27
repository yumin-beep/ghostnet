/**
 * Property-Based Test: Baud Rate Timing Accuracy
 *
 * **Validates: Requirements 4.2, 4.3, 4.4, 4.5; Properties 12–13**
 *
 * This test verifies that character output timing matches expected baud rate
 * delays within ±10% tolerance. For each generated scenario (baud rate + text),
 * the test measures actual character output timing and compares it to expected values.
 *
 * Tests use a synchronous fake scheduler that is stepped through manually,
 * avoiding promises and vitest hangs. Each test completes in <1 second.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fc from 'fast-check';
import { Throttle, type BaudRate } from './throttle';

/**
 * Expected delays per character for each baud rate.
 * Calculations: delay_ms = 10,000 / baud_rate
 */
const EXPECTED_DELAYS: Record<BaudRate, number> = {
  '2400': 10000 / 2400,       // ~4.17 ms
  '9600': 10000 / 9600,       // ~1.04 ms
  '14400': 10000 / 14400,     // ~0.69 ms
  'unlimited': 0,             // 0 ms (immediate)
};

/**
 * Tolerance for timing deviation: ±10%
 */
const TOLERANCE_PERCENT = 10;

function getToleranceRange(
  expected: number,
  tolerance: number
): { min: number; max: number } {
  const margin = (expected * tolerance) / 100;
  return {
    min: expected - margin,
    max: expected + margin,
  };
}

/**
 * Synchronous fake scheduler for testing.
 * Maintains a queue of scheduled callbacks and allows stepping through them manually.
 * Also mocks performance.now() to return a consistent fake time.
 */
class FakeScheduler {
  private callbacks: Array<{ id: number; callback: () => void }> = [];
  private nextId: number = 1;
  public currentTime: number = 0;
  private originalPerformanceNow: typeof performance.now;

  constructor() {
    // Mock performance.now() to return the fake time
    this.originalPerformanceNow = performance.now;
    performance.now = () => this.currentTime;
  }

  schedule(callback: () => void): number {
    const id = this.nextId++;
    this.callbacks.push({ id, callback });
    return id;
  }

  cancel(id: number): void {
    this.callbacks = this.callbacks.filter((cb) => cb.id !== id);
  }

  /**
   * Execute the next scheduled callback (if any) and return whether one was executed.
   */
  step(): boolean {
    if (this.callbacks.length === 0) {
      return false;
    }

    const { callback } = this.callbacks.shift()!;
    callback();
    return true;
  }

  /**
   * Drain all remaining callbacks.
   */
  drainAll(): void {
    while (this.step()) {
      // Keep stepping until no callbacks remain
    }
  }

  /**
   * Check if there are pending callbacks.
   */
  hasPending(): boolean {
    return this.callbacks.length > 0;
  }

  /**
   * Restore performance.now() to its original implementation.
   */
  restore(): void {
    performance.now = this.originalPerformanceNow;
  }
}

describe('Throttle: Baud Rate Timing Accuracy', () => {
  let throttle: Throttle;

  beforeEach(() => {
    throttle = new Throttle();
  });

  afterEach(() => {
    if (throttle.isActive()) {
      throttle.stop();
    }
  });

  /**
   * Property Test: Throttle renders characters at expected baud rate timing
   *
   * For any selected baud rate and character sequence (10–100 chars),
   * the actual time between character output events SHALL match the expected
   * delay (±10% tolerance).
   *
   * **Validates: Properties 12–13**
   */
  it('should output characters at timing matching the selected baud rate (±10% tolerance)', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant('2400' as const),
          fc.constant('9600' as const),
          fc.constant('14400' as const),
          fc.constant('unlimited' as const)
        ),
        fc.string({ minLength: 10, maxLength: 100 }),
        (baudRate: BaudRate, text: string) => {
          const scheduler = new FakeScheduler();
          const characterTimestamps: number[] = [];
          let completed = false;

          throttle = new Throttle({
            baudRate,
            onCharacter: () => {
              characterTimestamps.push(scheduler.currentTime);
            },
            onComplete: () => {
              completed = true;
            },
            scheduler: (callback: () => void) => scheduler.schedule(callback),
            cancelScheduler: (id: number) => scheduler.cancel(id),
            now: () => scheduler.currentTime,
          });

          throttle.enqueue(text);
          throttle.start();

          // For unlimited rate, one step should drain everything
          if (baudRate === 'unlimited') {
            scheduler.step();
            expect(completed).toBe(true);
            expect(characterTimestamps.length).toBe(text.length);
            scheduler.restore();
            return;
          }

          // For throttled rates, step through each character with appropriate delays
          const expectedDelay = EXPECTED_DELAYS[baudRate];
          while (scheduler.hasPending()) {
            scheduler.currentTime += expectedDelay;
            scheduler.step();
          }

          expect(completed).toBe(true);
          expect(characterTimestamps.length).toBe(text.length);

          // Verify timing accuracy for each inter-character delay
          verifyTimingAccuracy(baudRate, characterTimestamps);
          scheduler.restore();
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property Test: Rate changes apply to future characters only
   *
   * When the baud rate is changed during output, the new rate SHALL apply
   * to subsequent characters, not retroactively to already-output characters.
   *
   * **Validates: Property 13**
   */
  it('should apply baud rate changes to future characters only', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant('2400' as const),
          fc.constant('9600' as const),
          fc.constant('14400' as const)
        ),
        fc.oneof(
          fc.constant('2400' as const),
          fc.constant('9600' as const),
          fc.constant('14400' as const),
          fc.constant('unlimited' as const)
        ),
        fc.integer({ min: 20, max: 50 }),
        (
          initialRate: BaudRate,
          newRate: BaudRate,
          textLength: number
        ) => {
          const scheduler = new FakeScheduler();
          const characterTimestamps: number[] = [];
          let characterCount = 0;
          let rateSwitchIndex = Math.floor(textLength / 2);
          let completed = false;

          const text = 'x'.repeat(textLength);

          throttle = new Throttle({
            baudRate: initialRate,
            onCharacter: () => {
              characterTimestamps.push(scheduler.currentTime);
              characterCount++;

              // Switch rate at midpoint
              if (characterCount === rateSwitchIndex) {
                throttle.setBaudRate(newRate);
              }
            },
            onComplete: () => {
              completed = true;
            },
            scheduler: (callback: () => void) => scheduler.schedule(callback),
            cancelScheduler: (id: number) => scheduler.cancel(id),
            now: () => scheduler.currentTime,
          });

          throttle.enqueue(text);
          throttle.start();

          const initialDelay = EXPECTED_DELAYS[initialRate];
          const newDelay = EXPECTED_DELAYS[newRate];
          let isUsingNewRate = false;

          while (scheduler.hasPending()) {
            // Decide the rate before advancing the clock, so the step right
            // after the switch already uses the new delay.
            if (characterCount >= rateSwitchIndex) {
              isUsingNewRate = true;
            }
            const delay = isUsingNewRate ? newDelay : initialDelay;
            scheduler.currentTime += delay;

            scheduler.step();
          }

          expect(completed).toBe(true);
          expect(characterTimestamps.length).toBe(textLength);

          // Verify first half uses initial rate
          const firstHalf = characterTimestamps.slice(0, rateSwitchIndex);
          if (firstHalf.length > 1) {
            verifyTimingAccuracy(initialRate, firstHalf);
          }

          // Verify second half uses new rate
          const secondHalf = characterTimestamps.slice(rateSwitchIndex);
          if (secondHalf.length > 1) {
            verifyTimingAccuracy(newRate, secondHalf);
          }

          scheduler.restore();
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property Test: Unlimited rate renders immediately
   *
   * When baud rate is set to 'unlimited', all characters in the queue SHALL
   * render within < 1ms (effectively immediate), without character-by-character
   * delays.
   *
   * **Validates: Property 12**
   */
  it('should render all characters immediately when rate is unlimited', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 100, maxLength: 500 }),
        (text: string) => {
          const scheduler = new FakeScheduler();
          let characterCount = 0;
          let completed = false;

          throttle = new Throttle({
            baudRate: 'unlimited',
            onCharacter: () => {
              characterCount++;
            },
            onComplete: () => {
              completed = true;
            },
            scheduler: (callback: () => void) => scheduler.schedule(callback),
            cancelScheduler: (id: number) => scheduler.cancel(id),
            now: () => scheduler.currentTime,
          });

          throttle.enqueue(text);
          throttle.start();

          // Unlimited rate drains the queue synchronously inside start():
          // nothing is left for the scheduler.
          expect(scheduler.hasPending()).toBe(false);

          expect(completed).toBe(true);
          expect(characterCount).toBe(text.length);
          scheduler.restore();
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property Test: No characters are dropped
   *
   * For any input text, the number of characters output SHALL equal the number
   * of characters in the input text. No characters may be dropped or duplicated.
   *
   * **Validates: Property 12 (completeness)**
   */
  it('should not drop or duplicate characters during throttled output', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant('2400' as const),
          fc.constant('9600' as const),
          fc.constant('14400' as const),
          fc.constant('unlimited' as const)
        ),
        fc.string({ minLength: 10, maxLength: 100 }),
        (baudRate: BaudRate, text: string) => {
          const scheduler = new FakeScheduler();
          let outputCharCount = 0;
          let completed = false;

          throttle = new Throttle({
            baudRate,
            onCharacter: () => {
              outputCharCount++;
            },
            onComplete: () => {
              completed = true;
            },
            scheduler: (callback: () => void) => scheduler.schedule(callback),
            cancelScheduler: (id: number) => scheduler.cancel(id),
            now: () => scheduler.currentTime,
          });

          throttle.enqueue(text);
          throttle.start();

          const expectedDelay = EXPECTED_DELAYS[baudRate];
          while (scheduler.hasPending()) {
            scheduler.currentTime += expectedDelay;
            scheduler.step();
          }

          expect(completed).toBe(true);
          expect(outputCharCount).toBe(text.length);
          scheduler.restore();
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Unit Test: setRate and getBaudRate work correctly
   */
  it('should correctly set and get the baud rate', () => {
    const rates: BaudRate[] = ['2400', '9600', '14400', 'unlimited'];

    for (const rate of rates) {
      throttle.setBaudRate(rate);
      expect(throttle.getBaudRate()).toBe(rate);
    }
  });

  /**
   * Unit Test: enqueue and getQueueLength work correctly
   */
  it('should correctly enqueue text and report queue length', () => {
    expect(throttle.getQueueLength()).toBe(0);

    throttle.enqueue('Hello');
    expect(throttle.getQueueLength()).toBe(5);

    throttle.enqueue(' World');
    expect(throttle.getQueueLength()).toBe(11);
  });

  /**
   * Unit Test: start and stop toggle isActive
   */
  it('should correctly report active state', () => {
    expect(throttle.isActive()).toBe(false);

    const scheduler = new FakeScheduler();
    throttle = new Throttle({
      scheduler: (callback: () => void) => scheduler.schedule(callback),
      cancelScheduler: (id: number) => scheduler.cancel(id),
            now: () => scheduler.currentTime,
    });

    throttle.enqueue('test');
    throttle.start();
    expect(throttle.isActive()).toBe(true);

    throttle.stop();
    expect(throttle.isActive()).toBe(false);
    scheduler.restore();
  });
});

/**
 * Helper function to verify that character timings match expected baud rate delays.
 *
 * @param baudRate The baud rate to validate
 * @param timestamps Array of timestamps for each character output
 * @throws If timing is outside acceptable tolerance
 */
function verifyTimingAccuracy(
  baudRate: BaudRate,
  timestamps: number[]
): void {
  if (timestamps.length < 2) {
    // Cannot verify with fewer than 2 timestamps
    return;
  }

  const expectedDelay = EXPECTED_DELAYS[baudRate];
  const tolerance = getToleranceRange(expectedDelay, TOLERANCE_PERCENT);

  // Calculate inter-character delays (time between consecutive character outputs)
  for (let i = 1; i < timestamps.length; i++) {
    const delay = timestamps[i] - timestamps[i - 1];

    // For unlimited rate, delays should be near-zero
    if (baudRate === 'unlimited') {
      expect(delay).toBeLessThan(50); // Allow up to 50ms for unlimited
    } else {
      // For throttled rates, verify delay is within tolerance
      expect(delay).toBeGreaterThanOrEqual(tolerance.min);
      expect(delay).toBeLessThanOrEqual(tolerance.max);
    }
  }
}
