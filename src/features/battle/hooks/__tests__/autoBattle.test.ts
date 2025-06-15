import { renderHook, act } from '@testing-library/react';
import { useBattleLogic } from '../useBattleOrchestrator';

// Mock the dependencies
jest.mock('react', () => {
  const originalReact = jest.requireActual('react');
  return {
    ...originalReact,
    useState: jest.fn().mockImplementation(originalReact.useState),
    useEffect: jest.fn().mockImplementation(originalReact.useEffect),
    useCallback: jest.fn().mockImplementation(originalReact.useCallback),
    useMemo: jest.fn().mockImplementation(originalReact.useMemo),
    useRef: jest.fn().mockImplementation(originalReact.useRef)
  };
});

jest.mock('../../../../shared/contexts/GameDataContext', () => ({
  useGameData: jest.fn(() => ({
    isGameLoaded: true,
    gameData: {
      playerOrblings: [
        { id: 1, name: 'Player Orbling 1', currentHp: 100, maxHp: 100 }
      ],
      enemies: [],
    },
    updateOrblingName: jest.fn(),
  })),
}));

jest.mock('../../../../shared/hooks/use-toast', () => ({
  useToast: jest.fn(() => ({
    toast: jest.fn(),
  })),
}));

// Mock the battle constants
jest.mock('../../../battle/data/battleConstants', () => ({
  AUTO_BATTLE_ACTION_DELAY: 10, // Use a small delay for faster tests
}));

// Mock the Zustand stores
jest.mock('../../../battle/services/BattleStateService', () => {
  const mockPlayerOrbling = { id: 1, name: 'Player Orbling 1', isPlayer: true, currentHp: 100, maxHp: 100 };
  const mockEnemyOrbling = { id: 2, name: 'Enemy Orbling 1', isPlayer: false, currentHp: 100, maxHp: 100 };
  
  const mockStore = {
    playerParty: [mockPlayerOrbling],
    enemyParty: [mockEnemyOrbling],
    battleLog: [],
    turnQueue: [mockPlayerOrbling, mockEnemyOrbling],
    currentTurnIndex: 0,
    gameOver: null,
    battleOutcome: null,
    activePlayerOrbling: mockPlayerOrbling,
    roundCount: 1,
    actionTimeout: null,
    setActionTimeout: jest.fn(),
    clearActionTimeout: jest.fn(),
    resetBattleState: jest.fn(),
    setActivePlayerOrbling: jest.fn(),
    setTurnQueue: jest.fn(),
    setCurrentTurnIndex: jest.fn(),
    setPlayerParty: jest.fn(),
    setEnemyParty: jest.fn(),
    clearBattleLog: jest.fn(),
    setRoundCount: jest.fn(),
    setGameOver: jest.fn(),
    setBattleOutcome: jest.fn(),
    addLogMessage: jest.fn(),
    updateOrblingHpInParty: jest.fn(),
    initializeBattleParties: jest.fn(),
  };

  // Create a mock implementation that includes getState
  const mockUseBattleStateStore = jest.fn(() => mockStore);
  // Add getState as a property to the function
  Object.defineProperty(mockUseBattleStateStore, 'getState', {
    value: jest.fn(() => mockStore)
  });

  return {
    useBattleStateStore: mockUseBattleStateStore,
  };
});

jest.mock('../../../battle/services/BattleUIStateStore', () => {
  const mockUIStore = {
    selectedTarget: null,
    isTargeting: false,
    showActionButtons: true,
    isProcessingTurn: false,
    setSelectedTarget: jest.fn(),
    setIsTargeting: jest.fn(),
    setShowActionButtons: jest.fn(),
    setIsProcessingTurn: jest.fn(),
  };

  // Create a mock implementation that includes getState
  const mockUseBattleUIStateStore = jest.fn(() => mockUIStore);
  // Add getState as a property to the function
  Object.defineProperty(mockUseBattleUIStateStore, 'getState', {
    value: jest.fn(() => mockUIStore)
  });

  return {
    useBattleUIStateStore: mockUseBattleUIStateStore,
  };
});

jest.mock('../../../settings/useSettingsStore', () => {
  const mockSettings = {
    isAutoBattleEnabled: false,
    setIsAutoBattleEnabled: jest.fn(),
  };
  
  const mockUseSettingsStore = jest.fn((selector) => {
    if (typeof selector === 'function') {
      return selector(mockSettings);
    }
    return mockSettings;
  });
  
  return {
    useSettingsStore: mockUseSettingsStore,
  };
});

// Mock the services
jest.mock('../../../battle/services/BattleInitializationService', () => ({
  BattleInitializationService: {
    initializeBattle: jest.fn(() => ({
      success: true,
      playerParty: [{ id: 1, name: 'Player Orbling 1', isPlayer: true, currentHp: 100, maxHp: 100 }],
      enemyParty: [{ id: 2, name: 'Enemy Orbling 1', isPlayer: false, currentHp: 100, maxHp: 100 }],
    })),
  },
}));

