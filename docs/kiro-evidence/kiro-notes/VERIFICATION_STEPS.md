# Verification Steps for GhostNet Fixes

## Automated Verification

### 1. Run All Tests
```bash
npm test
```

Expected output: **58 tests pass**

```
✓ src/boards/post-creation.test.ts (10)
✓ src/boards/board-write-flow.test.ts (9)
✓ src/door/hall-of-fame-storage.test.ts (11)
✓ src/door/door-ending-flow.test.ts (13)
✓ src/chat/mail-storage.test.ts (7)
✓ src/content/main-menu.test.ts (8)

Test Files  6 passed (6)
Tests       58 passed (58)
```

### 2. Build Check
```bash
npm run build
```

Expected: No TypeScript errors, build succeeds to `dist/` folder.

---

## Manual Verification (In-App Testing)

### Setup
1. Open browser DevTools (F12)
2. Go to Application → Local Storage
3. Clear all entries starting with `ghostnet:` to start fresh
4. Launch app: `npm run dev`

---

## Test 1: Board Post Writing (Issue #1)

### A. Write a Post
1. Dial in (press Enter or wait for handshake)
2. See main menu
3. Press `1` to go to Free Board
4. See board list
5. Press `W` to write post
6. **Verify**: Subject input screen appears
7. Type: `Testing Post Writing`
8. Press Enter
9. **Verify**: Body input screen appears with "Subject: Testing Post Writing" shown
10. Type body lines:
    - `This is the first line`
    - `This is the second line`
    - `Press /S to save this`
11. Press Enter after each line
12. **Verify**: Each line is displayed as typed
13. Type: `/S` (alone on its own line)
14. Press Enter
15. **Verify**: 
    - Returns to board list
    - Post count incremented (e.g., from 10 to 11)
    - Your new post appears at the bottom of the list
    - Author shows as "You"

### B. Verify Storage
1. Open DevTools → Application → Local Storage
2. Look for `ghostnet:posts`
3. **Verify**: Contains entry with:
   - `author: "You"`
   - `subject: "Testing Post Writing"`
   - `body: "This is the first line\nThis is the second line\nPress /S to save this"`
   - `boardName: "Free"`
   - `haunting: false`

### C. Cancel a Post
1. Go back to board (press P)
2. Press W again
3. Enter subject: `Cancel Test`
4. Press Enter
5. Type body: `This post will be cancelled`
6. Type: `X` (alone)
7. Press Enter
8. **Verify**:
   - Returns to board list
   - "Cancel Test" post does NOT appear
   - Post count is same as before

### D. Persistence Test
1. Close browser or refresh page
2. Navigate back to Free Board
3. **Verify**: 
   - Your "Testing Post Writing" post is still there
   - Post count still includes your post
   - localStorage still shows the post

---

## Test 2: Door Game Ending & Hall of Fame (Issue #2)

### A. Play a Game
1. Main menu → Press `6` (Door Games)
2. Game starts, shows turn counter
3. Play a few turns (press 1-4 to take actions)
4. **Verify**: Each turn increments counter, game state updates
5. Continue until game ends (HP reaches 0 or turn limit hit)
6. **Verify**: Ending screen appears with:
   - Ending title (e.g., "DEFEAT", "SHUTDOWN")
   - Narrative text
   - "Press [P] to submit score, [X] to return to menu"

### B. Submit Score
1. On ending screen, press `P`
2. **Verify**:
   - Hall of Fame screen appears
   - Shows "Rank Name Score Ending"
   - Your score appears as:
     - Rank: 1
     - Name: You
     - Score: Some number > 0
     - Ending: The ending type (e.g., "shutdown")

### C. Hall of Fame Navigation
1. On Hall of Fame screen, press `H`
2. **Verify**: Hall of Fame still displayed (H shows same screen)
3. Press `X`
4. **Verify**: Returns to main menu

### D. Number Keys Ignored
1. Play another game, let it end again
2. On ending screen, press `1` (or 2, 3, 4)
3. **Verify**: 
   - Game does NOT resume
   - Ending screen is still displayed
   - Only P, H, X work

### E. Hall of Fame Persistence
1. Play and finish multiple games
2. Each time, press P to submit score
3. After 3-5 games, press H to view Hall of Fame
4. **Verify**:
   - Shows all your scores
   - Sorted by score highest first
   - Newest scores appear at top (by score value)

