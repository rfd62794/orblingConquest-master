
# Orbling Conquest – Game Design Document (2025)

## Table of Contents
1. Game Overview
2. Core Gameplay Loop
3. Technical Architecture & Data Flow
4. Core Systems & Mechanics
    - Battle System
    - Orblings & Role Cores
    - Synthesis (Breeding)
    - Crafting
    - Progression & Stat Growth
    - Encounter & Enemy Design
    - Persistent Settings & UI
5. Extensibility & Future Evolution
6. World & Lore
7. MVP Scope

---

## 1. Game Overview

**Title:** Orbling Conquest  
**Genre:** Turn-Based RPG, Monster-Collecting, Team-Building  
**Platform:** Web/Desktop (platform-agnostic)  
**Target Audience:** Fans of classic JRPGs, monster-collecting, and strategic party RPGs

**Premise:**  
After a catastrophic crash, the player’s ship becomes the gateway to a natural sanctuary on an uncharted planet. The “Synthesis Lab” within the wreckage becomes the base of operations. Players must research, train, and breed the native Orblings to survive and thrive, progressing through a tight loop of Battle → Train → Breed.

---

## 2. Core Gameplay Loop

```mermaid
graph TD;
    A[Explore] --> B[Encounter]
    B --> C[Battle]
    C --> D[Rewards: XP, RP, Materials]
    D --> E[Train & Level Up]
    D --> F[Craft Role Cores]
    D --> G[Synthesize (Breed) Orblings]
    E --> A
    F --> A
    G --> A
```

### Step-by-Step Breakdown

#### 1. **Explore**
- **Description:** The player chooses a biome/zone to explore via a menu-driven interface.
- **Technical:** Triggers the `EncounterTableService` to roll for an encounter based on area weights.
- **Gameplay Rationale:** Encourages risk/reward choices—harder zones yield better rewards.
- **Example:** Player selects "Crystal Glade"; the game rolls for a random encounter.

#### 2. **Encounter**
- **Description:** The system determines if the player finds a battle, resource, or story event.
- **Randomness:** Weighted random selection from the encounter table; some events are scripted.
- **Technical:** Calls `EncounterGenerationService` to generate enemies or events.
- **Example:** Player triggers a battle with 2 Warrior Orblings and 1 Mage Orbling.

#### 3. **Battle**
- **Description:** Classic 3v3 turn-based combat. Players select actions for each Orbling.
- **Player Choice:** Attack, defend, use skills, or enable Auto-Battle.
- **Technical:** `BattleStateService` manages state; `ActionExecutionService` resolves actions.
- **Gameplay Rationale:** Strategic depth via party composition and skill timing.
- **Example:** Player's Archer uses a multi-hit skill to finish off an enemy Mage.

#### 4. **Rewards: XP, RP, Materials**
- **Description:** After battle, the player receives experience (XP), role points (RP), and crafting materials.
- **Technical:** `BattleOutcomeService` distributes rewards; materials are added to inventory.
- **Gameplay Rationale:** Every battle meaningfully advances progression and crafting.
- **Example:** All party Orblings gain 50 XP, 10 RP, and the player receives a "Chipped Blade Fragment."

#### 5. **Train & Level Up**
- **Description:** Orblings level up, increasing base stats and unlocking new skills via Role Cores.
- **Player Choice:** Assign RP to unlock skills; decide which Orblings to focus on.
- **Technical:** `OrblingStatEngine` recalculates stats; skill unlocks update state.
- **Example:** Player spends RP to unlock "Battle Roar" on their Warrior's Role Core.

#### 6. **Craft Role Cores**
- **Description:** Use materials to craft or upgrade Role Cores, unlocking new roles and skill trees.
- **Player Choice:** Decide which Role Core to craft based on party needs and available materials.
- **Technical:** `PlayerInventoryManager` checks materials; crafting updates inventory and unlocks new roles.
- **Example:** Player crafts a "Mage Core" using a "Charged Crystal Shard."

