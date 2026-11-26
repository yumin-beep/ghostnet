# Design Document: Boards-Chat-Door Feature

## Overview

The Boards-Chat-Door feature provides the core content and interactive systems of GhostNet. It consists of three major subsystems:

1. **Boards Module** (`src/boards/`): Multi-board post management with read/write capabilities, seed post initialization, and the haunting-post growth mechanism
2. **Chat Module** (`src/chat/`): Ghost sysop conversation engine using ELIZA-style pattern matching, ephemeral message history, and ghost user presence simulation
3. **Door Module** (`src/door/`): Turn-based RPG state machine with 10-turn gameplay, 3+ endings, combat system, and persistent high-score Hall of Fame

All modules integrate with the **Terminal-Shell feature** (Command_Router for dispatch, Terminal_Grid for 80×25 rendering) and use **browser localStorage** for persistence across sessions.

## Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Command Router                           │
│  (Terminal-Shell)  Routes: go boards, go chat, go door      │
└──────────┬──────────────┬─────────────────┬────────────────┘
           │              │                 │
       ┌───▼────────┐  ┌──▼────────┐   ┌────▼────────┐
       │  Boards    │  │   Chat    │   │   Door      │
       │  Manager   │  │  Engine   │   │   Game      │
       │            │  │           │   │             │
       └────┬───────┘  └──┬────────┘   └────┬────────┘
            │             │                  │
       ┌────▼─────────────▼──────────────────▼─────┐
       │  Terminal Grid                             │
       │  (80×25 ANSI rendering)                    │
       │  Colors, bold, reverse, cursor positioning │
       └─────────────────────────────────────────────┘
            │
       ┌────▼─────────────────────────┐
       │  LocalStorage Persistence     │
       │  - Posts (boards)             │
       │  - Haunting_Post segments    │
       │  - Hall of Fame               │
       │  - Session Context            │
       └────────────────────────────────┘
```

### Data Flow

```
User Input (keyboard)
       │
       ▼
Command Router (terminal-shell)
       │
       ├─► "go boards" ──► Board_Manager.showBoardList()
       ├─► "go chat"   ──► Chat_Engine.openChatRoom()
       ├─► "go door"   ──► Door_Game.start()
       │
       ▼
Module Handler (parse input, update state)
       │
       ├─► Boards: validate post, store to localStorage, generate ghost reply
       ├─► Chat: match pattern, select template, generate response
       ├─► Door: apply action, update Game_State, check endings
       │
       ▼
Terminal Grid Renderer
       │
       ├─► Build 80×25 character frame with ANSI SGR codes
       ├─► Apply colors, bold, reverse
       ├─► Throttle output by selected baud rate
       │
       ▼
User Display
```

### Module Responsibilities

```
src/
├── boards/
│   ├── board-manager.ts      # Board list, board selection, post list display
│   ├── post-storage.ts       # localStorage serialization/deserialization
│   ├── post-renderer.ts      # Render posts to Terminal_Grid (pagination)
│   ├── haunting-post.ts      # Haunting_Post growth logic
│   ├── ghost-reply.ts        # Pattern templates, reply generation
│   └── board-models.ts       # Post, Board, User_Post types
│
├── chat/
│   ├── chat-engine.ts        # Main chat room coordinator
│   ├── eliza-rules.ts        # Pattern matching rules library
│   ├── sysop-generator.ts    # Template selection, reply generation
│   ├── ghost-presence.ts     # Ghost user join/leave simulation
│   ├── message-history.ts    # Ephemeral message log (20 messages max)
│   └── chat-models.ts        # Chat_Message, Ghost_User types
│
├── door/
│   ├── door-game.ts          # Turn-based game loop
│   ├── game-state.ts         # Game_State model and validators
│   ├── action-handler.ts     # Patrol, fix, talk, fight actions
│   ├── combat-system.ts      # Combat logic, damage resolution
│   ├── ending-resolver.ts    # Determine which ending has triggered
│   ├── score-calculator.ts   # Score formula and Hall_of_Fame updates
│   └── door-models.ts        # Game_State, Ending, Item types
│
├── storage/
│   ├── local-storage-manager.ts  # Unified localStorage API
│   ├── post-serializer.ts        # Post ↔ JSON
│   ├── game-state-serializer.ts  # Game_State ↔ JSON
│   └── hall-of-fame-manager.ts   # Score ranking, persistence
│
└── session/
    └── session-context.ts     # Track visited_boards, game_played, etc.
```

### Integration with Terminal-Shell

The boards-chat-door feature integrates with terminal-shell at three key points:

1. **Command Router Integration**:
   - Commands: `go boards`, `go chat`, `go door`, `go hall`
   - Navigation: `p` (previous screen), `bye` (logoff)
   - Each module exposes a handler function: `handleBoardsCommand()`, `handleChatCommand()`, etc.

2. **Terminal Grid Integration**:
   - All output uses Terminal_Grid's 80×25 character grid
   - ANSI SGR codes (colors, bold, reverse, cursor) are generated by each module
   - Terminal_Grid parser renders them and applies baud-rate throttling

3. **Persistence Integration**:
   - localStorage is a browser API; terminal-shell does not manage it
   - Each module handles its own serialization and storage keys

---

## Components and Interfaces

### Boards Module

#### Board_Manager

```typescript
class Board_Manager {
  boards: Board[]
  currentBoard: Board | null
  
