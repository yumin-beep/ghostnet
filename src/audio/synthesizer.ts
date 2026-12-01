/**
 * Audio_Synthesizer: Web Audio API modem handshake synthesis
 *
 * Generates dial tones, busy signals, and connect tones using Web Audio API.
 * Gracefully falls back to text-only if audio is unavailable or muted.
 */

export class Audio_Synthesizer {
  private context: AudioContext | null = null;
  private isMuted: boolean = false;
  private canPlayAudio: boolean = false;

  constructor() {
    this.initializeContext();
  }

  private initializeContext(): void {
    try {
      const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) {
        this.canPlayAudio = false;
        return;
      }
      this.context = new AudioContextClass();
      this.canPlayAudio = true;
    } catch (e) {
      this.canPlayAudio = false;
    }
  }

  /**
   * Check if audio is available and not muted
   */
  isSilent(): boolean {
    return this.isMuted || !this.canPlayAudio || !this.context;
  }

  /**
   * Set mute state
   */
  setMuted(muted: boolean): void {
    this.isMuted = muted;
  }

  /**
   * Play dial tone: 350 Hz + 440 Hz, duration 2 seconds
   * Returns a promise that resolves when playback completes
   */
  playDial(): Promise<void> {
    return this.playTone(350, 440, 2000);
  }

  /**
   * Play busy signal: 480 Hz + 620 Hz pattern (500ms on/off), duration 2 seconds
   */
  playBusy(): Promise<void> {
    if (!this.context || this.isSilent()) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      const start = this.context!.currentTime;
      const duration = 2;
      let currentTime = start;
      const pattern = [0.5, 0.5]; // 500ms on, 500ms off

      const playBusyPattern = () => {
        if (currentTime - start >= duration) {
          resolve();
          return;
        }

        const isOn = Math.floor((currentTime - start) * 2) % 2 === 0;
        const nextEventTime = isOn ? currentTime + pattern[0] : currentTime + pattern[1];
        const realNextTime = Math.min(nextEventTime, start + duration);

        if (isOn) {
          this.playToneAtTime(480, 620, currentTime, realNextTime - currentTime);
        }

        currentTime = realNextTime;
        setTimeout(playBusyPattern, Math.max(0, (realNextTime - this.context!.currentTime) * 1000));
      };

      playBusyPattern();
    });
  }

  /**
   * Play connect tone: 1000 Hz chirp, duration 1 second
   */
  playConnect(): Promise<void> {
    if (!this.context || this.isSilent()) {
      return Promise.resolve();
    }

    return this.playTone(1000, 1200, 1000);
  }

  /**
   * Stop all playing tones
   */
  stop(): void {
    if (this.context) {
      this.context.close();
      this.context = null;
    }
  }

  /**
   * Helper: Play a two-frequency tone for a duration
   */
  private playTone(freq1: number, freq2: number, durationMs: number): Promise<void> {
    if (!this.context || this.isSilent()) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      const start = this.context!.currentTime;
      const duration = durationMs / 1000;
      this.playToneAtTime(freq1, freq2, start, duration);
      setTimeout(() => resolve(), durationMs);
    });
  }

  /**
   * Helper: Play a tone at a specific time
   */
  private playToneAtTime(freq1: number, freq2: number, startTime: number, duration: number): void {
    if (!this.context) return;

    const ctx = this.context;

    // Create oscillators
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();

    // Create gain node for overall volume control
    const gainNode = ctx.createGain();
    gainNode.connect(ctx.destination);

    // Set volumes (quiet for modem effect)
    gainNode.gain.setValueAtTime(0.1, startTime);
    gainNode.gain.setValueAtTime(0.1, startTime + duration);

    // Connect oscillators
    osc1.connect(gainNode);
    osc2.connect(gainNode);

    // Set frequencies
    osc1.frequency.setValueAtTime(freq1, startTime);
    osc2.frequency.setValueAtTime(freq2, startTime);

    // Start and stop
    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration);
    osc2.stop(startTime + duration);
  }
}

/**
 * HandshakeLineEvent: Emitted when a new line is ready
 */
export interface HandshakeLineEvent {
  line: string;
  lineIndex: number;
  totalLines: number;
}

/**
 * Modem_Handshake: Orchestrates the dial-in sequence
 *
 * Emits line events with timing synchronized to audio phases.
 * Each line is emitted at the moment its audio phase begins (or should begin if silent).
 */
export class Modem_Handshake {
  private synthesizer: Audio_Synthesizer;
  private canSkip: boolean = false;
  private lines: string[] = [
    'ATDT 555-0131',
    'Waiting for dial...',
    'Ringing...',
    'Ringing...',
    'CONNECT 14400',
    'Authenticating...',
    'Connecting to GhostNet...',
    '',
  ];

  constructor(synthesizer: Audio_Synthesizer) {
    this.synthesizer = synthesizer;
  }

  /**
   * Start the handshake sequence using async iterator pattern
   * Each iteration yields the next line with its timing aligned to audio
   * Usage: for await (const event of handshake.start()) { ... }
   */
  async *start(): AsyncGenerator<HandshakeLineEvent, void, unknown> {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i];

      // Allow skip after first line is displayed
      if (i === 0) {
        this.canSkip = true;
      }

      // Emit the line event immediately (this is when the line appears on screen)
      yield {
        line,
        lineIndex: i,
        totalLines: this.lines.length,
      };

      // After emitting the line, play audio and wait for the phase to complete
      // This keeps the lines timed to their corresponding audio events
      if (i === 0) {
        // ATDT - dial tone for 2 seconds
        await this.synthesizer.playDial();
      } else if (i >= 1 && i <= 3) {
        // Ringing phase - 400ms per ring
        await new Promise((resolve) => setTimeout(resolve, 400));
      } else if (i === 4) {
        // CONNECT - connect tone for 1 second
        await this.synthesizer.playConnect();
      } else if (i > 4) {
        // Final auth/connect - 300ms per line
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    }
  }

  /**
   * Check if sequence can be skipped (after first display)
   */
  getCanSkip(): boolean {
    return this.canSkip;
  }

  /**
   * Reset skip flag
   */
  resetSkip(): void {
    this.canSkip = false;
  }
}
