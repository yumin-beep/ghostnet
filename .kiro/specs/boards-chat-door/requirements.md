# Requirements Document

## Introduction

The Boards-Chat-Door feature provides the core content and interactive systems of GhostNet. Users browse and post to three themed message boards, converse with a ghost sysop in a chat room using a rule-based conversational engine, and play a turn-based door game called "The Last Night Shift" with persistent high scores. All text is English-language with period-flavored BBS tone (1990s vocabulary and conventions). The haunting mechanic reveals story through a post that grows with each visit. All user data persists via browser localStorage.

## Glossary

- **Board**: A message board (Free, Humor, Game Club) where users read and write posts
- **Post**: A message on a board, with an author, timestamp, and body text; initially seeded with fictional content (1994–2007)
- **Seed Posts**: Fictional posts bundled with the application to populate boards on first load
- **User_Post**: A post authored by the visitor (persisted in localStorage)
- **Ghost_Reply**: An automated message generated and posted by a ghost user in response to a User_Post
- **Haunting_Post**: A special seed post dated the night of the network shutdown (2007-11-30); grows by a few lines each session
- **Session**: A single visit to GhostNet (from connection until logoff)
- **Chat_Room**: A virtual space where the ghost sysop appears and converses with the user
- **Sysop_Ghost**: The ghost system operator; answers user messages using rule-based pattern matching
- **Door_Game**: "The Last Night Shift", a turn-based text RPG in 1990s BBS style (10 turns per game)
- **Game_State**: The current player status, inventory, turn count, and choices (tracked per game session)
- **Game_Ending**: One of at least 3 distinct conclusions triggered by player choices over 10 turns
- **Hall_of_Fame**: A persistent high-score list displayed on an ANSI screen
- **Terminal_Grid**: The 80×25 character display provided by the terminal-shell feature
- **Command_Router**: The command dispatch system provided by the terminal-shell feature
- **ANSI_SGR**: ANSI Select Graphic Rendition codes (colors, bold, reverse); parsed and rendered by terminal-shell
- **localStorage**: Browser storage API for persistent user data across sessions
- **CP437**: Code page 437 character set including box-drawing characters for UI framing
- **Period_Flavored_BBS_Tone**: 1990s dial-up network vocabulary and conventions (e.g., "board", "post", "sysop", "logon", "file transfer")

## Requirements

## Requirement 1: Board List and Navigation

**User Story:** As a visitor, I want to see the list of available boards and choose one to explore, so that I can navigate between boards.

### Acceptance Criteria

1. WHEN the user enters the command `go boards`, THE Command_Router SHALL route to the Board_List_Screen
2. WHEN the Board_List_Screen is displayed, THE Terminal_Grid SHALL show the three boards (Free, Humor, Game Club) with a numeric menu
3. WHEN the user enters a numeric choice (1, 2, or 3), THE Board_List_Screen SHALL navigate to the selected board's Post_List
4. WHEN the user enters an invalid choice, THE Board_List_Screen SHALL display an error message in period-flavored BBS tone (e.g., "Unknown choice. Try 'h' for help.")
5. WHEN the user enters `p` on the Board_List_Screen, THE Terminal_Grid SHALL show the previous screen
6. WHERE the Board_List_Screen contains text, THE text SHALL be entirely in English (ASCII + CP437) with no Hangul

## Requirement 2: Post List and Reading

**User Story:** As a visitor, I want to list posts on a selected board and read individual posts, so that I can explore the content.

### Acceptance Criteria

1. WHEN a board is selected, THE Terminal_Grid SHALL display a Post_List showing:
   - Post number (index)
   - Author name (or "Ghost" for seed posts; "You" for user posts)
   - Post subject/title
   - Timestamp (date, in format "YYYY-MM-DD HH:MM" or "YYYY-MM-DD")