  // Display available boards and handle selection
  showBoardList(): Screen_Output
  selectBoard(boardId: 1 | 2 | 3): void
  
  // Retrieve and render posts for current board
  showPostList(): Screen_Output
  selectPost(postIndex: number): Screen_Output  // Returns Read_Screen
  
  // Write a new post
  initiateWriteScreen(): Screen_Output
  submitPost(subject: string, body: string): Result<Post, ValidationError>
  
  // Load boards and seed posts from memory
  initialize(): void
  
  // Retrieve haunting post and trigger growth
  getHauntingPost(): Post
}

type Screen_Output = {
  renderableText: string    // ANSI SGR formatted, 80×25 max
  currentPage: number
  totalPages: number
}
```

#### Post Model

```typescript
interface Post {
  id: string                    // Unique ID
  author: string               // "You", "Ghost", or seed author name
  timestamp: Date              // ISO 8601
  subject: string              // Post title
  body: string                 // Full post text
  boardName: "Free" | "Humor" | "Game Club"
  haunting: boolean            // true only for the special haunting post
  segments_revealed?: number   // For haunting post: how many growth segments have been appended
}

interface User_Post extends Post {
  author: "You"
}

interface Ghost_Post extends Post {
  author: string               // From predefined list: "night_keeper", "echo_sys", "phantom"
  ghost_reply_to?: string      // ID of User_Post this replies to
}
```

#### Haunting_Post Growth Logic

```typescript
class Haunting_Post_Manager {
  // All haunting segments (up to ~8-10) bundled at initialization
  private static segments: string[] = [
    "i never logged off that night...",
    "the system kept asking me to stay...",
    // ... more segments
  ]
  
  // On first read per session, check if next segment should append
  checkAndAppendSegment(post: Post): Post {
    const storedSegmentCount = getSegmentCountFromStorage()
    const maxSegments = Haunting_Post_Manager.segments.length
    
    if (storedSegmentCount < maxSegments) {
      const nextSegment = Haunting_Post_Manager.segments[storedSegmentCount]
      post.body += "\n\n" + nextSegment
      setSegmentCountInStorage(storedSegmentCount + 1)
      return post
    }
    return post  // No new segment to append
  }
}
```

#### Ghost_Reply Generator

```typescript
class Ghost_Reply_Generator {
  private templates = {
    acknowledgment: [
      "Interesting thought. The network remembers things like that.",
      "I saw something similar happen once. It was strange.",
      "Tell me more about that. We have time.",
    ],
    prompt: [
      "File transfer incoming?",
      "What else is on your mind?",
      "The boards await.",
    ],
    farewell: [
      "Until next connection.",
      "The network keeps its promises.",
      "Safe travels through the digital void.",
    ],
  }
  
  // Schedule a ghost reply 2-5 seconds after a user post
  scheduleReplyToPost(userPost: Post): Promise<Post> {
    const delay = randomInt(2000, 5000)  // ms
    return new Promise(resolve => {
      setTimeout(() => {
        const reply = this.generateReply()
        resolve(reply)
      }, delay)
    })
  }
  
  generateReply(): Post {
    const ghostAuthor = randomChoice(["night_keeper", "echo_sys", "phantom"])
    const templates = randomChoice([
      this.templates.acknowledgment,
      this.templates.prompt,
    ])
    const body = randomChoice(templates)
    
    return {
      id: generateId(),
      author: ghostAuthor,
      timestamp: new Date(),
      subject: "Re: [user post subject]",
      body: body,
      boardName: "Free",  // For now, all ghost replies post to Free board
      haunting: false,
    }
  }
}
```

### Chat Module

#### Chat_Engine

```typescript
class Chat_Engine {
  messageHistory: Chat_Message[] = []  // Max 20 messages
  ghostUsers: Ghost_User[] = []
  sessionContext: Session_Context
  
  // Open chat room, initialize ghost presence
  openChatRoom(): Screen_Output
  
  // Add user message and generate sysop reply
  submitMessage(userText: string): void {
    this.messageHistory.push({
      author: "You",
      text: userText,
      timestamp: new Date(),
    })
    
    const reply = this.sysopGenerator.generateReply(userText, this.sessionContext)
    this.messageHistory.push({
      author: "sysop",
      text: reply,
      timestamp: new Date(),
    })
    
    if (this.messageHistory.length > 20) {
      this.messageHistory.shift()  // Keep only 20 most recent
    }
  }
  
  // Render up to 20 messages
  renderMessages(): Screen_Output
  
  // Simulate ghost user presence: users join/leave periodically
  simulateGhostPresence(): void  // Called on interval
}

interface Chat_Message {
  author: string        // "You" or ghost user name
  text: string          // Message body
  timestamp: Date       // ISO 8601
}

