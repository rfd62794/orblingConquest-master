// src/features/battle/interfaces/IBattleStateManager.ts
import type { BattleOutcome } from '../services/BattleStateService';

/**
 * Interface for battle state management operations
 * Abstracts the battle state actions to follow Dependency Inversion Principle
 */
export interface IBattleStateManager {
  /**
   * Sets the battle outcome in the battle state
   * @param outcome The battle outcome to set
   */
  setBattleOutcome(outcome: BattleOutcome): void;
}
