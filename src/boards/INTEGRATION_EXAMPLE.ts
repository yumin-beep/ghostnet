/**
 * Integration Example - How to use Board_Manager in GhostNet
 * This file shows example patterns for integrating the board system
 * with other modules (shell, terminal, chat, door)
 */

import { Board_Manager } from "./board-manager"
import { Post } from "./board-models"

// ============================================================================
// SHELL INTEGRATION EXAMPLE
// ============================================================================

/**
 * Example: Handling 'p' command (read posts)
 */
export function shellCommandP(manager: Board_Manager, boardName: string): void {
  // Select the board
  const selectResult = manager.selectBoard(boardName)
  if (!selectResult.success) {
    console.log(selectResult.message)
    return
  }

  // Get posts from the selected board
  const posts = manager.getPosts()

  // Display to terminal
  for (let i = 0; i < posts.length; i++) {
    const post = posts[i]
    console.log(`\n[${i + 1}] ${post.subject}`)
    console.log(`    by ${post.author} on ${post.timestamp.toDateString()}`)

    if (post.haunting) {
      console.log(`    [HAUNTING - ${post.segments_revealed} segment(s) revealed]`)
    }
  }
}

/**
 * Example: Handling 't' command (write post)
 */
export function shellCommandT(
  manager: Board_Manager,
  boardName: string,
  author: string,
  subject: string,
  body: string
): void {
  // Create a new post
  const newPost: Post = {
    id: `user-${Date.now()}`,
    author,
    timestamp: new Date(),
    subject,
    body,
    boardName: boardName as "Free" | "Humor" | "Game Club",
    haunting: false
  }

  // Add to the board
  const result = manager.addPost(newPost)
  if (result.success) {
    console.log("Post added successfully!")
  } else {
    console.log(`Error: ${result.message}`)
  }
}

/**
 * Example: Menu navigation (select board by number)
 */
export function shellMenuBoard(manager: Board_Manager, menuNumber: number): void {
  const boards = manager.listBoards()

  if (menuNumber < 1 || menuNumber > boards.length) {
    console.log("Invalid board selection")
    return
  }

  const boardName = boards[menuNumber - 1]
  const result = manager.selectBoard(boardName)

  if (result.success) {
    const stats = manager.getBoardStats(boardName)
    console.log(`\n${stats?.name} Board`)
    console.log(`${stats?.postCount} posts available`)
  }
}

// ============================================================================
// TERMINAL DISPLAY EXAMPLE
// ============================================================================

/**
 * Example: Format post for ANSI terminal (80x25)
 */
export function formatPostForTerminal(post: Post): string[] {
  const lines: string[] = []

  // Header line
  lines.push(`┌─ ${post.subject}`)

  // Author and date
  const dateStr = post.timestamp.toLocaleDateString()
  lines.push(`│ by ${post.author} · ${dateStr}`)

  if (post.haunting) {
    lines.push(`│ [HAUNTING - Segment ${post.segments_revealed || 0}]`)
  }

  lines.push(`├─────────────────────────────────────────────────────────────────────────────`)

  // Body (split at newlines, enforce 80 columns)
  const bodyLines = post.body.split("\n")
  for (const line of bodyLines) {
    // Wrap long lines
    if (line.length > 78) {
      let remaining = line
      while (remaining.length > 78) {
        lines.push(`│ ${remaining.substring(0, 78)}`)
        remaining = remaining.substring(78)
      }
      if (remaining) {
        lines.push(`│ ${remaining}`)
      }
    } else {
      lines.push(`│ ${line}`)
    }
  }

  lines.push(`└─────────────────────────────────────────────────────────────────────────────`)

  return lines
}

/**
 * Example: Render posts with throttling (simulate modem speed)
 */
export async function renderPostsWithThrottle(
  posts: Post[],
  baudRate: number = 14400
): Promise<void> {
  // Calculate delay per character (8 bits + stop bit = 9 bits)
  const msPerBit = 1000 / baudRate
  const msPerChar = msPerBit * 9

  for (const post of posts) {
    const lines = formatPostForTerminal(post)
    for (const line of lines) {
      for (const char of line) {
        process.stdout.write(char)
        await new Promise(resolve => setTimeout(resolve, msPerChar))
      }
      console.log() // newline
      await new Promise(resolve => setTimeout(resolve, msPerChar * 20)) // end-of-line pause
    }
  }
}

