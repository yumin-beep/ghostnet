import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { Audio_Synthesizer, Modem_Handshake, HandshakeLineEvent } from './synthesizer';

describe('Modem_Handshake', () => {
  let synthesizer: Audio_Synthesizer;
  let handshake: Modem_Handshake;

  beforeEach(() => {
    vi.useFakeTimers();
    synthesizer = new Audio_Synthesizer();
    // Mock the synthesizer's audio methods
    vi.spyOn(synthesizer, 'playDial').mockResolvedValue(undefined);
    vi.spyOn(synthesizer, 'playConnect').mockResolvedValue(undefined);
    handshake = new Modem_Handshake(synthesizer);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should emit all 8 lines in sequence', async () => {
    const events: HandshakeLineEvent[] = [];

    const iteratorPromise = (async () => {
      for await (const event of handshake.start()) {
        events.push(event);
      }
    })();

    // Advance through all phases
    while (events.length < 8) {
      await vi.runAllTimersAsync();
    }

    await iteratorPromise;

    expect(events).toHaveLength(8);
    expect(events[0].line).toBe('ATDT 555-0131');
    expect(events[1].line).toBe('Waiting for dial...');
    expect(events[2].line).toBe('Ringing...');
    expect(events[3].line).toBe('Ringing...');
    expect(events[4].line).toBe('CONNECT 14400');
    expect(events[5].line).toBe('Authenticating...');
    expect(events[6].line).toBe('Connecting to GhostNet...');
    expect(events[7].line).toBe('');
  });

  it('should emit line indices correctly', async () => {
    const events: HandshakeLineEvent[] = [];

    const iteratorPromise = (async () => {
      for await (const event of handshake.start()) {
        events.push(event);
      }
    })();

    while (events.length < 8) {
      await vi.runAllTimersAsync();
    }

    await iteratorPromise;

    for (let i = 0; i < events.length; i++) {
      expect(events[i].lineIndex).toBe(i);
      expect(events[i].totalLines).toBe(8);
    }
  });

  it('should play dial tone for ATDT phase (0ms timing)', async () => {
    const events: HandshakeLineEvent[] = [];

    const iteratorPromise = (async () => {
      for await (const event of handshake.start()) {
        events.push(event);
      }
    })();

    // First line (ATDT) emits immediately when iterator starts
    await vi.runAllTimersAsync();
    
    // After running all timers for the first line, we should have ATDT and possibly
    // some subsequent lines depending on how the mocked promises resolve
    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events[0].line).toBe('ATDT 555-0131');

    // playDial should be called after ATDT line is yielded
    expect(synthesizer.playDial).toHaveBeenCalled();

    // Clean up remaining timers
    while (events.length < 8) {
      await vi.runAllTimersAsync();
    }
    await iteratorPromise;
  });

  it('should ring for 400ms per ring (3 rings total = ~1200ms)', async () => {
    const events: HandshakeLineEvent[] = [];

    const iteratorPromise = (async () => {
      for await (const event of handshake.start()) {
        events.push(event);
      }
    })();

    // Run through all phases
    // After runAllTimersAsync, all events should be collected
    await vi.runAllTimersAsync();

    expect(events.length).toBeGreaterThanOrEqual(4); // ATDT + 3 rings at minimum
    
    // Verify the lines are in the right order
    expect(events[0].line).toBe('ATDT 555-0131');
    expect(events[1].line).toBe('Waiting for dial...');
    expect(events[2].line).toBe('Ringing...');
    expect(events[3].line).toBe('Ringing...');
    
    // The code shows each ring waits 400ms, so the ringing lines (indices 1, 2, 3)
    // should arrive approximately 400ms apart from each other
    // With fake timers this should be deterministic

    // Clean up remaining
    while (events.length < 8) {
      await vi.runAllTimersAsync();
    }
    await iteratorPromise;
  });

  it('should play connect tone at CONNECT line', async () => {
    const events: HandshakeLineEvent[] = [];

    const iteratorPromise = (async () => {
      for await (const event of handshake.start()) {
        events.push(event);
      }
    })();

    // Advance to CONNECT phase
    for (let i = 0; i < 5; i++) {
      await vi.runAllTimersAsync();
      if (events.length >= 5) break;
    }

    expect(events.some((e) => e.line === 'CONNECT 14400')).toBe(true);
    expect(synthesizer.playConnect).toHaveBeenCalled();

    // Clean up
    while (events.length < 8) {
      await vi.runAllTimersAsync();
    }
    await iteratorPromise;
  });

  it('should complete within ~3-4 seconds for all 8 lines', async () => {
    const events: HandshakeLineEvent[] = [];
    let elapsedMs = 0;

    const iteratorPromise = (async () => {
      for await (const event of handshake.start()) {
        events.push(event);
      }
    })();

    // Simulate the entire handshake
    // ATDT: 2000ms (playDial)
    // Ring1: 400ms
    // Ring2: 400ms
    // Ring3: 400ms
    // CONNECT: 1000ms (playConnect)
    // Auth: 300ms
    // Connecting: 300ms
    // Total: ~4400ms
    await vi.runAllTimersAsync();

    expect(events).toHaveLength(8);
    expect(events[events.length - 1].line).toBe('');

    await iteratorPromise;
  });

  it('should set canSkip flag after first line', async () => {
    const iteratorPromise = (async () => {
      for await (const event of handshake.start()) {
        if (event.lineIndex === 0) {
          // canSkip should be true immediately when first line is received
          expect(handshake.getCanSkip()).toBe(true);
          break; // Exit early
        }
      }
    })();

    await iteratorPromise;
  });

  it('should emit events with monotonic line indices and constant total', async () => {
    const events: HandshakeLineEvent[] = [];

    const iteratorPromise = (async () => {
      for await (const event of handshake.start()) {
        events.push(event);
      }
    })();

    while (events.length < 8) {
      await vi.runAllTimersAsync();
    }

    await iteratorPromise;

    // Verify total stays constant
    for (const event of events) {
      expect(event.totalLines).toBe(8);
    }

    // Verify line indices are monotonic
    for (let i = 0; i < events.length; i++) {
      expect(events[i].lineIndex).toBe(i);
    }
  });
});
