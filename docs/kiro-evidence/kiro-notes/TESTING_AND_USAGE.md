# Testing and Usage Guide

## Running Tests

### All Tests
```bash
npm test
```

### Specific Test File
```bash
npm test src/boards/post-creation.test.ts
npm test src/door/hall-of-fame-storage.test.ts
npm test src/chat/mail-storage.test.ts
```

### Watch Mode (for development)
```bash
npm test:watch
```

### UI Mode (interactive)
```bash
npm test:ui
```

## Test Files and Coverage

### 1. Post Creation Tests (10 tests)
**File:** `src/boards/post-creation.test.ts`

Tests:
- Create valid user post with all fields
- Trim whitespace from subject and body
- Preserve newlines in body
- Generate unique IDs
- Work with all board names
- Format date without milliseconds

### 2. Board Write Flow Integration (9 tests)
**File:** `src/boards/board-write-flow.test.ts`

Tests:
- Create valid post with required fields
- Add post to board manager
- Persist post to localStorage
- Handle multi-line post body
- Increment post count
- Add posts to correct boards
- Track user post count across sessions
- Retrieve post by ID
- List posts from board

### 3. Hall of Fame Storage (11 tests)
**File:** `src/door/hall-of-fame-storage.test.ts`

Tests:
- Save and load Hall of Fame
- Sort by score descending
- Load into new game instance
- Submit score and persist
- Maintain top 10 scores
- Save/load current score before submission
- Clear current score
- Clear Hall of Fame completely
- Return null if no score
- Persist to localStorage

### 4. Door Ending Flow Integration (13 tests)
**File:** `src/door/door-ending-flow.test.ts`

Tests:
- Start new game
- Detect game over conditions
- Resolve ending
- Calculate score
- Load Hall of Fame into game
- Submit score via Hall of Fame
- Maintain top 10 scores
- Save/load current score before submission
- Handle ending commands (P/H/X)
- Ignore number keys after game over
- Sort Hall of Fame by score
- Show top 5 on screen

### 5. Mail Storage (7 tests)
**File:** `src/chat/mail-storage.test.ts`

Tests:
- Mark mail as read
- Check mail read state
- Get unread mail count (0 or 1)
- Clear mail read state
- Persist read state
- Return 1 for unread, 0 for read
- Handle errors gracefully

### 6. Main Menu (8 tests)
**File:** `src/content/main-menu.test.ts`

Tests:
- Return string
- Include baud rate
- Include menu items
- Include GHOSTNET title
- Show mail unread count
- Show [night shift] instead of [1 waiting]
- Fit within 80 columns
- Support different baud rates

## Manual Testing Workflow

### Test Post Writing Flow

1. **Start the game**: `npm run dev`
2. **Connect** to dial-in
3. **Press 1** to go to Free Board
4. **Press W** to write post
5. **Enter subject**: Type any subject and press Enter
6. **Verify prompt**: Should see "Enter message body"
7. **Enter body**: Type multiple lines
8. **Save post**: Type `/S` on its own line
9. **Verify save**: Post should appear in board list
10. **Verify count**: Free Board count should increase
11. **Refresh page**: Post should still be there (localStorage)

### Test Door Game Ending

1. **Start door game**: Option 6 from main menu
2. **Play game**: Enter actions 1-4 until game ends
3. **See ending screen**: Shows narrative and score
4. **Press P**: Save score to Hall of Fame
5. **Verify Hall of Fame**: Shows top 5 scores
6. **Press X**: Return to main menu
7. **Start another game**: Play again
8. **See Hall of Fame loaded**: Previous score visible
9. **Refresh page**: Scores should persist

### Test Main Menu Counts

1. **Start game**: Go to main menu
2. **Write multiple posts**: Go to Free Board, write 3 posts
3. **Return to main menu**: Free Board count should show real total
4. **Check other boards**: Humor and Game Club should show actual counts
5. **Door Games**: Should show "[night shift]" not "[1 waiting]"
6. **Refresh page**: Counts should update correctly

### Test Mail Read State

1. **Start game**: Main menu shows "[1 unread]"
2. **Press 7**: View mail
3. **Return to main menu**: Should show "[0 unread]"
4. **Press 7 again**: Mail still shows but read state persists
5. **Refresh page**: Still "[0 unread]"

## localStorage Inspection

### Browser DevTools

1. Open DevTools (F12)
2. Go to Application → Local Storage
3. Find entry for page URL
4. Look for keys:
   - `ghostnet:posts` - User posts
   - `ghostnet:halloffame` - Top scores
   - `ghostnet:currentscore` - Current game score
   - `ghostnet:mail:read` - Mail read state

