/**
 * Seed posts for GhostNet boards
 * 1994-2007 English posts with 1990s BBS tone
 * Loaded from JSON files in src/content/posts/
 */

import { Post } from "./board-models"
import freePosts from '../content/posts/free.json'
import humorPosts from '../content/posts/humor.json'
import gameClubPosts from '../content/posts/game-club.json'

/**
 * Free Board - general discussion
 */
export const FREE_BOARD_POSTS: Post[] = freePosts.map(p => ({
  ...p,
  timestamp: new Date(p.timestamp)
}))

/**
 * Humor Board - jokes and witty posts
 */
export const HUMOR_BOARD_POSTS: Post[] = humorPosts.map(p => ({
  ...p,
  timestamp: new Date(p.timestamp)
}))

/**
 * Game Club Board - gaming discussion and high scores
 */
export const GAME_CLUB_POSTS: Post[] = gameClubPosts.map(p => ({
  ...p,
  timestamp: new Date(p.timestamp)
}))

/**
 * All seed posts combined
 */
export const ALL_SEED_POSTS: Post[] = [
  ...FREE_BOARD_POSTS,
  ...HUMOR_BOARD_POSTS,
  ...GAME_CLUB_POSTS
]
