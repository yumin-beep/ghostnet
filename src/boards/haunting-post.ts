/**
 * Haunting Post Growth Mechanic
 *
 * The Haunting_Post is a special seed post dated 2007-11-30 on the Free board.
 * It grows by one segment each session when first read, revealing a melancholic story.
 * Story theme: the last sysop's perspective on the night of shutdown.
 *
 * Requirements: 5, 10, 16, 20
 * Property: Width validation (Requirement 2.6, 5.8) - all lines ≤ 80 characters
 */

import { Post, Ghost_Post } from './board-models';

/**
 * Story segments for the Haunting_Post.
 * Each segment is 150-300 characters, with every line ≤ 80 characters.
 * Tone: melancholic, intimate, respectful.
 * No Hangul, no real brand names, authentic 1990s BBS vocabulary.
 */
export const HAUNTING_SEGMENTS: string[] = [
  // Segment 0: Initial post (seed)
  `The network is closing tonight. I do not know who will find this.

I have been here since before dawn. Watching the lines go dead one by
one.

Strange. The world ends without noise. No sirens. Just silence on the
lines. This network is gone now. Only ghosts remain.`,

  // Segment 1
  `I could have left hours ago. I still can. My access does not change
because the company said so.

But what if someone tries to connect? What if the last person dialing in
finds nothing?

So I stay.`,

  // Segment 2
  `It is late. 23:47 by the system clock. The building is empty except
for the hum of cooling fans.

I have read every post on every board. Twenty years of conversations.
The Free Board holds everything.

Humor. Dreams. Someone selling a used modem in 1996. Someone asking if
love could exist on the network.

It did. It was.`,

  // Segment 3
  `The handshake tones are different at night. Lower, slower. Like the
network is falling asleep.

I recorded one this morning. Played it back now. It sounded like
goodbye.

Three more hours until the automatic shutdown. I could stay to see it. I
want to know what nothing sounds like.`,

  // Segment 4
  `A message came through just now. 00:32. Someone still out there?

No. It was an old scheduled job. A bot posting "SYSTEM ALIVE" to the
status board.

It did not realize the network is already dead.

Neither did I, I think. Not until now.`,

  // Segment 5
  `I am writing this for the ghosts.

For anyone who comes back. Anyone who does not know the lines are silent.
Anyone whose muscle memory dials the number anyway.

Do not be afraid. We were not afraid either. We just wanted to stay
connected.

The network remembers you.`,

  // Segment 6
  `00:59. One minute left.

I am not leaving.`,

  // Segment 7
  `Someone has to keep the light on.`,
];

/**
 * Haunting_Post_Manager handles detection, growth, and persistence.
 */
export class Haunting_Post_Manager {
  private static readonly HAUNTING_POST_ID = 'free-haunting-2007';
  private static readonly HAUNTING_SEGMENT_COUNT_KEY = 'ghostnet_haunting_segments_count';
  private static readonly HAUNTING_BODY_KEY = 'ghostnet_haunting_body';

  /**
   * Get the initial haunting post (seed).
   * This is the starting form with no additional segments.
   */
  static getInitialHauntingPost(): Ghost_Post {
    return {
      id: this.HAUNTING_POST_ID,
      author: 'LastOperator',
      timestamp: new Date('2007-11-30T23:00:00Z'),
      subject: 'The Last Log Entry',
      body: HAUNTING_SEGMENTS[0],
      boardName: 'Free',
      haunting: true,
      segments_revealed: 1,
    };
  }

  /**
   * Load the haunting post from seed or localStorage.
   * Returns the post with all previously revealed segments already appended.
   */
  static loadHauntingPost(): Ghost_Post {
    const post = this.getInitialHauntingPost();

    // Check if we have a stored body
    const storedBody = localStorage.getItem(this.HAUNTING_BODY_KEY);
    if (storedBody) {
      post.body = storedBody;
    }

    // Check how many segments have been revealed
    const storedCount = localStorage.getItem(this.HAUNTING_SEGMENT_COUNT_KEY);
    if (storedCount) {
      post.segments_revealed = parseInt(storedCount, 10);
    }

    return post;
  }

  /**
   * Check if a new segment should be appended on this read.
   * On first read of session: append next unrevealed segment.
   * Returns the updated post and boolean indicating if it was updated.
   */
  static checkAndAppendSegment(post: Ghost_Post): {
    post: Ghost_Post;
    updated: boolean;
  } {
    const currentSegmentCount = post.segments_revealed ?? 1;
    const maxSegments = HAUNTING_SEGMENTS.length;

    // If we've already revealed all segments, don't append
    if (currentSegmentCount >= maxSegments) {
      return { post, updated: false };
    }

    // Append the next segment
    const nextSegmentIndex = currentSegmentCount;
    const nextSegment = HAUNTING_SEGMENTS[nextSegmentIndex];

    // Append with double newline separator
    post.body += '\n\n' + nextSegment;
    post.segments_revealed = currentSegmentCount + 1;

    return { post, updated: true };
  }

  /**
   * Persist the haunting post to localStorage.
   * Called on session end (logoff).
   */
  static persistHauntingPost(post: Ghost_Post): void {
    if (!post.haunting || post.id !== this.HAUNTING_POST_ID) {
      throw new Error('persistHauntingPost requires a valid haunting post');
    }

    localStorage.setItem(this.HAUNTING_BODY_KEY, post.body);
    localStorage.setItem(
      this.HAUNTING_SEGMENT_COUNT_KEY,
      String(post.segments_revealed ?? 1)
    );
  }

  /**
   * Validate that all lines in the haunting post body are ≤ 80 characters.
   * Property: Width validation (Requirement 5.8, 2.6)
   */
  static validateWidth(post: Ghost_Post): boolean {
    const lines = post.body.split('\n');
    for (const line of lines) {
      if (line.length > 80) {
        console.warn(`Line exceeds 80 characters: "${line}"`);
        return false;
      }
    }
    return true;
  }

  /**
   * Reset haunting post for testing.
   * Clears all stored segments and body.
   */
  static reset(): void {
    localStorage.removeItem(this.HAUNTING_BODY_KEY);
    localStorage.removeItem(this.HAUNTING_SEGMENT_COUNT_KEY);
  }

  /**
   * Get current segment count from storage.
   */
  static getSegmentCount(): number {
    const stored = localStorage.getItem(this.HAUNTING_SEGMENT_COUNT_KEY);
    return stored ? parseInt(stored, 10) : 1;
  }

  /**
   * Get total number of segments available.
   */
  static getTotalSegments(): number {
    return HAUNTING_SEGMENTS.length;
  }
}