### Example Data

**Posts (ghostnet:posts):**
```json
[
  {
    "id": "user-1234567890-abc123",
    "author": "You",
    "timestamp": "2024-06-20T23:59:59Z",
    "subject": "Hello from GhostNet",
    "body": "This is my first post.\nSecond line of text.",
    "boardName": "Free",
    "haunting": false,
    "persisted": true
  }
]
```

**Hall of Fame (ghostnet:halloffame):**
```json
[
  {
    "playerName": "You",
    "score": 2500,
    "timestamp": "2024-06-20T23:55:00Z",
    "ending": "shutdown"
  }
]
```

**Mail Read State (ghostnet:mail:read):**
```
"true"
```

## Debugging Tips

### Check if localStorage is working

```javascript
// In browser console
localStorage.getItem('ghostnet:posts');
localStorage.getItem('ghostnet:halloffame');
localStorage.getItem('ghostnet:mail:read');
```

### Clear all GhostNet data

```javascript
// In browser console
localStorage.removeItem('ghostnet:posts');
localStorage.removeItem('ghostnet:halloffame');
localStorage.removeItem('ghostnet:currentscore');
localStorage.removeItem('ghostnet:mail:read');
localStorage.removeItem('ghostnet:haunting');
```

### Check current game state

```javascript
// Game state available in main.ts as this.doorGame.getCurrentGameState()
// Can see current HP, inventory, turn count, choices
```

## Expected Behavior

### Post Writing
- Subject: User can enter any text, trimmed of whitespace
- Body: Each line displayed as typed, up to 80 characters visible
- Save: `/S` on its own line saves post
- Cancel: `X`, `T`, or `/X` alone cancels without saving
- Error: Empty subject shows error and re-prompts

### Door Game Ending
- P: Saves to Hall of Fame, shows Hall of Fame screen
- H: Shows Hall of Fame (can press H repeatedly)
- X: Returns to main menu
- 1-4: Ignored (game is over)
- Hall of Fame persists across page refreshes

### Main Menu
- Posts show real counts (seed + user posts)
- Mail shows current unread count (0 or 1)
- Door Games shows "[night shift]"
- Counts update when new posts added

### Mail
- Initially shows "[1 unread]"
- After reading, shows "[0 unread]"
- State persists across sessions
- Shows same message on each read

## Common Issues

### Posts not saving
- Check: localStorage isn't disabled
- Check: Post subject isn't empty
- Check: Using `/S` not Enter to save
- Check: Browser console for errors

### Hall of Fame not showing
- Check: Pressed P on ending screen (not X)
- Check: Browser console for localStorage errors
- Check: Game is actually over (HP ≤ 0 or max turns)

### Mail count not updating
- Check: Viewed mail via option 7
- Check: localStorage not disabled
- Check: Refreshed page after viewing

### Post count wrong
- Check: Posts are on correct board
- Check: Page refreshed after adding post
- Check: Check localStorage contains correct board name

## Performance Notes

- localStorage limit: typically 5-10MB
- Hall of Fame: 10 entries × ~100 bytes = ~1KB
- Posts: varies by content, typical ~500 bytes each
- No performance impact expected unless 1000s of posts

## Extending the Tests

### Add Property-Based Test Example

```typescript
import { fc } from 'fast-check';

it('should handle any post subject', () => {
  fc.assert(
    fc.property(fc.string(), (subject) => {
      const post = createUserPost(subject, 'body', 'Free');
      expect(post.subject.trim().length >= 0).toBe(true);
      return true;
    })
  );
});
```

### Add Scenario Test

```typescript
it('should complete full post writing flow', () => {
  // Create post
  const post = createUserPost('Test', 'Body', 'Free');
  expect(post.author).toBe('You');

  // Add to board
  const board = new Board_Manager();
  const result = board.addPost(post);
  expect(result.success).toBe(true);

  // Verify in new session
  const board2 = new Board_Manager();
  const retrieved = board2.getPost(post.id);
  expect(retrieved).toBeDefined();
});
```

## Success Criteria

All 4 fixes are working correctly when:

1. ✅ Posts written via W flow, using /S to save
2. ✅ Posts authored by "You" in localStorage
3. ✅ Main menu shows real post counts
4. ✅ Door game ending screen shows and saves scores
5. ✅ Hall of Fame persists and loads on game start
6. ✅ Mail read state tracked and displayed
7. ✅ All 58 tests pass
8. ✅ No TypeScript compilation errors
9. ✅ No console errors or warnings
10. ✅ localStorage contains correct data
