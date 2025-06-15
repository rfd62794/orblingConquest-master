import { BattleFlowService } from '../BattleFlowService';
import { useBattleStateStore, type Orbling } from '../BattleStateService';
import { useBattleUIStateStore } from '../BattleUIStateStore';
import { BattleOutcomeProcessor } from '../BattleOutcomeProcessor';
import { BattleOutcomeFactory } from '../BattleOutcomeFactory';

// Mock dependencies
jest.mock('../BattleStateService', () => {
  const mockState = {
    playerParty: [],
    enemyParty: [],
    battleLog: [],
    turnQueue: [],
    currentTurnIndex: 0,
    gameOver: null,
    battleOutcome: null,
    activePlayerOrbling: null,
    currentActorId: null,
    roundCount: 1,
    actionTimeout: null,
    gameOverRef: null,
  };

  const mockActions = {
    resetBattleState: jest.fn(),
    setPlayerParty: jest.fn((party) => { mockState.playerParty = party; }),
    setEnemyParty: jest.fn((party) => { mockState.enemyParty = party; }),
    addLogMessage: jest.fn(),
    setTurnQueue: jest.fn((queue) => { mockState.turnQueue = queue; }),
    setRoundCount: jest.fn((count) => { mockState.roundCount = count; }),
    setCurrentTurnIndex: jest.fn((index) => { mockState.currentTurnIndex = index; }),
    setCurrentActorId: jest.fn((id) => { mockState.currentActorId = id; }),
    setGameOver: jest.fn((state) => { mockState.gameOver = state; }),
    setBattleOutcome: jest.fn((outcome) => { mockState.battleOutcome = outcome; }),
    setActivePlayerOrbling: jest.fn(),
    clearBattleLog: jest.fn(),
    setOrblingDefending: jest.fn(),
    setActionTimeout: jest.fn(),
    clearActionTimeout: jest.fn(),
    setGameOverRef: jest.fn(),
  };

  return {
    useBattleStateStore: jest.fn(() => ({ ...mockState, ...mockActions })),
  };
});

jest.mock('../BattleUIStateStore', () => {
  const mockUIState = {
    selectedTarget: null,
    isTargeting: false,
    showActionButtons: false,
    isProcessingTurn: false,
  };

  const mockUIActions = {
    setSelectedTarget: jest.fn(),
    setIsTargeting: jest.fn((value) => { mockUIState.isTargeting = value; }),
    setShowActionButtons: jest.fn((value) => { mockUIState.showActionButtons = value; }),
    resetBattleUIState: jest.fn(),
    setIsProcessingTurn: jest.fn((value) => { mockUIState.isProcessingTurn = value; }),
  };

  return {
    useBattleUIStateStore: {
      getState: jest.fn(() => ({ ...mockUIState, ...mockUIActions })),
    },
  };
});

jest.mock('../BattleOutcomeFactory', () => ({
  BattleOutcomeFactory: {
    createBattleOutcomeProcessor: jest.fn(() => ({
      processBattleConclusion: jest.fn(),
    })),
  },
}));

