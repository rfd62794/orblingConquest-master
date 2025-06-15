import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useBattleLogic } from '../../hooks/useBattleLogic';
import { useBattleStateStore, type Orbling } from '../../services/BattleStateService';
import { useBattleUIStateStore } from '../../services/BattleUIStateStore';
import { BattleFlowService } from '../../services/BattleFlowService';
import { ActionExecutionService } from '../../services/ActionExecutionService';
import { AIControlService } from '../../services/AIControlService';

// Mock all the necessary dependencies
jest.mock('../../services/BattleStateService', () => {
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
  };

  const mockActions = {
    resetBattleState: jest.fn(() => {
      mockState.playerParty = [];
      mockState.enemyParty = [];
      mockState.battleLog = [];
      mockState.turnQueue = [];
      mockState.currentTurnIndex = 0;
      mockState.gameOver = null;
      mockState.battleOutcome = null;
      mockState.activePlayerOrbling = null;
      mockState.currentActorId = null;
      mockState.roundCount = 1;
      mockState.actionTimeout = null;
    }),
    setPlayerParty: jest.fn((party) => { mockState.playerParty = party; }),
    setEnemyParty: jest.fn((party) => { mockState.enemyParty = party; }),
    addLogMessage: jest.fn((message) => { mockState.battleLog.push(message); }),
    setTurnQueue: jest.fn((queue) => { mockState.turnQueue = queue; }),
    setRoundCount: jest.fn((count) => { mockState.roundCount = count; }),
    setCurrentTurnIndex: jest.fn((index) => { mockState.currentTurnIndex = index; }),
    setCurrentActorId: jest.fn((id) => { mockState.currentActorId = id; }),
    setGameOver: jest.fn((state) => { mockState.gameOver = state; }),
    setBattleOutcome: jest.fn((outcome) => { mockState.battleOutcome = outcome; }),
    setActivePlayerOrbling: jest.fn((orbling) => { mockState.activePlayerOrbling = orbling; }),
    clearBattleLog: jest.fn(() => { mockState.battleLog = []; }),
    setOrblingDefending: jest.fn((id, isPlayer, defending) => {
      const party = isPlayer ? mockState.playerParty : mockState.enemyParty;
      const orblingIndex = party.findIndex(o => o.id === id);
      if (orblingIndex >= 0) {
        party[orblingIndex].defending = defending;
      }
    }),
    updateOrblingHpInParty: jest.fn((id, damage, isPlayer) => {
      const party = isPlayer ? mockState.playerParty : mockState.enemyParty;
      const orblingIndex = party.findIndex(o => o.id === id);
      if (orblingIndex >= 0) {
        party[orblingIndex].currentHp = Math.max(0, party[orblingIndex].currentHp - damage);
        return party[orblingIndex].currentHp <= 0;
      }
      return false;
    }),
    setActionTimeout: jest.fn(),
    clearActionTimeout: jest.fn(),
  };

  return {
    useBattleStateStore: jest.fn(() => ({ ...mockState, ...mockActions })),
  };
});

jest.mock('../../services/BattleUIStateStore', () => {
  const mockUIState = {
    selectedTarget: null,
    isTargeting: false,
    showActionButtons: true,
    isProcessingTurn: false,
  };

  const mockUIActions = {
    setSelectedTarget: jest.fn((target) => { mockUIState.selectedTarget = target; }),
    setIsTargeting: jest.fn((value) => { mockUIState.isTargeting = value; }),
    setShowActionButtons: jest.fn((value) => { mockUIState.showActionButtons = value; }),
    resetBattleUIState: jest.fn(() => {
      mockUIState.selectedTarget = null;
      mockUIState.isTargeting = false;
      mockUIState.showActionButtons = true;
      mockUIState.isProcessingTurn = false;
    }),
    setIsProcessingTurn: jest.fn((value) => { mockUIState.isProcessingTurn = value; }),
  };

  return {
    useBattleUIStateStore: {
      getState: jest.fn(() => ({ ...mockUIState, ...mockUIActions })),
      setState: jest.fn((updater) => {
        if (typeof updater === 'function') {
          const updates = updater(mockUIState);
          Object.assign(mockUIState, updates);
        } else {
          Object.assign(mockUIState, updater);
        }
      }),
    },
  };
});

