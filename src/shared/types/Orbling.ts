/**
 * Represents an Orbling entity in the game.
 */
export interface Orbling {
  id: string;
  name: string;
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spd: number;
    mp: number;
  };
  currentStats: {
    hp: number;
    atk: number;
    def: number;
    spd: number;
    mp: number;
  };
  level: number;
  currentXp: number;
  xpToNextLevel: number;
  roleCoreId: string | null;
  potential: string[];
  skills: any[]; // Replace with proper skill type when available
  currentHp: number;
  currentMp: number;
  statusEffects: any[]; // Replace with proper status effect type when available
  rp: number; // Relationship points
}
