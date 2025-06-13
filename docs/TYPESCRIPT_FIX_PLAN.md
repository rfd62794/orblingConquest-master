# Orbling Conquest TypeScript Error Fix Plan

## Overview

This document outlines a comprehensive step-by-step approach to fix the TypeScript errors in the Orbling Conquest project. The goal is to systematically address all errors to make the project bootable and functional.

## Current State Analysis

- We've fixed the syntax errors in `useBattleLogic.ts` and `useBattleOrchestrator.ts`
- However, we still have 303 TypeScript errors across 115 files
- The primary issues appear to be:
  1. Import path errors (e.g., `Cannot find module '@/contexts/GameDataContext'`)
  2. Type definition errors
  3. Duplicate declarations
  4. Missing properties on store objects

## Fix Strategy

### Phase 1: Fix Critical Path Import Errors

1. **Fix BattleStateService.ts import error**
   - Locate and fix the import in `src/services/BattleStateService.ts` that's looking for `@/contexts/GameDataContext`
   - Determine if the context has been moved to a new location in the refactor
   - Update the import path to point to the correct location (likely `@/shared/contexts/GameDataContext`)

2. **Address import errors in battle hooks**
   - Fix the 9 errors in `useBattleLogic.ts`
   - Fix the 19 errors in `useBattleOrchestrator.ts`
   - Focus on fixing import paths for:
     - `advanceToNextActorLogic` from `./turnManager`
     - `performPlayerAttackLogic` and `performEnemyActionLogic` from `./actionExecutor`
     - `initializeBattleLogic`, `checkAndHandleGameOverLogic`, etc. from `./battleLifecycle`

3. **Fix NotificationService.ts**
   - Address the 7 errors in `src/shared/services/NotificationService.ts`
   - Fix the import for `../../components/ui/toast`

### Phase 2: Systematically Address Remaining Errors

4. **Fix duplicate declarations**
   - Address issues like `Cannot redeclare block-scoped variable 'gameOver'`
   - Rename or scope variables appropriately to avoid conflicts

5. **Fix type errors in store interactions**
   - Address property access errors like `Property 'resetUIState' does not exist on type 'BattleUIState & BattleUIActions'`
   - Ensure store interfaces are properly defined and exported
   - Update property access to match the actual store structure

6. **Fix ref usage errors**
   - Address errors like `Property 'current' does not exist on type 'boolean'`
   - Ensure refs are properly typed with `useRef<T>()` syntax

7. **Fix function argument errors**
   - Address errors like `Expected 2 arguments, but got 1`
   - Update function calls to provide all required arguments

### Phase 3: Archive-Related Fixes

8. **Evaluate archive errors**
   - Determine if errors in the `__archive__` directory need to be fixed
   - Since these are archived files, they may not be critical for the MVP
   - Consider excluding them from TypeScript checking if appropriate

### Phase 4: Testing and Verification

9. **Incremental testing**
   - After fixing each major component, run `npm run typecheck` to verify progress
   - Focus on fixing errors in active code paths first

10. **Run the application**
    - After fixing critical errors, attempt to start the application
    - Address any runtime errors that appear

11. **Verify core functionality**
    - Test the battle system functionality
    - Ensure the application boots and core features work

## Implementation Approach

### For Import Path Errors

1. **Identify the correct path**
   ```typescript
   // Before
   import { X } from '@/contexts/GameDataContext';
   
   // After
   import { X } from '@/shared/contexts/GameDataContext';
   ```

2. **Check for renamed modules**
   - Some imports may point to modules that have been renamed during refactoring
   - Check the project structure to find the new locations

### For Type Errors

1. **Update store interfaces**
   ```typescript
   // Add missing properties to interfaces
   interface BattleUIState {
     resetUIState: () => void;
     // other properties
   }
   ```

2. **Fix property access**
   ```typescript
   // Before
   store.nonExistentProperty
   
   // After
   store.existingProperty
   ```

### For Ref Errors

1. **Properly type refs**
   ```typescript
   // Before
   const ref = useRef(false);
   
   // After
   const ref = useRef<boolean>(false);
   ```

## Prioritization

1. Fix import errors in core files first
2. Address type definition issues
3. Fix duplicate declarations
4. Handle ref and function argument errors
5. Evaluate and address archive errors if necessary

## Conclusion

By following this systematic approach, we can address all TypeScript errors in the Orbling Conquest project. The focus is on fixing the critical path errors first to get the application bootable, then addressing remaining issues to ensure full functionality.