#### 7. **Synthesize (Breed) Orblings**
- **Description:** Breed two Orblings to create a new Orbling with inherited stats and potentials.
- **Player Choice:** Select parents for optimal stat inheritance; plan for future generations.
- **Technical:** `SynthesisService` calculates offspring stats and adds the new Orbling to the party or storage.
- **Example:** Player breeds a high-HP Knight with a high-SPD Archer, producing an Orbling with balanced growth.

### Player Choice & Randomness
- **Player Choice:** Present at every stage—exploration path, party composition, skill unlocks, crafting, and breeding.
- **Randomness:** Encounter generation and material drops are weighted random, but all progression (XP, RP, stat growth) is deterministic and visible.
- **Gameplay Rationale:** Balances strategic planning with the excitement of discovery.

---

## 3. Technical Architecture & Data Flow

Orbling Conquest is architected for modularity, extensibility, and maintainability. The core is a set of service classes and Zustand-powered stores, with a clear separation between UI, state, and business logic.

### Architecture Overview

```mermaid
graph TD;
    UI[UI Components]
    Service[Service Classes]
    Store[Zustand Store]
    Storage[localStorage]

    UI -- dispatches actions --> Service
    Service -- updates --> Store
    Store -- triggers --> UI
    Service -- reads/writes --> Storage
    UI -- reads --> Store
```

- **UI Components:** React components for battle, party, menus, etc.
- **Service Classes:** Handle business logic (battle, party, synthesis, crafting, etc.).
- **Zustand Store:** Central state management for battle, party, settings, etc.
- **localStorage:** Persists global settings and progress.

### Data Flow Example: Player Attacks

1. **Player clicks "Attack" in UI.**
2. UI dispatches an action to `ActionExecutionService`.
3. `ActionExecutionService` calculates damage, updates Orbling HP, and logs the event.
4. Service updates the Zustand battle store.
5. Store triggers a re-render in the UI, showing new HP and log.

#### Mermaid Sequence Diagram

```mermaid
sequenceDiagram
    participant Player
    participant UI
    participant ActionService as ActionExecutionService
    participant Store as Zustand Store
    participant Log as Battle Log

    Player->>UI: Clicks "Attack"
    UI->>ActionService: dispatchAttack(attacker, target)
    ActionService->>Store: updateOrblingHpInParty()
    ActionService->>Log: addLogMessage()
    Store-->>UI: triggers re-render (new HP)
    Log-->>UI: triggers re-render (new log)
```

### Why Zustand & Service Classes?

- **Zustand:** Lightweight, unopinionated, and easy to persist/restore state.
- **Service Classes:** Encapsulate business logic, making it easy to test, extend, and maintain.
- **Separation of Concerns:** UI only handles display/input; services handle logic; store manages state.
- **Extensibility:** New features (e.g., status effects, advanced breeding) can be added as new services or store slices without refactoring the UI.

### Key Service Classes

- `BattleStateService`: Manages battle state, turn order, and round progression.
- `ActionExecutionService`: Executes battle actions, calculates outcomes.
- `PartyManagementService`: Handles party composition and validation.
- `SynthesisService`: Manages Orbling breeding and inheritance.
- `EncounterGenerationService`: Creates random encounters and enemy parties.
- `PlayerInventoryManager`: Handles materials, crafting, and inventory.

### Technical & Gameplay Rationale

- **Modularity:** Each system is isolated, so features can be added or replaced independently.
- **Testability:** Service logic can be unit tested without UI or persistent state.
- **Performance:** Zustand enables fast, selective updates for large state trees.
- **Player Experience:** Fast, reliable UI updates and persistent progress.

---

## 4. Core Systems & Mechanics

### 4.1 Battle System