describe('BattleFlowService', () => {
  let battleFlowService: BattleFlowService;
  let mockBattleStore: ReturnType<typeof useBattleStateStore>;
  let mockGameDataManager: any;
  let mockToast: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockBattleStore = useBattleStateStore();
    mockGameDataManager = {
      awardBattleRewards: jest.fn(),
      updatePlayerOrblingBattleStats: jest.fn(),
      incrementCurrentAreaWins: jest.fn(),
      saveGame: jest.fn(),
    };
    mockToast = jest.fn();

    battleFlowService = new BattleFlowService(
      () => mockBattleStore,
      mockBattleStore,
      mockGameDataManager,
      mockToast,
      useBattleUIStateStore
    );
  });

  describe('startBattle', () => {
    it('should initialize battle with valid player and enemy parties', () => {
      // Arrange
      const playerParty: Orbling[] = [
        { id: 'player1', name: 'Player 1', isPlayer: true, currentHp: 100, spd: 10 } as Orbling,
      ];
      const enemyParty: Orbling[] = [
        { id: 'enemy1', name: 'Enemy 1', isPlayer: false, currentHp: 100, spd: 5 } as Orbling,
      ];

      // Act
      const result = battleFlowService.startBattle(playerParty, enemyParty);

      // Assert
      expect(result).toBe(true);
      expect(mockBattleStore.resetBattleState).toHaveBeenCalled();
      expect(mockBattleStore.setPlayerParty).toHaveBeenCalledWith(playerParty);
      expect(mockBattleStore.setEnemyParty).toHaveBeenCalledWith(enemyParty);
      expect(mockBattleStore.setTurnQueue).toHaveBeenCalled();
      expect(mockBattleStore.setRoundCount).toHaveBeenCalledWith(1);
      expect(mockBattleStore.setCurrentTurnIndex).toHaveBeenCalledWith(0);
      expect(mockBattleStore.setCurrentActorId).toHaveBeenCalledWith('player1'); // Faster orbling goes first
      expect(mockBattleStore.addLogMessage).toHaveBeenCalled();
    });

    it('should handle empty player party and set game over to enemy win', () => {
      // Arrange
      const playerParty: Orbling[] = [];
      const enemyParty: Orbling[] = [
        { id: 'enemy1', name: 'Enemy 1', isPlayer: false, currentHp: 100, spd: 5 } as Orbling,
      ];

      // Act
      const result = battleFlowService.startBattle(playerParty, enemyParty);

      // Assert
      expect(result).toBe(false);
      expect(mockBattleStore.setGameOver).toHaveBeenCalledWith('enemy_win');
      expect(mockBattleStore.addLogMessage).toHaveBeenCalled();
    });

    it('should handle empty enemy party and set game over to player win', () => {
      // Arrange
      const playerParty: Orbling[] = [
        { id: 'player1', name: 'Player 1', isPlayer: true, currentHp: 100, spd: 10 } as Orbling,
      ];
      const enemyParty: Orbling[] = [];

      // Act
      const result = battleFlowService.startBattle(playerParty, enemyParty);

      // Assert
      expect(result).toBe(false);
      expect(mockBattleStore.setGameOver).toHaveBeenCalledWith('player_win');
      expect(mockBattleStore.addLogMessage).toHaveBeenCalled();
    });
  });

  describe('advanceTurn', () => {
    it('should advance to the next turn in the queue', () => {
      // Arrange
      const playerOrbling: Orbling = { id: 'player1', name: 'Player 1', isPlayer: true, currentHp: 100, spd: 10 } as Orbling;
      const enemyOrbling: Orbling = { id: 'enemy1', name: 'Enemy 1', isPlayer: false, currentHp: 100, spd: 5 } as Orbling;
      
      mockBattleStore.playerParty = [playerOrbling];
      mockBattleStore.enemyParty = [enemyOrbling];
      mockBattleStore.turnQueue = [playerOrbling, enemyOrbling];
      mockBattleStore.currentTurnIndex = 0;
      mockBattleStore.currentActorId = 'player1';

      // Act
      battleFlowService.advanceTurn();

      // Assert
      expect(mockBattleStore.setCurrentTurnIndex).toHaveBeenCalledWith(1);
      expect(mockBattleStore.setCurrentActorId).toHaveBeenCalledWith('enemy1');
    });

    it('should start a new round when reaching the end of the turn queue', () => {
      // Arrange
      const playerOrbling: Orbling = { id: 'player1', name: 'Player 1', isPlayer: true, currentHp: 100, spd: 10 } as Orbling;
      const enemyOrbling: Orbling = { id: 'enemy1', name: 'Enemy 1', isPlayer: false, currentHp: 100, spd: 5 } as Orbling;
      
      mockBattleStore.playerParty = [playerOrbling];
      mockBattleStore.enemyParty = [enemyOrbling];
      mockBattleStore.turnQueue = [playerOrbling, enemyOrbling];
      mockBattleStore.currentTurnIndex = 1; // Last turn in the queue
      mockBattleStore.currentActorId = 'enemy1';
      mockBattleStore.roundCount = 1;

      // Act
      battleFlowService.advanceTurn();

      // Assert
      expect(mockBattleStore.addLogMessage).toHaveBeenCalledWith('Round 1 ended.');
      expect(mockBattleStore.setRoundCount).toHaveBeenCalledWith(2);
      expect(mockBattleStore.setTurnQueue).toHaveBeenCalled();
      expect(mockBattleStore.setCurrentTurnIndex).toHaveBeenCalledWith(0);
      expect(mockBattleStore.addLogMessage).toHaveBeenCalledWith('Round 2 begins!');
    });
  });

  describe('checkGameOverConditions', () => {
    it('should detect player win when all enemies are defeated', () => {
      // Arrange
      const playerOrbling: Orbling = { id: 'player1', name: 'Player 1', isPlayer: true, currentHp: 100 } as Orbling;
      const enemyOrbling: Orbling = { id: 'enemy1', name: 'Enemy 1', isPlayer: false, currentHp: 0 } as Orbling;
      
      mockBattleStore.playerParty = [playerOrbling];
      mockBattleStore.enemyParty = [enemyOrbling];
      mockBattleStore.gameOver = null;

      // Act
      const result = battleFlowService.checkGameOverConditions();

      // Assert
      expect(result).toBe(true);
      expect(mockBattleStore.setGameOver).toHaveBeenCalledWith('player_win');
      expect(mockBattleStore.addLogMessage).toHaveBeenCalledWith('All enemies defeated! Player wins!');
    });

    it('should detect enemy win when all player orblings are defeated', () => {
      // Arrange
      const playerOrbling: Orbling = { id: 'player1', name: 'Player 1', isPlayer: true, currentHp: 0 } as Orbling;
      const enemyOrbling: Orbling = { id: 'enemy1', name: 'Enemy 1', isPlayer: false, currentHp: 100 } as Orbling;
      
      mockBattleStore.playerParty = [playerOrbling];
      mockBattleStore.enemyParty = [enemyOrbling];
      mockBattleStore.gameOver = null;

      // Act
      const result = battleFlowService.checkGameOverConditions();

      // Assert
      expect(result).toBe(true);
      expect(mockBattleStore.setGameOver).toHaveBeenCalledWith('enemy_win');
      expect(mockBattleStore.addLogMessage).toHaveBeenCalledWith('All player Orblings defeated! Enemy wins!');
    });

    it('should return true without changes if game is already over', () => {
      // Arrange
      mockBattleStore.gameOver = 'player_win';
      mockBattleStore.battleOutcome = { type: 'victory', rewards: {} };

      // Act
      const result = battleFlowService.checkGameOverConditions();

      // Assert
      expect(result).toBe(true);
      expect(mockBattleStore.setGameOver).not.toHaveBeenCalled();
    });
  });
});
