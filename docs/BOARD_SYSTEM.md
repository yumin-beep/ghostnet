# GhostNet Board System

## Overview

The board system is the core BBS infrastructure for GhostNet. It manages posts, boards, persistence, and the haunting mechanic where the last post grows each time it's visited.

## Architecture

### Files Created

```
src/boards/
├── board-models.ts        # TypeScript interfaces and types
├── board-manager.ts       # Board_Manager class (main API)
├── post-storage.ts        # localStorage serialization/deserialization
├── seed-posts.ts          # Seed data for 3 boards
└── board-manager.test.ts  # Comprehensive Vitest suite
```

## Data Model

### Post Interface
```typescript
interface Post {
  id: string                           // Unique identifier
  author: string                       // Post author username
  timestamp: Date                      // When the post was written
  subject: string                      // Post subject line
  body: string                         // Post content (fits 80 columns)
  boardName: "Free" | "Humor" | "Game Club"
  haunting: boolean                    // Whether this is a haunting post
  segments_revealed?: number           // For haunting posts: how many segments shown
}
```

### Related Types
- **User_Post**: Posts added by users (tracked for persistence)
- **Ghost_Post**: Posts with `haunting: true` that reveal more text each visit
- **Board**: Collection of posts with metadata
- **SerializedPost**: JSON-compatible format for storage

## Boards

Three boards available:

### 1. Free Board
- **Description**: General discussion board
- **Created**: 1994-06-15
- **Posts**: 4 seed posts
- **Haunting Post**: "The Last Log Entry" (2007-11-30)
  - Author: LastOperator
  - Reveals story of the last operator staying at the console when the network shut down
  - Grows by one segment each visit (up to implementation limit)

### 2. Humor Board
- **Description**: Jokes and witty posts
- **Created**: 1995-01-10
- **Posts**: 4 seed posts (modem jokes, BBS humor, gaming anecdotes)

### 3. Game Club Board
- **Description**: Gaming discussion and high scores
- **Created**: 1994-12-01
- **Posts**: 4 seed posts (arcade games, adventure games, hall of fame)

## Seed Posts

**Total**: 12 seed posts across 3 boards

### Content Standards
- **Language**: English only (no Hangul)
- **Tone**: 1990s BBS period-flavored
- **Dates**: 1994-2007 range
- **Width**: All posts fit within 80 columns per line
- **Topics**: 
  - Modem upgrades and baud rates
  - Network culture and community
  - Gaming and high scores
  - Period-authentic references

## Board_Manager API

### Constructor
```typescript
const manager = new Board_Manager()
```

Initializes boards with seed posts and loads persisted user posts.

### Methods

#### Board Selection & Listing
```typescript
listBoards(): string[]
getBoard(boardName: string): Board | null
selectBoard(boardName: string): BoardResult
getCurrentBoard(): Board | null
```

#### Post Retrieval
```typescript
getPosts(): Post[]                           // From current board
getPostsFromBoard(boardName: string): Post[]
getPost(postId: string): Post | null
```

#### Post Management
```typescript
addPost(post: Post): BoardResult
updateHauntingPost(postId: string, segments: number): BoardResult
```

#### Statistics
```typescript
getBoardStats(boardName: string): { name, postCount, created }
getAllBoardStats(): Array<{ name, postCount, created }>
```

## localStorage Persistence

### Post Storage
- **Key**: `ghostnet:posts`
- **Format**: JSON array of SerializedPost objects
- **Behavior**: 
  - Automatically loads on manager instantiation
  - Persists user-added posts across sessions
  - Merged with seed posts on load

### Haunting State
- **Key**: `ghostnet:haunting`
- **Format**: JSON object mapping postId → segments_revealed
- **Behavior**: Tracks progress on haunting posts

### Storage Functions
```typescript
serializePost(post: Post): SerializedPost
deserializePost(serialized: SerializedPost): Post

saveUserPosts(posts: Post[]): boolean
loadUserPosts(): Post[]

saveHauntingState(postId: string, segments: number): boolean
loadHauntingState(): Record<string, number>

validatePostForStorage(post: Post): { valid, error? }
```

## Test Suite

**File**: `src/boards/board-manager.test.ts`

### Test Coverage (20+ tests)

#### Board Models
- ✅ Board manager loads with seed posts
- ✅ Correct number of posts per board
- ✅ Haunting post identified correctly
- ✅ Haunting post on Free board (2007-11-30)

#### Post Serialization
- ✅ Serialize/deserialize round-trip
- ✅ Preserve segments_revealed flag
- ✅ Property-based serialization tests

#### Post Storage
- ✅ Validate correct posts
- ✅ Reject invalid posts (missing fields, bad boardName, etc.)
- ✅ Save and load user posts
- ✅ Empty storage handling
- ✅ Corrupted data recovery
- ✅ Haunting state persistence
- ✅ Multiple haunting posts

#### Board Manager Operations
- ✅ Select board
- ✅ Invalid board rejection
- ✅ Get posts from board
- ✅ Find post by ID
- ✅ Add new user post
- ✅ Reject duplicate IDs
- ✅ Persist posts across instances
- ✅ Update haunting segments
- ✅ Board statistics

#### 80-Column Validation
- ✅ All seed posts fit within 80 columns

### Running Tests
```bash
npm test                 # Run all tests
npm run test:watch      # Watch mode
npm run test:ui         # UI dashboard
```

## Integration Points

### With Terminal (src/terminal/)
- Display posts formatted for 80×25 ANSI terminal
- Use throttling to show posts at baud rate speed

### With Shell Router (src/shell/)
- Commands like `p` (read), `t` (write), menu numbers route to board system
- Feed board posts to terminal renderer

### With Chat System (src/chat/)
- Sysop ghost can reference or comment on posts
- Board history informs chat context

### With Door Game (src/door/)
- Game can store high scores as special posts
- Access to board data for story context

## Content Guidelines Compliance

✅ **English only**: No Hangul anywhere
✅ **80 columns**: All posts validated
✅ **1990s tone**: Period-authentic language and references
✅ **Fictional setting**: GhostNet, no real brands or numbers
✅ **Haunting mechanic**: Last post grows each visit
✅ **Warm & melancholy**: Respectful, slightly eerie tone

## Future Extensions

- Pagination for large boards
- Post search/filtering
- Private messages (door/mail system)
- Rating/voting system
- Post editing (versioning)
- File list integration with door system