2. WHEN a post number is entered, THE Terminal_Grid SHALL display the full Post content on a Read_Screen
3. WHEN the Post content exceeds the Terminal_Grid height, THE Read_Screen SHALL support pagination (e.g., space to continue, `n` for next page)
4. WHEN the user enters `p` on the Read_Screen, THE Terminal_Grid SHALL return to the Post_List
5. WHEN the user is viewing a Post, THE Terminal_Grid SHALL display a menu option (numeric or letter) to return to the Post_List or write a reply
6. WHERE a Post contains text, THE text SHALL fit entirely within 80 columns with no wrapping beyond the grid boundary [REQUIRED_PBT]

## Requirement 3: Writing Posts (User Input)

**User Story:** As a visitor, I want to write a post on a board, so that I can contribute to the conversation.

### Acceptance Criteria

1. WHEN the user selects the write option (e.g., enters `w` or selects "Write Post" from menu), THE Terminal_Grid SHALL display a Write_Screen with a prompt for subject and body text
2. WHEN the user submits a post, THE System SHALL validate that the subject and body are non-empty
3. IF the subject or body is empty, THEN THE System SHALL display an error and prompt again
4. WHEN the user submits a valid post, THE System SHALL:
   - Create a User_Post with author "You", timestamp (current time), and body
   - Store the post in localStorage under the board name
   - Add the post to the Board's in-memory Post_List
   - Display a confirmation message
5. WHEN a User_Post is stored, THE System SHALL schedule a Ghost_Reply to be generated within 2–5 seconds
6. WHERE a User_Post is stored in localStorage, THE text content SHALL contain no real network brand names, real phone numbers, or Hangul characters

## Requirement 4: Ghost Replies

**User Story:** As a visitor, I want to see a ghost user respond to my posts, so that the network feels alive and haunted.

### Acceptance Criteria

1. WHEN a User_Post is submitted, THE System SHALL generate a Ghost_Reply using period-flavored BBS tone templates
2. WHEN the Ghost_Reply is generated, THE System SHALL:
   - Create a Post with author name from a predefined list (e.g., "night_keeper", "echo_sys", "phantom")
   - Set the timestamp to the current time
   - Compose body text using pattern templates (e.g., "Interesting thought...", "I saw something like that once...", "The network remembers...")
   - Store the reply in localStorage as a Post under the board
3. WHEN the Ghost_Reply is stored, THE Post_List on the board SHALL be updated to include the reply immediately after the user's post
4. WHEN multiple User_Posts occur in a session, THE Ghost_Replies SHALL be generated independently for each (not chained)
5. WHERE a Ghost_Reply is generated, THE text SHALL be in English with 1990s BBS vocabulary (no Hangul, no modern slang)

## Requirement 5: Haunting Post Growth

**User Story:** As a visitor, I want to discover a post that grows each time I visit, so that I uncover a hidden story.

### Acceptance Criteria

1. WHEN the application loads, THE System SHALL identify the Haunting_Post (seed post dated 2007-11-30 on the Free board)
2. WHEN the Haunting_Post is first read in a session, THE System SHALL check if a new segment should be appended
3. WHEN a new segment is appended, THE System SHALL update the Haunting_Post's body text in memory and display it to the user
4. WHEN the session ends (user logs off), THE System SHALL persist the updated Haunting_Post in localStorage
5. WHEN subsequent sessions begin, THE Haunting_Post SHALL retain all previously appended segments
6. WHEN the Haunting_Post is at maximum length (all segments revealed), THE System SHALL not append further segments
7. WHERE the Haunting_Post is updated, THE appended text SHALL reveal story elements of the last sysop (tone: melancholic, intimate, respectful)
8. WHERE the Haunting_Post text is stored, THE text SHALL fit entirely within 80 columns per line [REQUIRED_PBT]

## Requirement 6: Post Persistence with localStorage

**User Story:** As a visitor, I want my posts and board content to persist across browser reloads, so that my contributions are saved.

### Acceptance Criteria

