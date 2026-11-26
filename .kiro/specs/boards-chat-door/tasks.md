# Implementation Plan: Boards-Chat-Door Feature

## Overview

This plan breaks the Boards-Chat-Door feature into 8 strategic tasks: 3 property-based testing (PBT) tasks to establish correctness properties, and 5 core implementation tasks that build the boards system, haunting post mechanic, ghost replies, chat engine, and door game. All tasks integrate with the Terminal-Shell feature (Command Router and Terminal Grid).

## Tasks

- [ ] 1. [REQUIRED] Property-Based Test: Post Content Width Validation
  - Establish baseline correctness property for all post content (Requirements 2, 5, 10)
  - Set up fast-check testing infrastructure in `src/boards/`
  - Generate random line sequences with varying widths using fast-check arbitraries
  - Verify that every line in seed posts and Haunting_Post segments is ≤ 80 characters
  - Run 100+ iterations to test width constraint across diverse line compositions
  - Property validates: Post rendering never causes horizontal overflow on 80-column Terminal_Grid
  - _Requirements: 2.6, 5.8, 19.3_

- [ ] 2. [REQUIRED] Property-Based Test: Door Game State Validity
  - Establish baseline correctness property for game state invariants (Requirements 11, 12)
  - Set up fast-check testing infrastructure in `src/door/`
  - Generate random sequences of 100+ valid player actions (patrol, fix, talk, fight)
  - For each action, verify that Game_State maintains invariants:
    - HP is integer ≥ 0 and ≤ player_max_hp
    - Inventory contains only valid item IDs from registry
    - Turn count is integer 0 ≤ turn ≤ 10
    - Ending_Flag is null or valid ending code
  - Run 100+ iterations to test state validity across all action paths
  - Property validates: No sequence of valid actions corrupts game state
  - _Requirements: 11.4, 12.1–12.3_

- [ ] 3. [REQUIRED] Property-Based Test: Sysop Ghost Reply Generation
  - Establish baseline correctness property for sysop responses (Requirement 8)
  - Set up fast-check testing infrastructure in `src/chat/`
  - Generate random UTF-8 input strings (100+ examples) using fast-check string generators
  - For each input, call sysop reply generator and verify:
    - Reply is non-empty
    - Reply is in English (ASCII + CP437, no Hangul)
    - Reply length ≤ 160 characters
  - Run 100+ iterations to test reply generation across diverse inputs
  - Property validates: Sysop always produces valid, bounded English responses
  - _Requirements: 8.4–8.5_

- [ ] 4. Implement Board System (Listing, Reading, Writing, Persistence)
  - Build complete board lifecycle: list, read, write posts, and persist to localStorage
  - _Requirements: 1, 2, 3, 6, 18, 19_

  - [ ] 4.1 Create Board and Post data models
    - Define TypeScript interfaces: `Board` (name, description), `Post` (id, author, subject, body, timestamp)
    - Define `User_Post` subtype and `Ghost_Reply` type
    - Create seed post JSON structure and loader
    - _Requirements: 1.1, 2.1, 3.1_

  - [ ] 4.2 Implement Post Storage and Serialization
    - Create `post-storage.ts` module for localStorage I/O
    - Implement serialize/deserialize functions for posts and boards
    - Add error handling for corrupted data (log and skip, do not crash)
    - _Requirements: 6.1–6.5, 6.7_

  - [ ] 4.3 Implement Board Manager and Board List Screen
    - Create `board-manager.ts` to load seed posts, merge with persisted user posts
    - Implement Board_List_Screen: display 3 boards (Free, Humor, Game Club) with numeric menu
    - Add navigation: select board (1–3), return to shell (`p`), error handling for invalid input
    - _Requirements: 1.1–1.5, 18.1, 19.1_

  - [ ] 4.4 Implement Post List and Read Screen
    - Create `post-renderer.ts` for rendering posts to Terminal_Grid
    - Implement Post_List display: post number, author, subject, timestamp
    - Implement Read_Screen with pagination (space/`n` for next page, `p` to return)
    - Render posts with ANSI SGR (colors, bold); validate 80-column width
    - _Requirements: 2.1–2.4, 19.1–19.3_

  - [ ] 4.5 Implement Write Screen and Post Submission
    - Create Write_Screen: prompt for subject and body
    - Validate non-empty subject and body; display error and re-prompt if empty
    - On valid post: create User_Post with "You" author, current timestamp, store to localStorage
    - Add post to in-memory Post_List and display confirmation
    - Trigger Ghost_Reply generation (defer to Task 6)
    - _Requirements: 3.1–3.5, 18.1, 19.1_

  - [ ]* 4.6 Write unit tests for board operations
    - Test board loading, post serialization/deserialization
    - Test navigation menu logic (valid/invalid choices)
    - Test pagination in Read_Screen
    - _Requirements: 1.1–1.5, 2.1–2.4, 3.1–3.5_