interface Ghost_User {
  name: string          // "night_keeper", "echo_sys", "phantom", etc.
  joinedAt: Date
}
```

#### ELIZA-Style Pattern Matching Rules

```typescript
class ELIZA_Rules {
  static rules: ELIZA_Rule[] = [
    {
      pattern: /\b(hello|hi|greetings)\b/i,
      templates: [
        "Welcome to GhostNet. The network welcomes all visitors.",
        "Hello. The connection is stable. We are here.",
      ],
    },
    {
      pattern: /\bboards?\b/i,
      templates: [
        "The boards contain the memory of the network. Free thoughts, Humor, Game Club. Each has its story.",
        "Many have posted to the boards. Their words remain.",
      ],
      contextCheck: (ctx) => true,  // Can always respond about boards
    },
    {
      pattern: /\bdoor\b/i,
      templates: [
        "The Last Night Shift awaits those brave enough to enter. Few return unchanged.",
        "Doors open to those who seek. What lies beyond?",
      ],
    },
    {
      pattern: /.*most general fallback.*$|^$/,  // No match
      templates: [
        "Tell me more about that.",
        "Interesting. Continue.",
        "Yes? The network listens.",
      ],
    },
  ]
  
  static matchAndReply(input: string): string {
    for (const rule of ELIZA_Rules.rules) {
      if (rule.pattern.test(input)) {
        if (rule.contextCheck && !rule.contextCheck()) {
          continue  // Context prevents this rule
        }
        return randomChoice(rule.templates)
      }
    }
    // Fallback if nothing matches
    return randomChoice(ELIZA_Rules.rules[ELIZA_Rules.rules.length - 1].templates)
  }
}

interface ELIZA_Rule {
  pattern: RegExp
  templates: string[]
  contextCheck?: (ctx: Session_Context) => boolean
}
```

#### Sysop_Generator

```typescript
class Sysop_Generator {
  generateReply(userInput: string, sessionContext: Session_Context): string {
    let reply = ELIZA_Rules.matchAndReply(userInput)
    
    // 1-in-3 chance to reference session context if applicable
    if (sessionContext.boards_visited.length > 0 && Math.random() < 1/3) {
      const visitedBoard = randomChoice(sessionContext.boards_visited)
      reply += ` I see you visited the ${visitedBoard} board...`
    }
    
    // Ensure reply is non-empty and English
    if (!reply || reply.trim().length === 0) {
      reply = "Tell me more about that."
    }
    
    // Enforce 160 character limit for display
    if (reply.length > 160) {
      reply = reply.substring(0, 157) + "..."
    }
    
    return reply
  }
}
```

### Door Module

#### Door_Game

```typescript
class Door_Game {
  gameState: Game_State | null = null
  
  // Initialize a new game
  startNewGame(): Screen_Output {
    this.gameState = {
      playerHP: 100,
      inventory: [],
      turnCount: 0,
      choices: [],
      ending_flag: null,
      session_started: new Date(),
    }
    return this.renderTitleScreen()
  }
  
  // Resume existing game (if any)
  resumeGame(): Screen_Output {
    if (this.gameState) {
      return this.renderTurnScreen()
    }
    return this.renderTitleScreen()
  }
  
  // Process a player action
  submitAction(actionCode: string): Screen_Output {
    if (!this.gameState) return this.renderTitleScreen()
    
    this.gameState.turnCount += 1
    this.gameState.choices.push(actionCode)
    
    // Apply the action
    const handler = Action_Handler.getHandler(actionCode)
    handler(this.gameState)
    
    // Validate state after action
    if (!Game_State_Validator.isValid(this.gameState)) {
      throw new Error("Invalid game state after action")
    }
    
    // Check for ending condition
    if (this.gameState.turnCount >= 10 || this.gameState.ending_flag) {
      return this.resolveEnding()
    }
    
    return this.renderTurnScreen()
  }
  
  private renderTitleScreen(): Screen_Output { /* ... */ }
  private renderTurnScreen(): Screen_Output { /* ... */ }
  private resolveEnding(): Screen_Output { /* ... */ }
}
```

#### Game_State Model

```typescript
interface Game_State {
  playerHP: number              // 0 to max_hp
  inventory: Item_ID[]          // Valid item IDs only
  turnCount: number             // 0 to 10
  choices: string[]             // Array of action codes chosen
  ending_flag: Ending_Code | null  // "defeat" | "shutdown" | "stay" | "let_them_go" | null
  session_started: Date         // ISO 8601
}

type Ending_Code = "defeat" | "shutdown" | "stay" | "let_them_go"
type Item_ID = "rope" | "circuit_board" | "memory_shard" | ...  // Finite set

class Game_State_Validator {
  static isValid(state: Game_State): boolean {
    return (
      Number.isInteger(state.playerHP) &&
      state.playerHP >= 0 &&
      state.playerHP <= 100 &&
      Array.isArray(state.inventory) &&
      state.inventory.every(id => VALID_ITEMS.includes(id)) &&
      Number.isInteger(state.turnCount) &&
      state.turnCount >= 0 &&
      state.turnCount <= 10 &&
      (state.ending_flag === null || VALID_ENDINGS.includes(state.ending_flag))
    )
  }
}

