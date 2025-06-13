Orbling Conquest – Refined Game Design Document (MVP)
Table of Contents
Game Overview
Core Gameplay Loop
Core Systems & Mechanics
3.1 Battle System
3.2 Orblings, Stats, & Roles
3.3 Progression & Customization
3.4 Synthesis (Breeding)
3.5 World, Exploration, & Encounters
3.6 The Demo Starter Team
3.7 The 15-Minute Demo Critical Path
User Experience & Interface
Technical Architecture
World & Lore
MVP Scope
Post-MVP Evolution
1. Game Overview
Title: Orbling Conquest
Genre: Turn-Based RPG, Monster-Collecting, Team-Builder
Platform: Web/Desktop (Platform-Agnostic)
Target Audience: Fans of classic JRPGs, monster-collecting, and strategic party RPGs.
Premise
After a catastrophic crash, the player's ship becomes the only gateway to a natural sanctuary on an uncharted planet. The surviving "Synthesis Lab" within the wreckage serves as the base of operations. With the ship's AI as their only guide, players must research the local fauna—the Orblings—to ensure their own survival by building a capable team to explore, defend against threats, and gather resources. The core player motivation is one of survival turning into mastery, driven by a tight, satisfying loop of Battle → Craft → Evolve.
2. Core Gameplay Loop
The gameplay is designed around a continuous cycle of exploration, combat, and improvement. The primary hook for the demo is the tangible feedback loop of defeating enemies to acquire materials that are immediately useful for crafting new roles and strategies.
graph TD;
    A[Explore Zone] --> B[Random Encounter];
    B --> C{Battle};
    C --> D[Collect Rewards: XP, RP, Materials];
    D --> E[Train Orblings & Unlock Skills];
    D --> F[Craft New Role Cores];
    E --> A;
    F --> A;
    subgraph "Secondary Loop"
    D --> G[Synthesize New Orblings];
    G --> A;
    end


3. Core Systems & Mechanics
3.1 Battle System
Combat is a strategic, 3v3 turn-based format with no grid or positioning, focusing on party composition and skill use. Its presentation will be punchy and impactful, with satisfying animations and effects that make actions feel meaningful.
3.2 Orblings, Stats, & Roles
An Orbling's power comes from its base stats, level, and equipped Role Core. The core strategy revolves around the classic Tank, Striker, and Support trinity.
3.3 Progression & Customization
Training & Leveling: Orblings gain XP (for stats) and RP (for skills) from battles.
Role Cores & Crafting: Role Cores, which grant new skills and stat changes, are crafted from materials dropped by enemies. This is the primary progression vector for the demo.
Skill Trees: Simple, linear skill trees are unlocked with RP.
3.4 Synthesis (Breeding)
A deterministic system where players combine two Orblings to create a new one that inherits the average of its parents' stats and potentials.
Generational Bonus: An Orbling's Generation is calculated as max(ParentA.Gen, ParentB.Gen) + 1. Each Generation point provides a small, permanent bonus to all base stats (e.g., +0.25% per point), rewarding long-term planning.
3.5 World, Exploration, & Encounters
Exploration: Menu-driven for the MVP.
Enemy Design: Enemies mirror player roles to create an intuitive Hunt -> Craft loop. For the demo, drop rates and costs will be tuned for a fast-paced experience.
Enemy Type
Behavior
Drops (Guaranteed for Demo)
Warrior Orbling
High-ATK, slow. Deals physical damage.
5 Chipped Blade Fragment
Armored Orbling
High-DEF Mini-Boss. Low attack.
5 Dented Shield Plate
Mage Orbling
High-MATK glass cannon. Deals magic damage.
5 Charged Crystal Shard