1. WHEN a User_Post is created, THE System SHALL serialize and store it in localStorage with a unique key (e.g., "board_<board_name>_post_<id>")
2. WHEN a Ghost_Reply is created, THE System SHALL serialize and store it in localStorage with a unique key
3. WHEN the Haunting_Post is updated, THE System SHALL update its localStorage entry with the new body text
4. WHEN the application loads, THE System SHALL deserialize all posts from localStorage and merge them with seed posts
5. IF a post cannot be deserialized (corrupted data), THEN THE System SHALL log the error and skip that post (do not crash)
6. WHEN the user reads the Post_List, THE Terminal_Grid SHALL display both seed posts and user-persisted posts in chronological order (oldest first)
7. WHERE post data is stored in localStorage, THE JSON serialization SHALL be valid and contain no Hangul or brand names in user-editable fields

## Requirement 7: Chat Room Access

**User Story:** As a visitor, I want to enter a chat room and see ghost users, so that I can experience a social network.

### Acceptance Criteria

1. WHEN the user enters the command `go chat`, THE Command_Router SHALL route to the Chat_Room_Screen
2. WHEN the Chat_Room_Screen opens, THE Terminal_Grid SHALL display a Chat_Room with:
   - A message log area (scrollable or paged)
   - A list of currently present ghost users (by name)
   - An input prompt for user messages
3. WHEN the Chat_Room_Screen opens, THE System SHALL initialize the ghost user presence: 2–4 ghost users present, chosen from a predefined list
4. WHEN the user is idle for 60+ seconds, one random ghost user SHALL leave the chat room
5. WHEN a time interval elapses (every 30–60 seconds), one ghost user from the available pool SHALL join the chat room
6. WHERE ghost user names are displayed, THE names SHALL be in English (e.g., "night_keeper", "echo_sys", "phantom")
7. WHEN the user enters `bye` or similar command, THE Chat_Room_Screen SHALL close and return to the main shell

## Requirement 8: Sysop Ghost Conversation Engine

**User Story:** As a visitor, I want to chat with the sysop ghost, so that I can experience an interactive conversation.

### Acceptance Criteria

1. WHEN the user types a message in the Chat_Room and presses Enter, THE System SHALL:
   - Display the user message in the message log with author "You"
   - Pass the message to the Sysop_Conversation_Engine
2. WHEN the Sysop_Conversation_Engine receives a user message, THE System SHALL:
   - Match the message against a library of pattern rules (using ELIZA-style pattern matching)
   - Select an appropriate template response
   - Generate a reply using Period_Flavored_BBS_Tone vocabulary
3. WHEN a reply is generated, THE System SHALL:
   - Display it in the message log with author "sysop"
   - Include it in the visible conversation (within 1 second of user message)
4. WHEN the user message does not match any pattern, THE System SHALL return a generic fallback response (e.g., "Tell me more about that.")
5. WHERE the Sysop_Ghost responds, THE text SHALL be in English with no Hangul, no modern slang, and authentic 1990s BBS vocabulary
6. WHEN the user visits the chat room, THE Sysop_Ghost SHALL reference boards or game rooms visited by the user in the current session (if any)
7. WHERE the Sysop_Conversation_Engine processes any user input, THE System SHALL always generate a non-empty English-language reply [REQUIRED_PBT]

## Requirement 9: Chat Message History

**User Story:** As a visitor, I want to see a history of recent messages in the chat room, so that I can follow the conversation.

### Acceptance Criteria

1. WHEN the Chat_Room_Screen is displayed, THE Terminal_Grid SHALL show up to 20 recent messages in a scrollable area
2. WHEN a new message is added (user or sysop), THE message log SHALL update and scroll down
3. WHEN the user presses a pagination command (e.g., space, `n` for next page), THE Terminal_Grid SHALL show the next section of message history
4. WHEN the user exits and re-enters the chat room, THE message history SHALL be cleared (chat is ephemeral per session)