const VALID_ITEMS = ["rope", "circuit_board", "memory_shard", ...]
const VALID_ENDINGS = ["defeat", "shutdown", "stay", "let_them_go"]
```

#### Action_Handler

```typescript
class Action_Handler {
  static getHandler(actionCode: string): (state: Game_State) => void {
    switch (actionCode) {
      case "patrol":
        return this.patrol
      case "fix":
        return this.fix
      case "talk":
        return this.talk
      case "fight":
        return this.fight
      default:
        throw new Error(`Unknown action: ${actionCode}`)
    }
  }
  
  static patrol(state: Game_State): void {
    const board = randomChoice(["Free", "Humor", "Game Club"])
    const encounter = randomChoice([
      { text: "...", hp_change: -10 },
      { text: "...", hp_change: 0 },
      { text: "...", item_found: "circuit_board" },
    ])
    state.playerHP = Math.max(0, state.playerHP + encounter.hp_change)
    if (encounter.item_found) {
      state.inventory.push(encounter.item_found)
    }
  }
  
  static fix(state: Game_State): void {
    const success = Math.random() > 0.5
    if (success) {
      state.inventory.push("memory_shard")
    } else {
      state.playerHP = Math.max(0, state.playerHP - 15)
    }
  }
  
  static talk(state: Game_State): void {
    // Dialog choice: gain a clue that affects ending
    // No immediate HP/inventory change
  }
  
  static fight(state: Game_State): void {
    // Combat loop: exchange blows with an enemy
    // Enemy HP = random 20-50
    // Player weapon = equipped item or bare hands
    while (state.playerHP > 0 && enemyHP > 0) {
      const playerDamage = calculateDamage(state.inventory)
      enemyHP -= playerDamage
      if (enemyHP <= 0) break
      const enemyDamage = randomInt(5, 20)
      state.playerHP -= enemyDamage
    }
  }
}
```

#### Ending_Resolver

```typescript
class Ending_Resolver {
  static resolveEnding(state: Game_State): Ending_Code {
    if (state.playerHP <= 0) {
      return "defeat"
    }
    
    // Evaluate choices to determine ending
    const talkedToGhost = state.choices.includes("talk")
    const fixedNetwork = state.choices.includes("fix")
    const exploredBoards = state.choices.filter(c => c === "patrol").length >= 3
    
    if (fixedNetwork && talkedToGhost) {
      return "shutdown"
    } else if (exploredBoards && state.inventory.length > 2) {
      return "stay"
    } else {
      return "let_them_go"
    }
  }
}
```

#### Score_Calculator

```typescript
class Score_Calculator {
  static calculateScore(state: Game_State, ending: Ending_Code): number {
    const baseScore = Math.floor((state.turnCount / 10) * 100 + state.playerHP)
    const endingBonus = 50  // All endings give same bonus for now
    return baseScore + endingBonus
  }
  
  static qualifiesForHallOfFame(score: number, hallOfFame: Hall_of_Fame_Entry[]): boolean {
    if (hallOfFame.length < 10) {
      return true  // Always qualify if fewer than 10 entries
    }
    const minScore = hallOfFame[hallOfFame.length - 1].score
    return score > minScore
  }
  
  static addToHallOfFame(playerName: string, score: number, timestamp: Date): void {
    const entry: Hall_of_Fame_Entry = { playerName, score, timestamp }
    const hallOfFame = getHallOfFameFromStorage()
    hallOfFame.push(entry)
    hallOfFame.sort((a, b) => b.score - a.score)
    if (hallOfFame.length > 10) {
      hallOfFame.pop()  // Keep only top 10
    }
    saveHallOfFameToStorage(hallOfFame)
  }
}

interface Hall_of_Fame_Entry {
  playerName: string
  score: number
  timestamp: Date
  rank?: number  // Computed when displayed
}
```

### Storage Module

#### LocalStorage Manager

```typescript
class LocalStorage_Manager {
  // Posts storage
  static savePost(post: Post): void {
    const key = `board_${post.boardName}_post_${post.id}`
    localStorage.setItem(key, JSON.stringify(post))
  }
  
  static loadPostsByBoard(boardName: string): Post[] {
    const prefix = `board_${boardName}_post_`
    const posts = []
    for (const key in localStorage) {
      if (key.startsWith(prefix)) {
        try {
          const post = JSON.parse(localStorage.getItem(key)!)
          posts.push(post)
        } catch (e) {
          console.error(`Failed to deserialize post at ${key}`, e)
          // Skip corrupted post
        }
      }
    }
    return posts
  }
  
  // Haunting_Post segments count
  static getHauntingSegmentCount(): number {
    const count = localStorage.getItem("haunting_segments_count")
    return count ? parseInt(count, 10) : 0
  }
  
  static setHauntingSegmentCount(count: number): void {
    localStorage.setItem("haunting_segments_count", String(count))
  }
  
  // Hall of Fame
  static getHallOfFame(): Hall_of_Fame_Entry[] {
    const hof = localStorage.getItem("hall_of_fame")
    return hof ? JSON.parse(hof) : []
  }
  
