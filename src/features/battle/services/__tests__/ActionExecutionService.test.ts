import { ActionExecutionService } from '../ActionExecutionService';
import { useBattleStateStore, type Orbling } from '../BattleStateService';
import { useBattleUIStateStore } from '../BattleUIStateStore';
import { getOrblingWithLatestStatsUtil } from '@/lib/battleUtils';

// Mock dependencies
jest.mock('@/lib/battleUtils', () => ({
  getOrblingWithLatestStatsUtil: jest.fn((orbling, playerParty, enemyParty) => {
    // Simple implementation that returns the orbling from the appropriate party
    if (orbling.isPlayer) {
      return playerParty.find(p => p.id === orbling.id) || null;
    } else {
      return enemyParty.find(e => e.id === orbling.id) || null;
    }
  }),
}));

jest.mock('../BattleStateService', () => {
  const mockState = {
    playerParty: [],
    enemyParty: [],
    battleLog: [],
  };

  const mockActions = {
    addLogMessage: jest.fn(),
    updateOrblingHpInParty: jest.fn(),
    setOrblingDefending: jest.fn(),
  };

  return {
    useBattleStateStore: jest.fn(() => ({ ...mockState, ...mockActions })),
  };
});

jest.mock('../BattleUIStateStore', () => ({
  useBattleUIStateStore: {
    getState: jest.fn(() => ({
      setIsProcessingTurn: jest.fn(),
    })),
  },
}));

describe('ActionExecutionService', () => {
  let actionExecutionService: ActionExecutionService;
  let mockBattleStore: ReturnType<typeof useBattleStateStore>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockBattleStore = useBattleStateStore();
    
    // Set up test data
    mockBattleStore.playerParty = [
      { id: 'player1', name: 'Player 1', isPlayer: true, currentHp: 100, atk: 20, def: 10, defending: false } as Orbling,
    ];
    
    mockBattleStore.enemyParty = [
      { id: 'enemy1', name: 'Enemy 1', isPlayer: false, currentHp: 80, atk: 15, def: 8, defending: false } as Orbling,
    ];

    actionExecutionService = new ActionExecutionService(
      () => mockBattleStore,
      mockBattleStore,
      useBattleUIStateStore
    );
  });

  describe('performAttackLogic', () => {
    it('should calculate and apply damage correctly for a basic attack', () => {
      // Arrange
      const attacker = mockBattleStore.playerParty[0];
      const target = mockBattleStore.enemyParty[0];
      const expectedDamage = attacker.atk - target.def; // 20 - 8 = 12

      // Mock the updateOrblingHpInParty to return false (target not defeated)
      mockBattleStore.updateOrblingHpInParty = jest.fn().mockReturnValue(false);

      // Act
      actionExecutionService.performAttackLogic(attacker, target);

      // Assert
      expect(mockBattleStore.addLogMessage).toHaveBeenCalledWith(
        `${attacker.name} attacks ${target.name} for ${expectedDamage} damage!`
      );
      expect(mockBattleStore.updateOrblingHpInParty).toHaveBeenCalledWith(
        target.id, expectedDamage, target.isPlayer
      );
    });

    it('should handle defending targets with reduced damage', () => {
      // Arrange
      const attacker = mockBattleStore.playerParty[0];
      const target = { ...mockBattleStore.enemyParty[0], defending: true };
      mockBattleStore.enemyParty = [target];
      
      const baseDamage = attacker.atk - target.def; // 20 - 8 = 12
      const reducedDamage = Math.floor(baseDamage / 2); // 12 / 2 = 6

      // Mock the updateOrblingHpInParty to return false (target not defeated)
      mockBattleStore.updateOrblingHpInParty = jest.fn().mockReturnValue(false);

      // Act
      actionExecutionService.performAttackLogic(attacker, target);

      // Assert
      expect(mockBattleStore.addLogMessage).toHaveBeenCalledWith(
        `${attacker.name} attacks ${target.name} for ${reducedDamage} damage! (defending: reduced to ${reducedDamage})`
      );
      expect(mockBattleStore.setOrblingDefending).toHaveBeenCalledWith(
        target.id, target.isPlayer, false
      );
      expect(mockBattleStore.updateOrblingHpInParty).toHaveBeenCalledWith(
        target.id, reducedDamage, target.isPlayer
      );
    });

    it('should ensure minimum damage of 1 even when defense is higher than attack', () => {
      // Arrange
      const attacker = { ...mockBattleStore.playerParty[0], atk: 5 };
      mockBattleStore.playerParty = [attacker];
      
      const target = { ...mockBattleStore.enemyParty[0], def: 20 };
      mockBattleStore.enemyParty = [target];
      
      // Mock the updateOrblingHpInParty to return false (target not defeated)
      mockBattleStore.updateOrblingHpInParty = jest.fn().mockReturnValue(false);

      // Act
      actionExecutionService.performAttackLogic(attacker, target);

      // Assert
      expect(mockBattleStore.addLogMessage).toHaveBeenCalledWith(
        `${attacker.name} attacks ${target.name} for 1 damage!`
      );
      expect(mockBattleStore.updateOrblingHpInParty).toHaveBeenCalledWith(
        target.id, 1, target.isPlayer
      );
    });

    it('should handle defeated attackers', () => {
      // Arrange
      const attacker = { ...mockBattleStore.playerParty[0], currentHp: 0 };
      mockBattleStore.playerParty = [attacker];
      
      const target = mockBattleStore.enemyParty[0];

      // Act
      actionExecutionService.performAttackLogic(attacker, target);

      // Assert
      expect(mockBattleStore.addLogMessage).toHaveBeenCalledWith(
        `${attacker.name} is defeated and cannot attack.`
      );
      expect(mockBattleStore.updateOrblingHpInParty).not.toHaveBeenCalled();
    });

    it('should handle defeated targets', () => {
      // Arrange
      const attacker = mockBattleStore.playerParty[0];
      const target = { ...mockBattleStore.enemyParty[0], currentHp: 0 };
      mockBattleStore.enemyParty = [target];

      // Act
      actionExecutionService.performAttackLogic(attacker, target);

      // Assert
      expect(mockBattleStore.addLogMessage).toHaveBeenCalledWith(
        `${target.name} is already defeated.`
      );
      expect(mockBattleStore.updateOrblingHpInParty).not.toHaveBeenCalled();
    });

    it('should handle missing targets', () => {
      // Arrange
      const attacker = mockBattleStore.playerParty[0];
      const target = { id: 'nonexistent', name: 'Missing Target', isPlayer: false } as Orbling;
      
      // Mock getOrblingWithLatestStatsUtil to return null for the target
      (getOrblingWithLatestStatsUtil as jest.Mock).mockImplementationOnce((orbling) => {
        if (orbling.id === attacker.id) return attacker;
        return null;
      });

      // Act
      actionExecutionService.performAttackLogic(attacker, target);

      // Assert
      expect(mockBattleStore.addLogMessage).toHaveBeenCalledWith(
        `Target ${target.name} not found or invalid for attack.`
      );
      expect(mockBattleStore.updateOrblingHpInParty).not.toHaveBeenCalled();
    });
  });
});
