// src/features/battle/services/RewardCalculator.ts
import type { BattleOrbling } from './BattleStateService';
import type { IRewardCalculator } from '../interfaces/IRewardCalculator';
import type { LevelUpResult } from '../interfaces/IGameDataManager';
import { XP_REWARD_PER_BATTLE, RP_REWARD_PER_BATTLE } from '../data/battleConstants';

/**
 * Concrete implementation of IRewardCalculator
 * Handles calculation of battle rewards following Single Responsibility Principle
 */
export class RewardCalculator implements IRewardCalculator {
  /**
   * Calculate rewards for a battle victory
   * @param playerParty The player's party that participated in battle
   * @returns Object containing reward information
   */
  public calculateVictoryRewards(playerParty: BattleOrbling[]) {
    const xpPerOrbling = XP_REWARD_PER_BATTLE;
    const rpPerOrbling = RP_REWARD_PER_BATTLE;
    
    const rewardsInput = playerParty.map(p => ({ 
      orblingId: p.id, 
      xpGained: xpPerOrbling, 
      rpGained: rpPerOrbling 
    }));
    
    return {
      xpRewards: xpPerOrbling * playerParty.length,
      rpRewards: rpPerOrbling * playerParty.length,
      rewardsInput
    };
  }

  /**
   * Process level up results from awarded rewards
   * @param levelUpResults The level up results from awarding rewards
   * @param totalXp Total XP awarded
   * @param totalRp Total RP awarded
   * @returns Formatted battle outcome
   */
  public processLevelUpResults(
    levelUpResults: LevelUpResult[],
    totalXp: number,
    totalRp: number
  ) {
    return {
      totalXpAwarded: totalXp,
      totalRpAwarded: totalRp,
      individualResults: levelUpResults
    };
  }
}