  static saveHallOfFame(entries: Hall_of_Fame_Entry[]): void {
    localStorage.setItem("hall_of_fame", JSON.stringify(entries))
  }
}
```

### Session_Context

```typescript
interface Session_Context {
  boards_visited: string[]       // Board names visited this session
  game_played: boolean           // Did player enter door game this session?
  game_ending_reached: Ending_Code | null
  created_at: Date              // Session start time
}

class Session_Context_Manager {
  static getCurrentSession(): Session_Context {
    return {
      boards_visited: [],
      game_played: false,
      game_ending_reached: null,
      created_at: new Date(),
    }
  }
  
  static recordBoardVisit(ctx: Session_Context, boardName: string): void {
    if (!ctx.boards_visited.includes(boardName)) {
      ctx.boards_visited.push(boardName)
    }
  }
  
  static recordGamePlayed(ctx: Session_Context, ending: Ending_Code): void {
    ctx.game_played = true
    ctx.game_ending_reached = ending
  }
}
```

---

## Data Models

### Post Persistence Schema

```typescript
// Key pattern: board_<boardName>_post_<id>
// Example: board_Free_post_seed_001

{
  "id": "seed_001",
  "author": "Ghost",
  "timestamp": "2007-11-30T23:00:00Z",
  "subject": "the last shift",
  "body": "i never logged off that night...",
  "boardName": "Free",
  "haunting": true,
  "segments_revealed": 2
}
```

### Game_State Persistence Schema

```typescript
// Key pattern: game_state_<sessionId>
// Stored after each turn or at game end

{
  "playerHP": 85,
  "inventory": ["rope", "circuit_board"],
  "turnCount": 5,
  "choices": ["patrol", "fix", "talk", "patrol"],
  "ending_flag": null,
  "session_started": "2024-01-15T10:30:00Z"
}
```

### Hall_of_Fame Persistence Schema

```typescript
// Key: hall_of_fame
// Array of top 10 scores

[
  {
    "playerName": "echo_sys",
    "score": 345,
    "timestamp": "2024-01-15T10:35:00Z"
  },
  {
    "playerName": "phantom",
    "score": 320,
    "timestamp": "2024-01-15T09:45:00Z"
  },
  ...
]
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Post Content Width

*For any* post rendered on the Terminal_Grid (seed post, user post, ghost reply, or Haunting_Post segment), every line of the post's body text SHALL be ≤ 80 characters.

**Validates: Requirements 2.6, 5.8, 11.6**

### Property 2: Door Game State Validity After Any Action Sequence

*For any* sequence of 1 to 100+ valid player action choices in a door game session, the Game_State after all actions SHALL remain valid according to Game_State_Validator.isValid(): HP ≥ 0, inventory contains only valid item IDs, turnCount is 0 ≤ N ≤ 10, and ending_flag is null or a valid Ending_Code.

**Validates: Requirements 12.1, 12.2, 12.3**

### Property 3: Sysop Ghost Reply Generation

*For any* UTF-8 user input string (including edge cases like empty strings, special characters, Hangul characters), the Sysop_Ghost SHALL always generate a non-empty English-language reply that is ≤ 160 characters in length.

**Validates: Requirements 8.5, 8.7**

### Property 4: Valid Board Navigation

*For any* board selection choice (1, 2, or 3), the Board_List_Screen SHALL navigate to the corresponding board (Free, Humor, or Game Club) without error.

**Validates: Requirement 1.3**

### Property 5: Invalid Board Choice Error Handling

*For any* invalid board choice (not 1, 2, or 3), the Board_List_Screen SHALL display an error message in English using period-flavored BBS tone (e.g., "Unknown choice. Try 'h' for help.").

**Validates: Requirement 1.4**

### Property 6: Post Read_Screen Pagination

*For any* post with body text longer than 25 lines (exceeds Terminal_Grid height), the Read_Screen SHALL support pagination such that the user can navigate through all content and no content is permanently hidden.

**Validates: Requirement 2.3**

### Property 7: User Post Submission and Validation

*For any* non-empty subject and non-empty body text submitted via the Write_Screen, the System SHALL create a User_Post, store it in localStorage, and display a confirmation message. If either subject or body is empty or contains only whitespace, the System SHALL reject the submission and prompt again.

**Validates: Requirements 3.2, 3.4**

### Property 8: Ghost Reply Generation After User Post

*For any* valid User_Post submitted to a board, the System SHALL schedule a Ghost_Reply to be generated and stored in localStorage within 2–5 seconds, and the Ghost_Reply SHALL be rendered in the Post_List immediately after scheduling completes.

**Validates: Requirement 4.1, 4.2, 4.3**

### Property 9: Post Serialization Round-Trip

*For any* Post object (seed post, user post, or ghost reply) serialized to JSON and stored in localStorage, then deserialized on subsequent application load, the deserialized Post SHALL be equal to the original Post (same id, author, timestamp, subject, body, boardName, haunting flag).

**Validates: Requirements 6.1, 6.3, 6.4**

### Property 10: Chronological Post Ordering

*For any* board display containing both seed posts and user-persisted posts, the Post_List SHALL display all posts in chronological order (oldest first by timestamp), with no duplicates and no missing posts.

