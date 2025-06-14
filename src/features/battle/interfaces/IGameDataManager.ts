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
  orblingId: number;
  previousLevel: number;
  newLevel: number;
  levelGained: number;
}

export interface IGameDataManager {
  awardBattleRewards(rewardsInput: RewardInput[]): LevelUpResult[];
  updatePlayerOrblingBattleStats(orblingId: number, currentHp: number, currentMp: number): void;
  incrementCurrentAreaWins(): void;
  saveGame(): void;
}