jest.mock('../../../battle/services/BattleFlowService', () => {
  return {
    BattleFlowService: jest.fn().mockImplementation(() => ({
      startBattle: jest.fn(() => true),
      advanceTurn: jest.fn(),
      checkGameOverConditions: jest.fn(),
    })),
  };
});

jest.mock('../../../battle/services/ActionExecutionService', () => {
  return {
    ActionExecutionService: jest.fn().mockImplementation(() => ({
      performAttackLogic: jest.fn(),
    })),
  };
});

jest.mock('../../../battle/services/BattleOutcomeService', () => {
  return {
    BattleOutcomeService: jest.fn().mockImplementation(() => ({
      processBattleConclusion: jest.fn(),
    })),
  };
});

describe('Auto Battle System', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    
    // Reset the mock state of the stores
    const battleStore = require('../../../battle/services/BattleStateService').useBattleStateStore();
    const uiStore = require('../../../battle/services/BattleUIStateStore').useBattleUIStateStore();
    const settingsStore = require('../../../settings/useSettingsStore').useSettingsStore();
    
    // Reset mock functions
    battleStore.setCurrentTurnIndex.mockReset();
    uiStore.setIsProcessingTurn.mockReset();
    settingsStore.setIsAutoBattleEnabled.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should initialize battle correctly', () => {
    const { result } = renderHook(() => useBattleLogic());
    
    act(() => {
      result.current.resetAndInitializeBattle();
    });
    
    // Verify that the battle initialization service was called
    expect(require('../../../battle/services/BattleInitializationService').BattleInitializationService.initializeBattle).toHaveBeenCalled();
    
    // Verify that the battle state was initialized
    const battleStore = require('../../../battle/services/BattleStateService').useBattleStateStore();
    expect(battleStore.initializeBattleParties).toHaveBeenCalled();
  });

  it('should toggle auto battle mode', () => {
    const { result } = renderHook(() => useBattleLogic());
    
    // Get the mock stores
    const settingsStore = require('../../../settings/useSettingsStore').useSettingsStore();
    const uiStore = require('../../../battle/services/BattleUIStateStore').useBattleUIStateStore();
    
    // Initially auto battle should be disabled
    expect(result.current.isAutoBattleEnabled).toBe(false);
    
    // Toggle auto battle on
    act(() => {
      result.current.toggleAutoBattle();
    });
    
    // Verify that auto battle was enabled
    expect(settingsStore.setIsAutoBattleEnabled).toHaveBeenCalledWith(true);
    
    // Verify that action buttons are hidden in auto battle mode
    expect(uiStore.setShowActionButtons).toHaveBeenCalledWith(false);
  });

  it('should advance turns in auto battle mode', async () => {
    const { result } = renderHook(() => useBattleLogic());
    
    // Get the mock stores
    const battleStore = require('../../../battle/services/BattleStateService').useBattleStateStore();
    const settingsStore = require('../../../settings/useSettingsStore').useSettingsStore();
    
    // Mock the auto battle being enabled
    settingsStore.isAutoBattleEnabled = true;
    
    // Initialize battle
    act(() => {
      result.current.initializeBattle();
    });
    
    // Simulate a player turn in auto battle mode
    act(() => {
      // Fast-forward timers to trigger auto battle action
      jest.advanceTimersByTime(20); // More than AUTO_BATTLE_ACTION_DELAY
    });
    
    // Verify that the turn was advanced
    expect(battleStore.setCurrentTurnIndex).toHaveBeenCalled();
    
    // Verify that a log message was added for the auto battle action
    expect(battleStore.addLogMessage).toHaveBeenCalledWith(expect.stringContaining('Auto-Battle'));
  });

  it('should properly reset processing lock when auto battle is disabled', () => {
    const { result } = renderHook(() => useBattleLogic());
    
    // Get the mock stores
    const settingsStore = require('../../../settings/useSettingsStore').useSettingsStore();
    const uiStore = require('../../../battle/services/BattleUIStateStore').useBattleUIStateStore();
    
    // Mock the auto battle being enabled initially
    settingsStore.isAutoBattleEnabled = true;
    
    // Initialize battle
    act(() => {
      result.current.initializeBattle();
    });
    
    // Toggle auto battle off
    act(() => {
      result.current.toggleAutoBattle();
    });
    
    // Verify that the processing lock was reset
    expect(uiStore.setIsProcessingTurn).toHaveBeenCalledWith(false);
    
    // Verify that action buttons are shown when auto battle is disabled
    expect(uiStore.setShowActionButtons).toHaveBeenCalledWith(true);
  });
});
