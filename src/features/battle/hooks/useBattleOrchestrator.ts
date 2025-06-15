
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
    
    // Find a living target
    const livingTargets = playerParty.filter((o: Orbling) => o.currentHp > 0);
    if (livingTargets.length === 0) {
      checkGameOverFunc();
      return;
    }
    
    // Select random target
    const target = livingTargets[Math.floor(Math.random() * livingTargets.length)];
    
    // Execute attack
    performPlayerAttackLogic(enemy, target, context);
  };

  const performEnemyTurn = useCallback((enemy: Orbling) => {
    performEnemyActionLogic(enemy, actionExecutorContext as any);
  }, [actionExecutorContext]);

  const initiateAutoBattleAction = useCallback((actor: Orbling) => {
    console.log('[AutoBattle] initiateAutoBattleAction called', {
      actor,
      gameOver,
      actorHp: actor.currentHp,
      isPlayer: actor.isPlayer,
      isAutoBattleEnabled: autoBattleSettings.isAutoBattleEnabled,
      isAutoBattleEnabledRef: isAutoBattleEnabledRef.current,
      isProcessingTurn: isProcessingTurnRef.current,
      isHandlingActionDelay: isHandlingActionDelayRef.current,
      isAutoProcessingCurrentActor: isAutoProcessingCurrentActorRef.current
    });
    if (gameOver || actor.currentHp <= 0 || !actor.isPlayer || !autoBattleSettings.isAutoBattleEnabled) {
      console.log('[AutoBattle] Skipping auto-battle action due to state:', {
        gameOver,
        actorHp: actor.currentHp,
        isPlayer: actor.isPlayer,
        isAutoBattleEnabled: autoBattleSettings.isAutoBattleEnabled
      });
      if (isAutoProcessingCurrentActorRef.current) isAutoProcessingCurrentActorRef.current = false;
      if (isProcessingTurnRef.current) {
        console.log('[AutoBattle] Early return (actor invalid/dead/auto-off): resetting isProcessingTurnRef.current to false');
        isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
      }
      if (!isHandlingActionDelayRef.current && !checkGameOver()) {
        advanceTurn();
      }
      return;
    }
    console.log(`[AutoBattle] Auto-Battle: ${actor.name} taking action...`);
    addLogMessage(`Auto-Battle: ${actor.name} taking action...`);
    const currentParties = useBattleStateStore.getState();
    const livingEnemies = currentParties.enemyParty.filter(o => o.currentHp > 0);

    if (livingEnemies.length === 0) {
      console.log('[AutoBattle] No living enemies to target.');
      addLogMessage("Auto-Battle: No living enemies to target.");
      if (isAutoProcessingCurrentActorRef.current) isAutoProcessingCurrentActorRef.current = false;
      if (isProcessingTurnRef.current) {
        console.log('[AutoBattle] Early return (no living enemies): resetting isProcessingTurnRef.current to false');
        isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
      }
      if (!isHandlingActionDelayRef.current && !checkGameOver()) {
        advanceTurn();
      }
      return;
    }
    const randomEnemyTarget = livingEnemies[Math.floor(Math.random() * livingEnemies.length)];

    // Always clear all previous timeouts before setting a new one for auto-battle
    clearAllActionTimeouts();
    isAutoProcessingCurrentActorRef.current = true;
    // Store the timeout in Zustand store for robust cleanup
    console.log('[AutoBattle] Setting timeout for auto-battle action', { delay: AUTO_BATTLE_ACTION_DELAY });
    const timeoutId = setTimeout(() => {
      isAutoProcessingCurrentActorRef.current = false;
      const latestActorState = useBattleStateStore.getState();
      const currentActorForAction = actor;
      const currentTargetForAction = randomEnemyTarget;

      console.log('[AutoBattle] Auto-battle timeout triggered', {
        currentActorForAction,
        currentTargetForAction,
        isAutoBattleEnabledRef: isAutoBattleEnabledRef.current,
        gameOverRef: gameOverRef
      });
      if (currentActorForAction?.currentHp > 0 && currentTargetForAction?.currentHp > 0 && isAutoBattleEnabledRef.current && !gameOverRef) {
        console.log('[AutoBattle] Performing attack', { currentActorForAction, currentTargetForAction });
        performAttack(currentActorForAction, currentTargetForAction);
      } else {
        console.log(`[AutoBattle] Auto-battle for ${actor.name} aborted.`);
        addLogMessage(`Auto-battle for ${actor.name} aborted.`);
        if (isProcessingTurnRef.current && !isHandlingActionDelayRef.current && !checkGameOver()) {
          advanceTurn();
        } else if (!isProcessingTurnRef.current && !isHandlingActionDelayRef.current && !checkGameOver()) {
          advanceTurn();
        }
      }
      // Always clear the timeout from the store after execution
      clearActionTimeout();
    }, AUTO_BATTLE_ACTION_DELAY);
    setActionTimeout(timeoutId); // Store timeout in Zustand for cleanup
  }, [performAttack, advanceTurn, checkGameOver, addLogMessage, clearAllActionTimeouts, setActionTimeout, clearActionTimeout, gameOverRef]);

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
          console.log('[AutoBattle][mainTurnEffect] isProcessingTurnRef.current set to true', { actor: actorForProcessing });
          initiateAutoBattleAction(currentActiveOrbling);
        }
      }
    } else { // Auto-battle was just disabled
      addLogMessage(`Auto-Battle Disabled.`);
      setShowActionButtons(true);
      
      // Clear any pending actions
      if (currentActiveOrbling?.isPlayer && currentActiveOrbling.currentHp > 0 && !gameOverRef.current) {
        clearAllActionTimeouts();
        isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
      }
    }
  }, [addLogMessage, battleStore, initiateAutoBattleAction, clearAllActionTimeouts]);


  const initializeBattleWrapper = useCallback((): boolean => {
    clearAllActionTimeouts();
    isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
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
      if(isProcessingTurnRef.current) isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
      return false;
    }
  }, [lifecycleContext, gameDataContext, toast, battleStore, clearAllActionTimeouts, checkGameOver]);

  // Main turn processing effect: robustly manages actor selection, refs, and timeout logic
  useEffect(() => {
    if (gameOverRef) {
      if (isProcessingTurnRef.current) isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
      return;
    }
    if (!isGameLoaded || !initialBattleSetupDoneRef.current) {
      if (isProcessingTurnRef.current) isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
      return;
    }
    if (isHandlingActionDelayRef.current || isAutoProcessingCurrentActorRef.current) return;
    
    const storeSnapshot = useBattleStateStore.getState();
    const uiState = useBattleUIStateStore.getState();
    if (isProcessingTurnRef.current && !(uiState.showActionButtons && storeSnapshot.activePlayerOrbling)) return;

    const actorFromQueue = (storeSnapshot.currentTurnIndex >= 0 && storeSnapshot.currentTurnIndex < storeSnapshot.turnQueue.length) ? storeSnapshot.turnQueue[storeSnapshot.currentTurnIndex] : null;
    const actorForProcessing = actorFromQueue || null;
    
    currentActorForDisplayRef.current = actorForProcessing;

    if (!actorForProcessing || actorForProcessing.currentHp <= 0) {
      if (!checkGameOver()) {
        advanceTurn();
      } else {
        if (isProcessingTurnRef.current) isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
      }
      return;
    }

    isProcessingTurnRef.current = true;
    battleStore.setActivePlayerOrbling(actorForProcessing.isPlayer ? actorForProcessing : null);

    const turnKey = `${storeSnapshot.roundCount}-${actorForProcessing.id}`;
    if (loggedTurnStartKeyRef.current !== turnKey) {
      battleStore.addLogMessage(`${actorForProcessing.isPlayer ? '' : 'Enemy '}${actorForProcessing.name}'s turn.`);
      loggedTurnStartKeyRef.current = turnKey;
    }

    if (actorForProcessing.isPlayer) {
      if (autoBattleSettings.isAutoBattleEnabled) {
        setShowActionButtons(false);
        setIsTargeting(false);
        setSelectedTarget(null);
        initiateAutoBattleAction(actorForProcessing);
      } else {
        setShowActionButtons(true);
        setIsTargeting(false);
        setSelectedTarget(null);
        isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
      }
    } else {
      setShowActionButtons(false);
      setIsTargeting(false);
      setSelectedTarget(null);
      performEnemyTurn(actorForProcessing);
    }
  }, [
    isGameLoaded, currentTurnIndex, roundCount, turnQueue, playerParty, enemyParty, gameOver, showActionButtons, activePlayerOrbling, battleStore, advanceTurn, initiateAutoBattleAction, performEnemyTurn, checkGameOver
  ]); // All dependencies explicitly listed

  // Sync player orbling names from GameDataContext to battle state and update all refs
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
  }, [contextPlayerOrblings, isGameLoaded, battleStore]); // Dependency array is correct

  // Handle battle outcome and robustly clear all timeouts/locks
  useEffect(() => {
    if (gameOverRef && initialBattleSetupDoneRef.current && !battleStore.battleOutcome) {
      const battleOutcomeService = new BattleOutcomeService(gameDataContext, toast, battleStore);
      if (battleStore.gameOver) {
        battleOutcomeService.processBattleConclusion(battleStore.gameOver, battleStore.playerParty);
      }
      if (isProcessingTurnRef.current) isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
      clearAllActionTimeouts();
    }
  }, [gameOver, battleStore.battleOutcome, lifecycleContext, gameDataContext, clearAllActionTimeouts, toast, battleStore]);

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
        if(isProcessingTurnRef.current) isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
        setShowActionButtons(true);
        setIsTargeting(false);
      }
      return;
    }
    
    if (target.isPlayer === storeState.activePlayerOrbling.isPlayer) {
      addLogMessage("Cannot target your own team members for an attack!");
      if(isProcessingTurnRef.current) isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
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
  }, [advanceTurn, addLogMessage, setIsTargeting, setShowActionButtons, gameOverRef, isProcessingTurnRef, autoBattleSettings.isAutoBattleEnabled]);




