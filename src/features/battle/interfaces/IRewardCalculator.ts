// src/features/battle/interfaces/IRewardCalculator.ts
import type { BattleOrbling } from '../services/BattleStateService';
import type { LevelUpResult } from './IGameDataManager';

/**
 * Interface for reward calculation operations
 * Abstracts the reward calculation logic to follow Single Responsibility Principle
 */
export interface IRewardCalculator {
  /**
   * Calculate rewards for a battle victory
   * @param playerParty The player's party that participated in battle
   * @returns Object containing reward information
   */
  calculateVictoryRewards(playerParty: BattleOrbling[]): {
    xpRewards: number;
    rpRewards: number;
    rewardsInput: Array<{
      orblingId: number;
      xpGained: number;
      rpGained: number;
    }>;
  };

  /**
   * Process level up results from awarded rewards
   * @param levelUpResults The level up results from awarding rewards
   * @param totalXp Total XP awarded
   * @param totalRp Total RP awarded
   * @returns Formatted battle outcome
   */
  processLevelUpResults(
    levelUpResults: LevelUpResult[],
    totalXp: number,
    totalRp: number
  ): {
    totalXpAwarded: number;
    totalRpAwarded: number;
    individualResults: LevelUpResult[];
  };
}
