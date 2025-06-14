
// src/services/ActionExecutionService.ts
import type { Orbling, BattleState, BattleActions, useBattleStateStore } from './BattleStateService';
import { useBattleUIStateStore, type BattleUIActions } from './BattleUIStateStore';
import { getOrblingWithLatestStatsUtil } from '@/lib/battleUtils';

export class ActionExecutionService {
  private getBattleState: () => BattleState;
  private battleActions: BattleActions; // Properly type the store instance with all available methods
  private battleUIActions: typeof useBattleUIStateStore;

  constructor(
    getBattleState: () => BattleState, 
    battleActions: BattleActions,
    battleUIActions = useBattleUIStateStore
  ) {
    this.getBattleState = getBattleState;
    this.battleActions = battleActions; // This is the store instance
    this.battleUIActions = battleUIActions;
  }

  performAttackLogic(attackerInput: Orbling, targetInput: Orbling): void {
    const { playerParty, enemyParty } = this.getBattleState();
    const attacker = getOrblingWithLatestStatsUtil(attackerInput, playerParty, enemyParty);
    const target = getOrblingWithLatestStatsUtil(targetInput, playerParty, enemyParty);

    if (!attacker || attacker.currentHp <= 0) {
      this.battleActions.addLogMessage(`${attackerInput.name} is defeated and cannot attack.`);
      return;
    }
    if (!target) {
      this.battleActions.addLogMessage(`Target ${targetInput.name} not found or invalid for attack.`);
      return;
    }
    if (target.currentHp <= 0) {
      this.battleActions.addLogMessage(`${target.name} is already defeated.`);
      return;
    }

    // Simple damage calculation (ATK - DEF)
    let damage = Math.max(1, attacker.atk - target.def); // Ensure at least 1 damage
    let defendingMsg = '';
    if (target.defending) {
      const reduced = Math.floor(damage / 2) || 1;
      defendingMsg = ` (defending: reduced to ${reduced})`;
      damage = reduced;
      // Clear defending flag after being attacked
      this.battleActions.setOrblingDefending(target.id, target.isPlayer, false);
    }
    this.battleActions.addLogMessage(`${attacker.name} attacks ${target.name} for ${damage} damage!${defendingMsg}`);

    // updateOrblingHpInParty returns true if the target was defeated
    const targetDefeated = this.battleActions.updateOrblingHpInParty(target.id, damage, target.isPlayer);
    
    // Note: Game over checks are handled by BattleFlowService after an action.
  }
}

    