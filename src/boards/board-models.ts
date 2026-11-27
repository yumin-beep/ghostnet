/**
 * Board data models for GhostNet
 * Defines Post, Board, and related types for the BBS system
 */

/**
 * Represents a single post on a board
 */
export interface Post {
  id: string
  author: string
  timestamp: Date
  subject: string
  body: string
  boardName: "Free" | "Humor" | "Game Club"
  haunting: boolean
  segments_revealed?: number
}

/**
 * User-contributed posts (persisted to localStorage)
 */
export interface User_Post extends Post {
  persisted: true
}

/**
 * Posts that grow each visit (the haunting post from 2007)
 */
export interface Ghost_Post extends Post {
  haunting: true
  segments_revealed: number
}

/**
 * Represents a board (collection of posts)
 */
export interface Board {
  name: "Free" | "Humor" | "Game Club"
  description: string
  posts: Post[]
  created: Date
}

/**
 * Serializable post format for storage
 */
export interface SerializedPost {
  id: string
  author: string
  timestamp: string
  subject: string
  body: string
  boardName: "Free" | "Humor" | "Game Club"
  haunting: boolean
  segments_revealed?: number
  persisted?: boolean
}

/**
 * Result of a board operation
 */
export interface BoardResult {
  success: boolean
  message: string
  data?: unknown
}
