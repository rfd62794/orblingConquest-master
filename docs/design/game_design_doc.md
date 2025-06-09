
# Orbling Conquest - MVP Game Design Document

## 1. Game Overview

## 1a. Technical Implementation

- **Language:** TypeScript (strictly typed)
- **State Management:** Zustand store (`BattleStateService.ts`) and global persistent settings store (`useSettingsStore.ts`)
- **Battle Logic:** Encapsulated in `ActionExecutionService.ts`, which manages turn order, attack logic, and state updates via store actions.
- **Logging:** All significant battle events are logged using the store’s `addLogMessage` action.
- **Extensibility:** New features (skills, roles, UI components) can be added by expanding the store/actions and service modules.
- **Structure:** Modular, with clear separation between state, logic, and UI (if implemented).
- **Persistent Settings:** The Auto-Battle toggle is managed globally via a dedicated settings store, persisted in `localStorage`, and respected by all battles and UI components.

## 1b. Current MVP Progress

- **Battle System:** Fully functional turn-based combat with party management, turn queue, and stat-based action resolution.
- **State Management:** All Orbling, party, and battle data is managed in a centralized Zustand store.
- **Action Execution:** Attacks, defending, and HP updates are handled via dedicated service classes and store actions.
- **Logging:** All major events (attacks, defeats, invalid actions) are logged for player feedback and debugging.
- **Extensible Architecture:** Codebase is structured for easy addition of new skills, roles, and features.
- **Type Safety:** All core logic is strictly typed for reliability and maintainability.

**Terminology Consistency:**

- The document and codebase consistently use the terms:
  - **Orbling**: The core creature unit, with stats and roles, matching the `Orbling` type/interface in code.
  - **Role Core**: An equippable item defining an Orbling's role and skill tree, as described in both design and code.
  - **Battle Actions**: Actions such as attack, defend, and skill use, implemented via the Zustand store and `ActionExecutionService`.
  - **Battle Log**: All in-game events are logged using the store’s `addLogMessage` function.

**Planned/Not Yet Implemented:**

- Breeding and generational progression
- Advanced skill trees and Role Core crafting
- Full UI/UX for battle and party management
- Additional battle mechanics (status effects, buffs/debuffs, etc.)

### Extensibility & Future Work

- The modular, strictly typed architecture allows:
  - New skills, roles, and Orbling types to be added with minimal refactoring
  - Expansion of the battle system (e.g., new action types, advanced AI, multiplayer)
  - UI/UX enhancements and additional game modes
- Future work will focus on breeding, deeper progression, and richer battle mechanics.

---

## 3. User Interface & Settings

### 3.1 Persistent Auto-Battle Toggle

- **Feature:** The game provides a global, persistent Auto-Battle toggle.
- **Access:** The toggle is accessible from the Navbar (on all screens) and from the battle screen UI.
- **Persistence:** The setting is saved in `localStorage` and persists across sessions and battles.
- **Behavior:** When enabled, Auto-Battle is active for all battles until explicitly turned off by the player. The battle logic always respects this setting.
- **Implementation:**
  - Managed by a global Zustand settings store (`useSettingsStore.ts`).
  - UI uses a consistent toggle switch, with a tooltip explaining persistence.
  - There is no longer a local, per-battle Auto-Battle toggle; all logic references the global setting.

---

- **Title:** Orbling Conquest
- **Genre:** Turn-Based Role-Playing Game (RPG)
- **Platform:** Platform-agnostic (focus on Web/Desktop for MVP)
- **Target Audience:** Fans of classic JRPGs (e.g., Dragon Quest), monster-collecting games, and strategic team-building.
- **Game Concept:** The player's vessel crash-lands on an uncharted planet. The central, surviving section of the ship becomes wedged in the only entrance to a natural sanctuary, transforming it into a traversable barrier and the player's initial base of operations – the "Synthesis Lab." The player must research, train, and breed the native Orblings to survive and thrive. The MVP is centered on a tight, satisfying core loop of Battle -> Train -> Breed. (See `docs/lore_design_doc.md` for a detailed account of the crash.)

