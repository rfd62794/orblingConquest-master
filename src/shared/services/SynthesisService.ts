import { Orbling } from "../types/Orbling";

/**
 * Service for handling Orbling synthesis (breeding).
 */
export class SynthesisService {
  /**
   * Synthesizes two parent Orblings to create a new Orbling.
   * @param parent1 The first parent Orbling.
   * @param parent2 The second parent Orbling.
   * @returns The newly synthesized Orbling object.
   */
  synthesizeOrblings(parent1: Orbling, parent2: Orbling): Orbling {
    // Inherit base stats as the average of both parents
    const avg = (a: number, b: number) => Math.round((a + b) / 2);
    const baseStats = {
      hp: avg(parent1.baseStats.hp, parent2.baseStats.hp),
      atk: avg(parent1.baseStats.atk, parent2.baseStats.atk),
      def: avg(parent1.baseStats.def, parent2.baseStats.def),
      spd: avg(parent1.baseStats.spd, parent2.baseStats.spd),
      mp: avg(parent1.baseStats.mp, parent2.baseStats.mp),
    };

    // Potentials: combine unique potentials from both parents
    const potential = Array.from(new Set([...(parent1.potential || []), ...(parent2.potential || [])]));

    // Skills: union of both parents' skills (assume skill objects have unique IDs or names)
    const skillKey = (s: any) => s?.id || s?.name || JSON.stringify(s);
    const skillsMap = new Map<string, any>();
    (parent1.skills || []).forEach(s => skillsMap.set(skillKey(s), s));
    (parent2.skills || []).forEach(s => skillsMap.set(skillKey(s), s));
    const skills = Array.from(skillsMap.values());

    // Average RP
    const rp = avg(parent1.rp, parent2.rp);

    // Initial stats
    const currentStats = { ...baseStats };
    const currentHp = baseStats.hp;
    const currentMp = baseStats.mp;

    // Generate new Orbling
    const newOrbling: Orbling = {
      id: "new-orbling-" + Date.now(),
      name: "New Orbling",
      baseStats,
      currentStats,
      level: 1,
      currentXp: 0,
      xpToNextLevel: 100,
      roleCoreId: null,
      potential,
      skills,
      currentHp,
      currentMp,
      statusEffects: [],
      rp,
    };

    return newOrbling;
  }

  // TODO: Add other synthesis-related methods, e.g., checking compatibility,
  // handling costs (interacting with Inventory/Economy services).
}

// Optional: Export an instance of the service if you prefer a singleton pattern
// export const synthesisService = new SynthesisService();