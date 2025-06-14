// src/features/battle/services/BattleOutcomeProcessor.ts
import type { Orbling, BattleOutcome } from './BattleStateService';
import type { IGameDataManager } from '../interfaces/IGameDataManager';
import type { INotificationService } from '../interfaces/INotificationService';
import type { IBattleStateManager } from '../interfaces/IBattleStateManager';
import type { IRewardCalculator } from '../interfaces/IRewardCalculator';

/**
 * Main service for processing battle outcomes
 * Uses dependency injection to follow SOLID principles
 */
export class BattleOutcomeProcessor {
  private gameDataManager: IGameDataManager;
  private notificationService: INotificationService;
  private battleStateManager: IBattleStateManager;
  private rewardCalculator: IRewardCalculator;

  /**
   * Constructor for BattleOutcomeProcessor
   * @param gameDataManager Game data manager implementation
   * @param notificationService Notification service implementation
   * @param battleStateManager Battle state manager implementation
   * @param rewardCalculator Reward calculator implementation
   */
  constructor(
    gameDataManager: IGameDataManager,
    notificationService: INotificationService,
    battleStateManager: IBattleStateManager,
    rewardCalculator: IRewardCalculator
  ) {
    this.gameDataManager = gameDataManager;
    this.notificationService = notificationService;
    this.battleStateManager = battleStateManager;
    this.rewardCalculator = rewardCalculator;
  }

  /**
   * Process the conclusion of a battle
   * @param gameOverState The state of the game over (player_win or enemy_win)
   * @param playerPartyFromBattle The player's party from the battle
   * @returns The battle outcome or null
   */
  public processBattleConclusion(
    gameOverState: "player_win" | "enemy_win",
    playerPartyFromBattle: Orbling[],
  ): BattleOutcome | null {
    console.log("[BattleOutcomeProcessor] processBattleConclusion called with:", gameOverState);
    let outcome: BattleOutcome | null = null;

    if (gameOverState === "player_win") {
      this.gameDataManager.incrementCurrentAreaWins();
      
      // Calculate rewards using the reward calculator
      const { xpRewards, rpRewards, rewardsInput } = 
        this.rewardCalculator.calculateVictoryRewards(playerPartyFromBattle);
      
      console.log("[BattleOutcomeProcessor] Rewards input for player_win:", JSON.stringify(rewardsInput));

      // Award rewards and get level up results
      const levelUpResults = this.gameDataManager.awardBattleRewards(rewardsInput);
      console.log("[BattleOutcomeProcessor] Level up results from awardBattleRewards:", JSON.stringify(levelUpResults));

      // Process level up results
      const processedResults = this.rewardCalculator.processLevelUpResults(
        levelUpResults,
        xpRewards,
        rpRewards
      );
      
      // Ensure the outcome has the correct type structure
      outcome = {
        totalXpAwarded: processedResults.totalXpAwarded,
        totalRpAwarded: processedResults.totalRpAwarded,
        individualResults: processedResults.individualResults
      };

      // Notify the player of victory
      this.notificationService.notify({ 
        title: "Victory!", 
        description: "You won the battle and gained rewards!" 
      });
    } else if (gameOverState === "enemy_win") {
      // Create a default outcome for defeat with properly typed empty array
      outcome = { 
        totalXpAwarded: 0, 
        totalRpAwarded: 0, 
        individualResults: [] as import('../interfaces/IGameDataManager').LevelUpResult[] 
      };
      
      // Notify the player of defeat
      this.notificationService.notify({ 
        title: "Defeat!", 
        description: "Your party was defeated.", 
        variant: "destructive" 
      });
    }

    // Update battle stats for each orbling in the party
    playerPartyFromBattle.forEach(p => {
      this.gameDataManager.updatePlayerOrblingBattleStats(p.id, p.currentHp, p.currentMp);
    });

    if (outcome) {
      console.log("[BattleOutcomeProcessor] Setting battle outcome in store:", JSON.stringify(outcome));
      // Update the battle state with the outcome
      this.battleStateManager.setBattleOutcome(outcome);
      // Save the game
      this.gameDataManager.saveGame();
    } else {
      console.warn("[BattleOutcomeProcessor] Outcome was null, not setting in store.");
    }
    
    return outcome;
  }
}