## 2. Core Gameplay Mechanics

### 2.1 Battle System (Implemented)

- **Format:** Face-to-face, turn-based combat (no grid or positioning), inspired by classic JRPGs.
- **Party Size:** Up to 3 Orblings per side (player and enemy).
- **Turn Queue:** Calculated each round based on Orbling SPD stat, and displayed to the player.
- **Action Execution:** All actions (attack, defend, etc.) are handled by the `ActionExecutionService` TypeScript class, which uses methods from the Zustand store (`BattleStateService`).
- **Event Logging:** Every significant event (attacks, defeats, invalid targets, etc.) is recorded using the store’s `addLogMessage` action for player feedback and debugging.
- **Stat Updates:** HP, MP, and other stats are updated in real time using store actions (e.g., `updateOrblingHpInParty`, `setOrblingDefending`).
- **Extensibility:** The modular structure allows for new skills, roles, and battle mechanics to be added easily.

### 2.2 The Role Trinity (Team Balance)

Balance is achieved through a classic Tank/Striker/Support trinity.

- **Tank (The Shield):** Absorbs damage and protects the team (High HP/DEF).
- **Striker (The Sword):** Deals damage and eliminates threats (High ATK/MATK).
- **Support (The Strategist):** Enables the team through healing, buffs, and debuffs (High MP/MDEF).

### 2.3 Orbling Stats & Attributes

- **Core Stats:** HP, MP, ATK, DEF, MATK, MDEF, SPD.
- **The Orbling:** The player's creature. It is an elemental "blank slate." Its stats grow upon leveling up. The player's goal is to create stronger Orblings through generational breeding, not hidden random values. All potential is clear and visible.
  - **Potential Display:** When viewing an Orbling's stats, key stat growth potentials (e.g., HP Growth, ATK Potential) are shown with simple ratings (Low, Average, High). These potentials are derived directly from the parents' averaged potential and indicate the likely stat range at higher levels.
- **The Role Core:** A crafted, equippable item that defines an Orbling's role, stat modifications, and available skill tree.
  - **Stat Modifications:** Role Cores provide percentage-based bonuses or penalties to an Orbling's base stats *after* leveling is applied.

### 2.4 Balance Layer 1: Physical vs. Magical Damage

- **Physical Attacks:** Use ATK vs. DEF.
- **Magical Attacks:** Use MATK vs. MDEF.
- **Purpose:** Creates a clear need for both physical and magical Strikers to overcome varied enemy defenses.

### 2.5 Balance Layer 2: Unique Skill Design

Variety comes from mechanically distinct skills, not complex damage types.

- **Melee Striker Skills:** Focus on high-power, single-target physical hits.
- **Ranged Striker Skills:** Focus on multi-hit physical attacks, critical hits, and applying status effects.
- **Magical Striker Skills:** Offer Area-of-Effect (AoE) damage and unmatched party-wide utility.

## 3. Core Progression Systems
### 3.1 Training & Leveling
*   **Experience (XP):** Orblings gain XP from battles to Level Up, increasing base stats.
*   **Role Points (RP):** Orblings gain RP to unlock new skills from their equipped Role Core's skill tree.
    *   **Distribution:** Both XP and RP are shared equally among all 3 Orblings in the active battle party at the end of combat.

### 3.2 Role Cores, Stats, & Skill Trees
A Role Core is a crafted item that grants access to a linear Skill Tree and modifies stats.

**Stat Modifier Table:**

| Stat  | Knight Core (Tank) | Warrior Core (Melee) | Archer Core (Ranged) | Mage Core (Magic) | Cleric Core (Support) |
| :---- | :----------------- | :------------------- | :------------------- | :---------------- | :-------------------- | :---------------- |
| HP    | ++ (+20%)          | + (+10%)             | - (-10%)             | -- (-20%)         |                       |
| MP    | - (-10%)           | -- (-20%)            |                      | ++ (+20%)         | ++ (+20%)             |
| ATK   |                    | ++ (+20%)            |                      | -- (-20%)         | -- (-20%)             |
| DEF   | ++ (+20%)          |                      | - (-10%)             | - (-10%)          |                       |
| MATK  | -- (-20%)          | -- (-20%)            | - (-10%)             | ++ (+20%)         | + (+10%)              |
| MDEF  | + (+10%)           | - (-10%)             |                      | + (+10%)          | ++ (+20%)             |
| SPD   | -- (-20%)          | - (-10%)             | ++ (+20%)            |                   | - (-10%)              |

