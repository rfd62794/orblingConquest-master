
"use client";

import { useEffect, useCallback, useMemo, useRef } from "react";
import { useGameData } from '../../../shared/contexts/GameDataContext';
import { useToast } from '../../../shared/hooks/use-toast';
import { useBattleStateStore, type Orbling, type BattleOutcome, type FullBattleStore } from "@/features/battle/services/BattleStateService";
import { useSettingsStore } from "@/features/settings/useSettingsStore";
import { BattleInitializationService } from "@/features/battle/services/BattleInitializationService";
import { BattleFlowService } from "@/features/battle/services/BattleFlowService";
import { ActionExecutionService } from "@/features/battle/services/ActionExecutionService";
import { AIControllerService } from "@/features/battle/services/AIControllerService";
import { BattleOutcomeService } from "@/features/battle/services/BattleOutcomeService";
import { AUTO_BATTLE_ACTION_DELAY, ENEMY_ACTION_DELAY, PLAYER_ACTION_DELAY } from "@/features/battle/data/battleConstants";

export type { Orbling, BattleOutcome };

export function useBattleLogic() {
  const gameDataContext = useGameData();
  const { isGameLoaded, gameData } = gameDataContext; // Added gameData
  const { toast } = useToast();
  
  // Destructure all needed state and actions from the store
  const battleStore = useBattleStateStore();


  // --- Add a robust reset function for all battle logic state ---
  const resetBattleLogic = useCallback(() => {
    console.log('[resetBattleLogic] Called');
    // --- Confirmation Step 1: Clear all timeouts and refs ---
    if (actionTimeoutRef.current) {
      clearTimeout(actionTimeoutRef.current);
      actionTimeoutRef.current = null;
      console.log('[resetBattleLogic] Cleared actionTimeoutRef');
    } else {
      console.log('[resetBattleLogic] No actionTimeoutRef to clear');
    }
    gameOverRef.current = null;
    // --- Confirmation Step 2: Reset all battle store state ---
    if (typeof battleStore.resetBattleState === 'function') {
      console.log('[resetBattleLogic] Calling battleStore.resetBattleState()');
      battleStore.resetBattleState();
    } else {
      console.warn('[resetBattleLogic] battleStore.resetBattleState not found');
      battleStore.setIsProcessingTurn(false);
      battleStore.setShowActionButtons(false);
      battleStore.setIsTargeting(false);
      battleStore.setActivePlayerOrbling(null);
      battleStore.setSelectedTarget(null);
      battleStore.setTurnQueue([]);
      battleStore.setCurrentActorId(null);
      battleStore.setPlayerParty([]);
      battleStore.setEnemyParty([]);
      battleStore.clearBattleLog();
      battleStore.setRoundCount(1);
      battleStore.setGameOver(null);
      battleStore.setBattleOutcome(null);
    }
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
    if (postResetState.isProcessingTurn !== false) {
      console.error('[CONFIRMATION] isProcessingTurn should be false after reset but is', postResetState.isProcessingTurn);
    } else {
      console.log('[CONFIRMATION] isProcessingTurn is false after reset (expected)');
    }
    if (actionTimeoutRef.current !== null) {
      console.error('[CONFIRMATION] actionTimeoutRef should be null after reset but is', actionTimeoutRef.current);
    } else {
      console.log('[CONFIRMATION] actionTimeoutRef is null after reset (expected)');
    }
    // Add more confirmation logs as needed
  }, [battleStore, actionTimeoutRef]);
  const {
    playerParty, enemyParty, battleLog, turnQueue,
    gameOver, battleOutcome, activePlayerOrbling, selectedTarget, isTargeting,
    showActionButtons, currentActorId, roundCount,
    isProcessingTurn,
  } = battleStore;

  // Use global persistent auto-battle toggle
  const isAutoBattleEnabled = useSettingsStore((state) => state.isAutoBattleEnabled);
  const setIsAutoBattleEnabled = useSettingsStore((state) => state.setIsAutoBattleEnabled);

  // Refs for mutable values that don't trigger re-renders but are needed in effects/callbacks
  const actionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const gameOverRef = useRef(gameOver); // Keep a ref to avoid stale closures for gameOver

  // --- Add a robust reset function for all battle logic state ---
  const resetBattleLogic = useCallback(() => {
    console.log('[resetBattleLogic] Called');
    // --- Confirmation Step 1: Clear all timeouts and refs ---
    if (actionTimeoutRef.current) {
      clearTimeout(actionTimeoutRef.current);
      actionTimeoutRef.current = null;
      console.log('[resetBattleLogic] Cleared actionTimeoutRef');
    } else {
      console.log('[resetBattleLogic] No actionTimeoutRef to clear');
    }
    gameOverRef.current = null;
    // --- Confirmation Step 2: Reset all battle store state ---
    if (typeof battleStore.resetBattleState === 'function') {
      console.log('[resetBattleLogic] Calling battleStore.resetBattleState()');
      battleStore.resetBattleState();
    } else {
      console.warn('[resetBattleLogic] battleStore.resetBattleState not found');
      battleStore.setIsProcessingTurn(false);
      battleStore.setShowActionButtons(false);
      battleStore.setIsTargeting(false);
      battleStore.setActivePlayerOrbling(null);
      battleStore.setSelectedTarget(null);
      battleStore.setTurnQueue([]);
      battleStore.setCurrentActorId(null);
      battleStore.setPlayerParty([]);
      battleStore.setEnemyParty([]);
      battleStore.clearBattleLog();
      battleStore.setRoundCount(1);
      battleStore.setGameOver(null);
      battleStore.setBattleOutcome(null);
    }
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
    if (postResetState.isProcessingTurn !== false) {
      console.error('[CONFIRMATION] isProcessingTurn should be false after reset but is', postResetState.isProcessingTurn);
    } else {
      console.log('[CONFIRMATION] isProcessingTurn is false after reset (expected)');
    }
    if (actionTimeoutRef.current !== null) {
      console.error('[CONFIRMATION] actionTimeoutRef should be null after reset but is', actionTimeoutRef.current);
    } else {
      console.log('[CONFIRMATION] actionTimeoutRef is null after reset (expected)');
    }
    // Add more confirmation logs as needed
  }, [battleStore, actionTimeoutRef]);

  // Update gameOverRef whenever gameOver state changes
  useEffect(() => {
    gameOverRef.current = gameOver;
  }, [gameOver]);

  // Memoize service instances
  // Pass the full battleStore instance for actions, and getState for direct state reads if needed by services
  const battleOutcomeService = useMemo(() => new BattleOutcomeService(gameDataContext, toast, battleStore), [gameDataContext, toast, battleStore]);
  const battleFlowService = useMemo(() => new BattleFlowService(useBattleStateStore.getState, battleStore, battleOutcomeService), [battleStore, battleOutcomeService]);
  const actionExecutionService = useMemo(() => new ActionExecutionService(useBattleStateStore.getState, battleStore), [battleStore]);
  const aiControllerService = useMemo(() => new AIControllerService(actionExecutionService, useBattleStateStore.getState, battleStore), [actionExecutionService, battleStore]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);
    };
  }, []);

  const initializeBattleWrapper = useCallback((): boolean => {
    console.log("[useBattleLogic] initializeBattleWrapper called.");
    console.log("[useBattleLogic] battleStore object from hook:", battleStore);
    console.log("[useBattleLogic] typeof battleStore.setIsProcessingTurn from hook's battleStore:", typeof battleStore.setIsProcessingTurn);
    
    const freshGetState = useBattleStateStore.getState();
    console.log("[useBattleLogic] typeof useBattleStateStore.getState().setIsProcessingTurn from fresh getState():", typeof freshGetState.setIsProcessingTurn);

    if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);
    
    // Call action directly on the store instance
    console.log("[useBattleLogic] Calling setIsProcessingTurn(false) via fresh getState()");
    useBattleStateStore.getState().setIsProcessingTurn(false);

    gameOverRef.current = null; // Reset gameOverRef as a new battle starts

    const initialPartiesResult = BattleInitializationService.initializeBattle(gameData, toast);

    if (initialPartiesResult.success && initialPartiesResult.playerParty && initialPartiesResult.enemyParty) {
      const battleStarted = battleFlowService.startBattle(
        initialPartiesResult.playerParty,
        initialPartiesResult.enemyParty
      );
      // --- FORCE UNLOCK for new battle ---
      useBattleStateStore.getState().setIsProcessingTurn(false);
      if (!battleStarted) {
        gameOverRef.current = useBattleStateStore.getState().gameOver; // Reflect immediate game over
        console.warn('[initializeBattleWrapper] battleFlowService.startBattle returned false');
        return false;
      }
      // Log state after initialization
      const postInitState = useBattleStateStore.getState();
      console.log('[initializeBattleWrapper] After startBattle:', {
        playerParty: postInitState.playerParty,
        enemyParty: postInitState.enemyParty,
        turnQueue: postInitState.turnQueue,
        currentActorId: postInitState.currentActorId,
        isProcessingTurn: postInitState.isProcessingTurn,
        gameOver: postInitState.gameOver,
      });
      return true;
    } else {
      console.warn('[initializeBattleWrapper] BattleInitializationService.initializeBattle failed', initialPartiesResult);
      return false;
    }
  }, [gameData, toast, battleFlowService, battleStore]); // battleStore added as it's used for actions

  // --- Atomic reset and initialization for all battle logic state ---
  const resetAndInitializeBattle = useCallback((): boolean => {
    // Clear all timeouts and refs atomically
    if (actionTimeoutRef.current) {
      clearTimeout(actionTimeoutRef.current);
      actionTimeoutRef.current = null;
    }
    gameOverRef.current = null;
    // Reset all battle store state
    if (typeof battleStore.resetBattleState === 'function') {
      battleStore.resetBattleState();
    } else {
      battleStore.setIsProcessingTurn(false);
      battleStore.setShowActionButtons(false);
      battleStore.setIsTargeting(false);
      battleStore.setActivePlayerOrbling(null);
      battleStore.setSelectedTarget(null);
      battleStore.setTurnQueue([]);
      battleStore.setCurrentActorId(null);
      battleStore.setPlayerParty([]);
      battleStore.setEnemyParty([]);
      battleStore.clearBattleLog();
      battleStore.setRoundCount(1);
      battleStore.setGameOver(null);
      battleStore.setBattleOutcome(null);
    }
    // Immediately initialize a new battle
    return initializeBattleWrapper();
  }, [battleStore, initializeBattleWrapper]);

  // Main Turn Processing Logic
  useEffect(() => {
    console.log(`[BattleLogic] Main Turn Effect START: actorId=${currentActorId}, current IsProcessing=${isProcessingTurn}, gameOver=${gameOverRef.current}`);

    if (actionTimeoutRef.current) {
      clearTimeout(actionTimeoutRef.current);
      actionTimeoutRef.current = null;
    }

    if (gameOverRef.current) {
      if (isProcessingTurn) { // Use reactive isProcessingTurn
        battleStore.setIsProcessingTurn(false);
      }
      return;
    }
    
    if (!currentActorId) {
        if (isProcessingTurn) {
            battleStore.setIsProcessingTurn(false);
        }
        // If no actor but game not over, advance turn or check game over again.
        // This path should ideally be handled by advanceTurn finding no valid next actor.
        if (!gameOverRef.current) battleFlowService.checkGameOverConditions();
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
      if (!gameOverRef.current) battleFlowService.advanceTurn();
      // No need to setIsProcessingTurn(false) here, as it should be false if we reached here.
      return; 
    }
    
    const newActivePlayerOrbling: Orbling | null = actor.isPlayer && !isAutoBattleEnabled ? actor : null;

    // --- FIX: Auto-battle player turn should trigger AI action immediately ---
    if (actor.isPlayer && isAutoBattleEnabled) {
      battleStore.setShowActionButtons(false);
      battleStore.setIsTargeting(false);
      if (!isProcessingTurn) {
        battleStore.setIsProcessingTurn(true);
      }
      battleStore.addLogMessage(`Auto-Battle: ${actor.name} choosing action...`);
      actionTimeoutRef.current = setTimeout(() => {
        aiControllerService.processAITurn(actor, currentBattleStateFromStore.playerParty, currentBattleStateFromStore.enemyParty);
        if (!gameOverRef.current) battleFlowService.advanceTurn();
        battleStore.setIsProcessingTurn(false);
      }, AUTO_BATTLE_ACTION_DELAY);
      return; // Prevent further processing in this effect run
    }
    // --- END FIX ---

    if (actor.isPlayer && !isAutoBattleEnabled) { // Manual Player Turn
      console.log(`[BattleLogic] Main Turn Effect: Manual turn for ${actor.name}. Setting up UI, ensuring lock is released.`);
      // Conditional UI updates
      if (currentBattleStateFromStore.showActionButtons !== true) battleStore.setShowActionButtons(true);
      if (currentBattleStateFromStore.isTargeting !== false) battleStore.setIsTargeting(false);
      
      if ((currentBattleStateFromStore.activePlayerOrbling?.id ?? null) !== (newActivePlayerOrbling?.id ?? null) || 
          (currentBattleStateFromStore.activePlayerOrbling && !newActivePlayerOrbling) ||
          (!currentBattleStateFromStore.activePlayerOrbling && newActivePlayerOrbling)
      ) {
        battleStore.setActivePlayerOrbling(newActivePlayerOrbling);
      }
      
      battleStore.setIsProcessingTurn(false); // System is now waiting for player input, so not "processing a turn sequence"

    } else { // AI Turn or Auto-Battle Player Turn
      console.log(`[BattleLogic] Main Turn Effect: AI or Auto-battle for ${actor.name}. Acquiring lock for async action.`);
      if (!isProcessingTurn) {
        battleStore.setIsProcessingTurn(true); // Acquire lock BEFORE setTimeout
      }

      // Conditional UI updates
      if (currentBattleStateFromStore.showActionButtons !== false) battleStore.setShowActionButtons(false);
      if (currentBattleStateFromStore.isTargeting !== false) battleStore.setIsTargeting(false);
      // For AI/auto-battle, activePlayerOrbling is usually null during the AI's "thinking"
      const expectedActiveOrblingForAI: Orbling | null = null;
      if (currentBattleStateFromStore.activePlayerOrbling !== null) {
          battleStore.setActivePlayerOrbling(null);
      }

      battleStore.addLogMessage(`${actor.name} is preparing their move...`);
      
      actionTimeoutRef.current = setTimeout(() => {
        console.log(`[BattleLogic] Timeout: AI/Auto-battle action for ${actor.name}`);
        const latestStateForAI = useBattleStateStore.getState(); // Fetch fresh state for AI action
        // Ensure actor still exists and is valid before processing AI turn
        const currentActorForAI = [...latestStateForAI.playerParty, ...latestStateForAI.enemyParty].find(o => o.id === actor.id);

        if (currentActorForAI && currentActorForAI.currentHp > 0 && !gameOverRef.current) {
          aiControllerService.processAITurn(currentActorForAI, latestStateForAI.playerParty, latestStateForAI.enemyParty);
          if (!gameOverRef.current) battleFlowService.advanceTurn();
        } else {
          console.log(`[BattleLogic] Timeout: Action for ${actor.name} aborted (actor defeated or game over).`);
           if (!gameOverRef.current) battleFlowService.advanceTurn(); // Still advance if game not over
        }
        battleStore.setIsProcessingTurn(false); 
        console.log("[BattleLogic] Main Turn Effect: Released lock (AI/Auto-battle turn completed).");
      }, actor.isPlayer ? AUTO_BATTLE_ACTION_DELAY : ENEMY_ACTION_DELAY);
    }
  }, [currentActorId, gameOver, isAutoBattleEnabled]); // Removed battleFlowService, aiControllerService from deps

  const onDefendClick = useCallback(() => {
    const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;
    const currentStoreState = useBattleStateStore.getState();
    if (currentStoreState.gameOver || !currentStoreState.activePlayerOrbling || currentStoreState.activePlayerOrbling.currentHp <= 0 || currentStoreState.isTargeting || isAutoBattleEnabled || currentStoreState.isProcessingTurn) return;
    battleStore.setOrblingDefending(currentStoreState.activePlayerOrbling.id, true, true);
    battleStore.addLogMessage(`${currentStoreState.activePlayerOrbling.name} is defending!`);
    battleFlowService.advanceTurn();
  }, [battleStore, battleFlowService]);

  const onPassTurnClick = useCallback(() => {
    const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;
    const currentStoreState = useBattleStateStore.getState();
    if (currentStoreState.gameOver || !currentStoreState.activePlayerOrbling || currentStoreState.activePlayerOrbling.currentHp <= 0 || currentStoreState.isTargeting || isAutoBattleEnabled || currentStoreState.isProcessingTurn) return;
    battleStore.addLogMessage(`${currentStoreState.activePlayerOrbling.name} passes their turn.`);
    battleFlowService.advanceTurn();
  }, [battleStore, battleFlowService]);

  const onAttackClick = useCallback(() => {
    const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;
    const currentStoreState = useBattleStateStore.getState(); // Get fresh state
    if (currentStoreState.gameOver || !currentStoreState.activePlayerOrbling || currentStoreState.activePlayerOrbling.currentHp <= 0 || currentStoreState.isTargeting || isAutoBattleEnabled || currentStoreState.isProcessingTurn) return;
    
    console.log("[BattleLogic] onAttackClick: Requesting target selection.");
    battleStore.setIsTargeting(true);
    if (currentStoreState.showActionButtons) battleStore.setShowActionButtons(false);
    battleStore.addLogMessage(`${currentStoreState.activePlayerOrbling.name}, select a target.`);
  }, [battleStore]); // Dependencies are minimal, relies on fresh state read

  const onTargetSelect = useCallback((target: Orbling) => {
    const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;
    const currentStoreState = useBattleStateStore.getState(); // Get fresh state
    const currentActivePlayerOrbling = currentStoreState.activePlayerOrbling;

    if (currentStoreState.gameOver || !currentActivePlayerOrbling || currentActivePlayerOrbling.currentHp <= 0 || target.currentHp <= 0 || !currentStoreState.isTargeting || useSettingsStore.getState().isAutoBattleEnabled || currentStoreState.isProcessingTurn) {
      if (currentStoreState.isTargeting) { 
        battleStore.setIsTargeting(false); 
        const isAutoBattleEnabled = useSettingsStore.getState().isAutoBattleEnabled;
        if(!isAutoBattleEnabled && currentActivePlayerOrbling && currentActivePlayerOrbling.currentHp > 0 && !currentStoreState.showActionButtons) {
          battleStore.setShowActionButtons(true);
        }
      }
      return;
    }
    if (target.isPlayer === currentActivePlayerOrbling.isPlayer) {
      battleStore.addLogMessage("Cannot target your own team members for an attack!");
      battleStore.setIsTargeting(false); 
      if(!currentStoreState.showActionButtons) battleStore.setShowActionButtons(true); 
      return;
    }

    console.log(`[BattleLogic] onTargetSelect: Target ${target.name} selected for ${currentActivePlayerOrbling.name}.`);
    battleStore.setIsProcessingTurn(true);
    if (currentStoreState.showActionButtons) battleStore.setShowActionButtons(false);
    battleStore.setIsTargeting(false);
    
    actionTimeoutRef.current = setTimeout(() => {
      actionExecutionService.performAttackLogic(currentActivePlayerOrbling, target); // Services use their own getState/actions
      if (!gameOverRef.current) battleFlowService.advanceTurn();
      battleStore.setIsProcessingTurn(false); 
    }, PLAYER_ACTION_DELAY);

  }, [battleStore, actionExecutionService, battleFlowService]); // Minimal deps
  
  const toggleAutoBattle = useCallback(() => {
    const currentStoreState = useBattleStateStore.getState(); 
    if (currentStoreState.gameOver || currentStoreState.isProcessingTurn) { 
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
    selectedTarget,
    isTargeting,
    gameOver,
    battleOutcome,
    showActionButtons,
    roundCount,
    isProcessingTurn, // Expose the reactive processing lock state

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
