/**
 * Baud Rate Throttle
 *
 * This module provides character-by-character output throttling
 * to simulate modem speeds (2400, 9600, 14400 baud) or unlimited output.
 *
 * Timing calculations:
 * - Assume 10 bits per character (8 data + 1 start + 1 stop)
 * - Delay (ms) = 10,000 / baud_rate
 *
 * Examples:
 * - 2400 baud   → ~4.17 ms per character (240 chars/sec)
 * - 9600 baud   → ~1.04 ms per character (960 chars/sec)
 * - 14400 baud  → ~0.69 ms per character (1440 chars/sec)
 * - unlimited   → 0 ms per character (render all immediately)
 */

export type BaudRate = '2400' | '9600' | '14400' | 'unlimited';

export interface ThrottleOptions {
  /**
   * Clock used to measure elapsed time, in milliseconds.
   * Defaults to performance.now(). Tests inject a fake clock.
   */
  now?: () => number;

  /**
   * Initial baud rate. Defaults to '14400'.
   */
  baudRate?: BaudRate;

  /**
   * Callback function called when a character is ready to render.
   * The throttle will call this for each character dequeued.
   */
  onCharacter?: (char: string) => void;

  /**
   * Callback function called when all queued characters have been output.
   */
  onComplete?: () => void;

  /**
   * Optional scheduler function. If not provided, requestAnimationFrame is used (in browsers)
   * or setTimeout is used (in Node.js test environments).
   */
  scheduler?: (callback: () => void) => number;

  /**
   * Optional function to cancel a scheduled callback.
   */
  cancelScheduler?: (id: number) => void;
}

/**
 * Throttle class manages baud-rate-limited character output.
 *
 * Usage:
 *   const throttle = new Throttle({ onCharacter: (char) => console.log(char) });
 *   throttle.setBaudRate('9600');
 *   throttle.enqueue('Hello World');
 *   throttle.start();
 *
 * The throttle uses requestAnimationFrame (or setTimeout in test environments) to implement timing.
 * Characters are dequeued at the rate specified by the baud rate.
 */
export class Throttle {
  private queue: string = '';
  private baudRate: BaudRate = '14400';
  private rafHandle: number | null = null;
  private lastRenderTime: number = 0;
  private onCharacter: ((char: string) => void) | undefined;
  private onComplete: (() => void) | undefined;
  private isRunning: boolean = false;
  private scheduler: (callback: () => void) => number;
  private cancelScheduler: (id: number) => void;
  private now: () => number;

  constructor(options?: ThrottleOptions) {
    this.now = options?.now ?? (() => performance.now());
    if (options?.baudRate) {
      this.baudRate = options.baudRate;
    }
    if (options?.onCharacter) {
      this.onCharacter = options.onCharacter;
    }
    if (options?.onComplete) {
      this.onComplete = options.onComplete;
    }

    // Use provided scheduler or detect environment
    if (options?.scheduler) {
      this.scheduler = options.scheduler;
    } else if (typeof requestAnimationFrame !== 'undefined') {
      this.scheduler = requestAnimationFrame;
    } else {
      this.scheduler = (callback: () => void) => setTimeout(callback, 0);
    }

    if (options?.cancelScheduler) {
      this.cancelScheduler = options.cancelScheduler;
    } else if (typeof cancelAnimationFrame !== 'undefined') {
      this.cancelScheduler = cancelAnimationFrame;
    } else {
      this.cancelScheduler = (id: number) => clearTimeout(id);
    }
  }

  /**
   * Set the baud rate for output throttling.
   * This takes effect immediately for future characters.
   */
  public setBaudRate(rate: BaudRate): void {
    this.baudRate = rate;
  }

  /**
   * Get the current baud rate setting.
   */
  public getBaudRate(): BaudRate {
    return this.baudRate;
  }

  /**
   * Calculate the delay in milliseconds per character for the current baud rate.
   * @internal
   */
  private getDelayPerCharMs(): number {
    switch (this.baudRate) {
      case '2400':
        return 10000 / 2400;      // ~4.17 ms
      case '9600':
        return 10000 / 9600;      // ~1.04 ms
      case '14400':
        return 10000 / 14400;     // ~0.69 ms
      case 'unlimited':
        return 0;                 // 0 ms (immediate)
    }
  }

  /**
   * Enqueue text for throttled output.
   * Does not start rendering; call start() to begin.
   */
  public enqueue(text: string): void {
    this.queue += text;
  }

  /**
   * Start the rendering loop using requestAnimationFrame.
   * Characters are dequeued and passed to onCharacter at the throttled rate.
   */
  public start(): void {
    if (this.isRunning) {
      return;
    }
    this.isRunning = true;
    this.lastRenderTime = this.now();
    this.renderLoop();
  }

  /**
   * Stop the rendering loop.
   * Any remaining characters in the queue remain buffered.
   */
  public stop(): void {
    if (this.rafHandle !== null) {
      this.cancelScheduler(this.rafHandle);
      this.rafHandle = null;
    }
    this.isRunning = false;
  }

  /**
   * Check if the throttle is currently running.
   */
  public isActive(): boolean {
    return this.isRunning;
  }

  /**
   * Get the number of characters currently in the queue.
   */
  public getQueueLength(): number {
    return this.queue.length;
  }

  /**
   * Internal render loop using requestAnimationFrame.
   * Dequeues characters at the throttled rate.
   * @internal
   */
  private renderLoop = (): void => {
    if (!this.isRunning) {
      return;
    }

    const now = this.now();
    const delayPerChar = this.getDelayPerCharMs();

    // For unlimited rate, render all queued characters at once
    if (this.baudRate === 'unlimited') {
      while (this.queue.length > 0) {
        const char = this.queue[0];
        this.queue = this.queue.slice(1);
        this.onCharacter?.(char);
      }
      this.isRunning = false;
      this.onComplete?.();
      return;
    }

    // For throttled rates, dequeue one character per delay period
    let elapsedSinceLastRender = now - this.lastRenderTime;

    // Emit every character whose time slot has passed. A browser frame
    // (~16 ms) can cover several slots at 2400+ baud, so more than one
    // character may go out per frame. The epsilon absorbs floating-point
    // error from summing fractional delays.
    const EPSILON = 1e-9;
    while (this.queue.length > 0 && elapsedSinceLastRender + EPSILON >= delayPerChar) {
      const char = this.queue[0];
      this.queue = this.queue.slice(1);
      this.onCharacter?.(char);
      this.lastRenderTime += delayPerChar;
      elapsedSinceLastRender -= delayPerChar;
    }

    if (this.queue.length > 0) {
      this.rafHandle = this.scheduler(this.renderLoop);
    } else {
      this.isRunning = false;
      this.onComplete?.();
    }
  };
}
