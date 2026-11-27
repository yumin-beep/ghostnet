# Boards Module

Core BBS board system for GhostNet.

## Quick Start

```typescript
import { Board_Manager } from "./board-manager"
import { Post } from "./board-models"

// Initialize
const manager = new Board_Manager()

// List boards
const boards = manager.listBoards() // ["Free", "Humor", "Game Club"]

// Select and read posts
manager.selectBoard("Free")
const posts = manager.getPosts()
posts.forEach(post => {
  console.log(`${post.author}: ${post.subject}`)
  console.log(post.body)
})

// Add a user post
const newPost: Post = {
  id: `user-${Date.now()}`,
  author: "NewUser",
  timestamp: new Date(),
  subject: "My First Post",
  body: "Hello GhostNet!",
  boardName: "Free",
  haunting: false
}

const result = manager.addPost(newPost)
if (result.success) {
  console.log("Post added!")
}

// Update haunting post progress
manager.updateHauntingPost("free-haunting-2007", 2)
```

## Files

| File | Purpose |
|------|---------|
| `board-models.ts` | TypeScript interfaces (Post, Board, User_Post, Ghost_Post) |
| `board-manager.ts` | Main Board_Manager class with full API |
| `post-storage.ts` | localStorage serialization and validation |
| `seed-posts.ts` | 12 seed posts across 3 boards (1994-2007) |
| `board-manager.test.ts` | 20+ test cases with Vitest + fast-check |

## Content Standards

✅ **80 columns**: All post text fits within terminal width
✅ **English only**: No Hangul characters
✅ **1990s authentic**: Period-flavored BBS tone
✅ **Fictional setting**: GhostNet, no real telecom brands
✅ **Haunting mechanic**: Last post on Free board grows each visit

## Seed Data

### Free Board (4 posts)
- Modem upgrade (1996)
- BBS culture fading (1999)
- System maintenance (2002)
- **The Last Log Entry** (2007) — Haunting post

### Humor Board (4 posts)
- Lightbulb jokes and BBS humor
- Modem love story
- Windows vs stability
- Early web criticism

### Game Club (4 posts)
- Arcade high scores (1994)
- Adventure game tips (1997)
- Gaming decade review (2001)
- Door game discovery (2005)

## API Reference

### Constructor
```typescript
new Board_Manager()
```

### Board Selection
```typescript
listBoards(): string[]
selectBoard(boardName: string): BoardResult
getCurrentBoard(): Board | null
getBoard(boardName: string): Board | null
```

### Post Retrieval
```typescript
getPosts(): Post[]
getPostsFromBoard(boardName: string): Post[]
getPost(postId: string): Post | null
```

### Post Operations
```typescript
addPost(post: Post): BoardResult
updateHauntingPost(postId: string, segments: number): BoardResult
```

### Statistics
```typescript
getBoardStats(boardName: string)
getAllBoardStats()
```

## Storage

Posts are automatically persisted to localStorage:
- **User posts**: `ghostnet:posts` (JSON array)
- **Haunting state**: `ghostnet:haunting` (segments revealed per post)

Persisted posts are loaded and merged with seed posts on manager instantiation.

## Testing

```bash
npm test                     # Run all tests
npm run test:watch          # Watch mode
npm run test:ui             # Open test UI
```

**Coverage**: 20+ tests including:
- Post serialization round-trips
- Storage persistence across sessions
- Haunting post segment tracking
- 80-column validation
- Property-based testing with fast-check

## Integration

### Used By
- **Terminal** (src/terminal/): Display posts at baud rate speed
- **Shell** (src/shell/): Route `p`, `t`, menu commands to board system
- **Chat** (src/chat/): Provide context for sysop responses
- **Door** (src/door/): Store high scores, access board history

### Integrating
```typescript
// In shell router
const manager = new Board_Manager()

// Route commands
case "p": // read posts
  manager.selectBoard(selectedBoard)
  renderPosts(manager.getPosts())
  break

case "t": // write post
  const userPost = capturePostInput()
  manager.addPost(userPost)
  break
```

## Content Examples

```
Subject: New modem upgrade to 28.8k
Author: JG-Lee
Date: 1996-03-15

Finally ditched the old 14400 and picked up a 28.8 modem today.
The connection feels lightning fast now. Anyone else make the
jump yet? The difference in file transfer speed is incredible.
Worth every won.
```

## Haunting Mechanic

The post "The Last Log Entry" on the Free board has special behavior:

- **Created**: 2007-11-30 23:59:00 (the night the network shut down)
- **Author**: LastOperator (the final system operator)
- **haunting flag**: true
- **Grows by 1 segment each visit** (implementation tracks via segments_revealed)
- **Story**: Reveals what the operator witnessed as the network went dark

Segments are persisted in localStorage so each visit shows more of the final message.
