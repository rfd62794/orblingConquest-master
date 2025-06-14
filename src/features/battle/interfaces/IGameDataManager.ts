// src/features/battle/interfaces/IGameDataManager.ts

/**
 * Interface for game data management operations
 * Abstracts the game data context to follow Dependency Inversion Principle
 */
export interface RewardInput {
  orblingId: number;
  xpGained: number;
  rpGained: number;
}

export interface LevelUpResult {
  id: number;
  name: string;
  oldLevel: number;
  newLevel: number;
  didLevelUp: boolean;
  newStats: {
    hp: number; mp: number; atk: number; def: number; matk: number; mdef: number; spd: number;
  };
  xpGained: number;
  rpGained: number;
}

export interface IGameDataManager {
  awardBattleRewards(rewardsInput: RewardInput[]): LevelUpResult[];
  updatePlayerOrblingBattleStats(orblingId: number, currentHp: number, currentMp: number): void;
  incrementCurrentAreaWins(): void;
  saveGame(): void;
}
