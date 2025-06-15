
"use client";

import { useEffect, useCallback, useMemo, useRef, useState } from "react";
import { useGameData } from '../../../shared/contexts/GameDataContext';
import { useToast } from '../../../shared/hooks/use-toast';
import { useBattleStateStore, type Orbling, type BattleOutcome, type FullBattleStore, type BattleState } from "@/features/battle/services/BattleStateService";
import { useBattleUIStateStore, type BattleUIActions, type BattleUIState } from "@/features/battle/services/BattleUIStateStore"; // UI state store
import { BattleInitializationService } from "@/features/battle/services/BattleInitializationService";
import { BattleFlowService } from "@/features/battle/services/BattleFlowService";
import { ActionExecutionService } from "@/features/battle/services/ActionExecutionService";
import { AIControllerService } from "@/features/battle/services/AIControllerService";
import { BattleOutcomeService } from "@/features/battle/services/BattleOutcomeService";
import { AUTO_BATTLE_ACTION_DELAY } from "@/features/battle/data/battleConstants";
import { useSettingsStore } from "@/features/settings/useSettingsStore";

export type { Orbling, BattleOutcome };

export function useBattleLogic() {
  const gameDataContext = useGameData();
  const { gameData, updateOrblingName: updateContextOrblingName, isGameLoaded } = gameDataContext;
  const { playerOrblings: contextPlayerOrblings } = gameData;
  const { toast } = useToast();

  // Use settings store for auto-battle functionality
  const autoBattleSettings = useSettingsStore(state => ({
    isAutoBattleEnabled: state.isAutoBattleEnabled,
    setIsAutoBattleEnabled: state.setIsAutoBattleEnabled
  }));
  const isAutoBattleEnabledRef = useRef<boolean>(false);
  
  // Keep local ref in sync with store
  useEffect(() => {
    isAutoBattleEnabledRef.current = autoBattleSettings.isAutoBattleEnabled;
  }, [autoBattleSettings.isAutoBattleEnabled]);

  const battleStore = useBattleStateStore();
  const battleUIStore = useBattleUIStateStore();
  const {
    playerParty, enemyParty, turnQueue, currentTurnIndex, roundCount,
    gameOver, battleOutcome, activePlayerOrbling,
    addLogMessage, setTurnQueue, setCurrentTurnIndex, setRoundCount,
    setGameOver, setBattleOutcome, setActivePlayerOrbling,
    updateOrblingHpInParty, setPlayerParty, setEnemyParty, clearBattleLog, initializeBattleParties, resetBattleState,
  } = battleStore;
  // UI state
  const {
    selectedTarget, isTargeting, showActionButtons, isProcessingTurn,
    setSelectedTarget, setIsTargeting, setShowActionButtons, setIsProcessingTurn,
  } = battleUIStore;

  const currentActorForDisplayRef = useRef<Orbling | null>(null);
  const isProcessingTurnRef = useRef<boolean>(false);
  const isHandlingActionDelayRef = useRef<boolean>(false);
  const isAutoProcessingCurrentActorRef = useRef<boolean>(false);
  const initialBattleSetupDoneRef = useRef<boolean>(false);
  const initialPlayerPartyIdsRef = useRef<number[]>([]);
  const loggedTurnStartKeyRef = useRef<string | null>(null);
  const gameOverRef = useRef<"player_win" | "enemy_win" | null>(null);
  const actionTimeoutsRef = useRef<NodeJS.Timeout[]>([]);

  // --- Use Zustand store-driven timeout and game over state ---
  const actionTimeout = battleStore.actionTimeout;
  const setActionTimeout = battleStore.setActionTimeout;
  const clearActionTimeout = battleStore.clearActionTimeout;

  // Sync gameOver with ref for effect dependencies
  useEffect(() => {
    gameOverRef.current = battleStore.gameOver;
  }, [battleStore.gameOver]);

  const clearAllActionTimeouts = useCallback(() => {
    clearActionTimeout();
  }, [clearActionTimeout]);

  useEffect(() => {
    console.log('Effect: setGameOverRef');
    setGameOver(gameOver);
  }, [gameOver]);

  // Removed redundant sync effect as we now handle this in the autoBattleSettings useEffect above

  // Ensure all timeouts are cleared on unmount for robust cleanup
  useEffect(() => {
    return () => clearAllActionTimeouts();
  }, [clearAllActionTimeouts]); // Dependency is stable

  const lifecycleContext = useMemo(() => ({
    getState: useBattleStateStore.getState,
    actions: { setGameOver, addLogMessage, setBattleOutcome, clearBattleLog, initializeBattleParties, resetBattleState },
    initialBattleSetupDoneRef, isProcessingTurnRef, isHandlingActionDelayRef, clearAllActionTimeouts,
    initialPlayerPartyIdsRef, gameOverRef,
  }), [setGameOver, addLogMessage, setBattleOutcome, clearBattleLog, initializeBattleParties, resetBattleState, clearAllActionTimeouts]);

  const turnManagerContext = useMemo(() => ({
    getState: useBattleStateStore.getState,
    actions: { addLogMessage, setTurnQueue, setCurrentTurnIndex, setRoundCount },
    currentActorForDisplayRef, isHandlingActionDelayRef, clearAllActionTimeouts,
    loggedTurnStartKeyRef, gameOverRef,
    checkAndHandleGameOverFunc: () => checkAndHandleGameOverLogic(lifecycleContext, gameDataContext),
  }), [addLogMessage, setTurnQueue, setCurrentTurnIndex, setRoundCount, clearAllActionTimeouts, lifecycleContext, gameDataContext]);

  const actionExecutorContext = useMemo(() => ({
    getState: useBattleStateStore.getState,
    getUIState: useBattleUIStateStore.getState,
    actions: { 
      addLogMessage, 
      updateOrblingHpInParty,
    },
    uiActions: { setIsTargeting: battleUIStore.setIsTargeting, setShowActionButtons: battleUIStore.setShowActionButtons, setSelectedTarget: battleUIStore.setSelectedTarget },
    isHandlingActionDelayRef,
    advanceTurnFunc: () => advanceToNextActorLogic(turnManagerContext as any),
    checkGameOverFunc: () => checkAndHandleGameOverLogic(lifecycleContext as any, gameDataContext),
    actionTimeout,
    setActionTimeout,
    clearActionTimeout,
  }), [addLogMessage, updateOrblingHpInParty, battleUIStore.setIsTargeting, battleUIStore.setShowActionButtons, battleUIStore.setSelectedTarget, turnManagerContext, lifecycleContext, gameDataContext, actionTimeout, setActionTimeout, clearActionTimeout]);

  const checkGameOver = useCallback(() => {
    return checkAndHandleGameOverLogic(lifecycleContext as any, gameDataContext);
  }, [lifecycleContext, gameDataContext]);

  const advanceTurn = useCallback(() => {
    advanceToNextActorLogic(turnManagerContext as any);
  }, [turnManagerContext]);

  const performAttack = useCallback((attacker: Orbling, target: Orbling) => {
    performPlayerAttackLogic(attacker, target, actionExecutorContext as any);
  }, [actionExecutorContext]);
  
  // Helper function to access UI store actions directly
  const getBattleUIActions = useCallback((): BattleUIActions => {
    return useBattleUIStateStore.getState();
  }, []);

  // Helper functions for battle flow logic
  // Define proper types for context objects that match the actual structure used
  type TurnManagerContext = {
    actions: {
      setCurrentTurnIndex: (index: number) => void;
      setRoundCount: (count: number) => void;
      setTurnQueue: (queue: Orbling[]) => void;
      addLogMessage: (message: string) => void;
    };
    getState: () => BattleState;
    clearAllActionTimeouts: () => void;
  };
  
  type LifecycleContext = {
    actions: {
      setGameOver: (outcome: "player_win" | "enemy_win" | null) => void;
      setBattleOutcome: (outcome: BattleOutcome | null) => void;
    };
    getState: () => BattleState;
  };
  
  type ActionExecutorContext = {
    getState: () => BattleState;
    getUIState: () => BattleUIState & BattleUIActions;
    actions: {
      addLogMessage: (message: string) => void;
      updateOrblingHpInParty: (targetId: number | string, damage: number, isTargetPlayer: boolean) => boolean;
    };
    uiActions: {
      setIsTargeting: (targeting: boolean) => void;
      setShowActionButtons: (show: boolean) => void;
      setSelectedTarget: (target: Orbling | null) => void;
    };
    isHandlingActionDelayRef: React.MutableRefObject<boolean>;
    advanceTurnFunc: () => void;
    checkGameOverFunc: () => boolean;
    actionTimeout: NodeJS.Timeout | null;
    setActionTimeout: (timeout: NodeJS.Timeout | null) => void;
    clearActionTimeout: () => void;
  };
  
  const advanceToNextActorLogic = (context: TurnManagerContext) => {
    const { actions: { setCurrentTurnIndex, setRoundCount } } = context;
    const { currentTurnIndex, turnQueue, roundCount } = useBattleStateStore.getState();
    
    // Move to next actor in queue
    const nextIndex = (currentTurnIndex + 1) % turnQueue.length;
    setCurrentTurnIndex(nextIndex);
    
    // If we've gone through the whole queue, increment round
    if (nextIndex === 0) {
      setRoundCount(roundCount + 1);
    }
  };
  
  const checkAndHandleGameOverLogic = (lifecycleContext: LifecycleContext, gameDataContext: any) => {
    const { actions: { setGameOver } } = lifecycleContext;
    const { playerParty, enemyParty } = useBattleStateStore.getState();
    
    const allPlayerDefeated = playerParty.every((o: Orbling) => o.currentHp <= 0);
    const allEnemiesDefeated = enemyParty.every((o: Orbling) => o.currentHp <= 0);
    
    if (allPlayerDefeated) {
      setGameOver("enemy_win");
      return true;
    } else if (allEnemiesDefeated) {
      setGameOver("player_win");
      return true;
    }
    return false;
  };
  
  const performPlayerAttackLogic = (attacker: Orbling, target: Orbling, context: ActionExecutorContext) => {
    const { actions, uiActions, isHandlingActionDelayRef, advanceTurnFunc, checkGameOverFunc } = context;
    
    isHandlingActionDelayRef.current = true;
    actions.addLogMessage(`${attacker.name} attacks ${target.name}!`);
    
    // Simulate attack execution
    const actionExecutionService = new ActionExecutionService(
      useBattleStateStore.getState,
      useBattleStateStore.getState(),
      useBattleUIStateStore
    );
    // Convert string IDs to numbers if needed for the attack logic
    actionExecutionService.performAttackLogic(attacker, target);
    
    // Check for game over after attack
    if (!checkGameOverFunc()) {
      // If game not over, advance to next turn
      setTimeout(() => {
        isHandlingActionDelayRef.current = false;
        advanceTurnFunc();
      }, 1000); // 1 second delay for visual effect
    } else {
      isHandlingActionDelayRef.current = false;
    }
  };
  
  const performEnemyActionLogic = (enemy: Orbling, context: ActionExecutorContext) => {
    const { getState, actions, isHandlingActionDelayRef, advanceTurnFunc, checkGameOverFunc } = context;
    const { playerParty } = getState();
    
    console.log('[EnemyAction] Enemy action logic for', enemy.name);
    
    // Check if enemy is alive first
    if (enemy.currentHp <= 0) {
      console.log('[EnemyAction] Enemy is defeated, skipping turn');
      actions.addLogMessage(`${enemy.name} is defeated and cannot act.`);
      advanceTurnFunc();
      return;
    }
    
    // Find a living target
    const livingTargets = playerParty.filter((o: Orbling) => o.currentHp > 0);
    if (livingTargets.length === 0) {
      console.log('[EnemyAction] No living player targets, checking game over');
      if (!checkGameOverFunc()) {
        // If game isn't over for some reason, advance turn
        advanceTurnFunc();
      }
      return;
    }
    
    // Select random target
    const target = livingTargets[Math.floor(Math.random() * livingTargets.length)];
    console.log('[EnemyAction] Selected target:', target.name);
    
    // Execute attack
    performPlayerAttackLogic(enemy, target, context);
  };

  const performEnemyTurn = useCallback((enemy: Orbling) => {
    performEnemyActionLogic(enemy, actionExecutorContext as any);
  }, [actionExecutorContext]);

  const initiateAutoBattleAction = useCallback((actor: Orbling) => {
    console.log('[AutoBattle] initiateAutoBattleAction called', {
      actor,
      gameOver: gameOverRef.current,
      actorHp: actor.currentHp,
      isPlayer: actor.isPlayer,
      isAutoBattleEnabled: autoBattleSettings.isAutoBattleEnabled,
      isAutoBattleEnabledRef: isAutoBattleEnabledRef.current,
      isProcessingTurn: isProcessingTurnRef.current,
      isHandlingActionDelay: isHandlingActionDelayRef.current,
      isAutoProcessingCurrentActor: isAutoProcessingCurrentActorRef.current
    });
    
    // Early return conditions - make sure to clean up and advance turn if needed
    if (gameOverRef.current || actor.currentHp <= 0 || !actor.isPlayer || !autoBattleSettings.isAutoBattleEnabled) {
      console.log('[AutoBattle] Skipping auto-battle action due to state:', {
        gameOver: gameOverRef.current,
        actorHp: actor.currentHp,
        isPlayer: actor.isPlayer,
        isAutoBattleEnabled: autoBattleSettings.isAutoBattleEnabled
      });
      
      // Clean up any processing flags
      isAutoProcessingCurrentActorRef.current = false;
      resetProcessingLock('Auto-battle actor invalid or auto-battle disabled');
      
      // Advance turn if we're not in the middle of another action and game isn't over
      if (!isHandlingActionDelayRef.current && !checkGameOver()) {
        advanceTurn();
      }
      return;
    }
    
    console.log(`[AutoBattle] Auto-Battle: ${actor.name} taking action...`);
    addLogMessage(`Auto-Battle: ${actor.name} taking action...`);
    
    // Get fresh state from the store
    const currentParties = useBattleStateStore.getState();
    const livingEnemies = currentParties.enemyParty.filter(o => o.currentHp > 0);

    // No enemies to target
    if (livingEnemies.length === 0) {
      console.log('[AutoBattle] No living enemies to target.');
      addLogMessage("Auto-Battle: No living enemies to target.");
      
      // Clean up any processing flags
      isAutoProcessingCurrentActorRef.current = false;
      resetProcessingLock('No living enemies to target');
      
      // Check for game over or advance turn
      if (!checkGameOver() && !isHandlingActionDelayRef.current) {
        advanceTurn();
      }
      return;
    }
    
    // Select a random enemy target
    const randomEnemyTarget = livingEnemies[Math.floor(Math.random() * livingEnemies.length)];

    // Always clear all previous timeouts before setting a new one for auto-battle
    clearAllActionTimeouts();
    isAutoProcessingCurrentActorRef.current = true;
    
    // Store the timeout in Zustand store for robust cleanup
    console.log('[AutoBattle] Setting timeout for auto-battle action', { delay: AUTO_BATTLE_ACTION_DELAY });
    const timeoutId = setTimeout(() => {
      // First thing in the timeout: clear the auto processing flag
      isAutoProcessingCurrentActorRef.current = false;
      
      // Get the current state of actors
      const currentActorForAction = actor;
      const currentTargetForAction = randomEnemyTarget;
      const gameIsOver = gameOverRef.current;

      console.log('[AutoBattle] Auto-battle timeout triggered', {
        currentActorForAction,
        currentTargetForAction,
        isAutoBattleEnabledRef: isAutoBattleEnabledRef.current,
        gameOverRef: gameOverRef.current
      });
      
      // Only perform attack if all conditions are still valid
      if (currentActorForAction?.currentHp > 0 && 
          currentTargetForAction?.currentHp > 0 && 
          isAutoBattleEnabledRef.current && 
          !gameIsOver) {
        console.log('[AutoBattle] Performing attack', { currentActorForAction, currentTargetForAction });
        performAttack(currentActorForAction, currentTargetForAction);
      } else {
        console.log(`[AutoBattle] Auto-battle for ${actor.name} aborted.`);
        addLogMessage(`Auto-battle for ${actor.name} aborted.`);
        
        // Make sure to reset the processing lock
        resetProcessingLock('Auto-battle aborted');
        
        // Advance turn if not in action delay and game not over
        if (!isHandlingActionDelayRef.current && !checkGameOver()) {
          advanceTurn();
        }
      }
      
      // Always clear the timeout from the store after execution
      clearActionTimeout();
    }, AUTO_BATTLE_ACTION_DELAY);
    
    setActionTimeout(timeoutId); // Store timeout in Zustand for cleanup
  }, [performAttack, advanceTurn, checkGameOver, addLogMessage, clearAllActionTimeouts, setActionTimeout, clearActionTimeout, gameOverRef]);

  // Centralized lock reset helper to ensure consistent lock management
  const resetProcessingLock = useCallback((reason: string) => {
    // Always reset the lock regardless of current state to ensure we don't get stuck
    isProcessingTurnRef.current = false;
    setIsProcessingTurn(false);
    console.log(`[AutoBattle] Lock Reset: ${reason}`);
  }, [setIsProcessingTurn]);

  const toggleAutoBattle = useCallback(() => {
    // Toggle auto battle state
    const newAutoBattleState = !autoBattleSettings.isAutoBattleEnabled;
    autoBattleSettings.setIsAutoBattleEnabled(newAutoBattleState);
    
    // Get current active player orbling
    const currentActiveOrbling = battleStore.activePlayerOrbling;
    
    if (newAutoBattleState) { // Auto-battle was just enabled
      addLogMessage(`Auto-Battle Enabled.`);
      setShowActionButtons(false);
      setIsTargeting(false);
      setSelectedTarget(null);
      
      // Start processing if we have a valid player actor and not already processing
      if (currentActiveOrbling?.isPlayer && currentActiveOrbling.currentHp > 0 && !gameOverRef.current) {
        if (!isProcessingTurnRef.current && !isHandlingActionDelayRef.current && !isAutoProcessingCurrentActorRef.current) {
          isProcessingTurnRef.current = true;
          console.log('[AutoBattle][mainTurnEffect] isProcessingTurnRef.current set to true', { actor: currentActiveOrbling });
          initiateAutoBattleAction(currentActiveOrbling);
        }
      }
    } else { // Auto-battle was just disabled
      addLogMessage(`Auto-Battle Disabled.`);
      setShowActionButtons(true);
      
      // Clear any pending actions
      if (currentActiveOrbling?.isPlayer && currentActiveOrbling.currentHp > 0 && !gameOverRef.current) {
        clearAllActionTimeouts();
        resetProcessingLock('Auto-battle disabled');
      }
    }
  }, [addLogMessage, battleStore, initiateAutoBattleAction, clearAllActionTimeouts, resetProcessingLock]);


  const initializeBattleWrapper = useCallback((): boolean => {
    clearAllActionTimeouts();
    resetProcessingLock('Battle initialization');
    isHandlingActionDelayRef.current = false;
    isAutoProcessingCurrentActorRef.current = false;
    initialBattleSetupDoneRef.current = false;
    loggedTurnStartKeyRef.current = null;
    autoBattleSettings.setIsAutoBattleEnabled(false); // Use settings store setter
    
    // Pass gameData property from context and toast as second parameter
    const initialPartiesResult = BattleInitializationService.initializeBattle(gameDataContext.gameData, toast);

    if (initialPartiesResult.success && initialPartiesResult.playerParty && initialPartiesResult.enemyParty) {
      battleStore.initializeBattleParties(initialPartiesResult.playerParty, initialPartiesResult.enemyParty);
      initialBattleSetupDoneRef.current = true;
      return true;
    } else {
      resetProcessingLock('Battle initialization failed');
      return false;
    }
  }, [lifecycleContext, gameDataContext, toast, battleStore, clearAllActionTimeouts, resetProcessingLock]);

  // Add a dedicated cleanup effect to ensure the lock is reset if component unmounts or dependencies change
  useEffect(() => {
    return () => {
      // This will run when the component unmounts or dependencies change
      resetProcessingLock('Cleanup effect');
      clearAllActionTimeouts();
    };
  }, [resetProcessingLock, clearAllActionTimeouts]);

  // Add a watchdog timer to detect and fix stuck locks
  useEffect(() => {
    // Set up a timer that periodically checks if the lock has been stuck for too long
    const watchdogTimer = setInterval(() => {
      const currentTime = Date.now();
      const uiState = useBattleUIStateStore.getState();
      
      // If processing lock has been true for more than 5 seconds without any action, reset it
      if (isProcessingTurnRef.current && !isHandlingActionDelayRef.current && !isAutoProcessingCurrentActorRef.current) {
        console.log('[BattleLogic] Watchdog detected potentially stuck lock - resetting');
        resetProcessingLock('Watchdog timer detected stuck lock');
      }
    }, 5000); // Check every 5 seconds
    
    return () => clearInterval(watchdogTimer);
  }, [resetProcessingLock]);

  // Main turn processing effect: robustly manages actor selection, refs, and timeout logic
  useEffect(() => {
    console.log('[BattleLogic] Main Turn Effect START: actorId=' + 
      (turnQueue[currentTurnIndex]?.id || null) + 
      ', current IsProcessing=' + isProcessingTurnRef.current + 
      ', gameOver=' + gameOverRef.current);
    
    // Always reset the lock at the start of the effect to ensure we don't get stuck
    if (isProcessingTurnRef.current && !isHandlingActionDelayRef.current && !isAutoProcessingCurrentActorRef.current) {
      console.log('[BattleLogic] Resetting potentially stuck lock at start of effect');
      resetProcessingLock('Start of turn effect - preventing stuck state');
    }
      
    if (gameOverRef.current) {
      resetProcessingLock('Game over');
      return;
    }
    if (!isGameLoaded || !initialBattleSetupDoneRef.current) {
      resetProcessingLock('Game not loaded or battle setup incomplete');
      return;
    }
    if (isHandlingActionDelayRef.current || isAutoProcessingCurrentActorRef.current) {
      console.log('[BattleLogic] Main Turn Effect: Bailing out because action delay or auto processing is active');
      return;
    }
    
    const storeSnapshot = useBattleStateStore.getState();
    const uiState = useBattleUIStateStore.getState();
    
    // Get the current actor from the turn queue
    const actorFromQueue = (storeSnapshot.currentTurnIndex >= 0 && storeSnapshot.currentTurnIndex < storeSnapshot.turnQueue.length) ? 
      storeSnapshot.turnQueue[storeSnapshot.currentTurnIndex] : null;
    const actorForProcessing = actorFromQueue || null;
    
    if (!actorForProcessing) {
      console.log('[BattleLogic] No valid actor found for processing');
      resetProcessingLock('No valid actor for processing');
      return;
    }
    
    // Only set processing lock if it's not already set
    if (!isProcessingTurnRef.current) {
      console.log('[BattleLogic] Setting processing lock for new turn');
      isProcessingTurnRef.current = true;
      useBattleUIStateStore.getState().setIsProcessingTurn(true);
    } else {
      console.log('[BattleLogic] Processing lock already set - continuing with caution');
    }
    
    // Find the actor in the appropriate party
    const actorIsPlayer = actorForProcessing.isPlayer;
    const actorParty = actorIsPlayer ? storeSnapshot.playerParty : storeSnapshot.enemyParty;
    const actor = actorParty.find(o => o.id === actorForProcessing.id);
    
    if (!actor || actor.currentHp <= 0) {
      console.log('[BattleLogic] Actor is null or defeated, advancing turn');
      resetProcessingLock('Actor is null or defeated');
      advanceTurn();
      return;
    }
    
    console.log(`[BattleLogic] Processing turn for ${actor.name} (${actor.id})`);
    addLogMessage(`${actor.name}'s turn`);
    
    // If it's a player's turn, show action buttons and set active player
    if (actor.isPlayer) {
      useBattleUIStateStore.getState().setShowActionButtons(true);
      useBattleStateStore.getState().setActivePlayerOrbling(actor);
      
      // If auto-battle is enabled, initiate auto action
      if (autoBattleSettings.isAutoBattleEnabled) {
        console.log('[BattleLogic] Auto-battle enabled, initiating auto action');
        initiateAutoBattleAction(actor);
      } else {
        // For manual player turns, we keep the lock on until they take an action
        console.log('[BattleLogic] Manual player turn - waiting for user input');
      }
    } else {
      // Enemy turn logic
      useBattleUIStateStore.getState().setShowActionButtons(false);
      useBattleStateStore.getState().setActivePlayerOrbling(null);
      
      // Execute enemy action with a delay for visual effect
      isHandlingActionDelayRef.current = true;
      
      // Clear any existing timeouts before setting a new one
      clearAllActionTimeouts();
      
      const timeoutId = setTimeout(() => {
        // First thing in the timeout: clear the action delay flag
        isHandlingActionDelayRef.current = false;
        
        // Get fresh state
        const currentGameOver = gameOverRef.current;
        
        // Only proceed if the actor is still alive and game isn't over
        if (actor.currentHp > 0 && !currentGameOver) {
          console.log(`[BattleLogic] Enemy ${actor.name} taking turn after delay`);
          const actionExecutorContext: ActionExecutorContext = {
            getState: useBattleStateStore.getState,
            getUIState: useBattleUIStateStore.getState,
            actions: {
              addLogMessage,
              updateOrblingHpInParty: (targetId, damage, isTargetPlayer) => {
                // Get the current state
                const state = useBattleStateStore.getState();
                const targetParty = isTargetPlayer ? state.playerParty : state.enemyParty;
                const targetIndex = targetParty.findIndex(o => o.id === targetId);
                
                if (targetIndex === -1) return false;
                
                // Update the HP
                const updatedTarget = {
                  ...targetParty[targetIndex],
                  currentHp: Math.max(0, targetParty[targetIndex].currentHp - damage)
                };
                
                // Update the appropriate party
                const updatedParty = [...targetParty];
                updatedParty[targetIndex] = updatedTarget;
                
                if (isTargetPlayer) {
                  useBattleStateStore.getState().setPlayerParty(updatedParty);
                } else {
                  useBattleStateStore.getState().setEnemyParty(updatedParty);
                }
                
                return true;
              }
            },
            uiActions: {
              setShowActionButtons: useBattleUIStateStore.getState().setShowActionButtons,
              setIsTargeting: useBattleUIStateStore.getState().setIsTargeting,
              setSelectedTarget: useBattleUIStateStore.getState().setSelectedTarget
            },
            isHandlingActionDelayRef,
            advanceTurnFunc: advanceTurn,
            checkGameOverFunc: checkGameOver,
            actionTimeout: battleStore.actionTimeout,
            setActionTimeout,
            clearActionTimeout
          };
          
          performEnemyActionLogic(actor, actionExecutorContext);
        } else {
          console.log(`[BattleLogic] Enemy ${actor.name} cannot act (defeated or game over)`);
          resetProcessingLock('Enemy cannot act');
          advanceTurn();
        }
      }, 1000); // 1 second delay for enemy turn visual effect
      
      // Store the timeout ID for cleanup
      setActionTimeout(timeoutId);
    }
  }, [turnQueue, currentTurnIndex, isGameLoaded, gameOverRef, 
    initialBattleSetupDoneRef, isHandlingActionDelayRef, isAutoProcessingCurrentActorRef, 
    isProcessingTurnRef, resetProcessingLock, advanceTurn, addLogMessage, 
    autoBattleSettings, initiateAutoBattleAction, clearAllActionTimeouts, setActionTimeout, 
    performEnemyActionLogic, checkGameOver]); // Updated dependency array

  // Sync player orbling names from GameDataContext to battle state
  useEffect(() => {
    if (!isGameLoaded || !initialBattleSetupDoneRef.current || !battleStore.playerParty.length) return;
    
    let namesActuallyChanged = false;
    const updatedPlayerPartyData = battleStore.playerParty.map(battleOrbling => {
      const contextOrbling = contextPlayerOrblings.find(co => co.id === battleOrbling.id);
      if (contextOrbling && battleOrbling.name !== contextOrbling.name) {
        namesActuallyChanged = true;
        return { ...battleOrbling, name: contextOrbling.name };
      }
      return battleOrbling;
    });

    if (namesActuallyChanged) {
      battleStore.setPlayerParty(updatedPlayerPartyData);
      // Create a new array for turnQueue instead of using an updater function
      const currentTurnQueue = battleStore.turnQueue;
      const updatedTurnQueue = currentTurnQueue.map(qo => {
        if (qo.isPlayer) {
          const updatedPlayer = updatedPlayerPartyData.find(p => p.id === qo.id);
          return updatedPlayer || qo;
        }
        return qo;
      });
      battleStore.setTurnQueue(updatedTurnQueue);
      
      // Update any references to player orblings
      if (currentActorForDisplayRef.current?.isPlayer) {
        const updatedActor = updatedPlayerPartyData.find(p => p.id === currentActorForDisplayRef.current?.id);
        if (updatedActor) currentActorForDisplayRef.current = updatedActor;
      }
      
      const currentActivePlayer = battleStore.activePlayerOrbling;
      if (currentActivePlayer?.isPlayer) {
        const updatedActive = updatedPlayerPartyData.find(p => p.id === currentActivePlayer.id);
        if (updatedActive) battleStore.setActivePlayerOrbling(updatedActive);
      }
    }
  }, [contextPlayerOrblings, isGameLoaded, battleStore]); // Player name sync effect

  // Handle battle outcome and robustly clear all timeouts/locks
  useEffect(() => {
    if (gameOverRef && initialBattleSetupDoneRef.current && !battleStore.battleOutcome) {
      const battleOutcomeService = new BattleOutcomeService(gameDataContext, toast, battleStore);
      if (battleStore.gameOver) {
        battleOutcomeService.processBattleConclusion(battleStore.gameOver, battleStore.playerParty);
      }
      resetProcessingLock('Battle outcome processed');
      clearAllActionTimeouts();
    }
  }, [gameOver, battleStore.battleOutcome, lifecycleContext, gameDataContext, clearAllActionTimeouts, resetProcessingLock, toast, battleStore]);

  const onAttackClick = useCallback(() => {
    const storeState = useBattleStateStore.getState();
    const uiState = useBattleUIStateStore.getState();
    if (gameOverRef.current || !storeState.activePlayerOrbling || storeState.activePlayerOrbling.currentHp <= 0 || uiState.isTargeting || autoBattleSettings.isAutoBattleEnabled) return;
    if (isProcessingTurnRef.current || isHandlingActionDelayRef.current || isAutoProcessingCurrentActorRef.current) {
      addLogMessage("Battle system is busy. Please wait."); return;
    }
    isProcessingTurnRef.current = true;
    // Set targeting mode in the UI state
    setIsTargeting(true);
    setShowActionButtons(false);
    addLogMessage(`${storeState.activePlayerOrbling.name}, select a target to attack.`);
  }, [addLogMessage, setIsTargeting, setShowActionButtons, gameOverRef, isProcessingTurnRef, isHandlingActionDelayRef, isAutoProcessingCurrentActorRef, autoBattleSettings.isAutoBattleEnabled]);
  
  const onTargetSelect = useCallback((target: Orbling) => {
    const storeState = useBattleStateStore.getState();
    const uiState = useBattleUIStateStore.getState();
    if (gameOverRef.current || !storeState.activePlayerOrbling || storeState.activePlayerOrbling.currentHp <= 0 || target.currentHp <= 0 || !uiState.isTargeting || autoBattleSettings.isAutoBattleEnabled) {
      if (uiState.isTargeting && !autoBattleSettings.isAutoBattleEnabled) {
        resetProcessingLock('Target selection invalid');
        setShowActionButtons(true);
        setIsTargeting(false);
      }
      return;
    }
    
    if (target.isPlayer === storeState.activePlayerOrbling.isPlayer) {
      addLogMessage("Cannot target your own team members for an attack!");
      resetProcessingLock('Cannot target own team');
      setIsTargeting(false);
      setShowActionButtons(true);
      return;
    }
    
    // Create an ActionExecutionService instance and execute the attack
    const actionExecutionService = new ActionExecutionService(
      () => useBattleStateStore.getState(),
      useBattleStateStore.getState()
    );
    actionExecutionService.performAttackLogic(storeState.activePlayerOrbling, target);
    
    // Reset targeting state
    setIsTargeting(false);
    setShowActionButtons(false);
    
    // Process turn completion after the attack
    advanceTurn();
  }, [advanceTurn, addLogMessage, setIsTargeting, setShowActionButtons, gameOverRef, resetProcessingLock, autoBattleSettings.isAutoBattleEnabled]);




// Removed duplicate main turn processing effect - this was causing the lock issue
// The original effect is already defined earlier in the file

useEffect(() => { // Sync player orbling names from GameDataContext to battle state
  if (!isGameLoaded || !initialBattleSetupDoneRef.current || !battleStore.playerParty.length) return;
  let namesActuallyChanged = false;
  const updatedPlayerPartyData = battleStore.playerParty.map(battleOrbling => {
    const contextOrbling = contextPlayerOrblings.find(co => co.id === battleOrbling.id);
    if (contextOrbling && battleOrbling.name !== contextOrbling.name) {
      namesActuallyChanged = true;
      return { ...battleOrbling, name: contextOrbling.name };
    }
    return battleOrbling;
  });
  
  if (namesActuallyChanged) {
    battleStore.setPlayerParty(updatedPlayerPartyData);
  }
}, [isGameLoaded, battleStore, contextPlayerOrblings, initialBattleSetupDoneRef]);
  
  const updateOrblingNameInBattle = useCallback((orblingId: number, newName: string) => {
    updateContextOrblingName(orblingId, newName);
  }, [updateContextOrblingName]);

  const currentActorForUI = useMemo(() => {
    const storeSnapshot = useBattleStateStore.getState();
    if (!initialBattleSetupDoneRef.current || !storeSnapshot.turnQueue || storeSnapshot.currentTurnIndex < 0 || storeSnapshot.currentTurnIndex >= storeSnapshot.turnQueue.length) {
      return null;
    }
    const actorFromQueue = storeSnapshot.turnQueue[storeSnapshot.currentTurnIndex];
    if (!actorFromQueue) return null;
    return actorFromQueue || null;
  }, [turnQueue, currentTurnIndex, playerParty, enemyParty]);

  const anyProcessingLockActive = Boolean(isProcessingTurnRef.current) || Boolean(isHandlingActionDelayRef.current) || Boolean(isAutoProcessingCurrentActorRef.current);
  
  const isBattleFullyLoadedAndActive = useMemo(() => {
    const storeState = useBattleStateStore.getState();
    return isGameLoaded && 
           initialBattleSetupDoneRef.current && 
           (storeState.playerParty.length > 0 || storeState.enemyParty.length > 0 || storeState.gameOver !== null);
  }, [isGameLoaded, playerParty, enemyParty, gameOver]);

  // Return the hook's public API
  return {
    playerParty: battleStore.playerParty, // Ensure direct access to store state for UI
    enemyParty: battleStore.enemyParty,
    battleLog: battleStore.battleLog,
    turnQueue: battleStore.turnQueue,
    activePlayerOrbling: battleStore.activePlayerOrbling,
    // UI state from UI store
    selectedTarget,
    isTargeting,
    showActionButtons,
    // UI state setters
    setSelectedTarget,
    setIsTargeting,
    setShowActionButtons,
    setIsProcessingTurn,
    gameOver: battleStore.gameOver,
    battleOutcome: battleStore.battleOutcome,
    roundCount: battleStore.roundCount,
    isAutoBattleEnabled: autoBattleSettings.isAutoBattleEnabled,
    initializeBattle: initializeBattleWrapper,
    onAttackClick, 
    onTargetSelect,
    onDefendClick: () => {}, // Placeholder for interface compatibility
    updateOrblingName: updateOrblingNameInBattle,
    toggleAutoBattle,
    currentActorForDisplay: currentActorForUI,
    isBattleReady: isBattleFullyLoadedAndActive,
    isProcessingTurn: anyProcessingLockActive,
  };
  // NOTE: All UI state now comes from useBattleUIStateStore. If you add new UI state, add it here and migrate consumers accordingly.
}

// Export the hook for use in components
export default useBattleLogic;
