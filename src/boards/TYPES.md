# GhostNet Board System - Type Documentation

## Post

```typescript
interface Post {
  id: string
  author: string
  timestamp: Date
  subject: string
  body: string
  boardName: "Free" | "Humor" | "Game Club"
  haunting: boolean
  segments_revealed?: number
}
```

**Fields**:
- `id`: Unique identifier (required, used as key)
- `author`: Username of post creator
- `timestamp`: Creation time (Date object, persisted as ISO string)
- `subject`: Post title/subject line
- `body`: Post content (must fit within 80 columns per line)
- `boardName`: Which board this post belongs to
- `haunting`: If true, segments_revealed should be tracked
- `segments_revealed`: (Optional) Number of segments revealed for haunting posts

**Examples**:
```typescript
// Regular user post
{
  id: "user-001",
  author: "JG-Lee",
  timestamp: new Date("1996-03-15T14:23:00"),
  subject: "New modem upgrade to 28.8k",
  body: "Finally ditched the old 14400...",
  boardName: "Free",
  haunting: false
}

// Haunting post
{
  id: "free-haunting-2007",
  author: "LastOperator",
  timestamp: new Date("2007-11-30T23:59:00"),
  subject: "The Last Log Entry",
  body: "The end has come...",
  boardName: "Free",
  haunting: true,
  segments_revealed: 1
}
```

## User_Post

```typescript
interface User_Post extends Post {
  persisted: true
}
```

Marks a Post as user-contributed and persisted to localStorage.

## Ghost_Post

```typescript
interface Ghost_Post extends Post {
  haunting: true
  segments_revealed: number
}
```

A Post that is marked as haunting. The `segments_revealed` is always present (not optional).

## Board

```typescript
interface Board {
  name: "Free" | "Humor" | "Game Club"
  description: string
  posts: Post[]
  created: Date
}
```

**Fields**:
- `name`: Board identifier
- `description`: Human-readable description
- `posts`: Array of Post objects (seed + user posts merged)
- `created`: When the board was established

## SerializedPost

```typescript
interface SerializedPost {
  id: string
  author: string
  timestamp: string  // ISO 8601 format
  subject: string
  body: string
  boardName: "Free" | "Humor" | "Game Club"
  haunting: boolean
  segments_revealed?: number
  persisted?: boolean
}
```

Internal format for localStorage. Identical to Post except:
- `timestamp` is a string (ISO 8601) not a Date object
- `persisted` flag indicates this came from storage

## BoardResult

```typescript
interface BoardResult {
  success: boolean
  message: string
  data?: unknown
}
```

Standard result type for operations:
- `success`: Whether the operation succeeded
- `message`: Human-readable message/error
- `data`: Optional result data (Post, Board, etc.)

**Examples**:
```typescript
// Success
{
  success: true,
  message: "Post added successfully",
  data: { ...postObject }
}

// Failure
{
  success: false,
  message: "Board not found: InvalidBoard"
}
```

## Type Constraints

### boardName (Literal Type)
```typescript
type BoardName = "Free" | "Humor" | "Game Club"
```

Only these three values are valid:
- `"Free"` — General discussion
- `"Humor"` — Jokes and humor
- `"Game Club"` — Gaming discussion

### timestamp (Date Object)
- Must be a valid Date object
- In serialized form, stored as ISO 8601 string
- Deserialization converts back to Date

### body (80-Column Width)
- Each line must be ≤ 80 characters
- Enforced at validation time via `validatePostForStorage()`
- Lines are separated by `\n`

### id (String)
- Must be non-empty
- Treated as unique key within a board
- Format convention: `"[boardname]-[type]-[number]"` for seed posts
- User posts often use timestamp: `"user-${Date.now()}"`

### segments_revealed (Optional Number)
- Only present/meaningful when `haunting: true`
- Must be a non-negative integer
- Increments by 1 each visit (up to implementation limit)
- Persisted separately to localStorage key `ghostnet:haunting`

## Type Aliases

None explicitly defined, but conceptually:
- `BoardName = "Free" | "Humor" | "Game Club"`
- `PostId = string`
- `AuthorName = string`

## Type Validation

### validatePostForStorage()
```typescript
function validatePostForStorage(post: Post): { valid: boolean; error?: string }
```

Checks:
- `id` is non-empty string
- `author` is non-empty string
- `timestamp` is valid Date
- `subject` is non-empty string
- `body` is non-empty string
- `boardName` is in ["Free", "Humor", "Game Club"]
- `haunting` is boolean

Returns error message if validation fails.

## Generic Patterns

### Record Type (Haunting State)
```typescript
type HauntingState = Record<string, number>
// Example: { "free-haunting-2007": 2, "humor-haunting-xyz": 1 }
```

Maps post IDs to segment counts.

### Union Types
```typescript
// Results can be null or the target type
getBoard(name: string): Board | null
getPost(id: string): Post | null

// Operations return BoardResult
addPost(post: Post): BoardResult
updateHauntingPost(id: string, segments: number): BoardResult
```

## Strict Mode Compliance

All types are defined to pass TypeScript strict mode:
- No `any` types
- All properties explicitly typed
- Optional properties marked with `?`
- Union types explicitly defined
- No implicit returns

## Examples

### Creating a Post
```typescript
const post: Post = {
  id: `user-${Date.now()}`,
  author: "NewUser",
  timestamp: new Date(),
  subject: "My First Post",
  body: "Hello GhostNet!",
  boardName: "Free",
  haunting: false
}
```

### Serializing for Storage
```typescript
const serialized: SerializedPost = {
  ...post,
  timestamp: post.timestamp.toISOString(),
  persisted: true
}
```

### Deserializing from Storage
```typescript
const post: Post = {
  ...serialized,
  timestamp: new Date(serialized.timestamp)
}
```

### Type Guards
```typescript
function isHauntingPost(post: Post): post is Ghost_Post {
  return post.haunting && post.segments_revealed !== undefined
}

if (isHauntingPost(post)) {
  console.log(`Segments revealed: ${post.segments_revealed}`)
}
```

## Relationships

```
Post
├── User_Post (adds persisted: true)
├── Ghost_Post (requires haunting: true, segments_revealed: number)
└── SerializedPost (timestamp as string)

Board
└── posts: Post[]

BoardResult
└── data?: unknown (often Post | Board)

HauntingState
└── Record<postId: string, segments: number>
```