## Requirement 10: Door Game Access and Initialization

**User Story:** As a player, I want to enter the door game, so that I can play "The Last Night Shift".

### Acceptance Criteria

1. WHEN the user enters the command `go door` (or similar), THE Command_Router SHALL route to the Door_Game_Screen
2. WHEN the Door_Game_Screen opens for the first time in a session, THE System SHALL:
   - Initialize a new Game_State with:
     - Player HP = 100
     - Player inventory (empty or starter items)
     - Turn count = 0
     - Ending_Flag = null
   - Display a title screen with narrative text explaining the game premise
3. WHEN the title screen is displayed, THE Terminal_Grid SHALL show a numeric menu to start a new game, resume a previous game (if exists), or return to shell
4. WHERE the Door_Game_Screen displays narrative text, THE text SHALL be in English with Period_Flavored_BBS_Tone (1990s game/fantasy conventions)
5. WHEN the user is in the Door_Game, THE Terminal_Grid SHALL display the current turn number (1–10)

## Requirement 11: Door Game Turn Structure and Actions

**User Story:** As a player, I want to choose actions each turn, so that I can progress through the game.

### Acceptance Criteria

1. WHEN a game turn begins, THE Terminal_Grid SHALL display:
   - Current turn number (1–10)
   - Player status (HP, inventory summary)
   - Current location/scenario (board, hallway, etc.)
   - A menu of available actions (numeric or letter choices)
2. WHEN the game is on turn N (1 ≤ N ≤ 10), THE available actions SHALL include (at minimum):
   - Patrol a board (choose which board to visit; encounter a scenario)
   - Fix a line (attempt to repair network corruption; risk HP loss or gain items)
   - Talk to a ghost (dialog tree; gain intel or hints)
   - Fight a corrupted file (simple combat: player and enemy take turns, damage determined by chance and items)
3. WHEN the user selects an action, THE System SHALL:
   - Update Game_State (HP, inventory, choices made)
   - Resolve the action (patrol result, combat resolution, dialog, etc.)
   - Display outcome text
   - Increment the turn counter
4. WHEN the user is in combat, THE System SHALL:
   - Display player HP and enemy HP
   - Accept attack or item use commands
   - Resolve each exchange (random damage with range determined by weapon/items)
   - End combat when either player or enemy HP ≤ 0
5. IF the player HP reaches 0 during combat or action, THEN THE System SHALL mark Game_State.ending_flag = "defeat" and proceed to the game ending
6. WHERE Door_Game action text is displayed, THE text SHALL fit within 80 columns [REQUIRED_PBT]

## Requirement 12: Door Game State Validity

**User Story:** As a player and developer, I want the game state to remain valid after any sequence of valid actions, so that the game is playable and consistent.

### Acceptance Criteria

1. WHEN a Game_State is updated after a player action, THE System SHALL validate that:
   - HP is an integer ≥ 0 (and ≤ player_max_hp if capped)
   - Inventory contains only valid item IDs from the item registry
   - Turn count is an integer 0 ≤ turn ≤ 10
   - Ending_Flag is null or a valid ending code
2. IF a Game_State update would violate these invariants, THEN THE System SHALL reject the update and log an error (never silently corrupt state)
3. WHERE a Game_State is manipulated, THE sequence of any 100+ valid player action choices SHALL preserve Game_State validity [REQUIRED_PBT]
4. WHEN a game reaches turn 10, THE System SHALL automatically resolve the ending based on choices made and current Game_State

## Requirement 13: Door Game Endings

**User Story:** As a player, I want multiple ways the game can end, so that my choices feel meaningful.

### Acceptance Criteria

1. THE System SHALL implement at least 3 distinct game endings:
   - Ending A: "Shut Down" (player attempts to shut down the network gracefully)
   - Ending B: "Stay Forever" (player chooses to remain on the network)
   - Ending C: "Let Them Go" (player helps ghosts disconnect)
