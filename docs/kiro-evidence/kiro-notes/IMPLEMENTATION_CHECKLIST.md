# Implementation Checklist

## Fix 1: Board Post Writing (W)

### Specification Requirements
- [x] First ask for subject
- [x] Then collect body lines (each shown as typed)
- [x] Accept `/S` on its own line to save
- [x] Accept `/X`, `X`, or `T` alone on a line to cancel
- [x] Save post as {"author": "You", "timestamp": today's in-world date, ...}
- [x] Return to board list after save/cancel
- [x] Escape always returns to board list

### Implementation
- [x] `createUserPost()` in src/boards/post-creation.ts
- [x] Post format: {id, author:"You", timestamp, subject, body, boardName, haunting}
- [x] Board_Manager.addPost() persists to localStorage
- [x] Main.ts: postBuffer is array, postSubject string, postWriteStep state
- [x] Two-step flow: subject then body
- [x] /S, X, T, /X handlers in submitCommand()
- [x] Date format: ISO 8601 (YYYY-MM-DDTHH:MM:SS)

### Testing
- [x] post-creation.test.ts (10 tests) - creation, formatting, timestamps
- [x] board-write-flow.test.ts (9 tests) - storage, persistence, board counts

## Fix 2: Door Game Ending

### Specification Requirements
- [x] `P` saves score to localStorage with {score, ending, date} format
- [x] Show Hall of Fame (top 5, highest first)
- [x] After ending, only P, H, X work (number keys 1-4 do nothing)
- [x] Load Hall of Fame from localStorage on game start
- [x] Track read state in localStorage so main menu shows "[0 unread]"

### Implementation
- [x] hall-of-fame-storage.ts with save/load/submit functions
- [x] Hall of Fame entry: {playerName, score, timestamp, ending}
- [x] Main.ts: P handler saves score, H shows Hall of Fame, X exits
- [x] Ignore number keys after isGameOver() returns true
- [x] Load Hall of Fame on game creation: doorGame.setHallOfFame(loadHallOfFame())
- [x] Persistence key: ghostnet:halloffame
- [x] Top 10 score limit with descending sort

### Testing
- [x] hall-of-fame-storage.test.ts (11 tests) - save/load, sorting, top 10
- [x] door-ending-flow.test.ts (13 tests) - game over, scoring, commands, persistence

## Fix 3: Main Menu Counts

### Specification Requirements
- [x] Show real post counts for each board (seed posts + user posts)
- [x] Change "[1 waiting]" to "[night shift]" or similar non-count indicator
- [x] Update getMainMenuANSI to accept Board_Manager

### Implementation
- [x] main-menu.ts: getMainMenuANSI(baudRate, boardManager?)
- [x] Calculates real counts: boardManager.getAllBoardStats()
- [x] Format: [X posts] for each board
- [x] Door Games: [night shift] instead of [1 waiting]
- [x] Mail: [0 unread] or [N unread] from getUnreadMailCount()
- [x] Main.ts passes boardManager to getMainMenuANSI calls

### Testing
- [x] main-menu.test.ts (8 tests) - rendering, counts, baud rates

## Fix 4: Mail Read State

### Specification Requirements
- [x] After reading sysop mail, track read state in localStorage
- [x] Main menu shows "[0 unread]" when read

### Implementation
- [x] mail-storage.ts with markMailAsRead(), isMailRead(), getUnreadMailCount()
- [x] Main.ts getMailScreen(): calls markMailAsRead() when displayed
- [x] Main menu shows unread count via getUnreadMailCount()
- [x] Persistence key: ghostnet:mail:read (boolean as string)

### Testing
- [x] mail-storage.test.ts (7 tests) - read state, unread count, persistence

## Code Quality

### TypeScript
- [x] All new files use TypeScript (.ts not .mjs)
- [x] Strict mode compatible
- [x] Proper type annotations
- [x] No `any` types except where necessary (temporary Game_State mutations)

### Testing
- [x] 58 total tests across 6 test files
- [x] localStorage mocked in all tests
- [x] Edge cases covered (empty input, overwriting, persistence)
- [x] Integration tests for complete flows
- [x] Fast-check ready (can be extended for property-based tests)

### Documentation
- [x] JSDoc comments on all functions
- [x] FIXES_IMPLEMENTATION.md with technical details
- [x] IMPLEMENTATION_SUMMARY.md with overview
- [x] MAIN_TS_CHANGES.md documenting all main.ts changes
- [x] This checklist

### Code Style
- [x] Follows existing GhostNet patterns
- [x] Class names with underscore (Class_Name)
- [x] Snake_case for private variables
- [x] camelCase for functions
- [x] ANSI color codes consistent with codebase
- [x] 80-column width constraints respected

## Files Summary

### Created (12 files)
1. src/boards/post-creation.ts - Post creation utilities
2. src/boards/post-creation.test.ts - 10 tests
3. src/boards/board-write-flow.test.ts - 9 tests
4. src/door/hall-of-fame-storage.ts - Hall of Fame persistence
5. src/door/hall-of-fame-storage.test.ts - 11 tests
6. src/door/door-ending-flow.test.ts - 13 tests
7. src/chat/mail-storage.ts - Mail read state
8. src/chat/mail-storage.test.ts - 7 tests
9. src/content/main-menu.test.ts - 8 tests
10. src/FIXES_IMPLEMENTATION.md - Technical documentation
11. IMPLEMENTATION_SUMMARY.md - Overview
12. MAIN_TS_CHANGES.md - Detailed main.ts changes

### Modified (2 files)
1. src/main.ts - Post flow, door ending, Hall of Fame loading, menu updates, mail marking
2. src/content/main-menu.ts - Accept Board_Manager, show real counts, mail indicator

## localStorage Keys

| Key | Type | Usage | Format |
|-----|------|-------|--------|
| ghostnet:posts | JSON | User posts | SerializedPost[] |
| ghostnet:halloffame | JSON | Top 10 scores | SerializedHallOfFameEntry[] |
| ghostnet:currentscore | JSON | Current game score | {score, ending, timestamp} |
| ghostnet:mail:read | String | Mail read state | "true" or missing |
| ghostnet:haunting | JSON | Haunting post segments | Record<postId, number> |

## Post Format

```typescript
{
  id: string;              // Auto-generated
  author: "You";           // Always "You"
  timestamp: Date;         // ISO 8601 without ms
  subject: string;         // User-entered, trimmed
  body: string;            // User-entered, may contain \n
  boardName: "Free" | "Humor" | "Game Club";
  haunting: false;         // Always false for user posts
}
```

## Hall of Fame Entry Format

```typescript
{
  playerName: string;      // "You" or other (future expansion)
  score: number;           // Calculated from game state and ending
  timestamp: Date;         // Creation date
  ending: EndingCode;      // 'defeat' | 'shutdown' | 'stay' | 'let_them_go'
}
```

## Ending Codes

Valid ending codes (from door-models.ts):
- `defeat` - Score multiplier: 0.5
- `shutdown` - Score multiplier: 1.0
- `stay` - Score multiplier: 0.75
- `let_them_go` - Score multiplier: 0.9

## Date Format

ISO 8601 without milliseconds:
- Format: `YYYY-MM-DDTHH:MM:SS[Z]`
- Example: `2024-06-20T23:59:59Z`
- Serialization: `date.toISOString().split('.')[0]`

## User Handle

All user posts authored by: **"You"**

This makes it clear to other players that this is their own post, and maintains consistency with the BBS era where you logged in as "You" (or your username, which here is always "You").

## Testing Commands

Run all tests:
```bash
npm test
```

Run specific test file:
```bash
npm test src/boards/post-creation.test.ts
```

Run with watch mode:
```bash
npm test:watch
```

## Verification Steps

To verify implementation works:

1. **Post Writing**: Write a post on Free Board - should ask subject, then body, save with /S
2. **Main Menu**: Check that Free Board shows post count (should increase by 1)
3. **Door Game**: Play until game over, press P to save score
4. **Hall of Fame**: Press H to view Hall of Fame (should show score)
5. **Mail**: View mail (option 7) - main menu should now show [0 unread]
6. **Persistence**: Refresh page - all data should persist

## Notes

- No breaking changes to existing functionality
- All new code is additive
- Backward compatible with existing localStorage data
- Ready for future enhancements (multiple messages, custom names, etc.)
- Tests use localStorage mock for deterministic behavior
- All implementations follow GhostNet style and architecture