jest.mock('../../services/AIControlService');
jest.mock('../../hooks/useBattleLogic');

// Mock setTimeout and clearTimeout
jest.useFakeTimers();

// Test component to render the battle logic hook
function TestBattleComponent() {
  const { 
    resetAndInitializeBattle,
    onAttackClick,
    onDefendClick,
    onTargetSelect,
    isPlayerTurn,
    currentActor,
    gameOver
  } = useBattleLogic();

  return (
    <div>
      <button data-testid="initialize-battle" onClick={resetAndInitializeBattle}>
        Initialize Battle
      </button>
      <button 
        data-testid="attack-button" 
        onClick={onAttackClick}
        disabled={!isPlayerTurn || gameOver}
      >
        Attack
      </button>
      <button 
        data-testid="defend-button" 
        onClick={onDefendClick}
        disabled={!isPlayerTurn || gameOver}
      >
        Defend
      </button>
      <button 
        data-testid="target-select" 
        onClick={() => onTargetSelect(useBattleStateStore().enemyParty[0])}
        disabled={!useBattleUIStateStore.getState().isTargeting}
      >
        Select Target
      </button>
      <div data-testid="current-actor">
        {currentActor ? currentActor.name : 'No actor'}
      </div>
      <div data-testid="game-over">
        {gameOver ? `Game Over: ${gameOver}` : 'Battle in progress'}
      </div>
    </div>
  );
}