2. WHEN the game reaches turn 10 or player HP reaches 0, THE System SHALL evaluate which ending has been triggered based on:
   - Player choices during the game (boarding visited, actions taken, dialogs completed)
   - Final Game_State (HP, inventory, choices_made array)
3. WHEN an ending is triggered, THE Terminal_Grid SHALL display:
   - Ending narrative text (200–400 characters)
   - Final score calculation (based on HP, turns survived, choices, items retained)
   - Option to view high scores, return to shell, or restart
4. WHERE ending text is displayed, THE text SHALL be in English with Period_Flavored_BBS_Tone (melancholic, respectful tone; no gore or malicious content)
5. WHEN an ending is reached, THE System SHALL update the Hall_of_Fame with the final score (if score qualifies)

## Requirement 14: High Scores and Hall of Fame

**User Story:** As a player, I want to track my scores and see a leaderboard, so that I can compete and replay the game.

### Acceptance Criteria

1. WHEN a game ends, THE System SHALL calculate a final score using the formula:
   - Base score = 100 × (turns_survived / 10) + HP_remaining
   - Bonus = 50 × (number of unique game endings reached in this session)
2. WHEN a game ends, THE System SHALL check if the final score qualifies for the Hall_of_Fame (top 10 all-time, or first entry if list is empty)
3. WHEN a score qualifies, THE System SHALL:
   - Prompt the user for a player name (max 16 characters, ASCII only)
   - Store the entry in localStorage with player name, score, and timestamp
4. WHEN the user views the Hall_of_Fame (via `go hall` or menu option), THE Terminal_Grid SHALL display:
   - Rank, player name, score, and date in a formatted table
   - Sorted by score descending
5. WHERE Hall_of_Fame entries are stored in localStorage, THE data SHALL persist across browser reloads
6. WHEN the Hall_of_Fame is displayed, THE text and formatting SHALL fit entirely within 80×25 Terminal_Grid

## Requirement 15: Session-Aware Context in Chat

**User Story:** As a visitor, I want the sysop ghost to remember what I've done in this session, so that the conversation feels personalized.

### Acceptance Criteria

1. WHEN the user visits boards or plays the door game during a session, THE System SHALL log the user's actions to a Session_Context object (e.g., boards_visited, door_game_played)
2. WHEN the user enters the chat room, THE Sysop_Conversation_Engine SHALL have access to the Session_Context
3. WHEN the Sysop_Ghost generates a response, THE System MAY reference Session_Context (e.g., "I see you've been to the Game Club board...") with a minimum 1-in-3 chance when context applies
4. WHEN a new session begins (browser reload or new visit), THE Session_Context SHALL reset

## Requirement 16: English-Only Content (Boards, Chat, Door)

**User Story:** As a user in a non-Korean context, I want all UI text in English, so that the game is accessible and readable.

### Acceptance Criteria

1. WHERE boards display Post titles, subjects, body text, or author names (UI layer), THE text SHALL contain only ASCII characters (a–z, A–Z, 0–9, space, and CP437 box-drawing characters)
2. WHERE the Chat_Room displays messages, user input fields, ghost user names, or menu options, THE text SHALL be entirely in English with no Hangul or non-ASCII characters in UI
3. WHERE the Door_Game displays narrative, menu options, action descriptions, or ending text, THE text SHALL be in English with no Hangul
4. WHERE seed posts or Haunting_Post content is displayed, THE text MAY contain period-specific English prose with place names and dates (all in English) to convey Korean setting, but no Hangul characters in the display
5. IF a user attempts to post text containing Hangul or non-ASCII characters, THEN THE System SHALL reject the post or strip non-ASCII characters before storage

## Requirement 17: Period-Flavored BBS Tone in Generated Content

**User Story:** As a user, I want all generated content to feel authentic to 1990s BBS culture, so that the experience is immersive.

### Acceptance Criteria