**Validates: Requirement 6.6**

### Property 11: No Hangul or Forbidden Characters in User Input

*For any* user input containing Hangul or non-ASCII characters in a post submission, the System SHALL either reject the submission or strip non-ASCII characters before storage, ensuring the final stored post contains only ASCII and CP437 characters.

**Validates: Requirements 16.5, 20.1**

### Property 12: Chat Message History Bounded at 20

*For any* sequence of messages added to the Chat_Room message history (beyond the first 20), the message history SHALL retain only the 20 most recent messages, with older messages automatically removed without data loss of the most recent messages.

**Validates: Requirement 9.1**

### Property 13: Session Context Resets on New Session

*For any* new session (after browser reload or explicit new session), the Session_Context SHALL be reset to empty boards_visited, game_played = false, and game_ending_reached = null, independent of previous sessions.

**Validates: Requirement 15.4**

### Property 14: Hall of Fame Top 10 Persistence and Sorting

*For any* sequence of game endings that produce scores, the Hall_of_Fame stored in localStorage SHALL maintain the top 10 all-time high scores sorted in descending order by score. When a new game ends with a qualifying score, it SHALL be inserted in the correct sorted position and the 11th-place entry (if present) SHALL be removed.

**Validates: Requirements 14.2, 14.4, 14.5**

### Property 15: Terminal Grid Content Bounds

*For any* screen rendered by boards, chat, door, or Hall_of_Fame modules, the total rendered content SHALL fit within the 80×25 Terminal_Grid without horizontal scrolling or content truncation due to width constraints (vertical pagination is allowed).

**Validates: Requirement 19.3**

---

## Error Handling

### Post Validation and Submission

When a user attempts to write and submit a post:
1. **Empty Subject or Body**: Display error message "Subject and body must not be empty." and return to Write_Screen prompt.
2. **Hangul or Non-ASCII in Body**: Strip non-ASCII characters or reject submission with message "Post text must be ASCII only."
3. **Serialization Failure**: Log error to console and do not persist the post; display "Failed to save post. Please try again."

### Post Deserialization Errors

When loading posts from localStorage:
1. **Corrupted JSON**: Log error including the key and move to next post (do not crash).
2. **Missing Required Fields**: Skip the post and log warning.
3. **Invalid Author or Board Name**: Skip the post and log warning.

### Door Game State Violations

When an action would create an invalid Game_State:
1. **HP < 0 After Action**: Clamp to 0 and set ending_flag = "defeat".
2. **Turn Count > 10**: Automatically trigger ending resolution.
3. **Unknown Inventory Item**: Reject the action and log error.

### Chat and Command Routing Errors

When a command is not recognized:
1. **Unknown `go` Command**: Return error "Unknown board or area. Try 'h' for help."
2. **Invalid Menu Choice**: Return error in BBS tone: "Invalid selection. Enter a valid choice."

---

## Testing Strategy

The boards-chat-door feature uses a **dual testing approach** combining property-based testing (PBT) and unit tests:

### Property-Based Tests (fast-check)

Each property-based test SHALL run a minimum of 100 iterations to explore the input space comprehensively.

1. **Post Content Width (Property 1)**
   - Generator: Arbitrary post objects with random body text
   - Property: Every line ≤ 80 characters
   - Validates: Requirements 2.6, 5.8, 11.6
   - Tag: **Feature: boards-chat-door, Property 1: Post Content Width**

2. **Door Game State Validity (Property 2)**
   - Generator: Arbitrary action sequences (1–100+ valid choices)
   - Property: Game_State remains valid after each action
   - Validates: Requirements 12.1, 12.2, 12.3
   - Tag: **Feature: boards-chat-door, Property 2: Door Game State Validity**

3. **Sysop Ghost Reply Generation (Property 3)**
   - Generator: Arbitrary UTF-8 strings (100+ examples including edge cases)
   - Property: Reply is non-empty, English, ≤ 160 characters
   - Validates: Requirements 8.5, 8.7
   - Tag: **Feature: boards-chat-door, Property 3: Sysop Ghost Reply Generation**

4. **Valid Board Navigation (Property 4)**
   - Generator: Board choice 1, 2, or 3
   - Property: Navigation succeeds to correct board
   - Validates: Requirement 1.3
   - Tag: **Feature: boards-chat-door, Property 4: Valid Board Navigation**

5. **Invalid Board Choice Error (Property 5)**
   - Generator: Invalid choices (not 1–3, negative, > 3)
   - Property: Error message displayed in BBS tone
   - Validates: Requirement 1.4
   - Tag: **Feature: boards-chat-door, Property 5: Invalid Board Choice Error**

6. **Post Read_Screen Pagination (Property 6)**
   - Generator: Posts with body text > 25 lines
   - Property: All content accessible via pagination
   - Validates: Requirement 2.3
   - Tag: **Feature: boards-chat-door, Property 6: Post Read_Screen Pagination**

7. **User Post Submission Validation (Property 7)**
   - Generator: Valid and invalid subject/body combinations
   - Property: Valid posts stored, invalid posts rejected
   - Validates: Requirements 3.2, 3.4
   - Tag: **Feature: boards-chat-door, Property 7: User Post Submission**