- [ ] 5. Implement Haunting Post Growth Mechanic
  - Build the core narrative feature: detect, grow, and persist the Haunting_Post across sessions
  - _Requirements: 5, 10, 16, 20_

  - [ ] 5.1 Create Haunting Post data model and segment library
    - Define Haunting_Post type with growth tracking (segments revealed, max segments)
    - Create segment library: 5–8 short story snippets (200–300 chars each, all ≤ 80 chars/line)
    - Story theme: melancholic, intimate, respectful (last sysop's perspective)
    - _Requirements: 5.7, 16.4, 17.3_

  - [ ] 5.2 Implement Haunting Post detection and initialization
    - On app load, identify seed post dated 2007-11-30 on Free board
    - Load previously revealed segments from localStorage (if any)
    - _Requirements: 5.1_

  - [ ] 5.3 Implement Haunting Post segment growth logic
    - On first read of Haunting_Post in session: check if new segment should append
    - Append next unrevealed segment to post body
    - Update in-memory post and display to user
    - _Requirements: 5.2–5.3_

  - [ ] 5.4 Implement Haunting Post localStorage persistence
    - On session end (logoff), persist updated Haunting_Post to localStorage
    - Merge persisted segments with seed posts on app load (all sessions)
    - Prevent appending beyond max segments (all story revealed)
    - _Requirements: 5.4–5.6_

  - [ ]* 5.5 Write unit tests for Haunting Post logic
    - Test segment appending, max length enforcement
    - Test localStorage persistence across app reloads
    - Test merging of segments on startup
    - _Requirements: 5.1–5.6_

- [ ] 6. Implement Ghost Reply Generator
  - Build automated reply system for user posts using period-flavored BBS templates
  - _Requirements: 4, 17_

  - [ ] 6.1 Create Ghost Reply templates and generator logic
    - Build template library: 10–15 period-flavored BBS response templates
    - Examples: "Interesting thought...", "I saw something like that once...", "The network remembers..."
    - Create ELIZA-style pattern matcher for simple topic extraction (optional keywords to steer reply selection)
    - Implement random template selection function
    - _Requirements: 4.1, 4.2_

  - [ ] 6.2 Implement Ghost User identity generation
    - Create pool of ghost user names: "night_keeper", "echo_sys", "phantom", "dial_tone", "static_ghost"
    - Implement random selection for each reply
    - _Requirements: 4.2_

  - [ ] 6.3 Implement Ghost Reply scheduling and integration
    - Add 2–5 second delay before generating reply (simulate async sysop presence)
    - On User_Post storage, schedule reply generation via setTimeout
    - After reply generated: store to localStorage, add to Post_List in memory, re-render board
    - Ensure multiple replies to separate posts are independent (not chained)
    - _Requirements: 4.1, 4.4, 4.5_

  - [ ] 6.4 Implement period-flavored BBS tone validation
    - Verify template text uses 1990s vocabulary (no modern slang, emoji, Hangul)
    - Verify text fits within 80 columns per line
    - _Requirements: 4.2, 17.1–17.4_

  - [ ]* 6.5 Write unit tests for Ghost Reply generation
    - Test template selection randomness and consistency
    - Test scheduling delay (verify reply appears ~2–5 sec after post)
    - Test storage to localStorage and Post_List update
    - _Requirements: 4.1–4.5_

- [ ] 7. Implement Chat Room and Sysop Conversation Engine
  - Build interactive chat system with ELIZA-style pattern matching and ephemeral message history
  - _Requirements: 7, 8, 9, 15, 17, 18, 19_

  - [ ] 7.1 Create Chat data models and infrastructure
    - Define `Chat_Message` type: author, text, timestamp
    - Define `Ghost_User` type: name, join_time
    - Define `Session_Context` type: boards_visited (array), door_game_played (boolean)
    - Implement message history buffer (max 20 messages, FIFO)
    - _Requirements: 9.1, 15.1_

  - [ ] 7.2 Implement Chat Room Screen
    - Create Chat_Room_Screen display: message log (scrollable/pageable), ghost user list, input prompt
    - On open: initialize 2–4 ghost users from predefined pool, display welcome message
    - Implement pagination for message history (space/`n` for next page)
    - _Requirements: 7.2–7.3, 9.1_

  - [ ] 7.3 Implement Ghost User Presence Simulation
    - Every 30–60 seconds: randomly select a ghost to join chat room
    - Every 60+ seconds of idle: randomly remove one ghost from chat room
    - Persist current ghost list in Session_Context
    - Display join/leave messages in chat log
    - _Requirements: 7.4–7.5_

  - [ ] 7.4 Create Sysop ELIZA-style Pattern Matching Rules
    - Build rule library: 15–20 pattern/template pairs for common topics
    - Examples: "hello" → "Welcome to GhostNet...", "board" → "Yes, the boards hold memories...", fallback "Tell me more about that."
    - Implement pattern matching function (case-insensitive, keyword-based)
    - _Requirements: 8.2_

  - [ ] 7.5 Implement Sysop Response Generation
    - On user message: match against pattern rules
    - Select template, generate response using Period_Flavored_BBS_Tone
    - If no match: return fallback response
    - Verify response is non-empty English ≤ 160 chars
    - Display response in message log with author "sysop" (< 1 sec latency)
    - _Requirements: 8.1–8.5_

  - [ ] 7.6 Implement Session Context Integration
    - Track boards visited and door game played in Session_Context
    - Pass Session_Context to Sysop_Conversation_Engine
    - When generating sysop response: 1-in-3 chance to reference Session_Context if applicable
    - Example: "I see you've been to the Game Club board..."
    - _Requirements: 15.2–15.3_

  - [ ] 7.7 Implement Chat Room Navigation and Closure
    - Accept user input (message text or commands)
    - On `bye` or similar: close Chat_Room_Screen, return to shell
    - Clear message history on exit (ephemeral per session)
    - _Requirements: 7.6, 9.4_

  - [ ]* 7.8 Write unit and integration tests for chat system
    - Test pattern matching against various user inputs
    - Test message history (max 20, FIFO eviction)
    - Test ghost presence simulation (join/leave timing)
    - Test Session_Context reference in sysop responses
    - _Requirements: 7.1–7.6, 8.1–8.5, 9.1–9.4, 15.1–15.3_

- [ ] 8. Implement Door Game: State Machine, Actions, Combat, Endings, Scores
  - Build complete turn-based RPG with 10-turn gameplay, 3+ endings, combat system, and persistent high scores
  - _Requirements: 10, 11, 12, 13, 14, 18, 19_

  - [ ] 8.1 Create Door Game data models and validators
    - Define `Game_State` type: hp, inventory (array of item IDs), turn_count, choices_made, ending_flag
    - Define `Item` type: id, name, damage_bonus (or other effect)
    - Define `Ending` type: code, narrative text, score_multiplier
    - Implement Game_State validation function: check HP ≥ 0, inventory IDs valid, turn ≤ 10, ending_flag null or valid
    - _Requirements: 10.2, 11.1, 12.1_

  - [ ] 8.2 Implement Door Game Initialization and Title Screen
    - Create title screen with narrative text (200–300 chars) explaining game premise
    - Display menu: start new game, resume (if exists), return to shell
    - On "start new game": initialize Game_State (hp=100, empty inventory, turn=0, ending_flag=null)
    - Display current turn, player status (HP, inventory summary), scenario location
    - _Requirements: 10.2–10.5, 11.1_

  - [ ] 8.3 Implement Turn-Based Action Menu
    - Display available actions each turn: Patrol Board, Fix Line, Talk to Ghost, Fight Corrupted File
    - Accept user selection (numeric or letter menu)
    - Display current turn (1–10), player HP, inventory summary, scenario description
    - _Requirements: 11.1–11.3_

  - [ ] 8.4 Implement Patrol Action
    - On "Patrol": prompt user to select which board to visit (Free, Humor, Game Club)
    - Generate patrol scenario outcome: encounter a ghost, find an item, or observe network corruption
    - Randomly generate encounter text; apply effects (item gain, HP loss/gain, story hint)
    - Update Game_State (inventory, hp, choices_made)
    - _Requirements: 11.2–11.3_

  - [ ] 8.5 Implement Fix Action
    - On "Fix Line": attempt network repair
    - Randomly determine success/failure: success → gain item or HP, failure → lose HP (risk/reward)
    - Display outcome text; update Game_State (hp, inventory, choices_made)
    - _Requirements: 11.2–11.3_

  - [ ] 8.6 Implement Talk Action
    - On "Talk": display dialog tree with 2–3 ghost NPCs
    - Each ghost offers different intel or hints about endings
    - Log dialog in choices_made array for ending determination
    - Update Session_Context to track door game played
    - _Requirements: 11.2–11.3, 15.1_

  - [ ] 8.7 Implement Combat System
    - On "Fight": encounter a corrupted file; display player HP, enemy HP, action menu (attack, use item)
    - Each turn: resolve player action (attack or item use), determine random damage, update HPs
    - If item used: remove from inventory, apply damage bonus or other effect
    - Continue until player HP ≤ 0 (defeat) or enemy HP ≤ 0 (victory)
    - If player defeated: set ending_flag = "defeat"
    - _Requirements: 11.4–11.5_

  - [ ] 8.8 Implement Game Turn Increment and Ending Trigger
    - After each action: increment turn count
    - When turn reaches 10 OR player HP ≤ 0: resolve game ending
    - Ending determination: evaluate choices_made and Game_State to select ending (Shut Down, Stay Forever, Let Them Go, or Defeat)
    - _Requirements: 11.3, 12.4, 13.2_

  - [ ] 8.9 Implement Game Endings and Narrative Display
    - Create 3+ distinct ending narratives (200–400 chars each, fit 80 columns)
    - Ending A: "Shut Down" (graceful shutdown; triggered by specific choice sequence)
    - Ending B: "Stay Forever" (choose to remain; different choice sequence)
    - Ending C: "Let Them Go" (help ghosts disconnect; third choice sequence)
    - Display ending text, final score, and menu (view high scores, return to shell, restart)
    - _Requirements: 13.1–13.4_

  - [ ] 8.10 Implement Score Calculation and Hall of Fame
    - Implement score formula: Base = 100 × (turns_survived / 10) + HP_remaining; Bonus = 50 × (endings reached)
    - On ending: check if score qualifies for top 10
    - If qualifies: prompt for player name (max 16 ASCII chars), store entry to localStorage
    - Implement Hall_of_Fame display: rank, name, score, date in formatted table (sorted by score descending)
    - Ensure Hall_of_Fame persists across browser reloads and fits 80×25 Terminal_Grid
    - _Requirements: 14.1–14.6_

  - [ ] 8.11 Implement Door Game localStorage Persistence
    - On new game start: serialize initial Game_State to localStorage
    - After each action: update Game_State in localStorage
    - On exit/logoff: persist final Game_State (for resume option)
    - On app load: check localStorage for incomplete game; offer resume or new game
    - _Requirements: 10.3, 14.5_

  - [ ]* 8.12 Write unit and integration tests for door game
    - Test Game_State validation: HP, inventory, turn, ending_flag
    - Test action effects (patrol, fix, talk, fight): verify state updates are correct
    - Test combat resolution: HP updates, item consumption, victory/defeat conditions
    - Test ending determination logic: verify correct ending triggered for choice sequences
    - Test score calculation formula
    - Test Hall_of_Fame storage and display
    - _Requirements: 10.1–10.5, 11.1–11.5, 12.1–12.4, 13.1–13.4, 14.1–14.6_

## Notes

- Tasks 1–3 (PBT) can run in parallel to establish correctness properties early.
- Tasks 4–8 are core implementation: 4 (boards) is prerequisite for 5 (haunting post integration); 6 (ghost replies) depends on 4 completion; 7 (chat) can proceed in parallel with 4–6; 8 (door game) is independent and can run in parallel with 4–7.
- All tasks reference Terminal-Shell feature for Command_Router dispatch and Terminal_Grid rendering.
- Each task includes English-only content validation and 80-column width checks.
- Tasks marked with `*` are optional testing sub-tasks; core implementation tasks (non-starred) are required.
- All generated content (seeds, narratives, templates) must be in English with 1990s BBS tone; no Hangul, no brand names, no real phone numbers.
- Checkpoints are implicit in PBT task completions and core task completions; ensure all tests pass after each wave.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2", "3"] },
    { "id": 1, "tasks": ["4.1", "4.2"] },
    { "id": 2, "tasks": ["4.3", "4.4", "4.5"] },
    { "id": 3, "tasks": ["4.6", "5.1", "5.2"] },
    { "id": 4, "tasks": ["5.3", "5.4", "6.1", "6.2"] },
    { "id": 5, "tasks": ["5.5", "6.3", "6.4"] },
    { "id": 6, "tasks": ["6.5", "7.1", "7.2", "8.1"] },
    { "id": 7, "tasks": ["7.3", "7.4", "7.5", "8.2", "8.3"] },
    { "id": 8, "tasks": ["7.6", "7.7", "8.4", "8.5", "8.6"] },
    { "id": 9, "tasks": ["7.8", "8.7", "8.8"] },
    { "id": 10, "tasks": ["8.9", "8.10", "8.11"] },
    { "id": 11, "tasks": ["8.12"] }
  ]
}
```