### 3.3 Role Core Crafting

- **Role Cores:** Crafted from resources found in the world, Role Cores define an Orbling’s role and skill tree. Each core can be upgraded or customized.
- **Crafting System:** Players collect resources and blueprints to craft and improve Role Cores, unlocking new skills and stat modifiers.

## 4. World Structure & Progression

### 4.1 The Synthesis Lab (Base)

The player’s base of operations. Features include:

- Orbling storage and management
- Role Core crafting station
- Breeding chamber
- Training simulator
- Battle log and research terminal

### 4.2 Exploration & Encounter System

- **Exploration:** The world is divided into biomes/zones, each with unique Orblings, resources, and challenges. Exploration is menu-driven for MVP.
- **Encounters:** Random and scripted encounters occur during exploration, leading to battles, resource finds, or story events.

### 2.6 Enemy Design (MVP)

Enemy Orblings mirror the roles available to the player, allowing for asset re-use and intuitive crafting loops.
- **Warrior Orbling:**
  - **Behavior:** A high-ATK, slow-moving threat. Uses Power Strike.
  - **Drops:** Chipped Blade Fragment (for Warrior Core crafting).
- **Knight Orbling:**
  - **Behavior:** A high-DEF tank. Uses Taunt to draw attacks and Defend to reduce damage.
  - **Drops:** Dented Shield Plate (for Knight Core crafting).
- **Archer Orbling:**
  - **Behavior:** A high-SPD, fragile damage dealer. Uses multi-hit attacks.
  - **Drops:** Frayed Bowstring (for Archer Core crafting).
- **Mage Orbling:**
  - **Behavior:** A high-MATK glass cannon. Uses a basic AoE spell.
  - **Drops:** Charged Crystal Shard (for Mage Core crafting).

## 3. Core Progression Systems

<!-- Core progression content remains here -->

## 4. World & Lore (MVP Focus)

- **The Crash:** The player's spacecraft experiences a catastrophic failure, crash-landing on an uncharted alien planet. The central, most durable section of the ship becomes wedged into the sole entrance of a natural, amphitheater-like sanctuary. This wreckage, while a barrier, also becomes a forced passage, its damaged but functional doors now controlling access. The ship's interior, particularly the "Synthesis Lab," forms the player's initial base of operations. (For a detailed narrative of the crash, see `docs/lore_design_doc.md`.)
- **Genus Orbus:** The scientific classification for all orb-like beings.
- **Species Orbling:** The adaptable species the player raises. For the MVP, this is the only species encountered.
- **The Rumor:** NPCs (potentially the ship's computer) might mention anomalies suggesting other Orbus species ("Magma," "Primal") in distant regions, setting up future content.

## 5. MVP Feature Scope

**Features to INCLUDE:**

- **Core Systems:** Turn-based combat, XP/RP progression, 3v3 party battles.
- **Orblings:** A single "blank slate" Orbling species.
- **Roles:** 5 basic Role Cores (Knight, Warrior, Archer, Mage, Cleric).
- **Skills:** Simple linear skill trees (5-7 skills each) for the initial Roles.
- **Breeding:** Basic system with stat averaging and the defined RP/Compatibility inheritance.
- **Crafting & Economy:** Simple gold and material system tied to enemy drops.
- **Enemies:** A small variety of 5-8 enemy types mirroring player roles.

**Features to EXCLUDE from MVP:**

- The "Orbus/Ascension" System
- Elements & Damage Types
- Grid-Based Movement
- Complex Crafting/Base Building
- Dispatch Missions