1. WHERE Ghost_Replies are generated, THE text SHALL use 1990s BBS vocabulary and conventions:
   - Examples: "seen something like that before", "the network remembers", "file transfer incoming"
   - NOT: modern slang ("lol", "tbh", emoji, modern tech terms)
2. WHERE the Sysop_Ghost generates chat responses, THE vocabulary and phrasing SHALL reflect 1990s dial-up network culture
3. WHERE Door_Game narrative and action descriptions are written, THE language SHALL evoke 1990s BBS door games (fantasy/sci-fi conventions, ASCII art references)
4. WHERE board names and game room names are defined, THE names SHALL be English and representative of 1990s BBS culture (e.g., "Free Board", "Humor", "Game Club")

## Requirement 18: Integration with Command Router

**User Story:** As a user, I want to access boards, chat, and the door game from the command shell, so that the experience is cohesive.

### Acceptance Criteria

1. WHEN the user enters `go boards`, THE Command_Router SHALL recognize the command and route to Board_List_Screen
2. WHEN the user enters `go chat`, THE Command_Router SHALL recognize the command and route to Chat_Room_Screen
3. WHEN the user enters `go door`, THE Command_Router SHALL recognize the command and route to Door_Game_Screen
4. WHEN the user enters any `go <keyword>` command for these features that is not recognized (e.g., `go unknown`), THE Command_Router SHALL return an error message: "Unknown board or area. Try 'h' for help."
5. WHEN the user is inside a board, chat, or door game screen and enters `p` (previous) or `bye` (logoff), THE Terminal_Grid SHALL return to the main command shell

## Requirement 19: Terminal Grid Integration

**User Story:** As a user, I want all content rendered on the Terminal_Grid, so that the visual experience is consistent.

### Acceptance Criteria

1. WHERE boards, chat, door game, or Hall_of_Fame screens are displayed, THE Terminal_Grid (from terminal-shell spec) SHALL be used as the display surface (80×25 characters)
2. WHERE ANSI_SGR codes are used (colors, bold, reverse, cursor positioning), THE Terminal_Grid parser (provided by terminal-shell) SHALL correctly render them
3. WHEN content exceeds the Terminal_Grid height, THE System SHALL implement pagination or scrolling using Terminal_Grid-compliant output
4. WHERE boards or Door_Game display ASCII art or box-drawing characters, THE Terminal_Grid SHALL render them using CP437 characters

## Requirement 20: No Real Brand Names or Phone Numbers

**User Story:** As a developer, I want to ensure no real network names or phone numbers appear in the game, so that we comply with trademark and authenticity guidelines.

### Acceptance Criteria

1. WHERE seed posts, board names, chat content, or door game text are defined, THEY SHALL NOT reference any real Korean telecom brands (e.g., KT, SKT, LG Telecom) or real phone numbers
2. WHERE a phone number is used in narrative or dial strings, IT SHALL be a fictional number (e.g., "555-0131")
3. WHERE chat or Door_Game content references "the network", IT SHALL refer only to "GhostNet" (the fictional network name)
4. WHERE seed posts or Haunting_Post content is written, IT MAY reference fictional place names, fictional company names, or historical period details (all in English) to establish the Korean setting

---

## Property-Based Testing Requirements

The following acceptance criteria are marked [REQUIRED_PBT] and SHALL be verified using fast-check property-based testing:

1. **Post Content Width (Requirements 2 & 5)**: For all seed posts and Haunting_Post segments, `every_line_of_post.length ≤ 80 characters`
2. **Door Game State Validity (Requirement 12)**: For any sequence of 100+ valid player action choices, `game_state remains valid` (invariants: HP ≥ 0, inventory contains only valid IDs, turn ≤ 10)
3. **Sysop Ghost Reply Generation (Requirement 8)**: For any UTF-8 user input string (100+ examples), `sysop_reply is non-empty AND sysop_reply is in English AND sysop_reply ≤ 160 characters`