// ============================================================================
// CHAT SYSTEM EXAMPLE
// ============================================================================

/**
 * Example: Sysop references a post from a board
 */
export function chatSysopReference(
  manager: Board_Manager,
  postId: string
): string | null {
  const post = manager.getPost(postId)
  if (!post) return null

  // The sysop (ghost) can reference the post
  return `I remember when ${post.author} posted that... "${post.subject}". Good times.`
}

/**
 * Example: Sysop context-aware response
 */
export function chatSysopContextResponse(manager: Board_Manager, boardName: string): string {
  const stats = manager.getBoardStats(boardName)

  if (!stats) {
    return "That board does not exist."
  }

  const posts = manager.getPostsFromBoard(boardName)
  const years = new Set(posts.map(p => p.timestamp.getFullYear()))

  return `The ${stats.name} board has been going strong since ${Array.from(years).sort()[0]}. ` +
    `${stats.postCount} posts in all.`
}

// ============================================================================
// DOOR GAME EXAMPLE
// ============================================================================

/**
 * Example: Store game high score as a post
 */
export function doorStoreHighScore(
  manager: Board_Manager,
  playerName: string,
  score: number
): void {
  const scorePost: Post = {
    id: `score-${Date.now()}`,
    author: playerName,
    timestamp: new Date(),
    subject: `Hall of Fame: ${score} points`,
    body:
      `${playerName} completed The Last Night Shift.\n` +
      `Final score: ${score} points.\n` +
      `A new legend is born!`,
    boardName: "Game Club",
    haunting: false
  }

  const result = manager.addPost(scorePost)
  if (result.success) {
    console.log("Score posted to Game Club board!")
  }
}

/**
 * Example: Load game context from board posts
 */
export function doorLoadGameContext(manager: Board_Manager): string {
  const gameClubPosts = manager.getPostsFromBoard("Game Club")
  const latestScore = gameClubPosts
    .filter(p => !p.haunting)
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0]

  if (!latestScore) {
    return "No high scores yet. Be the first to beat The Last Night Shift!"
  }

  return `The latest challenger was ${latestScore.author}. Can you beat their score?`
}

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

export function exampleUsage(): void {
  // Initialize the board manager
  const manager = new Board_Manager()

  // Example 1: List boards
  console.log("Available boards:")
  for (const boardName of manager.listBoards()) {
    const stats = manager.getBoardStats(boardName)
    console.log(`  - ${stats?.name}: ${stats?.postCount} posts`)
  }

  // Example 2: Select and read posts from Free board
  console.log("\n=== Free Board ===")
  manager.selectBoard("Free")
  const freePosts = manager.getPosts()
  for (const post of freePosts) {
    console.log(`\n${post.subject}`)
    console.log(`by ${post.author}`)
    if (post.haunting) {
      console.log(`[HAUNTING - ${post.segments_revealed} segments revealed]`)
    }
  }

  // Example 3: Add a user post
  console.log("\n=== Adding User Post ===")
  const userPost: Post = {
    id: `user-${Date.now()}`,
    author: "NewMember",
    timestamp: new Date(),
    subject: "Great network you have here!",
    body: "I just discovered GhostNet. This place is amazing!\nKeeping BBS alive!",
    boardName: "Free",
    haunting: false
  }
  const addResult = manager.addPost(userPost)
  console.log(addResult.message)

  // Example 4: Check haunting post progress
  console.log("\n=== Haunting Post ===")
  const hauntingPost = manager.getPost("free-haunting-2007")
  if (hauntingPost && hauntingPost.haunting) {
    console.log(`Post: ${hauntingPost.subject}`)
    console.log(`Segments revealed: ${hauntingPost.segments_revealed}`)

    // Update haunting post (more segments revealed on next visit)
    manager.updateHauntingPost("free-haunting-2007", (hauntingPost.segments_revealed || 0) + 1)
    console.log("Next visit will reveal more...")
  }

  // Example 5: Get board statistics
  console.log("\n=== Board Statistics ===")
  for (const stats of manager.getAllBoardStats()) {
    console.log(`${stats.name}: ${stats.postCount} posts (created ${stats.created.getFullYear()})`)
  }
}

// Run example if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  exampleUsage()
}
