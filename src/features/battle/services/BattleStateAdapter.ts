// src/features/battle/services/BattleStateAdapter.ts
import type { BattleOutcome, BattleActions } from './BattleStateService';
import type { IBattleStateManager } from '../interfaces/IBattleStateManager';

/**
 * Concrete implementation of IBattleStateManager
 * Adapts the battle actions to the IBattleStateManager interface
 * following Adapter pattern and Dependency Inversion Principle
 */
export class BattleStateAdapter implements IBattleStateManager {
  private battleActions: BattleActions;

  /**
   * Constructor for BattleStateAdapter
   * @param battleActions Battle actions from BattleStateService
   */
  constructor(battleActions: BattleActions) {
    this.battleActions = battleActions;
  }

  /**
   * Sets the battle outcome in the battle state
   * @param outcome The battle outcome to set
   */
  public setBattleOutcome(outcome: BattleOutcome): void {
    this.battleActions.setBattleOutcome(outcome);
  }
}
