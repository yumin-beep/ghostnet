// GhostNet Terminal-Shell Entry Point
// Initialize and wire together all terminal components

export { Terminal_Grid } from './terminal/grid';
export { SGR_Parser } from './terminal/parser';
export { Command_Router } from './shell/router';
export {
  getAppMode,
  shouldExitChat,
  shouldExitDoor,
  shouldExitBoardList,
  isBoardPostDigit,
  getBoardPostNumber,
  shouldReturnToBoard,
} from './shell/routing-decisions';
export type { AppMode, ScreenContext } from './shell/routing-decisions';
export { Audio_Synthesizer } from './audio/synthesizer';

// Door Game exports
export { Door_Game } from './door/door-game';
export { Game_State_Factory, Game_State_Validator, Game_State_Updater } from './door/game-state';
export { Action_Handler } from './door/action-handler';
export { Combat_System, CombatState } from './door/combat-system';
export { Ending_Resolver } from './door/ending-resolver';
export { Score_Calculator } from './door/score-calculator';
export type { Game_State, EndingCode, ItemId } from './door/door-models';