The battle system is a strategic, turn-based 3v3 format inspired by classic RPGs. Each Orbling and enemy acts according to a dynamic speed-based queue. The system supports a wide range of actions (attack, defend, skill use, pass, auto-battle) and is designed for future extensibility (status effects, new actions, advanced AI, etc.).

#### Battle Flow Overview

```mermaid
graph TD;
    Start[Battle Start] --> Queue[Calculate Turn Queue]
    Queue --> Turn[Active Orbling's Turn]
    Turn -->|Player| PlayerAction[Player Selects Action]
    Turn -->|Enemy| EnemyAI[Enemy AI Selects Action]
    PlayerAction --> Resolve[Action Resolution]
    EnemyAI --> Resolve
    Resolve --> Update[Update State & Log]
    Update --> Check[Check Victory/Defeat]
    Check -->|Battle Over| End[Battle End]
    Check -->|Continue| Queue
```

#### Detailed Flow
- **Turn Queue:** Built at battle start and updated each round by Orbling/enemy speed stats. The fastest acts first.
- **Player Turn:** UI enables action selection (attack, defend, skill, pass, auto-battle). Action is dispatched to `ActionExecutionService`.
- **Enemy Turn:** AI logic (expandable) selects an action; dispatched to the same service.
- **Action Resolution:**
    - `ActionExecutionService` retrieves the latest stats (via `OrblingStatEngine`), calculates effects (damage, healing, buffs, etc.), updates HP/status, and logs the outcome.
    - State is updated in the battle store; log is appended.
- **Victory/Defeat:** After each action, `BattleFlowService` checks if all enemies or all player Orblings are defeated. If so, battle ends and rewards are distributed.

#### Technical Breakdown
- `BattleFlowService`: Orchestrates turn queue, round progression, and win/loss conditions.
- `ActionExecutionService`: Resolves all battle actions and updates state/logs.
- `BattleStateService`: Zustand store holding all battle data (party states, queue, logs, etc.).
- `OrblingStatEngine`: Computes live stats for all Orblings factoring in Role Cores and status.