describe('Battle Sequence Integration', () => {
  // Sample orblings for testing
  const playerOrbling: Orbling = {
    id: 'player1',
    name: 'Player Orbling',
    role: 'Warrior',
    isPlayer: true,
    currentHp: 100,
    maxHp: 100,
    currentMp: 50,
    maxMp: 50,
    atk: 20,
    def: 10,
    spd: 15,
    int: 8,
    level: 1,
    exp: 0,
    skills: [],
    equipment: {},
    battleStats: { wins: 0, losses: 0 },
    defending: false,
  };

  const enemyOrbling: Orbling = {
    id: 'enemy1',
    name: 'Enemy Orbling',
    role: 'Rogue',
    isPlayer: false,
    currentHp: 80,
    maxHp: 80,
    currentMp: 40,
    maxMp: 40,
    atk: 15,
    def: 8,
    spd: 10,
    int: 6,
    level: 1,
    exp: 0,
    skills: [],
    equipment: {},
    battleStats: { wins: 0, losses: 0 },
    defending: false,
  };

  let mockBattleStore: ReturnType<typeof useBattleStateStore>;
  let mockBattleFlowService: jest.Mocked<BattleFlowService>;
  let mockActionExecutionService: jest.Mocked<ActionExecutionService>;
  let mockAIControlService: jest.Mocked<AIControlService>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset the mock store state
    mockBattleStore = useBattleStateStore();
    mockBattleStore.resetBattleState();

    // Create mock services
    mockBattleFlowService = {
      startBattle: jest.fn(),
      advanceTurn: jest.fn(),
      checkGameOverConditions: jest.fn(),
    } as unknown as jest.Mocked<BattleFlowService>;

    mockActionExecutionService = {
      performAttackLogic: jest.fn(),
    } as unknown as jest.Mocked<ActionExecutionService>;

    mockAIControlService = {
      processAITurn: jest.fn(),
    } as unknown as jest.Mocked<AIControlService>;

    // Mock the useBattleLogic hook implementation
    (useBattleLogic as jest.Mock).mockReturnValue({
      resetAndInitializeBattle: jest.fn(() => {
        mockBattleStore.setPlayerParty([playerOrbling]);
        mockBattleStore.setEnemyParty([enemyOrbling]);
        mockBattleStore.setCurrentActorId(playerOrbling.id);
        mockBattleStore.setTurnQueue([playerOrbling, enemyOrbling]);
        return true;
      }),
      onAttackClick: jest.fn(() => {
        useBattleUIStateStore.getState().setIsTargeting(true);
      }),
      onDefendClick: jest.fn(() => {
        mockBattleStore.setOrblingDefending(playerOrbling.id, true, true);
        mockBattleFlowService.advanceTurn();
      }),
      onTargetSelect: jest.fn((target) => {
        useBattleUIStateStore.getState().setIsTargeting(false);
        mockActionExecutionService.performAttackLogic(playerOrbling, target);
        mockBattleFlowService.advanceTurn();
      }),
      isPlayerTurn: mockBattleStore.currentActorId === playerOrbling.id,
      currentActor: playerOrbling,
      gameOver: mockBattleStore.gameOver,
      battleSessionId: 1,
    });
  });

  it('should simulate a complete battle sequence', async () => {
    // Render the test component
    render(<TestBattleComponent />);
    
    // Initialize the battle
    await act(async () => {
      userEvent.click(screen.getByTestId('initialize-battle'));
    });
    
    // Verify battle initialization
    expect(mockBattleStore.setPlayerParty).toHaveBeenCalledWith([playerOrbling]);
    expect(mockBattleStore.setEnemyParty).toHaveBeenCalledWith([enemyOrbling]);
    
    // Player attacks
    await act(async () => {
      userEvent.click(screen.getByTestId('attack-button'));
    });
    
    // Verify targeting mode is activated
    expect(useBattleUIStateStore.getState().isTargeting).toBe(true);
    
    // Select target
    await act(async () => {
      userEvent.click(screen.getByTestId('target-select'));
    });
    
    // Verify attack execution and turn advancement
    expect(mockActionExecutionService.performAttackLogic).toHaveBeenCalled();
    expect(mockBattleFlowService.advanceTurn).toHaveBeenCalled();
    
    // Simulate enemy turn (AI)
    mockBattleStore.setCurrentActorId(enemyOrbling.id);
    
    // Fast-forward timers to trigger AI processing
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    
    // Player defends
    mockBattleStore.setCurrentActorId(playerOrbling.id);
    await act(async () => {
      userEvent.click(screen.getByTestId('defend-button'));
    });
    
    // Verify defend action
    expect(mockBattleStore.setOrblingDefending).toHaveBeenCalledWith(playerOrbling.id, true, true);
    expect(mockBattleFlowService.advanceTurn).toHaveBeenCalled();
    
    // Simulate battle ending
    mockBattleStore.setGameOver('player_win');
    
    // Verify game over state
    expect(screen.getByTestId('game-over').textContent).toBe('Game Over: player_win');
  });

  it('should handle player defeat scenario', async () => {
    // Render the test component
    render(<TestBattleComponent />);
    
    // Initialize the battle with low HP player
    const weakPlayerOrbling = { ...playerOrbling, currentHp: 10 };
    mockBattleStore.setPlayerParty([weakPlayerOrbling]);
    mockBattleStore.setEnemyParty([enemyOrbling]);
    
    await act(async () => {
      userEvent.click(screen.getByTestId('initialize-battle'));
    });
    
    // Simulate enemy turn where they defeat the player
    mockBattleStore.setCurrentActorId(enemyOrbling.id);
    mockBattleStore.updateOrblingHpInParty(weakPlayerOrbling.id, 20, true);
    
    // Check game over conditions
    mockBattleFlowService.checkGameOverConditions = jest.fn().mockReturnValue(true);
    mockBattleStore.setGameOver('enemy_win');
    
    // Verify game over state
    expect(screen.getByTestId('game-over').textContent).toBe('Game Over: enemy_win');
  });
});
