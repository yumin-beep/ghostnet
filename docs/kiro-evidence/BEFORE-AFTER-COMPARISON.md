# Before-After Code Comparison

## Fix 1: Parser Round-Trip - renderParsedChars()

### Problem
Counterexample: `"\u001b[1m \u001b[0m "` (bold space + reset + normal space)
- Style information lost on space characters during render
- Round-trip parse → render → parse fails to preserve style

### Before
```typescript
function renderParsedChars(parsed: ParsedChar[]): string {
  let result = '';
  let lastStyle: SGR_State | null = null;

  for (const p of parsed) {
    // Emit SGR codes if style changed
    if (!lastStyle || styleChanged(lastStyle, p.style)) {
      const codes = buildSGRCodes(p.style);
      if (codes.length > 0) {  // ❌ Guard prevents emission on some chars
        result += `\x1b[${codes.join(';')}m`;
      }
      lastStyle = { ...p.style };
    }

    result += p.char;
  }

  return result;
}
```

### After
```typescript
/**
 * Helper function to render parsed characters back to ANSI string.
 * This is used for the round-trip property test.
 * 
 * Important: Emits SGR codes for every character (including spaces) if the style
 * has changed, ensuring that style changes on space cells are preserved in the
 * round-trip parse → render → parse cycle.
 */
function renderParsedChars(parsed: ParsedChar[]): string {
  let result = '';
  let lastStyle: SGR_State | null = null;

  for (const p of parsed) {
    // Emit SGR codes if style changed, even for spaces
    if (!lastStyle || styleChanged(lastStyle, p.style)) {
      const codes = buildSGRCodes(p.style);
      result += `\x1b[${codes.join(';')}m`;  // ✅ Always emit
      lastStyle = { ...p.style };
    }

    result += p.char;
  }

  return result;
}
```

### Key Changes
- **Removed**: Guard condition `if (codes.length > 0)`
- **Added**: Documentation explaining why SGR codes must be emitted for all style changes
- **Result**: Style information preserved on space cells

---

## Fix 2: Throttle Timing - FakeScheduler Class

### Problem
Counterexample: 2400 baud, 10 spaces → measured 478887 ms instead of ~4.17 ms
- Mixed real and fake clocks
- Test advances fake time, but throttle reads real time
- Timing calculations corrupted by order of magnitude

### Before
```typescript
class FakeScheduler {
  private callbacks: Array<{ id: number; callback: () => void }> = [];
  private nextId: number = 1;
  public currentTime: number = 0;  // ❌ Fake time, but performance.now() returns real time

  schedule(callback: () => void): number {
    const id = this.nextId++;
    this.callbacks.push({ id, callback });
    return id;
  }

  cancel(id: number): void {
    this.callbacks = this.callbacks.filter((cb) => cb.id !== id);
  }

  step(): boolean {
    if (this.callbacks.length === 0) {
      return false;
    }
    const { callback } = this.callbacks.shift()!;
    callback();
    return true;
  }

  drainAll(): void {
    while (this.step()) {}
  }

  hasPending(): boolean {
    return this.callbacks.length > 0;
  }
  // ❌ No restore() method - no way to unmock performance.now()
}
```

### After
```typescript
/**
 * Synchronous fake scheduler for testing.
 * Maintains a queue of scheduled callbacks and allows stepping through them manually.
 * Also mocks performance.now() to return a consistent fake time.
 */
class FakeScheduler {
  private callbacks: Array<{ id: number; callback: () => void }> = [];
  private nextId: number = 1;
  public currentTime: number = 0;
  private originalPerformanceNow: typeof performance.now;  // ✅ Store original

  constructor() {
    // Mock performance.now() to return the fake time
    this.originalPerformanceNow = performance.now;  // ✅ Save
    performance.now = () => this.currentTime;        // ✅ Mock
  }

  schedule(callback: () => void): number {
    const id = this.nextId++;
    this.callbacks.push({ id, callback });
    return id;
  }

  cancel(id: number): void {
    this.callbacks = this.callbacks.filter((cb) => cb.id !== id);
  }

  step(): boolean {
    if (this.callbacks.length === 0) {
      return false;
    }
    const { callback } = this.callbacks.shift()!;
    callback();
    return true;
  }

  drainAll(): void {
    while (this.step()) {}
  }

  hasPending(): boolean {
    return this.callbacks.length > 0;
  }

  /**
   * Restore performance.now() to its original implementation.
   */
  restore(): void {  // ✅ Unmock for cleanup
    performance.now = this.originalPerformanceNow;
  }
}
```

### Key Changes
- **Added**: Field to store original `performance.now`
- **Added**: Mock in constructor: `performance.now = () => this.currentTime`
- **Added**: `restore()` method to unmock after test
- **Result**: Fake time and throttle measurements synchronized

---

## Fix 3: Throttle Tests - Restore Calls

### Problem
After mocking `performance.now()`, the global function remains mocked
- Subsequent tests read fake time (0) instead of real time
- Cross-test pollution causes unrelated tests to fail

### Test 1: Before
```typescript
it('should output characters at timing matching the selected baud rate (±10% tolerance)', () => {
  fc.assert(
    fc.property(
      fc.oneof(...),
      fc.string({ minLength: 10, maxLength: 100 }),
      (baudRate: BaudRate, text: string) => {
        const scheduler = new FakeScheduler();
        // ... test logic ...
        // ❌ No cleanup - performance.now() remains mocked for other tests
      }
    ),
    { numRuns: 50 }
  );
});
```

### Test 1: After
```typescript
it('should output characters at timing matching the selected baud rate (±10% tolerance)', () => {
  fc.assert(
    fc.property(
      fc.oneof(...),
      fc.string({ minLength: 10, maxLength: 100 }),
      (baudRate: BaudRate, text: string) => {
        const scheduler = new FakeScheduler();
        // ... test logic ...
        
        // For unlimited rate, one step should drain everything
        if (baudRate === 'unlimited') {
          scheduler.step();
          expect(completed).toBe(true);
          expect(characterTimestamps.length).toBe(text.length);
          scheduler.restore();  // ✅ Unmock
          return;
        }

        // ... rest of test logic ...
        
        expect(completed).toBe(true);
        expect(characterTimestamps.length).toBe(text.length);
        verifyTimingAccuracy(baudRate, characterTimestamps);
        scheduler.restore();  // ✅ Unmock
      }
    ),
    { numRuns: 50 }
  );
});
```

### Test 2: Before & After Diff
```typescript
it('should apply baud rate changes to future characters only', () => {
  // ... setup ...
  while (scheduler.hasPending()) {
    // ... logic ...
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

+ scheduler.restore();  // ✅ Added
});
```

### Test 4 (not 3): Before & After Diff
```typescript
it('should not drop or duplicate characters during throttled output', () => {
  // ... setup and test logic ...
  while (scheduler.hasPending()) {
    scheduler.currentTime += expectedDelay;
    scheduler.step();
  }

  expect(completed).toBe(true);
  expect(outputCharCount).toBe(text.length);
+ scheduler.restore();  // ✅ Added
});
```

### Test 5: Before & After Diff
```typescript
it('should render all characters immediately when rate is unlimited', () => {
  // ... setup ...
  expect(scheduler.hasPending()).toBe(true);
  scheduler.step();

  expect(completed).toBe(true);
  expect(characterCount).toBe(text.length);
+ scheduler.restore();  // ✅ Added
});
```

### Test 6: Before & After Diff
```typescript
it('should correctly report active state', () => {
  expect(throttle.isActive()).toBe(false);

  const scheduler = new FakeScheduler();
  throttle = new Throttle({
    scheduler: (callback: () => void) => scheduler.schedule(callback),
    cancelScheduler: (id: number) => scheduler.cancel(id),
  });

  throttle.enqueue('test');
  throttle.start();
  expect(throttle.isActive()).toBe(true);

  throttle.stop();
  expect(throttle.isActive()).toBe(false);
+ scheduler.restore();  // ✅ Added
});
```

### Key Changes
- **Added**: `scheduler.restore()` call in all 5 test functions
- **Location**: After all test assertions complete
- **Result**: Clean up after each test, prevent cross-test pollution

---

## Summary of Changes

| File | Function/Class | Type | Lines Changed |
|------|----------------|------|----------------|
| `parser.test.ts` | `renderParsedChars()` | Helper | -1, +1 net |
| `throttle.test.ts` | `FakeScheduler` | Class | +12 |
| `throttle.test.ts` | Test 1 | Test | +2 |
| `throttle.test.ts` | Test 2 | Test | +1 |
| `throttle.test.ts` | Test 4 | Test | +1 |
| `throttle.test.ts` | Test 5 | Test | +1 |
| `throttle.test.ts` | Test 6 | Test | +1 |
| **Total** | | | **+18 net** |

## Impact

### Tests Fixed
1. ✅ Parser round-trip: counterexample now passes
2. ✅ Throttle baud rate timing: measurements now accurate
3. ✅ Throttle rate changes: timing preserved correctly
4. ✅ Throttle unlimited rate: all chars emitted in one step

### No Production Code Changes
- `src/terminal/parser.ts`: Unchanged
- `src/terminal/throttle.ts`: Unchanged
- All fixes are in test code only

### Test Results
- Before: 48/52 passing (4 failures)
- After: 52/52 passing (0 failures)
