# Project Plan: Orbling Conquest

## Notes
- **Tech Stack:** Next.js 15, React 18, TypeScript, TailwindCSS, Zustand
- **Testing:** Jest, React Testing Library, ts-jest, MSW (Mock Service Worker)
- **User Preferences:**
  - No GitHub automations or CI workflows
  - Always export test results to a text file after each run
  - Explanations must be clear and non-technical where possible
- [x] Resolve duplicate identifier errors in `SynthesisService.ts` & `AreaDefinitionService.ts`
  - [x] Create or locate `Orbling` type definition and update imports in `SynthesisService.ts`
  - [x] Define minimal `Orbling` interface in `src/shared/types/Orbling.ts`
- [ ] Exclude or refactor problematic files to prevent coverage parse failures
- [x] Replace Windows-incompatible script operators (`|| true`, `;`) in npm scripts with cross-platform alternatives
- [x] Ensure Jest detects and runs tests (review testMatch patterns and script configuration)
- [ ] Raise coverage by adding tests or excluding non-critical files
- [x] Create Babel configuration (.babelrc) for Jest/Next.js compatibility
- [ ] Re-run tests and debug remaining failures
  - [ ] Inspect error output and stack traces for failing suites
  - [ ] Patch code or mocks to resolve errors
  - [ ] Verify export-test-results script executes even when Jest fails
- [ ] Implement `getState` in mocked Zustand stores (BattleStateStore, BattleUIStateStore, SettingsStore)

## Current Goal

- Fix remaining failing test suites
- Fix Zustand mocks so tests pass
- Implement interfaces & refactored services for BattleOutcome.
