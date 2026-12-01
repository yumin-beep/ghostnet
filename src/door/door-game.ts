/**
 * Main door game controller
 * Orchestrates game loop, turn management, and state transitions
 */

import { Game_State, EndingCode, MAX_TURNS } from './door-models';
import { Game_State_Factory, Game_State_Updater, Game_State_Validator } from './game-state';
import { Action_Handler } from './action-handler';
import { Ending_Resolver } from './ending-resolver';
import { Score_Calculator, HallOfFameEntry } from './score-calculator';

/**
 * Main door game controller
 */
export class Door_Game {
  private current_game_state: Game_State | null = null;
  private hall_of_fame: HallOfFameEntry[] = [];

  constructor() {
    this.current_game_state = null;
    this.hall_of_fame = [];
  }

  /**
   * Start a new game
   */
  startNewGame(): Game_State {
    this.current_game_state = Game_State_Factory.createNewGame();
    return this.current_game_state;
  }

  /**
   * Resume a game from saved state
   * Returns null if no saved game exists
   */
  resumeGame(saved_state: Game_State | null): Game_State | null {
    if (saved_state && Game_State_Validator.isValid(saved_state)) {
      this.current_game_state = saved_state;
      return saved_state;
    }
    return null;
  }

  /**
   * Submit a player action
   * Returns updated game state
   */
  submitAction(action_code: string): Game_State {
    if (!this.current_game_state) {
      throw new Error('No game in progress');
    }

    if (!Action_Handler.isValidAction(action_code)) {
      throw new Error(`Invalid action: ${action_code}`);
    }

    // Apply the action
    const handler = Action_Handler.getHandler(action_code);
    let updated_state = handler(this.current_game_state);

    // Increment turn
    updated_state = Game_State_Updater.incrementTurn(updated_state);

    // Validate state
    if (!Game_State_Validator.isValid(updated_state)) {
      throw new Error('Invalid game state after action');
    }

    this.current_game_state = updated_state;
    return updated_state;
  }

  /**
   * Check if game is over
   */
  isGameOver(): boolean {
    if (!this.current_game_state) return true;

    return (
      this.current_game_state.playerHP <= 0 ||
      this.current_game_state.turnCount >= MAX_TURNS ||
      this.current_game_state.ending_flag !== null
    );
  }

  /**
   * Resolve the game ending
   * Returns the ending code
   */
  resolveEnding(): EndingCode {
    if (!this.current_game_state) {
      throw new Error('No game in progress');
    }

    if (this.current_game_state.ending_flag) {
      return this.current_game_state.ending_flag;
    }

    const ending = Ending_Resolver.resolveEnding(this.current_game_state);
    this.current_game_state = Game_State_Updater.setEnding(
      this.current_game_state,
      ending
    );

    return ending;
  }

  /**
   * Get the current game score
   */
  getCurrentScore(): number {
    if (!this.current_game_state) return 0;

    const ending = this.current_game_state.ending_flag || Ending_Resolver.resolveEnding(this.current_game_state);
    return Score_Calculator.calculateScore(this.current_game_state, ending);
  }

  /**
   * Submit a score to Hall of Fame
   */
  submitScore(player_name: string): boolean {
    if (!this.current_game_state) return false;

    const ending = this.current_game_state.ending_flag || this.resolveEnding();
    const score = Score_Calculator.calculateScore(this.current_game_state, ending);

    if (Score_Calculator.qualifiesForHallOfFame(score, this.hall_of_fame)) {
      this.hall_of_fame = Score_Calculator.addToHallOfFame(
        this.hall_of_fame,
        player_name,
        score,
        ending
      );
      return true;
    }

    return false;
  }

  /**
   * Get current hall of fame
   */
  getHallOfFame(): HallOfFameEntry[] {
    return this.hall_of_fame;
  }

  /**
   * Set hall of fame (for loading from storage)
   */
  setHallOfFame(entries: HallOfFameEntry[]): void {
    this.hall_of_fame = entries;
  }

  /**
   * Get current game state
   */
  getCurrentGameState(): Game_State | null {
    return this.current_game_state;
  }

  /**
   * End current game
   */
  endGame(): void {
    this.current_game_state = null;
  }

  /**
   * Check if a game is in progress
   */
  hasGameInProgress(): boolean {
    return this.current_game_state !== null && !this.isGameOver();
  }
}
