/**
 * Tests for Board Manager system
 * Property-based tests for post serialization, board operations
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest"
import * as fc from "fast-check"
import { Board_Manager } from "./board-manager"
import {
  serializePost,
  deserializePost,
  saveUserPosts,
  loadUserPosts,
  saveHauntingState,
  loadHauntingState,
  validatePostForStorage,
  clearPersistedPosts,
  clearHauntingState
} from "./post-storage"
import { Post } from "./board-models"

// Setup and teardown
beforeEach(() => {
  clearPersistedPosts()
  clearHauntingState()
})

afterEach(() => {
  clearPersistedPosts()
  clearHauntingState()
})

describe("Board Models", () => {
  it("should load board manager with seed posts", () => {
    const manager = new Board_Manager()
    const boards = manager.listBoards()

    expect(boards).toContain("Free")
    expect(boards).toContain("Humor")
    expect(boards).toContain("Game Club")
  })

  it("should have correct number of seed posts per board", () => {
    const manager = new Board_Manager()

    expect(manager.getPostsFromBoard("Free")).toHaveLength(8)
    expect(manager.getPostsFromBoard("Humor")).toHaveLength(9)
    expect(manager.getPostsFromBoard("Game Club")).toHaveLength(10)
  })

  it("should identify haunting post on Free board", () => {
    const manager = new Board_Manager()
    const freePosts = manager.getPostsFromBoard("Free")
    const hauntingPost = freePosts.find(p => p.haunting)

    expect(hauntingPost).toBeDefined()
    expect(hauntingPost?.author).toBe("LastOperator")
    expect(hauntingPost?.boardName).toBe("Free")
    expect(hauntingPost?.timestamp.getFullYear()).toBe(2007)
  })
})

describe("Post Serialization", () => {
  it("should serialize and deserialize post round-trip", () => {
    const original: Post = {
      id: "test-001",
      author: "TestUser",
      timestamp: new Date("2000-06-15T12:30:00"),
      subject: "Test Post",
      body: "This is a test post.",
      boardName: "Free",
      haunting: false
    }

    const serialized = serializePost(original)
    const deserialized = deserializePost(serialized)

    expect(deserialized.id).toBe(original.id)
    expect(deserialized.author).toBe(original.author)
    expect(deserialized.timestamp.getTime()).toBe(original.timestamp.getTime())
    expect(deserialized.subject).toBe(original.subject)
    expect(deserialized.body).toBe(original.body)
    expect(deserialized.boardName).toBe(original.boardName)
    expect(deserialized.haunting).toBe(original.haunting)
  })

  it("should preserve segments_revealed in serialization", () => {
    const post: Post = {
      id: "haunting-001",
      author: "Ghost",
      timestamp: new Date("2007-11-30T23:59:00"),
      subject: "Haunting",
      body: "Part 1",
      boardName: "Free",
      haunting: true,
      segments_revealed: 3
    }

    const serialized = serializePost(post)
    const deserialized = deserializePost(serialized)

    expect(deserialized.segments_revealed).toBe(3)
    expect(deserialized.haunting).toBe(true)
  })

  it("should handle property-based serialization for valid posts", () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.string({ unit: fc.constantFrom(...'0123456789abcdef'.split('')), minLength: 8, maxLength: 20 }),
          author: fc.string({ unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'.split('')), minLength: 2, maxLength: 20 }),
          subject: fc.string({ unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)), minLength: 5, maxLength: 50 }),
          body: fc.string({ unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)), minLength: 5, maxLength: 200 }),
          boardName: fc.constantFrom("Free" as const, "Humor" as const, "Game Club" as const),
          haunting: fc.boolean(),
          segments_revealed: fc.option(fc.integer({ min: 0, max: 10 }), { freq: 2 })
        }),
        arbitrary => {
          const post: Post = {
            ...arbitrary,
            timestamp: new Date()
          }

          const serialized = serializePost(post)
          const deserialized = deserializePost(serialized)

          expect(deserialized.id).toBe(post.id)
          expect(deserialized.author).toBe(post.author)
          expect(deserialized.subject).toBe(post.subject)
          expect(deserialized.body).toBe(post.body)
          expect(deserialized.boardName).toBe(post.boardName)
          expect(deserialized.haunting).toBe(post.haunting)
          expect(deserialized.segments_revealed).toBe(post.segments_revealed)
        }
      )
    )
  })
})

describe("Post Storage", () => {
  it("should validate correct posts", () => {
    const post: Post = {
      id: "valid-001",
      author: "ValidUser",
      timestamp: new Date(),
      subject: "Valid Post",
      body: "Valid content",
      boardName: "Free",
      haunting: false
    }

    const result = validatePostForStorage(post)
    expect(result.valid).toBe(true)
  })

  it("should reject posts with missing id", () => {
    const post: Post = {
      id: "",
      author: "User",
      timestamp: new Date(),
      subject: "Subject",
      body: "Body",
      boardName: "Free",
      haunting: false
    }

    const result = validatePostForStorage(post)
    expect(result.valid).toBe(false)
    expect(result.error).toContain("id")
  })

  it("should reject posts with invalid boardName", () => {
    const post: Post = {
      id: "test",
      author: "User",
      timestamp: new Date(),
      subject: "Subject",
      body: "Body",
      boardName: "Invalid" as any,
      haunting: false
    }

    const result = validatePostForStorage(post)
    expect(result.valid).toBe(false)
    expect(result.error).toContain("boardName")
  })

  it("should reject posts with invalid timestamp", () => {
    const post: Post = {
      id: "test",
      author: "User",
      timestamp: new Date("invalid") as any,
      subject: "Subject",
      body: "Body",
      boardName: "Free",
      haunting: false
    }

    const result = validatePostForStorage(post)
    expect(result.valid).toBe(false)
  })

  it("should save and load user posts", () => {
    const post: Post = {
      id: "user-post-001",
      author: "UserAuthor",
      timestamp: new Date("2005-03-15T10:30:00"),
      subject: "User Contribution",
      body: "This is a user-written post.",
      boardName: "Free",
      haunting: false
    }

    saveUserPosts([post])
    const loaded = loadUserPosts()

    expect(loaded).toHaveLength(1)
    expect(loaded[0].id).toBe(post.id)
    expect(loaded[0].author).toBe(post.author)
  })

  it("should handle empty post storage", () => {
    const loaded = loadUserPosts()
    expect(loaded).toEqual([])
  })

  it("should return empty array on corrupted localStorage data", () => {
    localStorage.setItem("ghostnet:posts", "corrupted{]data")
    const loaded = loadUserPosts()
    expect(Array.isArray(loaded)).toBe(true)
  })

  it("should save and load haunting state", () => {
    saveHauntingState("haunting-001", 5)
    const state = loadHauntingState()

    expect(state["haunting-001"]).toBe(5)
  })

  it("should update haunting state without overwriting", () => {
    saveHauntingState("haunting-001", 2)
    saveHauntingState("haunting-002", 3)

    const state = loadHauntingState()
    expect(state["haunting-001"]).toBe(2)
    expect(state["haunting-002"]).toBe(3)
  })
})

describe("Board Manager Operations", () => {
  it("should select a board", () => {
    const manager = new Board_Manager()
    const result = manager.selectBoard("Free")

    expect(result.success).toBe(true)
    expect(manager.getCurrentBoard()?.name).toBe("Free")
  })

  it("should return error on invalid board selection", () => {
    const manager = new Board_Manager()
    const result = manager.selectBoard("NonExistent")

    expect(result.success).toBe(false)
    expect(result.message).toContain("not found")
  })

  it("should get posts from selected board", () => {
    const manager = new Board_Manager()
    manager.selectBoard("Free")
    const posts = manager.getPosts()

    expect(posts.length).toBeGreaterThan(0)
    expect(posts.every(p => p.boardName === "Free")).toBe(true)
  })

  it("should get posts from specific board", () => {
    const manager = new Board_Manager()
    const posts = manager.getPostsFromBoard("Humor")

    expect(posts.every(p => p.boardName === "Humor")).toBe(true)
  })

  it("should find post by ID across all boards", () => {
    const manager = new Board_Manager()
    const post = manager.getPost("free-001")

    expect(post).toBeDefined()
    expect(post?.id).toBe("free-001")
  })

  it("should return null for non-existent post ID", () => {
    const manager = new Board_Manager()
    const post = manager.getPost("non-existent-id")

    expect(post).toBeNull()
  })

  it("should add new user post to board", () => {
    const manager = new Board_Manager()
    const newPost: Post = {
      id: "user-new-001",
      author: "NewUser",
      timestamp: new Date(),
      subject: "New Contribution",
      body: "A fresh post from a user.",
      boardName: "Free",
      haunting: false
    }

    const result = manager.addPost(newPost)
    expect(result.success).toBe(true)

    const retrieved = manager.getPost("user-new-001")
    expect(retrieved).toBeDefined()
    expect(retrieved?.author).toBe("NewUser")
  })

  it("should reject duplicate post IDs", () => {
    const manager = new Board_Manager()
    const post: Post = {
      id: "free-001",
      author: "Duplicate",
      timestamp: new Date(),
      subject: "Duplicate",
      body: "Duplicate",
      boardName: "Free",
      haunting: false
    }

    const result = manager.addPost(post)
    expect(result.success).toBe(false)
    expect(result.message).toContain("already exists")
  })

  it("should persist user posts across manager instances", () => {
    // First manager: add post
    let manager = new Board_Manager()
    const post: Post = {
      id: "persist-test-001",
      author: "Persistent",
      timestamp: new Date("2000-05-01T14:00:00"),
      subject: "Persistence Test",
      body: "Will I survive?",
      boardName: "Free",
      haunting: false
    }

    manager.addPost(post)

    // Second manager: should load persisted post
    manager = new Board_Manager()
    const retrieved = manager.getPost("persist-test-001")

    expect(retrieved).toBeDefined()
    expect(retrieved?.author).toBe("Persistent")
  })

  it("should update haunting post segments", () => {
    const manager = new Board_Manager()
    const result = manager.updateHauntingPost("free-haunting-2007", 4)

    expect(result.success).toBe(true)
    const updated = manager.getPost("free-haunting-2007")
    expect(updated?.segments_revealed).toBe(4)
  })

  it("should reject haunting update on non-haunting post", () => {
    const manager = new Board_Manager()
    const result = manager.updateHauntingPost("free-001", 2)

    expect(result.success).toBe(false)
  })

  it("should get board statistics", () => {
    const manager = new Board_Manager()
    const stats = manager.getBoardStats("Free")

    expect(stats).toBeDefined()
    expect(stats?.name).toBe("Free")
    expect(stats?.postCount).toBeGreaterThan(0)
    expect(stats?.created).toBeInstanceOf(Date)
  })

  it("should get all board statistics", () => {
    const manager = new Board_Manager()
    const allStats = manager.getAllBoardStats()

    expect(allStats).toHaveLength(3)
    expect(allStats.map(s => s.name)).toContain("Free")
    expect(allStats.map(s => s.name)).toContain("Humor")
    expect(allStats.map(s => s.name)).toContain("Game Club")
  })
})

describe("80-Column Validation", () => {
  it("should have all seed posts fit within 80 columns", () => {
    const manager = new Board_Manager()
    const boards = manager.listBoards()

    for (const boardName of boards) {
      const posts = manager.getPostsFromBoard(boardName)
      for (const post of posts) {
        const lines = post.body.split("\n")
        for (let i = 0; i < lines.length; i++) {
          const lineLength = lines[i].length
          expect(lineLength).toBeLessThanOrEqual(80)
        }
      }
    }
  })
})
