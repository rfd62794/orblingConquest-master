import { create } from 'zustand';
import type { Orbling } from './BattleStateService';

// UI-only state for the battle system
export interface BattleUIState {
  selectedTarget: Orbling | null;
  isTargeting: boolean;
  showActionButtons: boolean;
  isProcessingTurn: boolean;
}

export interface BattleUIActions {
  setSelectedTarget: (orbling: Orbling | null) => void;
  setIsTargeting: (targeting: boolean) => void;
  setShowActionButtons: (show: boolean) => void;
  setIsProcessingTurn: (processing: boolean) => void;
  resetBattleUIState: () => void;
}

const initialUIState: BattleUIState = {
  selectedTarget: null,
  isTargeting: false,
  showActionButtons: false,
  isProcessingTurn: false,
};

export const useBattleUIStateStore = create<BattleUIState & BattleUIActions>((set) => ({
  ...initialUIState,
  setSelectedTarget: (orbling) => set({ selectedTarget: orbling }),
  setIsTargeting: (targeting) => set({ isTargeting: targeting }),
  setShowActionButtons: (show) => set({ showActionButtons: show }),
  setIsProcessingTurn: (processing) => set({ isProcessingTurn: processing }),
  resetBattleUIState: () => set({ ...initialUIState }),
}));

// TODO: Update all battle UI consumers to use this store for UI state.
