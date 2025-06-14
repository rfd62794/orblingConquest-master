// src/features/battle/services/BattleOutcomeFactory.ts
import type { GameDataContextType } from '../../../shared/contexts/GameDataContext';
import type { BattleActions } from './BattleStateService';
import { BattleOutcomeProcessor } from './BattleOutcomeProcessor';
import { RewardCalculator } from './RewardCalculator';
import { BattleNotificationService } from './BattleNotificationService';
import { BattleStateAdapter } from './BattleStateAdapter';
import type { IGameDataManager } from '../interfaces/IGameDataManager';

/**
 * Factory for creating BattleOutcomeProcessor instances
 * Follows the Factory pattern to simplify creation of complex objects
 */
export class BattleOutcomeFactory {
  /**
   * Create a BattleOutcomeProcessor with all its dependencies
   * @param gameDataManager Game data manager from context
   * @param toast Toast function from UI library
   * @param battleActions Battle actions from state
   * @returns A fully configured BattleOutcomeProcessor
   */
  public static createBattleOutcomeProcessor(
    gameDataManager: Pick<GameDataContextType, 'awardBattleRewards' | 'updatePlayerOrblingBattleStats' | 'incrementCurrentAreaWins' | 'saveGame'>,
    toast: (options: { title: string; description?: string; variant?: "default" | "destructive", duration?: number }) => void,
    battleActions: BattleActions
  ): BattleOutcomeProcessor {
    // Create the reward calculator
    const rewardCalculator = new RewardCalculator();
    
    // Create the notification service
    const notificationService = new BattleNotificationService(toast);
    
    // Create the battle state adapter
    const battleStateAdapter = new BattleStateAdapter(battleActions);
    
    // Create a game data manager adapter that implements IGameDataManager
    const gameDataManagerAdapter: IGameDataManager = {
      awardBattleRewards: gameDataManager.awardBattleRewards,
      updatePlayerOrblingBattleStats: gameDataManager.updatePlayerOrblingBattleStats,
      incrementCurrentAreaWins: gameDataManager.incrementCurrentAreaWins,
      saveGame: gameDataManager.saveGame
    };
    
    // Create and return the battle outcome processor
    return new BattleOutcomeProcessor(
      gameDataManagerAdapter,
      notificationService,
      battleStateAdapter,
      rewardCalculator
    );
  }
}
