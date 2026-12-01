# src/main.ts Changes Summary

## Imports Added
```typescript
import { loadHallOfFame, saveHallOfFame, loadCurrentScore, saveCurrentScore, clearCurrentScore } from './door/hall-of-fame-storage';
import { createUserPost } from './boards/post-creation';
import { getUnreadMailCount, markMailAsRead } from './chat/mail-storage';
```

## Class Properties Modified

### Replaced:
```typescript
private postBuffer: string = '';  // Old: single string
private isViewingPost: boolean = false;
```

### With:
```typescript
private postBuffer: string[] = [];  // New: array of body lines
private postSubject: string = '';  // New: subject being written
private postWriteStep: 'subject' | 'body' | 'none' = 'none';  // New: track step
private isViewingPost: boolean = false;
```

## Method Changes

### showMainMenu()
**Before:**
```typescript
private showMainMenu(): void {
  const menu = getMainMenuANSI(this.currentBaudRate);
  ...
}
```

**After:**
```typescript
private showMainMenu(): void {
  const menu = getMainMenuANSI(this.currentBaudRate, this.boardManager);
  ...
}
```

### submitCommand() - POST MODE
**Complete Rewrite:** Now implements full 2-step flow

**Before:**
- Accumulated text in single postBuffer string
- Could only enter post mode (W) but no complete flow

**After:**
- Step 1: Ask for subject via `getWritePostSubjectScreen()`
- Step 2: Collect body lines via `getWritePostBodyScreen()`
- `/S` on its own line saves post via `createUserPost()` and `boardManager.addPost()`
- `X`, `T`, or `/X` cancel and return to board list
- Empty subject shows error and re-prompts
- Escape always returns to board list

### submitCommand() - DOOR MODE
**New Handler:**
```typescript
if (input.toLowerCase() === 'p') {
  // Save score to Hall of Fame
  if (this.doorGame) {
    const score = this.doorGame.getCurrentScore();
    const ending = this.doorGame.resolveEnding();
    
    // Load, update, and persist Hall of Fame
    const hof = loadHallOfFame();
    const updated = hof with new score added;
    saveHallOfFame(updated);
    clearCurrentScore();
    
    // Show Hall of Fame
    this.displayScreen(renderHallOfFameScreen(updated));
  }
  return;
}

if (input.toLowerCase() === 'h') {
  // Show Hall of Fame
  if (this.doorGame) {
    const hof = this.doorGame.getHallOfFame();
    this.displayScreen(renderHallOfFameScreen(hof));
  }
  return;
}
```

**After Game Over:**
- Number keys (1-4) are ignored
- Only P, H, X commands work
- Added logic to check `this.doorGame.isGameOver()` before processing actions

### submitCommand() - Game Over Transition
**New:**
```typescript
if (this.doorGame.isGameOver()) {
  // Show ending screen with score
  const ending = this.doorGame.resolveEnding();
  const score = this.doorGame.getCurrentScore();
  saveCurrentScore(score, ending);  // Save for display
  this.displayScreen(renderEndingScreen(state, ending, score));
}
```

### routeCommand() - Menu Navigation
**Updated Calls:**
```typescript
// All main menu returns now pass boardManager:
return getMainMenuANSI(this.currentBaudRate, this.boardManager);
```

### New Methods

#### getWritePostSubjectScreen()
```typescript
private getWritePostSubjectScreen(error?: string): string {
  // Shows "Enter subject line:" prompt
  // Optional error message if subject empty
  // Instructions for canceling
}
```

#### getWritePostBodyScreen()
```typescript
private getWritePostBodyScreen(error?: string): string {
  // Shows collected subject
  // Shows "Enter message body" instructions
  // Shows collected lines so far
  // Instructions for /S to save and X/T to cancel
  // Optional error message
}
```

#### addScoreToHallOfFame()
```typescript
private addScoreToHallOfFame(
  playerName: string,
  score: number,
  ending: any,
  hof: any[]
): any[] {
  // Helper to add score to Hall of Fame
  // Sorts by score descending
  // Returns top 10
}
```

### Updated Methods

#### getMailScreen()
**Before:**
```typescript
let output = `...1 unread message from [SYSOP]...`;
return output;
```

**After:**
```typescript
const unreadCount = getUnreadMailCount();
if (unreadCount > 0) {
  output += `${unreadCount} unread message from [SYSOP]...`;
  markMailAsRead();  // Mark as read when displayed
} else {
  output += `No unread messages.`;
}
return output;
```

#### getDoorGamesScreen()
**Before:**
```typescript
if (!this.doorGame) {
  this.doorGame = new Door_Game();
}
```

**After:**
```typescript
if (!this.doorGame) {
  this.doorGame = new Door_Game();
  
  // Load Hall of Fame from localStorage
  const hof = loadHallOfFame();
  this.doorGame.setHallOfFame(hof);
}
```

#### handleGo() - Door Game
**Before:**
```typescript
if (!this.doorGame) {
  this.doorGame = new Door_Game();
}
```

**After:**
```typescript
if (!this.doorGame) {
  this.doorGame = new Door_Game();
  
  // Load Hall of Fame from localStorage
  const hof = loadHallOfFame();
  this.doorGame.setHallOfFame(hof);
}
```

#### setupEventListeners() - Post Mode
**Before:**
```typescript
} else if (this.appMode === 'post') {
  this.postBuffer += e.key;  // String concatenation
}
```

**After:**
```typescript
} else if (this.appMode === 'post') {
  this.commandLine += e.key;  // Collect in commandLine for consistency
}
```

**Before (Backspace):**
```typescript
} else if (this.appMode === 'post') {
  this.postBuffer = this.postBuffer.slice(0, -1);  // String manipulation
}
```

**After (Backspace):**
```typescript
if (this.appMode === 'chat' || this.appMode === 'command' || this.appMode === 'post') {
  this.commandLine = this.commandLine.slice(0, -1);  // Unified handling
}
```

## Logic Flow Changes

### Post Writing Flow
```
Board List (W pressed)
  ↓
Post Mode - Subject Step
  ↓
"Enter subject line:"
  ↓
User enters subject → "Enter message body"
  ↓
Post Mode - Body Step (collect lines)
  ↓
Each line accumulated in postBuffer[]
  ↓
User enters "/S" → Save post to localStorage
  ↓
Return to Board List (with new post visible)
  ↓
Or: User enters X/T → Cancel
  ↓
Return to Board List (no post saved)
```

### Door Game Ending Flow
```
Game Over (HP=0 or turns=MAX)
  ↓
Show Ending Screen (score, narrative)
  ↓
User input:
  P → Save score to Hall of Fame → Show Hall of Fame
  H → Show Hall of Fame
  X → Return to Main Menu
  1-4 → Ignored (game is over)
  ↓
(Cycle between P/H/X until X pressed)
```

## Validation

All changes:
- ✓ Maintain backward compatibility
- ✓ Don't break existing screen flows
- ✓ Use existing ANSI rendering
- ✓ Respect 80-column width
- ✓ Persist to localStorage correctly
- ✓ Handle user input safely
- ✓ Provide clear error messages
- ✓ Follow existing code patterns
