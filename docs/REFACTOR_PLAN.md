# Orbling Conquest Refactor Plan (MVP)

## Purpose
Refactor the codebase to align strictly with the MVP as defined in `docs/refined_mvp_gdd.md` and supporting design docs. Remove bloat, focus on the core gameplay loop, and simplify all systems and UI to demo-ready clarity.

## Steps
1. **Branch:** All changes occur on `refactor-mvp` branch.
2. **Audit:** Keep only code/assets supporting:
   - Battle (3v3, turn-based)
   - Crafting (Role Cores from drops)
   - Exploration (menu-driven)
   - Orbling management (stats, leveling, deterministic breeding)
   - Minimal onboarding/tutorial
   - Minimal UI for above
3. **Isolate/Archive:** Move non-MVP code/assets to `__archive__`.
4. **Refactor:** Simplify, document, and test each system in isolation.
5. **Test:** Ensure the core loop is playable and clear.
6. **Document:** Update design docs to match the new structure.
7. **Push:** Commit and push all changes in small, well-commented steps.

## Commit & Testing Rules
- Every change is committed with a descriptive message.
- All changes are tested in a non-production environment (this branch).
- Each step is documented in this file and/or commit messages.

---

This plan is a living document. Update as necessary during the refactor process.
