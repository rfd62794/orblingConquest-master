import create from 'zustand';

interface SettingsState {
  isAutoBattleEnabled: boolean;
  setIsAutoBattleEnabled: (enabled: boolean) => void;
}

const SETTINGS_KEY = 'orbling_settings';

function loadSettings(): Partial<SettingsState> {
  if (typeof window === 'undefined') return {};
  try {
    const stored = window.localStorage.getItem(SETTINGS_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.warn('Failed to load settings from localStorage:', e);
  }
  return {};
}

function saveSettings(state: SettingsState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      isAutoBattleEnabled: state.isAutoBattleEnabled,
    }));
  } catch (e) {
    console.warn('Failed to save settings to localStorage:', e);
  }
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  isAutoBattleEnabled: loadSettings().isAutoBattleEnabled ?? false,
  setIsAutoBattleEnabled: (enabled: boolean) => {
    set({ isAutoBattleEnabled: enabled });
    saveSettings({ ...get(), isAutoBattleEnabled: enabled });
  },
}));