3.6 The Demo Starter Team
To expedite the demo and highlight key features, the player begins with a pre-built, specialized team. Each Orbling starts with only its first skill unlocked.
Orbling 1: "Bulk" (The Teacher)
Role Core: Knight (Tank)
Generation: 10
Starting Skill: Taunt
Purpose: Immediately demonstrates the Generational Bonus and serves as the party's protector.
Orbling 2: "Bolt" (The Striker)
Role Core: Archer (Ranged Damage)
Generation: 1
Starting Skill: Quick Shot (a basic ranged attack)
Purpose: Represents a standard Orbling. Effective against low-DEF targets but struggles against armored foes.
Orbling 3: "Mend" (The Support)
Role Core: Cleric (Healer/Debuffer)
Generation: 1
Starting Skill: Mend (a small heal)
Purpose: Ensures party survivability and showcases the support role.
3.7 The 15-Minute Demo Critical Path
This outlines the ideal player journey to ensure the core loop is experienced quickly and effectively, with a clear problem-and-solution structure.
Minutes 0-2 (Introduction): Player starts in the Lab. AI prompt: "Systems damaged. Gather materials to rebuild." Player is introduced to their starter team.
Minutes 2-5 (First Battle & First Progression): Player fights 1x Warrior Orbling. The battle is easy. They receive Chipped Blade Fragments and enough RP. AI prompt: "Role Point data acquired. You can now unlock new skills for your Orblings' equipped cores." The player is guided to unlock their second skill for each Orbling (e.g., "Mend" learns Weaken).
Minutes 5-8 (The "Wall" - The Problem): The second encounter is with 1x Armored Orbling. The player discovers their Archer's attacks do very little damage against its high DEF. They win, but the fight is a slog. AI prompt: "High-density armor detected. A different offensive approach may be required. Sufficient materials have been gathered for a new Role Core."
Minutes 8-11 (The "Aha!" Moment - The Solution): Back in the Lab, the UI guides the player to the crafting station. They have enough Chipped Blade Fragments to craft a Warrior Core. The description highlights its high-ATK, armor-piercing nature. The player crafts it and equips it to "Bolt," replacing the Archer Core.
Minutes 11-15 (Payoff & The Next Hook): The player is guided to fight the Armored Orbling again. This time, their new Warrior hits for massive damage, defeating the enemy easily. The player feels smart and powerful. They have learned the core loop: identify problem → craft solution → achieve victory. The demo can conclude by showing they are now close to having enough materials to craft a Mage Core, hooking them into the next loop.
4. User Experience & Interface
(As previously defined, focusing on clarity, QoL, and the Synthesis Preview.)
5. Technical Architecture
(As previously defined, with the localStorage and optional Cloud Sync strategy.)
6. World & Lore
(As previously defined.)
7. MVP Scope
The MVP is laser-focused on proving the core gameplay loop—Battle, Craft, Evolve—is fun and engaging.
Features to INCLUDE:
Core Systems: Turn-based combat, XP/RP progression, 3v3 battles.
Orblings: A single "blank slate" Orbling species.
Roles: 5 basic Role Cores (Knight, Warrior, Archer, Mage, Cleric).
Skills: Simple, linear skill trees (5 skills each), with the player experiencing the unlock loop in the demo.
Synthesis: Basic system with deterministic stat averaging and the Generational Bonus.
Enemies: A small roster of 5-8 enemy types, including the demo-specific "Armored Orbling."
UI: Functional menus for battle, party management, crafting, and synthesis.
Demo-Specific: A pre-built starter team and a tightly scripted critical path.
8. Post-MVP Evolution
This section outlines planned features to be developed after the core MVP is validated.
Refined Pacing & Economy: Adjusting material costs and drop rates for the full game experience.
Role Core Upgrades: +1, +2 versions of cores.
Training Simulator: For catching up benched Orblings.
The "Orbus/Ascension" System: An evolution system beyond Role Cores.
Elemental Strengths & Weaknesses: To add another strategic layer to combat.
Status Effects: Poison, paralysis, etc.
Complex Skill Trees & Hybrid Roles: Branching skill paths.
Advanced Crafting: Consumables, temporary buffs.
Story-driven Quests & Dispatch Missions.
