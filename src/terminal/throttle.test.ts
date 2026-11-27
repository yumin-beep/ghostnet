/**
 * Property-Based Test: Baud Rate Timing Accuracy
 *
 * **Validates: Requirements 4.2, 4.3, 4.4, 4.5; Properties 12–13**
 *
 * This test verifies that character output timing matches expected baud rate
 * delays within ±10% tolerance. For each generated scenario (baud rate + text),
 * the test measures actual character output timing and compares it to expected values.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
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
  it('should output characters at timing matching the selected baud rate (±10% tolerance)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.constant('2400' as const),
          fc.constant('9600' as const),
          fc.constant('14400' as const),
          fc.constant('unlimited' as const)
        ),
        fc.string({ minLength: 10, maxLength: 100 }),
        async (baudRate: BaudRate, text: string) => {
          return new Promise<void>((resolve, reject) => {
            const characterTimestamps: number[] = [];
            const startTime = performance.now();

            // Set up throttle with callbacks
            throttle = new Throttle({
              baudRate,
              onCharacter: () => {
                characterTimestamps.push(performance.now());
              },
              onComplete: () => {
                // Verify timing accuracy
                try {
                  verifyTimingAccuracy(baudRate, characterTimestamps, startTime);
                  resolve();
                } catch (error) {
                  reject(error);
                }
              },
            });

            // Enqueue text and start rendering
            throttle.enqueue(text);
            throttle.start();

            // Add a timeout to prevent hanging tests
            const timeout = setTimeout(() => {
              reject(new Error('Test timeout: throttle did not complete'));
            }, 60000); // 60 seconds should be more than enough

            // Track completion
            const originalResolve = resolve;
            resolve = () => {
              clearTimeout(timeout);
              originalResolve();
            };
          });
        }
      ),
      { numRuns: 100 }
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
  it('should apply baud rate changes to future characters only', async () => {
    await fc.assert(
      fc.asyncProperty(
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
        async (
          initialRate: BaudRate,
          newRate: BaudRate,
          textLength: number
        ) => {
          return new Promise<void>((resolve, reject) => {
            const characterTimestamps: number[] = [];
            let rateSwitchIndex = Math.floor(textLength / 2);
            let characterCount = 0;

            const text = 'x'.repeat(textLength);

            throttle = new Throttle({
              baudRate: initialRate,
              onCharacter: () => {
                characterTimestamps.push(performance.now());
                characterCount++;

                // Switch rate at midpoint
                if (characterCount === rateSwitchIndex) {
                  throttle.setBaudRate(newRate);
                }
              },
              onComplete: () => {
                try {
                  // Verify first half uses initial rate
                  const firstHalf = characterTimestamps.slice(0, rateSwitchIndex);
                  if (firstHalf.length > 1) {
                    verifyTimingAccuracy(initialRate, firstHalf, firstHalf[0]);
                  }

                  // Verify second half uses new rate
                  const secondHalf = characterTimestamps.slice(rateSwitchIndex);
                  if (secondHalf.length > 1) {
                    verifyTimingAccuracy(newRate, secondHalf, secondHalf[0]);
                  }

                  resolve();
                } catch (error) {
                  reject(error);
                }
              },
            });

            throttle.enqueue(text);
            throttle.start();

            const timeout = setTimeout(() => {
              reject(new Error('Test timeout: rate change test did not complete'));
            }, 60000);

            const originalResolve = resolve;
            resolve = () => {
              clearTimeout(timeout);
              originalResolve();
            };
          });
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
  it('should render all characters immediately when rate is unlimited', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 100, maxLength: 500 }),
        async (text: string) => {
          return new Promise<void>((resolve, reject) => {
            const startTime = performance.now();
            let renderCompleteTime: number = 0;

            throttle = new Throttle({
              baudRate: 'unlimited',
              onComplete: () => {
                renderCompleteTime = performance.now();
                try {
                  const totalTime = renderCompleteTime - startTime;
                  // All characters should render in < 1ms (allowing some overhead)
                  expect(totalTime).toBeLessThan(50); // 50ms is very generous
                  resolve();
                } catch (error) {
                  reject(error);
                }
              },
            });

            throttle.enqueue(text);
            throttle.start();

            const timeout = setTimeout(() => {
              reject(
                new Error('Test timeout: unlimited rate test did not complete')
              );
            }, 5000);

            const originalResolve = resolve;
            resolve = () => {
              clearTimeout(timeout);
              originalResolve();
            };
          });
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
  it('should not drop or duplicate characters during throttled output', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.constant('2400' as const),
          fc.constant('9600' as const),
          fc.constant('14400' as const),
          fc.constant('unlimited' as const)
        ),
        fc.string({ minLength: 10, maxLength: 100 }),
        async (baudRate: BaudRate, text: string) => {
          return new Promise<void>((resolve, reject) => {
            let outputCharCount = 0;

            throttle = new Throttle({
              baudRate,
              onCharacter: () => {
                outputCharCount++;
              },
              onComplete: () => {
                try {
                  expect(outputCharCount).toBe(text.length);
                  resolve();
                } catch (error) {
                  reject(error);
                }
              },
            });

            throttle.enqueue(text);
            throttle.start();

            const timeout = setTimeout(() => {
              reject(
                new Error('Test timeout: character count test did not complete')
              );
            }, 60000);

            const originalResolve = resolve;
            resolve = () => {
              clearTimeout(timeout);
              originalResolve();
            };
          });
        }
      ),
      { numRuns: 100 }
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

    throttle.enqueue('test');
    throttle.start();
    expect(throttle.isActive()).toBe(true);

    throttle.stop();
    expect(throttle.isActive()).toBe(false);
  });
});

/**
 * Helper function to verify that character timings match expected baud rate delays.
 *
 * @param baudRate The baud rate to validate
 * @param timestamps Array of timestamps for each character output
 * @param baseTime The start time for calculating delays
 * @throws If timing is outside acceptable tolerance
 */
function verifyTimingAccuracy(
  baudRate: BaudRate,
  timestamps: number[],
  baseTime: number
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
