
"use client";

import { useEffect, useCallback, useMemo, useState } from "react";
import { useGameData } from '../../../shared/contexts/GameDataContext';
import { useToast } from '../../../shared/hooks/use-toast';
import { useBattleStateStore, type Orbling, type BattleOutcome, type FullBattleStore } from "@/features/battle/services/BattleStateService";
import { useBattleUIStateStore } from "@/features/battle/services/BattleUIStateStore"; // UI state store
import { useSettingsStore } from "@/features/settings/useSettingsStore";
import { BattleInitializationService } from "@/features/battle/services/BattleInitializationService";
import { BattleFlowService } from "@/features/battle/services/BattleFlowService";
import { ActionExecutionService } from "@/features/battle/services/ActionExecutionService";
import { AIControllerService } from "@/features/battle/services/AIControllerService";
import { BattleOutcomeService } from "@/features/battle/services/BattleOutcomeService";
import { AUTO_BATTLE_ACTION_DELAY, ENEMY_ACTION_DELAY, PLAYER_ACTION_DELAY } from "@/features/battle/data/battleConstants";

export type { Orbling, BattleOutcome };

export function useBattleLogic() {
  // Session ID for robust multi-battle support
  const [battleSessionId, setBattleSessionId] = useState(0);
  // --- Diagnostic: Log session transitions ---
  useEffect(() => {
    console.log(`[useBattleLogic] New session: battleSessionId=${battleSessionId} at ${new Date().toLocaleTimeString()}`);
  }, [battleSessionId]);
  const gameDataContext = useGameData();
  const { isGameLoaded, gameData } = gameDataContext; // Added gameData
  const { toast } = useToast();
  
  // Destructure all needed state and actions from the stores
  const battleStore = useBattleStateStore();
  const battleUIStore = useBattleUIStateStore();

  // Core battle state
  const {
    playerParty, enemyParty, battleLog, turnQueue,
    gameOver, battleOutcome, activePlayerOrbling, currentActorId, roundCount,
  } = battleStore;
  // UI state
  const {
    selectedTarget, isTargeting, showActionButtons, isProcessingTurn,
    setSelectedTarget, setIsTargeting, setShowActionButtons, setIsProcessingTurn, resetBattleUIState
  } = battleUIStore;

  // Use global persistent auto-battle toggle
  const isAutoBattleEnabled = useSettingsStore((state) => state.isAutoBattleEnabled);
  const setIsAutoBattleEnabled = useSettingsStore((state) => state.setIsAutoBattleEnabled);

  // Refs for mutable values that don't trigger re-renders but are needed in effects/callbacks
  // Move actionTimeoutRef and gameOverRef into Zustand store
  // Extend battleStore to include actionTimeout and gameOverRef state
  // Assume battleStore has setActionTimeout, clearActionTimeout, setGameOverRef, etc.
  const actionTimeout = battleStore.actionTimeout;
  const setActionTimeout = battleStore.setActionTimeout;
  const clearActionTimeout = battleStore.clearActionTimeout;
  const gameOverRef = battleStore.gameOverRef;
  const setGameOverRef = battleStore.setGameOverRef;

  // --- Add a robust reset function for all battle logic state ---
  const resetBattleLogic = useCallback(() => {
    setBattleSessionId((id: number) => id + 1); // Force all effects/services to re-init

    console.log('[resetBattleLogic] Called');
    // --- Confirmation Step 1: Clear all timeouts and refs ---
    if (actionTimeout) {
      clearTimeout(actionTimeout);
      clearActionTimeout(); // Always clear from store
      console.log('[resetBattleLogic] Cleared actionTimeoutRef');
    } else {
      clearActionTimeout(); // Defensive: always clear from store
      console.log('[resetBattleLogic] No actionTimeoutRef to clear');
    }
    setGameOverRef(null);
    // --- Confirmation Step 2: Reset all battle store state ---
    if (typeof battleStore.resetBattleState === 'function') {
      console.log('[resetBattleLogic] Calling battleStore.resetBattleState()');
      battleStore.resetBattleState();
    } else {
      console.warn('[resetBattleLogic] battleStore.resetBattleState not found');
      // Reset core state
      battleStore.setActivePlayerOrbling(null);
      battleStore.setTurnQueue([]);
      battleStore.setCurrentActorId(null);
      battleStore.setPlayerParty([]);
      battleStore.setEnemyParty([]);
      battleStore.clearBattleLog();
      battleStore.setRoundCount(1);
      battleStore.setGameOver(null);
      battleStore.setBattleOutcome(null);
    }
    // Always reset UI state as well
    resetBattleUIState();
    // --- Confirmation Step 3: Log critical state after reset ---
    const postResetState = useBattleStateStore.getState();
    console.log('[resetBattleLogic] After reset:', {
      playerParty: postResetState.playerParty,
      enemyParty: postResetState.enemyParty,
      turnQueue: postResetState.turnQueue,
      currentTurnIndex: postResetState.currentTurnIndex,
      currentActorId: postResetState.currentActorId,
      roundCount: postResetState.roundCount,
      isProcessingTurn: postResetState.isProcessingTurn,
      gameOver: postResetState.gameOver,
      battleOutcome: postResetState.battleOutcome,
    });
    if (useBattleUIStateStore.getState().isProcessingTurn !== false) {
      console.error('[CONFIRMATION] isProcessingTurn should be false after reset but is', battleUIStore.getState().isProcessingTurn);
    } else {
      console.log('[CONFIRMATION] isProcessingTurn is false after reset (expected)');
    }
    if (actionTimeout !== null) {
      console.error('[CONFIRMATION] actionTimeoutRef should be null after reset but is', actionTimeout);
    } else {
      console.log('[CONFIRMATION] actionTimeoutRef is null after reset (expected)');
    }
  }, [gameOver, battleSessionId]);

  // Memoize service instances
  // Pass the full battleStore instance for actions, and getState for direct state reads if needed by services
  const battleOutcomeService = useMemo(() => new BattleOutcomeService(gameDataContext, toast, battleStore), [gameDataContext, toast, battleStore, battleSessionId]);
  const battleFlowService = useMemo(() => new BattleFlowService(useBattleStateStore.getState, battleStore, battleOutcomeService), [battleStore, battleOutcomeService, battleSessionId]);
  const actionExecutionService = useMemo(() => new ActionExecutionService(useBattleStateStore.getState, battleStore), [battleStore, battleSessionId]);
  const aiControllerService = useMemo(() => new AIControllerService(actionExecutionService, useBattleStateStore.getState, battleStore), [actionExecutionService, battleStore, battleSessionId]);

  // Cleanup timeout on unmount
  // Cleanup timeout on unmount (robust timeout cleanup)
  useEffect(() => {
    return () => {
      if (actionTimeout) clearTimeout(actionTimeout);
      clearActionTimeout(); // Always clear from store
    };
  }, [actionTimeout, clearActionTimeout, battleSessionId]);

  const initializeBattleWrapper = useCallback((): boolean => {
    console.log("[useBattleLogic] initializeBattleWrapper called.");
    console.log("[useBattleLogic] battleStore object from hook:", battleStore);
    console.log("[useBattleLogic] typeof battleStore.setIsProcessingTurn from hook's battleStore:", typeof battleStore.setIsProcessingTurn);
    
    const freshGetState = useBattleStateStore.getState();
    console.log("[useBattleLogic] typeof useBattleStateStore.getState().setIsProcessingTurn from fresh getState():", typeof freshGetState.setIsProcessingTurn);

    if (actionTimeout) {
      clearTimeout(actionTimeout);
      clearActionTimeout();
    }
    
    // Call action directly on the store instance
    console.log("[useBattleLogic] Calling setIsProcessingTurn(false) via fresh getState()");
    useBattleStateStore.getState().setIsProcessingTurn(false);

    setGameOverRef(null); // Reset gameOverRef as a new battle starts

    const initialPartiesResult = BattleInitializationService.initializeBattle(gameData, toast);

    if (initialPartiesResult.success && initialPartiesResult.playerParty && initialPartiesResult.enemyParty) {
      const battleStarted = battleFlowService.startBattle(
        initialPartiesResult.playerParty,
        initialPartiesResult.enemyParty
      );
      // --- FORCE UNLOCK for new battle ---
      useBattleStateStore.getState().setIsProcessingTurn(false);
      if (!battleStarted) {
        setGameOverRef(useBattleStateStore.getState().gameOver); // Reflect immediate game over
        console.warn('[initializeBattleWrapper] battleFlowService.startBattle returned false');
        return false;
      }
      // Log state after initialization
      const postInitState = useBattleStateStore.getState();
      const uiState = useBattleUIStateStore.getState();
      console.log('[initializeBattleWrapper] After startBattle:', {
        playerParty: postInitState.playerParty,
        enemyParty: postInitState.enemyParty,
        turnQueue: postInitState.turnQueue,
        currentActorId: postInitState.currentActorId,
        isProcessingTurn: uiState.isProcessingTurn,
        gameOver: postInitState.gameOver,
      });
      return true;
    } else {
      console.warn('[initializeBattleWrapper] BattleInitializationService.initializeBattle failed', initialPartiesResult);
      return false;
    }
  }, [gameData, toast, battleFlowService, battleStore, battleSessionId, actionTimeout, gameOverRef]);

  // --- Atomic reset and initialization for all battle logic state ---
  const resetAndInitializeBattle = useCallback((): boolean => {
    setBattleSessionId((id: number) => id + 1); // Force all effects/services to re-init

    // Clear all timeouts and refs atomically
    if (actionTimeout) {
      clearTimeout(actionTimeout);
      clearActionTimeout();
    }
    setGameOverRef(null);
    // Reset all battle store state
    if (typeof battleStore.resetBattleState === 'function') {
      battleStore.resetBattleState();
    } else {
      // Reset core state
      battleStore.setActivePlayerOrbling(null);
      battleStore.setTurnQueue([]);
      battleStore.setCurrentActorId(null);
      battleStore.setPlayerParty([]);
      battleStore.setEnemyParty([]);
      battleStore.clearBattleLog();
      battleStore.setRoundCount(1);
      battleStore.setGameOver(null);
      battleStore.setBattleOutcome(null);
    }
    // Always reset UI state as well
    resetBattleUIState();
    // Immediately initialize a new battle
    return initializeBattleWrapper();
  }, [battleStore, initializeBattleWrapper]);

  // Main Turn Processing Logic
  useEffect(() => {
    console.log(`[BattleLogic] Main Turn Effect START: actorId=${currentActorId}, current IsProcessing=${isProcessingTurn}, gameOver=${gameOverRef}`);

    if (actionTimeout) {
      clearTimeout(actionTimeout);
      clearActionTimeout();
    }

    if (gameOverRef) {
      if (isProcessingTurn) { // Use reactive isProcessingTurn
        setIsProcessingTurn(false);
      }
      return;
    }
    
    if (!currentActorId) {
        if (isProcessingTurn) {
            setIsProcessingTurn(false);
        }
        // If no actor but game not over, advance turn or check game over again.
        // This path should ideally be handled by advanceTurn finding no valid next actor.
        if (!gameOverRef) battleFlowService.checkGameOverConditions();
        return;
    }
    
    // Guard against re-entry if already processing this turn's async action
    if (isProcessingTurn) {
        console.log("[BattleLogic] Main Turn Effect: Bailing out because reactive isProcessingTurn is already true.");
        return;
    }

    const currentBattleStateFromStore: FullBattleStore = useBattleStateStore.getState(); // Get fresh state for decisions
    const actor = [...currentBattleStateFromStore.playerParty, ...currentBattleStateFromStore.enemyParty].find(o => o.id === currentActorId);

    // Get persistent Auto-Battle setting from global store
    // Use the reactive value from the hook, not the imperative getter
    // const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;

    if (!actor || actor.currentHp <= 0) {
      if (!gameOverRef) battleFlowService.advanceTurn();
      // No need to setIsProcessingTurn(false) here, as it should be false if we reached here.
      return; 
    }
    
    const newActivePlayerOrbling: Orbling | null = actor.isPlayer && !isAutoBattleEnabled ? actor : null;

    // --- FIX: Auto-battle player turn should trigger AI action immediately ---
    if (actor.isPlayer && isAutoBattleEnabled) {
      setShowActionButtons(false);
      setIsTargeting(false);
      if (!isProcessingTurn) {
        setIsProcessingTurn(true);
      }
      battleStore.addLogMessage(`Auto-Battle: ${actor.name} choosing action...`);
      // Use Zustand store-driven timeout
      const timeoutId = setTimeout(() => {
        aiControllerService.processAITurn(actor, currentBattleStateFromStore.playerParty, currentBattleStateFromStore.enemyParty);
        if (!gameOverRef) battleFlowService.advanceTurn();
        setIsProcessingTurn(false);
        clearActionTimeout();
      }, AUTO_BATTLE_ACTION_DELAY);
      setActionTimeout(timeoutId);
      return; // Prevent further processing in this effect run
    }
    // --- END FIX ---

    if (actor.isPlayer && !isAutoBattleEnabled) { // Manual Player Turn
      console.log(`[BattleLogic] Main Turn Effect: Manual turn for ${actor.name}. Setting up UI, ensuring lock is released.`);
      // Conditional UI updates
      const uiState = useBattleUIStateStore.getState();
      if (!uiState.showActionButtons) setShowActionButtons(true);
      if (uiState.isTargeting) setIsTargeting(false);
      
      if ((currentBattleStateFromStore.activePlayerOrbling?.id ?? null) !== (newActivePlayerOrbling?.id ?? null) || 
          (currentBattleStateFromStore.activePlayerOrbling && !newActivePlayerOrbling) ||
          (!currentBattleStateFromStore.activePlayerOrbling && newActivePlayerOrbling)
      ) {
        battleStore.setActivePlayerOrbling(newActivePlayerOrbling);
      }
      
      setIsProcessingTurn(false); // System is now waiting for player input, so not "processing a turn sequence"

    } else { // AI Turn or Auto-Battle Player Turn
      console.log(`[BattleLogic] Main Turn Effect: AI or Auto-battle for ${actor.name}. Acquiring lock for async action.`);
      if (!isProcessingTurn) {
        setIsProcessingTurn(true); // Acquire lock BEFORE setTimeout
      }

      // Conditional UI updates
      const uiState = useBattleUIStateStore.getState();
      if (uiState.showActionButtons) setShowActionButtons(false);
      if (uiState.isTargeting) setIsTargeting(false);
      // For AI/auto-battle, activePlayerOrbling is usually null during the AI's "thinking"
      
      // AI turn processing logic will be handled by the appropriate service
      const timeoutId = setTimeout(() => {
        aiControllerService.processAITurn(actor, currentBattleStateFromStore.playerParty, currentBattleStateFromStore.enemyParty);
        if (!gameOverRef) battleFlowService.advanceTurn();
        setIsProcessingTurn(false);
        clearActionTimeout();
      }, ENEMY_ACTION_DELAY);
      setActionTimeout(timeoutId);
    }
  }, [battleStore, battleFlowService, aiControllerService, clearActionTimeout, setActionTimeout, setIsProcessingTurn, setShowActionButtons, setIsTargeting, gameOverRef, isAutoBattleEnabled, ENEMY_ACTION_DELAY]);

  const onPassTurnClick = useCallback(() => {
    const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;
    const currentStoreState = useBattleStateStore.getState();
    const uiState = useBattleUIStateStore.getState();
    if (currentStoreState.gameOver || !currentStoreState.activePlayerOrbling || currentStoreState.activePlayerOrbling.currentHp <= 0 || uiState.isTargeting || isAutoBattleEnabled || uiState.isProcessingTurn) return;
    battleStore.addLogMessage(`${currentStoreState.activePlayerOrbling.name} passes their turn.`);
    battleFlowService.advanceTurn();
  }, [battleStore, battleFlowService]);
  
  const onDefendClick = useCallback(() => {
    const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;
    const currentStoreState = useBattleStateStore.getState();
    const uiState = useBattleUIStateStore.getState();
    if (currentStoreState.gameOver || !currentStoreState.activePlayerOrbling || currentStoreState.activePlayerOrbling.currentHp <= 0 || uiState.isTargeting || isAutoBattleEnabled || uiState.isProcessingTurn) return;
    battleStore.setOrblingDefending(currentStoreState.activePlayerOrbling.id, true, true);
    battleStore.addLogMessage(`${currentStoreState.activePlayerOrbling.name} is defending!`);
    battleFlowService.advanceTurn();
  }, [battleStore, battleFlowService]);

  const onAttackClick = useCallback(() => {
    const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;
    const currentStoreState = useBattleStateStore.getState(); // Get fresh state
    const uiState = useBattleUIStateStore.getState();
    if (currentStoreState.gameOver || !currentStoreState.activePlayerOrbling || currentStoreState.activePlayerOrbling.currentHp <= 0 || uiState.isTargeting || isAutoBattleEnabled || uiState.isProcessingTurn) return;
    
    console.log("[BattleLogic] onAttackClick: Requesting target selection.");
    setIsTargeting(true);
    if (uiState.showActionButtons) setShowActionButtons(false);
    battleStore.addLogMessage(`${currentStoreState.activePlayerOrbling.name}, select a target.`);
  }, [battleStore]); // Dependencies are minimal, relies on fresh state read

  const onTargetSelect = useCallback((target: Orbling) => {
    const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;
    const currentStoreState = useBattleStateStore.getState(); // Get fresh state
    const uiState = useBattleUIStateStore.getState();
    const currentActivePlayerOrbling = currentStoreState.activePlayerOrbling;

    if (currentStoreState.gameOver || !currentActivePlayerOrbling || currentActivePlayerOrbling.currentHp <= 0 || target.currentHp <= 0 || !uiState.isTargeting || useSettingsStore.getState().isAutoBattleEnabled || uiState.isProcessingTurn) {
      if (uiState.isTargeting) { 
        setIsTargeting(false); 
        const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;
        if(!isAutoBattleEnabled && currentActivePlayerOrbling && currentActivePlayerOrbling.currentHp > 0 && !uiState.showActionButtons) {
          setShowActionButtons(true);
        }
      }
      return;
    }
    if (target.isPlayer === currentActivePlayerOrbling.isPlayer) {
      battleStore.addLogMessage("Cannot target your own team members for an attack!");
      setIsTargeting(false); 
      if(!uiState.showActionButtons) setShowActionButtons(true); 
      return;
    }

    console.log(`[BattleLogic] onTargetSelect: Target ${target.name} selected for ${currentActivePlayerOrbling.name}.`);
    setIsProcessingTurn(true);
    if (uiState.showActionButtons) setShowActionButtons(false);
    setIsTargeting(false);
    
    // Store timeout in Zustand for robust cleanup
    const timeoutId = setTimeout(() => {
      actionExecutionService.performAttackLogic(currentActivePlayerOrbling, target); // Services use their own getState/actions
      if (!gameOverRef) battleFlowService.advanceTurn();
      setIsProcessingTurn(false); 
      clearActionTimeout(); // Always clear from store after execution
    }, PLAYER_ACTION_DELAY);
    battleStore.setActionTimeout(timeoutId); // Store in Zustand

  }, [battleStore, actionExecutionService, battleFlowService]); // Minimal deps
  
  const toggleAutoBattle = useCallback(() => {
    const currentStoreState = useBattleStateStore.getState(); 
    const uiState = useBattleUIStateStore.getState();
    if (currentStoreState.gameOver || uiState.isProcessingTurn) { 
        battleStore.addLogMessage(`Cannot toggle auto-battle now. ${currentStoreState.gameOver ? 'Game over.' : 'Turn processing.'}`);
        return;
    }
    const newAutoBattleState = !useSettingsStore.getState().isAutoBattleEnabled;
    useSettingsStore.getState().setIsAutoBattleEnabled(newAutoBattleState);
    battleStore.addLogMessage(`Auto-Battle ${newAutoBattleState ? 'Enabled' : 'Disabled'}.`);
  }, [battleStore]); 
  
  const updateOrblingNameInBattle = useCallback((orblingId: number, newName: string) => {
    gameDataContext.updateOrblingName(orblingId, newName); 
    
    // Update name in battleStore reactively
    const currentBattleStore = useBattleStateStore.getState();
    const updatedPlayerParty = currentBattleStore.playerParty.map(p => p.id === orblingId ? {...p, name: newName} : p);
    const updatedTurnQueue = currentBattleStore.turnQueue.map(o => {
        if (o.id === orblingId && o.isPlayer) return {...o, name: newName };
        return o;
    });
    
    battleStore.setPlayerParty(updatedPlayerParty);
    battleStore.setTurnQueue(updatedTurnQueue);

    if (currentBattleStore.activePlayerOrbling?.id === orblingId) {
      battleStore.setActivePlayerOrbling({...currentBattleStore.activePlayerOrbling, name: newName });
    }
  }, [gameDataContext, battleStore]);

  const currentActorForDisplay = useMemo(() => {
    if (!currentActorId) return null;
    // This useMemo will re-run if playerParty, enemyParty, or currentActorId from the store change.
    return [...playerParty, ...enemyParty].find(o => o.id === currentActorId) || null;
  }, [currentActorId, playerParty, enemyParty]); 
  
  const isBattleReady = useMemo(() => {
    // This useMemo depends on isGameLoaded from context, and playerParty, enemyParty, gameOver from store.
    return isGameLoaded && (playerParty.length > 0 || enemyParty.length > 0 || gameOver !== null);
  }, [isGameLoaded, playerParty, enemyParty, gameOver]);

  return {
    resetBattleLogic,
    resetAndInitializeBattle,
    playerParty, 
    enemyParty,
    battleLog,
    turnQueue,
    activePlayerOrbling,
    // UI state from UI store
    selectedTarget,
    isTargeting,
    showActionButtons,
    isProcessingTurn, // Expose the reactive processing lock state
    // UI state setters
    setSelectedTarget,
    setIsTargeting,
    setShowActionButtons,
    setIsProcessingTurn,
    gameOver,
    battleOutcome,
    roundCount,
    initializeBattleWrapper,
    onAttackClick, 
    onTargetSelect,
    updateOrblingName: updateOrblingNameInBattle,
    toggleAutoBattle,
    currentActorForDisplay,
    isBattleReady,
    onDefendClick,
    onPassTurnClick,
  };
}
// NOTE: All UI state now comes from useBattleUIStateStore. If you add new UI state, add it here and migrate consumers accordingly.
