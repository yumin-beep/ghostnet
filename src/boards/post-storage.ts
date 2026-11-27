/**
 * Post storage - localStorage serialization and deserialization
 * Handles persistence of user posts and haunting post state
 */

import { Post, SerializedPost } from "./board-models"

const POSTS_STORAGE_KEY = "ghostnet:posts"
const HAUNTING_STATE_KEY = "ghostnet:haunting"

/**
 * Serialize a Post to JSON-compatible format
 */
export function serializePost(post: Post): SerializedPost {
  return {
    id: post.id,
    author: post.author,
    timestamp: post.timestamp.toISOString(),
    subject: post.subject,
    body: post.body,
    boardName: post.boardName,
    haunting: post.haunting,
    segments_revealed: post.segments_revealed,
    persisted: true
  }
}

/**
 * Deserialize a SerializedPost back to Post
 */
export function deserializePost(serialized: SerializedPost): Post {
  return {
    id: serialized.id,
    author: serialized.author,
    timestamp: new Date(serialized.timestamp),
    subject: serialized.subject,
    body: serialized.body,
    boardName: serialized.boardName,
    haunting: serialized.haunting,
    segments_revealed: serialized.segments_revealed
  }
}

/**
 * Save user posts to localStorage
 */
export function saveUserPosts(posts: Post[]): boolean {
  try {
    const serialized = posts.map(serializePost)
    localStorage.setItem(POSTS_STORAGE_KEY, JSON.stringify(serialized))
    return true
  } catch (error) {
    console.error("Failed to save posts to localStorage:", error)
    return false
  }
}

/**
 * Load user posts from localStorage
 */
export function loadUserPosts(): Post[] {
  try {
    const stored = localStorage.getItem(POSTS_STORAGE_KEY)
    if (!stored) return []

    const serialized = JSON.parse(stored) as SerializedPost[]
    if (!Array.isArray(serialized)) {
      console.warn("Stored posts format invalid, clearing")
      localStorage.removeItem(POSTS_STORAGE_KEY)
      return []
    }

    return serialized.map(deserializePost)
  } catch (error) {
    console.error("Failed to load posts from localStorage:", error)
    return []
  }
}

/**
 * Save haunting post segment state
 */
export function saveHauntingState(postId: string, segments: number): boolean {
  try {
    const state: Record<string, number> = {}
    const existing = localStorage.getItem(HAUNTING_STATE_KEY)
    if (existing) {
      const parsed = JSON.parse(existing) as Record<string, number>
      Object.assign(state, parsed)
    }
    state[postId] = segments
    localStorage.setItem(HAUNTING_STATE_KEY, JSON.stringify(state))
    return true
  } catch (error) {
    console.error("Failed to save haunting state:", error)
    return false
  }
}

/**
 * Load haunting post segment state
 */
export function loadHauntingState(): Record<string, number> {
  try {
    const stored = localStorage.getItem(HAUNTING_STATE_KEY)
    if (!stored) return {}

    const state = JSON.parse(stored) as Record<string, number>
    if (typeof state !== "object" || state === null) {
      console.warn("Haunting state format invalid, clearing")
      localStorage.removeItem(HAUNTING_STATE_KEY)
      return {}
    }

    return state
  } catch (error) {
    console.error("Failed to load haunting state:", error)
    return {}
  }
}

/**
 * Clear all persisted posts
 */
export function clearPersistedPosts(): boolean {
  try {
    localStorage.removeItem(POSTS_STORAGE_KEY)
    return true
  } catch (error) {
    console.error("Failed to clear persisted posts:", error)
    return false
  }
}

/**
 * Clear all haunting state
 */
export function clearHauntingState(): boolean {
  try {
    localStorage.removeItem(HAUNTING_STATE_KEY)
    return true
  } catch (error) {
    console.error("Failed to clear haunting state:", error)
    return false
  }
}

/**
 * Validate post for storage compatibility
 */
export function validatePostForStorage(post: Post): { valid: boolean; error?: string } {
  if (!post.id || typeof post.id !== "string") {
    return { valid: false, error: "Post missing valid id" }
  }
  if (!post.author || typeof post.author !== "string") {
    return { valid: false, error: "Post missing valid author" }
  }
  if (!(post.timestamp instanceof Date) || isNaN(post.timestamp.getTime())) {
    return { valid: false, error: "Post has invalid timestamp" }
  }
  if (!post.subject || typeof post.subject !== "string") {
    return { valid: false, error: "Post missing valid subject" }
  }
  if (!post.body || typeof post.body !== "string") {
    return { valid: false, error: "Post missing valid body" }
  }
  const validBoards = ["Free", "Humor", "Game Club"]
  if (!validBoards.includes(post.boardName)) {
    return { valid: false, error: `Invalid boardName: ${post.boardName}` }
  }
  if (typeof post.haunting !== "boolean") {
    return { valid: false, error: "Post haunting flag must be boolean" }
  }

  return { valid: true }
}