8. **Ghost Reply Generation (Property 8)**
   - Generator: Arbitrary user posts
   - Property: Ghost reply scheduled and stored within timeout
   - Validates: Requirements 4.1, 4.2, 4.3
   - Tag: **Feature: boards-chat-door, Property 8: Ghost Reply Generation**

9. **Post Serialization Round-Trip (Property 9)**
   - Generator: Arbitrary posts (seed, user, ghost)
   - Property: Deserialize(Serialize(post)) == post
   - Validates: Requirements 6.1, 6.3, 6.4
   - Tag: **Feature: boards-chat-door, Property 9: Post Serialization**

10. **Chronological Post Ordering (Property 10)**
    - Generator: Random posts with varying timestamps
    - Property: Posts displayed oldest-first by timestamp
    - Validates: Requirement 6.6
    - Tag: **Feature: boards-chat-door, Property 10: Post Ordering**

11. **No Hangul in Stored Posts (Property 11)**
    - Generator: Input with Hangul and non-ASCII
    - Property: Stored post contains only ASCII/CP437
    - Validates: Requirements 16.5, 20.1
    - Tag: **Feature: boards-chat-door, Property 11: No Hangul**

12. **Chat Message History Bounded (Property 12)**
    - Generator: Sequences of 20+ messages
    - Property: History size ≤ 20, most recent retained
    - Validates: Requirement 9.1
    - Tag: **Feature: boards-chat-door, Property 12: Message History Bound**

13. **Session Context Reset (Property 13)**
    - Generator: Session sequences with varying context
    - Property: New session has empty context
    - Validates: Requirement 15.4
    - Tag: **Feature: boards-chat-door, Property 13: Session Context Reset**

14. **Hall of Fame Top 10 Persistence (Property 14)**
    - Generator: Sequences of game scores
    - Property: Hall of Fame maintains top 10, sorted descending
    - Validates: Requirements 14.2, 14.4, 14.5
    - Tag: **Feature: boards-chat-door, Property 14: Hall of Fame Persistence**

15. **Terminal Grid Content Bounds (Property 15)**
    - Generator: Various board, chat, door screen outputs
    - Property: All content fits in 80×25 without horizontal scroll
    - Validates: Requirement 19.3
    - Tag: **Feature: boards-chat-door, Property 15: Terminal Grid Bounds**

### Unit Tests (Example-Based)

Unit tests verify specific examples and integration points:

- **Board_Manager**: Select board, display Post_List, navigate to Read_Screen
- **Post_Storage**: Serialize/deserialize edge cases (special characters, long text, missing fields)
- **Ghost_Reply_Generator**: Template selection, timeout scheduling
- **Chat_Engine**: Message submission, pattern matching edge cases
- **Door_Game**: Action handlers (patrol, fix, talk, fight), ending determination
- **Ending_Resolver**: Each ending condition and score calculation
- **LocalStorage_Manager**: Key formation, corrupted data recovery
- **Terminal_Grid Integration**: ANSI rendering, pagination, screen transitions

### Integration Tests

Integration tests verify multi-component flows:

- **Boards**: User writes post → Ghost reply generated and displayed → Persist and reload
- **Chat**: User enters message → Sysop responds → Message history updated
- **Door Game**: Start game → 10 turns of actions → Ending triggered → Score added to Hall of Fame
- **Terminal_Grid + Command_Router**: `go boards` → Display → `go chat` → Display → `bye` → Return to shell

---

## Key Algorithms

### Haunting_Post Growth

```
On first read of Haunting_Post per session:
  1. Load segment_count from localStorage (key: "haunting_segments_count")
  2. If segment_count < total_segments_available:
       a. Get next segment from static array
       b. Append to post.body with "\n\n" prefix
       c. Increment segment_count in localStorage
  3. Return updated post
```

### ELIZA Pattern Matching

```
On user message in chat:
  1. Iterate through ELIZA_Rules in priority order
  2. For each rule:
       a. Test if rule.pattern matches user input
       b. If match and contextCheck passes (or no contextCheck):
           - Select random template from rule.templates
           - Return template as response
  3. If no rule matches:
       - Select random template from generic fallback rule
  4. Post-process response:
       - If session_context is applicable (1-in-3 chance), reference it
       - Clamp response to 160 characters max
       - Return response
```

### Combat Resolution

```
Initialize:
  player_hp = current player HP
  enemy_hp = random(20, 50)
  player_weapon = best item in inventory or bare hands

While player_hp > 0 AND enemy_hp > 0:
  1. Calculate player_damage = weapon_base_damage + random(-10, +10)
  2. enemy_hp -= player_damage
  3. If enemy_hp <= 0: break (player wins)
  4. Calculate enemy_damage = random(5, 20)
  5. player_hp -= enemy_damage
  6. If player_hp <= 0: break (player loses)

Update state:
  gameState.playerHP = max(0, player_hp)
  If player_hp <= 0:
    gameState.ending_flag = "defeat"
```

### Ending Determination

