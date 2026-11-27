/**
 * Seed posts for GhostNet boards
 * 1994-2007 English posts with 1990s BBS tone
 */

import { Post } from "./board-models"

/**
 * Free Board - general discussion
 */
export const FREE_BOARD_POSTS: Post[] = [
  {
    id: "free-001",
    author: "JG-Lee",
    timestamp: new Date("1996-03-15T14:23:00"),
    subject: "New modem upgrade to 28.8k",
    body:
      "Finally ditched the old 14400 and picked up a 28.8 modem today.\n" +
      "The connection feels lightning fast now. Anyone else make the\n" +
      "jump yet? The difference in file transfer speed is incredible.\n" +
      "Worth every won.",
    boardName: "Free",
    haunting: false
  },
  {
    id: "free-002",
    author: "SuMin92",
    timestamp: new Date("1999-07-22T09:17:00"),
    subject: "BBS culture fading fast",
    body:
      "I have been here since '94. Something tells me these networks\n" +
      "won't last much longer. The internet is coming for everything.\n" +
      "It has been an honor posting with you all these years. This\n" +
      "place feels like home.",
    boardName: "Free",
    haunting: false
  },
  {
    id: "free-003",
    author: "SystemOp",
    timestamp: new Date("2002-11-10T16:45:00"),
    subject: "Maintenance notice - System stable",
    body:
      "Network running smoothly. CPU load nominal, storage at 87%.\n" +
      "Users: 342 this month. The core group still strong. Miss the\n" +
      "early days sometimes, but we have built something special here.\n" +
      "Long may we persist.",
    boardName: "Free",
    haunting: false
  },
  {
    id: "free-haunting-2007",
    author: "LastOperator",
    timestamp: new Date("2007-11-30T23:59:00"),
    subject: "The Last Log Entry",
    body:
      "The end has come. By tomorrow morning, they will shut us down.\n" +
      "The contracts expired. No one is renewing. The internet won.\n" +
      "I should log off. I should sleep. But I will stay at the\n" +
      "console tonight. Someone should witness this.",
    boardName: "Free",
    haunting: true,
    segments_revealed: 1
  }
]

/**
 * Humor Board - jokes and witty posts
 */
export const HUMOR_BOARD_POSTS: Post[] = [
  {
    id: "humor-001",
    author: "CyberJester",
    timestamp: new Date("1995-05-18T11:30:00"),
    subject: "Dial-up speed joke",
    body:
      "Q: How many BBS users does it take to change a lightbulb?\n" +
      "A: 1 to change it, and 47 to post about their experience.\n" +
      "Also, your modem just disconnected. CONNECT 14400.",
    boardName: "Humor",
    haunting: false
  },
  {
    id: "humor-002",
    author: "Buffer_Overflow",
    timestamp: new Date("1998-02-14T13:22:00"),
    subject: "Modems in love",
    body:
      "Two modems meet at a carrier wave bar. One says, 'You really\n" +
      "sync my signal.' The other replies, 'I could buffer for you all\n" +
      "night.' They shared a bandwidth, and lived in baud.\n" +
      "* crash *",
    boardName: "Humor",
    haunting: false
  },
  {
    id: "humor-003",
    author: "DiskDrive",
    timestamp: new Date("2000-08-30T15:08:00"),
    subject: "Windows vs GhostNet",
    body:
      "Windows crashed today. Lost 3 hours of work. At least GhostNet\n" +
      "stays up. Rock solid. No blue screen of death here, just the\n" +
      "gentle hum of a machine that knows its purpose. Keep the kernel\n" +
      "clean and it will serve you forever.",
    boardName: "Humor",
    haunting: false
  },
  {
    id: "humor-004",
    author: "RetroNerd",
    timestamp: new Date("2003-06-12T10:45:00"),
    subject: "Seen that before",
    body:
      "Every post on the web now is just noise. Here, everyone still\n" +
      "knows each other. Posts have weight. Text takes time to compose.\n" +
      "No spam. No bots. Just real humans talking. I have seen the\n" +
      "future and I do not like it.",
    boardName: "Humor",
    haunting: false
  }
]

/**
 * Game Club Board - gaming discussion and high scores
 */
export const GAME_CLUB_POSTS: Post[] = [
  {
    id: "game-001",
    author: "PacManFan",
    timestamp: new Date("1994-12-01T18:30:00"),
    subject: "New arcade game arrived",
    body:
      "The arcade just installed a new cabinet with Galaga. I have been\n" +
      "grinding all week. My high score is now 285,000 points. Anyone\n" +
      "want to challenge me? Come by the arcade after 6 PM.",
    boardName: "Game Club",
    haunting: false
  },
  {
    id: "game-002",
    author: "MysteryHunter",
    timestamp: new Date("1997-04-23T20:12:00"),
    subject: "Adventure game tips - Monkey Island",
    body:
      "Stuck on the third island? Try talking to the pirates twice.\n" +
      "The rubber chicken is essential for the final puzzle. If you\n" +
      "want to unlock the secret ending, save your game before the\n" +
      "confrontation. Interesting thought: this game will be timeless.",
    boardName: "Game Club",
    haunting: false
  },
  {
    id: "game-003",
    author: "PixelMaster",
    timestamp: new Date("2001-09-14T17:55:00"),
    subject: "Best games of the decade",
    body:
      "I have played through the best titles this decade. Metal Gear\n" +
      "Solid, Final Fantasy VII, Zelda: Ocarina of Time. Each one a\n" +
      "masterpiece. The craftsmanship in these games surpasses movies.\n" +
      "We are living through the golden age of interactive art.",
    boardName: "Game Club",
    haunting: false
  },
  {
    id: "game-004",
    author: "LastNightGamer",
    timestamp: new Date("2005-03-22T22:30:00"),
    subject: "The Last Night Shift - Door Game",
    body:
      "I just discovered the new door game. It is called 'The Last Night\n" +
      "Shift' and it is excellent. Turn-based combat, real choices, and\n" +
      "multiple endings. I have been replaying it all week. The\n" +
      "atmosphere is haunting. Worth the high score chase.",
    boardName: "Game Club",
    haunting: false
  }
]

/**
 * All seed posts combined
 */
export const ALL_SEED_POSTS: Post[] = [
  ...FREE_BOARD_POSTS,
  ...HUMOR_BOARD_POSTS,
  ...GAME_CLUB_POSTS
]
