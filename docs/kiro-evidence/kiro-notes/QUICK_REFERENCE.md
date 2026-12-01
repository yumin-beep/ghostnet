# GhostNet Fixes - Quick Reference

## Files Created (New Functionality)

### Post Writing
- `src/boards/post-creation.ts` - Create user posts with defaults

### Door Game & Hall of Fame
- `src/door/hall-of-fame-storage.ts` - Persistence for scores

### Mail
- `src/chat/mail-storage.ts` - Track mail read state

## Files Modified (Integrated Functionality)

### Main Application
- `src/main.ts` 
  - Added post write state variables and handlers
  - Added door game ending handlers (P/H/X logic)
  - Added Hall of Fame loading on game start
  - Pass board manager to main menu

### UI/Content
- `src/content/main-menu.ts`
  - Accept board manager parameter
  - Calculate real post counts
  - Show mail unread count
  - Display "[night shift]" instead of "[1 waiting]"

## Test Files Created (58 Tests)

```
src/boards/
  post-creation.test.ts .................. 10 tests
  board-write-flow.test.ts ............... 9 tests

src/door/
  hall-of-fame-storage.test.ts ........... 11 tests
  door-ending-flow.test.ts ............... 13 tests

src/chat/
  mail-storage.test.ts ................... 7 tests

src/content/
  main-menu.test.ts ...................... 8 tests
```

## Key Changes Summary

### 1. Write Post Flow (Issue #1)
```
User presses W on board
  → Subject input screen → User enters subject
  → Body input screen → User enters lines (each displayed)
  → User enters /S → Post saved to localStorage
  → Returns to board list showing updated count
```

### 2. Door Game Ending (Issue #2)
```
Game ends (HP=0 or turn limit)
  → Ending screen with [P] submit score [X] exit [H] hall of fame
  → P: Saves score (name="You"), shows Hall of Fame
  → H: Shows top 5 scores
  → X: Returns to main menu
  → Number keys: IGNORED (only P/H/X work)
```

### 3. Main Menu Counts (Issue #3)
```
Before: [214 posts] [88 posts] [57 posts] [1 waiting]
After:  [N posts]  [N posts]  [N posts]  [night shift]
         ↑ real     ↑ real     ↑ real     ↑ flavor text
         seed+user  seed+user  seed+user  not a count
```

### 4. Mail Read State (Issue #4)
```
Main menu: [1 unread]
User presses 7 (Mail)
  → Views mail
  → Automatically marked as read
Main menu: [0 unread] (persists)
```

## localStorage Keys

**New keys:**
- `ghostnet:halloffame` - JSON array of top 10 scores
- `ghostnet:currentscore` - Current game score
- `ghostnet:mail:read` - `"true"` or not set

**Existing keys:**
- `ghostnet:posts` - User posts (now includes posts from "You")
- `ghostnet:haunting` - Haunting post state

## Running Tests

```bash
npm test                # Run once
npm run test:watch     # Watch mode
npm run test:ui        # Interactive UI
```

All 58 tests use localStorage mocks and are deterministic.

## Verification

Before deploying, verify:
- [ ] `npm test` passes all 58 tests
- [ ] Write post: subject → body → /S saves post
- [ ] Write post: X/T cancels (no save)
- [ ] New post appears at end of board list
- [ ] Door game: P submits score
- [ ] Hall of Fame: shows top 5, sorted by score
- [ ] Door game: 1-4 keys do nothing after ending
- [ ] Main menu: shows real post counts
- [ ] Main menu: shows [night shift] for Door Games
- [ ] Mail: initially shows [1 unread]
- [ ] Mail: after viewing, shows [0 unread]
- [ ] Mail state persists after page refresh

## Code Statistics

- **New Code**: ~230 lines (utilities + main.ts integration)
- **Modified Code**: ~150 lines (main.ts + main-menu.ts)
- **Test Code**: ~400 lines (58 tests)
- **Total Added**: ~780 lines
- **Breaking Changes**: None
- **Performance Impact**: None

## Backward Compatibility

✅ All changes backward compatible
✅ No schema migrations needed
✅ Existing localStorage data preserved
✅ Can be deployed immediately