```
Evaluate game state:
  if playerHP <= 0:
    return "defeat"
  
  count_actions:
    talkedToGhost = count(choices where choice == "talk") > 0
    fixedNetwork = count(choices where choice == "fix") > 0
    exploredBoards = count(choices where choice == "patrol") >= 3
    hasItems = inventory.length > 2
  
  if fixedNetwork AND talkedToGhost:
    return "shutdown"
  else if exploredBoards AND hasItems:
    return "stay"
  else:
    return "let_them_go"
```

### Score Calculation

```
baseScore = floor((turnCount / 10) * 100 + playerHP)
endingBonus = 50
finalScore = baseScore + endingBonus

Example:
  turnCount = 10, playerHP = 75:
  baseScore = floor((10/10) * 100 + 75) = floor(100 + 75) = 175
  finalScore = 175 + 50 = 225
```

### Hall of Fame Insertion

```
When game ends with final score:
  1. Load current Hall_of_Fame from localStorage
  2. If length < 10:
       - Add entry directly, sort descending by score
  3. Else:
       - If score > hall_of_fame[9].score:
           a. Add entry
           b. Sort descending by score
           c. Remove entry at index 10 (keep only top 10)
  4. Save updated Hall_of_Fame to localStorage
```

---

## Integration Points

### Integration with Terminal-Shell

1. **Command_Router Dispatch**:
   - Route `go boards` → Board_Manager.showBoardList()
   - Route `go chat` → Chat_Engine.openChatRoom()
   - Route `go door` → Door_Game.startNewGame() or Door_Game.resumeGame()
   - Route `go hall` → Hall_of_Fame_Manager.displayHallOfFame()
   - Route `p` (from any screen) → Return to previous screen
   - Route `bye` (from any screen) → Return to shell

2. **Terminal_Grid Rendering**:
   - All modules generate ANSI SGR formatted strings (colors, bold, reverse, cursor codes)
   - Terminal_Grid parser (from terminal-shell) renders these codes to the HTML canvas
   - Baud-rate throttling is applied by terminal-shell renderer

3. **Input Handling**:
   - Terminal-shell captures keyboard input and passes character input to active module
   - Modules parse input (menu choice, text entry, etc.) and return Screen_Output
   - Terminal_Grid re-renders the new output

### Integration with localStorage

- All modules use LocalStorage_Manager as a facade for localStorage
- Keys follow strict naming conventions to avoid conflicts
- Serialization/deserialization handles errors gracefully (corrupted data skipped, not fatal)

### Integration with Session_Context

- Boards module records board visits via Session_Context_Manager
- Door module records game play and ending
- Chat module accesses Session_Context to personalize responses

---

## Constraints and Assumptions

1. **80×25 Terminal Grid**: All output must fit within this boundary; pagination is acceptable for height overflow, but no horizontal scrolling.
2. **localStorage Availability**: Assumes browser supports localStorage; no fallback to memory-only persistence.
3. **Deterministic Seed Posts**: Seed posts are bundled at build time and do not change.
4. **No Concurrent Sessions**: Only one game session at a time; opening a new game overwrites the previous game state.
5. **ASCII-Only UI**: All UI text in English ASCII; non-ASCII user input is stripped or rejected.
6. **ELIZA Pattern Matching**: Simple regex-based pattern matching, not machine learning; matching is deterministic given the same input.
7. **Fast-Check Property Testing**: Properties assume 100+ iterations; edge cases must be covered by generators.

---

## Design Decisions

### Why ELIZA and Not Machine Learning?

The ghost sysop uses ELIZA-style pattern matching (not AI/ML) to keep the codebase lightweight, deterministic, and testable. ELIZA patterns can be validated with property-based tests and do not require external APIs or training data.

### Why Ephemeral Chat History?

The chat room clears its message history on session end (per Requirement 9.4) to reinforce the "ghost network" aesthetic—each visit is a fresh encounter. This also simplifies memory management.

### Why Tiered Ending Logic?

Endings are determined by a combination of choices and state, allowing multiple paths to the same ending. This encourages replay and exploration without requiring a large branching narrative tree.

### Why localStorage Over IndexedDB?

localStorage is simpler and sufficient for the scope of data (a few posts, a game state, a Hall of Fame). IndexedDB would be over-engineered for this use case.

---

## Performance Considerations

1. **Post Rendering**: Posts are paginated to avoid rendering 1000+ characters to a 25-line grid; lazy load pages as the user navigates.
2. **localStorage Access**: Minimize repeated deserialization; cache loaded posts in memory during a session.
3. **Ghost Reply Scheduling**: Use setTimeout with a 2–5 second delay to avoid blocking the render thread.
4. **ELIZA Rule Matching**: Prioritize patterns; fail fast if no match is found and return fallback.

---

## Security Considerations

1. **Input Sanitization**: Strip or reject Hangul and non-ASCII characters in user posts to prevent encoding attacks.
2. **localStorage Isolation**: Each feature uses distinct key prefixes to avoid collisions; no cross-feature data leakage.
3. **No External APIs**: All content is generated locally; no data is transmitted to external servers.
4. **Game State Validation**: Validate Game_State after every action to prevent state corruption from invalid inputs.