#### Sample Turn Walkthrough
1. **Turn Queue:** `[PlayerOrblingA, EnemyB, PlayerOrblingC, EnemyA, ...]`
2. **Active Orbling:** `PlayerOrblingA` (player's turn)
3. **Player Action:** Player selects "Attack" targeting `EnemyB`.
4. **Action Execution:**
    - `ActionExecutionService` calculates damage: 24 HP.
    - `EnemyB` HP reduced from 60 → 36.
    - Log: `"PlayerOrblingA attacks EnemyB for 24 damage!"`
    - Victory check: not triggered.
5. **Next Turn:** `EnemyB` becomes active; AI selects "Defend."
6. **Action Execution:**
    - `ActionExecutionService` applies defense buff.
    - Log: `"EnemyB defends, raising defense for 1 turn!"`

#### Event Logging & UI Feedback
- Every action, damage, status effect, and turn transition is logged for transparency and debugging.
- Logs are displayed in the UI and persisted in the battle store for review and analytics.

#### Extensibility
- New actions: Add methods to `ActionExecutionService` and update UI.
- Status effects: Layered via service logic and new state fields.
- Advanced AI: Plug in new logic modules for enemy behavior.
- Modular: All core logic is decoupled from UI, enabling easy feature growth.

### 4.2 Orblings & Role Cores

Orblings are the core creature units of the game, each with unique base stats and growth paths. Role Cores are equipable items that define an Orbling’s role, modify its stats, and unlock unique skill trees. The interplay between Orbling genetics, leveling, and Role Core assignment enables deep party customization and progression.

#### Orbling Stats & Growth
- **Stats:** HP, MP, ATK, DEF, MATK, MDEF, SPD.
- **Growth:** Each Orbling has a base stat profile and a deterministic growth rate per level.
- **Inheritance:** When breeding, offspring inherit a blend of parent stats and may inherit Role Core affinities.
- **Transparency:** All stat growth and modifiers are visible to the player.

| Orbling        | Base HP | Base ATK | Base DEF | Base SPD | Growth Path  |
| -------------- | ------- | -------- | -------- | -------- | ------------ |
| Sproutling     | 30      | 12       | 10       | 14       | Balanced     |
| Emberkin       | 24      | 16       | 8        | 16       | Aggressive   |
| Shellmite      | 40      | 10       | 16       | 8        | Defensive    |

**Leveling Example:**
- Sproutling (Level 5) base HP: 30 + (5 × 4) = 50
- Emberkin (Level 5) base ATK: 16 + (5 × 3) = 31

#### Role Cores: Assignment & Effects
- **Role Core:** Equipable item that defines an Orbling’s role (e.g., Warrior, Mage, Healer).
- **Stat Modifiers:** Each Role Core modifies stats by a set percentage and unlocks a unique skill tree.
- **Assignment:** Players can freely swap Role Cores outside of battle, customizing party composition and skill access.
- **Upgrades:** Role Cores can be upgraded via crafting, improving modifiers and unlocking new skills.

| Role Core      | HP Mod | ATK Mod | DEF Mod | SPD Mod | Example Skills         |
| -------------- | ------ | ------- | ------- | ------- | --------------------- |
| Warrior Core   | +20%   | +10%    | +10%    | -10%    | Taunt, Power Strike   |
| Mage Core      | -10%   | +30%    | -10%    | +10%    | Fireball, Mana Burst  |
| Healer Core    | +10%   | -10%    | +10%    | 0%      | Heal, Cleanse         |

**Equipping & Modifying Role Cores:**
- Players can equip any Orbling with any Role Core outside of battle.
- Swapping Role Cores changes available skills and stat modifiers instantly.
- Upgrading Role Cores unlocks new skills and improves stat bonuses.

#### Stat Calculation Example
- Sproutling (Level 5) base HP: 30 + (5 × 4) = 50
- With Warrior Core (+20% HP): 50 × 1.2 = 60 HP
- Final stats are recalculated on level up, Role Core swap, or breeding.

#### Inheritance & Breeding
- Offspring receive a blend of both parents’ base stats (e.g., average or weighted average).
- Some Role Core affinities or skill unlocks may be inherited, supporting multi-generational planning.
- Stat growth remains deterministic and visible to the player.

#### Design Rationale
- **Customizability:** Any Orbling can fill any role, supporting diverse strategies.
- **Transparency:** All stat growth and modifiers are visible and deterministic.
- **Replayability:** Breeding and crafting enable deep party building and experimentation.

### 4.3 Synthesis (Breeding)

Synthesis (breeding) lets players create new Orblings by combining two parents. Offspring inherit a blend of stats and, potentially, Role Core affinities or unique traits. The algorithm is deterministic with visible outcomes, supporting player agency and long-term planning.

#### Breeding Process
- **Selection:** Player chooses two parent Orblings from their collection.
- **Preview:** The game previews the offspring’s base stats, growth rates, and potential Role Core affinities before confirmation.
- **Confirmation:** Player confirms the synthesis; the new Orbling is added to the party or storage.

#### Inheritance Algorithm
- **Stats:** Offspring stats are calculated as the average or weighted average of parent stats, with minor (optional) random variation for replayability.
- **Growth Rates:** Each stat’s growth rate is inherited similarly, supporting multi-generational planning.
- **Role Core Affinity:** Offspring may inherit one parent’s affinity, both, or a hybrid (if supported by future features).
- **Traits:** Future extensibility allows for rare traits or mutations to appear based on parent combinations.

| Parent A     | Parent B     | Offspring (Example) |
|-------------|--------------|---------------------|
| Sproutling  | Emberkin     | HP: 27, ATK: 14     |
| Shellmite   | Sproutling   | DEF: 13, SPD: 11    |

**Sample Calculation:**
- Parent A (Sproutling): HP 30, ATK 12
- Parent B (Emberkin): HP 24, ATK 16
- Offspring: HP = (30+24)/2 = 27, ATK = (12+16)/2 = 14

#### Deterministic & Transparent
- All breeding outcomes are previewed before confirmation—no hidden mechanics.
- Players can plan for specific stat lines, skill trees, or Role Core synergies across generations.
- Minor random variation (if enabled) is small and always shown in the preview.

#### Extensibility
- New traits, rare skills, or mutations can be added to the breeding algorithm in future updates.
- Hybrid Role Cores or unique visual traits can be layered on for advanced party building.

#### Design Rationale
- **Player Agency:** All results are visible before confirmation, allowing for strategic breeding.
- **Replayability:** Multi-generational planning and rare trait hunting support long-term engagement.
- **Collection:** Synthesis is a core progression system, encouraging experimentation and party optimization.

---
- **XP:** Earned in battle, levels up Orblings, increases base stats.
- **RP:** Earned in battle, unlocks skills in Role Core trees.
- **Skill Trees:** Each Role Core has a unique, linear skill tree (5-7 skills per role).
- **Stat Calculation:**
    - Base stats + level growth → Role Core modifiers → Final stats.
    - Managed by `OrblingStatEngine` and related services.
### 4.6 Encounter & Enemy Design
- **Exploration:** Menu-driven, zone/biome-based.
- **Encounters:** Random/scripted, leading to battles or resource finds.
- **Enemy Orblings:** Mirror player roles for asset reuse and intuitive design.
- **Drops:** Enemies drop materials for crafting Role Cores.
- **Encounter Tables:** Weighted random selection for variety; managed by `EncounterTableService`.

### 4.7 Persistent Settings & UI
- **Auto-Battle Toggle:** Global, persistent (localStorage), accessible from all major screens.
- **UI/UX:** Clean, modular, and extensible. UI components consume state via hooks/services.
- **Battle Log:** All major events are logged and displayed.
- **Settings Store:** Managed by `useSettingsStore` (Zustand).

---

## 5. Extensibility & Future Evolution
- **Modular Architecture:** New skills, roles, Orbling types, and mechanics can be added with minimal refactoring.
- **Service-Oriented:** Core logic is encapsulated in services for easy testing and extension.
- **Planned Features:**
    - Advanced breeding and generational progression
    - Expanded skill trees and crafting
    - Status effects, buffs/debuffs
    - Multiplayer and advanced AI
    - Richer world and story events
- **UI/UX:** Designed for future expansion, including mobile, multiplayer, and advanced management features.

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

- **Experience (XP):** Orblings gain XP from battles to Level Up, increasing base stats.
- **Role Points (RP):** Orblings gain RP to unlock new skills from their equipped Role Core's skill tree.
- **Distribution:** Both XP and RP are shared equally among all 3 Orblings in the active battle party at the end of combat.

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

### 4.3 Enemy Design (MVP)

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

## 5. Core Progression Systems

<!-- Core progression content remains here -->

## 6. World & Lore (MVP Focus)

- **The Crash:** The player's spacecraft experiences a catastrophic failure, crash-landing on an uncharted alien planet. The central, most durable section of the ship becomes wedged into the sole entrance of a natural, amphitheater-like sanctuary. This wreckage, while a barrier, also becomes a forced passage, its damaged but functional doors now controlling access. The ship's interior, particularly the "Synthesis Lab," forms the player's initial base of operations. (For a detailed narrative of the crash, see `docs/lore_design_doc.md`.)
- **Genus Orbus:** The scientific classification for all orb-like beings.
- **Species Orbling:** The adaptable species the player raises. For the MVP, this is the only species encountered.
- **The Rumor:** NPCs (potentially the ship's computer) might mention anomalies suggesting other Orbus species ("Magma," "Primal") in distant regions, setting up future content.

## 7. MVP Feature Scope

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
