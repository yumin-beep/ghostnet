/**
 * Board Manager - manages boards, posts, and persistence
 * Core BBS system for GhostNet
 */

import { Board, Post, BoardResult } from "./board-models"
import { ALL_SEED_POSTS, FREE_BOARD_POSTS, HUMOR_BOARD_POSTS, GAME_CLUB_POSTS } from "./seed-posts"
import {
  loadUserPosts,
  saveUserPosts,
  loadHauntingState,
  saveHauntingState,
  validatePostForStorage
} from "./post-storage"

export class Board_Manager {
  private boards: Map<string, Board> = new Map()
  private currentBoard: Board | null = null
  private userPosts: Post[] = []

  constructor() {
    this.initializeBoards()
    this.loadPersistedPosts()
  }

  /**
   * Initialize boards with seed posts
   */
  private initializeBoards(): void {
    this.boards.set("Free", {
      name: "Free",
      description: "General discussion board",
      posts: [...FREE_BOARD_POSTS],
      created: new Date("1994-06-15")
    })

    this.boards.set("Humor", {
      name: "Humor",
      description: "Jokes and witty posts",
      posts: [...HUMOR_BOARD_POSTS],
      created: new Date("1995-01-10")
    })

    this.boards.set("Game Club", {
      name: "Game Club",
      description: "Gaming discussion and high scores",
      posts: [...GAME_CLUB_POSTS],
      created: new Date("1994-12-01")
    })
  }

  /**
   * Load persisted posts and merge with seed posts
   */
  private loadPersistedPosts(): void {
    this.userPosts = loadUserPosts()
    this.mergeUserPostsWithBoards()
    this.applyHauntingState()
  }

  /**
   * Merge user posts into board listings
   */
  private mergeUserPostsWithBoards(): void {
    for (const post of this.userPosts) {
      const board = this.boards.get(post.boardName)
      if (board) {
        // Check if this post already exists in the board
        const existing = board.posts.find(p => p.id === post.id)
        if (!existing) {
          board.posts.push(post)
        }
      }
    }
  }

  /**
   * Apply saved haunting state to posts
   */
  private applyHauntingState(): void {
    const hauntingState = loadHauntingState()
    for (const board of this.boards.values()) {
      for (const post of board.posts) {
        if (post.haunting && hauntingState[post.id]) {
          post.segments_revealed = hauntingState[post.id]
        }
      }
    }
  }

  /**
   * List all board names
   */
  listBoards(): string[] {
    return Array.from(this.boards.keys())
  }

  /**
   * Get board by name
   */
  getBoard(boardName: string): Board | null {
    return this.boards.get(boardName) || null
  }

  /**
   * Select a board by name
   */
  selectBoard(boardName: string): BoardResult {
    const board = this.boards.get(boardName)
    if (!board) {
      return {
        success: false,
        message: `Board not found: ${boardName}`
      }
    }

    this.currentBoard = board
    return {
      success: true,
      message: `Selected board: ${boardName}`,
      data: board
    }
  }

  /**
   * Get currently selected board
   */
  getCurrentBoard(): Board | null {
    return this.currentBoard
  }

  /**
   * Get posts from currently selected board
   */
  getPosts(): Post[] {
    return this.currentBoard?.posts || []
  }

  /**
   * Get posts from specific board
   */
  getPostsFromBoard(boardName: string): Post[] {
    const board = this.boards.get(boardName)
    return board?.posts || []
  }

  /**
   * Get post by ID from any board
   */
  getPost(postId: string): Post | null {
    for (const board of this.boards.values()) {
      const post = board.posts.find(p => p.id === postId)
      if (post) return post
    }
    return null
  }

  /**
   * Add a new user post to a board
   */
  addPost(post: Post): BoardResult {
    const validation = validatePostForStorage(post)
    if (!validation.valid) {
      return {
        success: false,
        message: `Invalid post: ${validation.error}`
      }
    }

    const board = this.boards.get(post.boardName)
    if (!board) {
      return {
        success: false,
        message: `Board not found: ${post.boardName}`
      }
    }

    // Check for duplicate ID
    if (board.posts.find(p => p.id === post.id)) {
      return {
        success: false,
        message: `Post with ID already exists: ${post.id}`
      }
    }

    board.posts.push(post)
    this.userPosts.push(post)
    this.saveUserPosts()

    return {
      success: true,
      message: "Post added successfully",
      data: post
    }
  }

  /**
   * Update haunting post segment count
   */
  updateHauntingPost(postId: string, segmentsRevealed: number): BoardResult {
    const post = this.getPost(postId)
    if (!post) {
      return {
        success: false,
        message: `Post not found: ${postId}`
      }
    }

    if (!post.haunting) {
      return {
        success: false,
        message: `Post is not a haunting post: ${postId}`
      }
    }

    post.segments_revealed = segmentsRevealed
    saveHauntingState(postId, segmentsRevealed)

    return {
      success: true,
      message: "Haunting post updated",
      data: post
    }
  }

  /**
   * Save user posts to localStorage
   */
  private saveUserPosts(): boolean {
    return saveUserPosts(this.userPosts)
  }

  /**
   * Get board statistics
   */
  getBoardStats(boardName: string): { name: string; postCount: number; created: Date } | null {
    const board = this.boards.get(boardName)
    if (!board) return null

    return {
      name: board.name,
      postCount: board.posts.length,
      created: board.created
    }
  }

  /**
   * Get all board statistics
   */
  getAllBoardStats(): Array<{ name: string; postCount: number; created: Date }> {
    return Array.from(this.boards.values()).map(board => ({
      name: board.name,
      postCount: board.posts.length,
      created: board.created
    }))
  }
}