useEffect(() => { // mainTurnProcessingEffect
  if (gameOverRef) {
    if (isProcessingTurnRef.current) isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
    return;
  }
  if (!isGameLoaded || !initialBattleSetupDoneRef.current) {
    if (isProcessingTurnRef.current) isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
    return;
  }
  if (isHandlingActionDelayRef.current || isAutoProcessingCurrentActorRef.current) return;
  
  const storeSnapshot = useBattleStateStore.getState();
  const uiStateSnapshot = useBattleUIStateStore.getState();
  if (isProcessingTurnRef.current && !(uiStateSnapshot.showActionButtons && storeSnapshot.activePlayerOrbling)) return;

  const actorFromQueue = (storeSnapshot.currentTurnIndex >= 0 && storeSnapshot.currentTurnIndex < storeSnapshot.turnQueue.length) ? storeSnapshot.turnQueue[storeSnapshot.currentTurnIndex] : null;
  const actorForProcessing = actorFromQueue || null;
  
  currentActorForDisplayRef.current = actorForProcessing;

  if (!actorForProcessing || actorForProcessing.currentHp <= 0) {
    if (!checkGameOver()) {
      advanceTurn();
    } else {
      if (isProcessingTurnRef.current) isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
    }
    return;
  }

  isProcessingTurnRef.current = true;
  battleStore.setActivePlayerOrbling(actorForProcessing.isPlayer ? actorForProcessing : null);

  const turnKey = `${storeSnapshot.roundCount}-${actorForProcessing.id}`;
  if (loggedTurnStartKeyRef.current !== turnKey) {
    battleStore.addLogMessage(`${actorForProcessing.isPlayer ? '' : 'Enemy '}${actorForProcessing.name}'s turn.`);
    loggedTurnStartKeyRef.current = turnKey;
  }

  if (actorForProcessing.isPlayer) {
    if (isAutoBattleEnabledRef.current) {
      setShowActionButtons(false);
      setIsTargeting(false);
      setSelectedTarget(null);
      initiateAutoBattleAction(actorForProcessing);
    } else {
      setShowActionButtons(true);
      setIsTargeting(false);
      setSelectedTarget(null);
      isProcessingTurnRef.current = false;
setIsProcessingTurn(false);
console.log('[AutoBattle] Reset: isProcessingTurnRef.current and setIsProcessingTurn(false) called');
    }
  } else {
    setShowActionButtons(false);
    setIsTargeting(false);
    setSelectedTarget(null);
    performEnemyTurn(actorForProcessing);
  }
}, [
  isGameLoaded, currentTurnIndex, roundCount, turnQueue, playerParty, enemyParty, gameOver, showActionButtons, activePlayerOrbling, // Store states
  battleStore, // Direct store actions
  advanceTurn, initiateAutoBattleAction, performEnemyTurn, checkGameOver // Callbacks
]);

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