### F. Browser Refresh Test
1. After submitting a score, open DevTools → Application → Local Storage
2. Look for `ghostnet:halloffame`
3. **Verify**: Contains JSON array with your scores
4. Refresh the page
5. Play another game, let it end
6. Press H to view Hall of Fame
7. **Verify**: Previous scores from localStorage are still there

---

## Test 3: Main Menu Post Counts (Issue #3)

### A. Check Post Counts
1. Main menu is displayed
2. **Verify**: 
   - Free Board shows: `[N posts]` where N is actual seed posts count
   - Humor Board shows: `[M posts]` where M is actual seed posts count
   - Game Club shows: `[K posts]` where K is actual seed posts count
   - Door Games shows: `[night shift]` NOT `[1 waiting]`

### B. Add Posts and Check Counts Update
1. Write a post on Free Board
2. Return to main menu (press 2 to go to Humor, then press P to go back)
3. **Verify**: Free Board count incremented by 1
4. Write another post on Humor Board
5. Return to main menu
6. **Verify**: Humor Board count incremented by 1

### C. Mail Indicator
1. Main menu shows: `Mail` with `[1 unread]`
2. **Verify**: Mail indicator clearly visible
3. Press `7` for Mail
4. View mail content
5. Return to main menu
6. **Verify**: Mail indicator now shows `[0 unread]`

---

## Test 4: Mail Read State (Issue #4)

### A. Initial State
1. Close browser and clear localStorage
2. Launch app fresh
3. Main menu → Option 7: Mail
4. **Verify**: Shows "1 unread message from [SYSOP]"
5. Main menu shows: `[1 unread]`

### B. After Reading
1. View mail (option 7)
2. Mail automatically marked as read
3. Press P or X to go back to main menu
4. **Verify**: Mail now shows `[0 unread]`

### C. Persistence
1. Open DevTools → Application → Local Storage
2. Look for `ghostnet:mail:read` key
3. **Verify**: Value is `"true"`
4. Refresh page
5. Main menu → Check Mail indicator
6. **Verify**: Still shows `[0 unread]`

### D. Fresh Session Simulation
1. Open DevTools → Application → Local Storage
2. Delete the `ghostnet:mail:read` entry
3. Refresh page
4. Main menu → Check Mail indicator
5. **Verify**: Back to `[1 unread]`

---

## Regression Tests

### UI Still Works
- [ ] Connect screen appears
- [ ] Handshake sequence plays or can be skipped
- [ ] Main menu displays correctly
- [ ] All menu options work (1-8)
- [ ] Help screen shows
- [ ] Logoff works
- [ ] Chat still works
- [ ] Boards can be navigated
- [ ] Posts can be read

### Existing Features Preserved
- [ ] Haunting post still grows
- [ ] Seed posts still appear
- [ ] Game plays normally
- [ ] Terminal displays 80×25
- [ ] ANSI colors correct
- [ ] Throttling works
- [ ] Audio synth works (or mutable)

---

## Performance Check

### Startup
- [ ] App loads in < 2 seconds
- [ ] No console errors
- [ ] Terminal responsive immediately

### Gameplay
- [ ] Game turns respond immediately
- [ ] Menu navigation instant
- [ ] Post loading instant
- [ ] Hall of Fame loads quickly even with 10 entries

### localStorage
- [ ] Posts save instantly
- [ ] Hall of Fame saves instantly
- [ ] Mail state saves instantly
- [ ] No lag when saving/loading

---

## Browser Compatibility

Test on:
- [ ] Chrome/Edge (latest)
- [ ] Firefox (latest)
- [ ] Safari (if available)

**Expected**: All features work, localStorage persists, ANSI display renders correctly.

---

## Final Sign-Off

When all tests pass and all manual verification steps succeed:

- [ ] All 58 unit tests pass
- [ ] No TypeScript errors
- [ ] Build succeeds
- [ ] Write post flow works end-to-end
- [ ] Door game ending and scoring work
- [ ] Hall of Fame persists and displays
- [ ] Main menu shows real counts
- [ ] Mail read state persists
- [ ] No regressions in existing features
- [ ] No console errors
- [ ] Ready for deployment

---

## Deployment Checklist

Before deploying to production (GitHub Pages):

1. [ ] Run `npm test` - all pass
2. [ ] Run `npm run build` - succeeds
3. [ ] Verify `dist/` folder has correct files
4. [ ] Manual smoke test of key features
5. [ ] Test on target browsers
6. [ ] No breaking changes
7. [ ] All new features working
8. [ ] Ready for GitHub Pages deployment
