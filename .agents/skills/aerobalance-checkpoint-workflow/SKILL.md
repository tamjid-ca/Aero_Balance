---
name: aerobalance-checkpoint-workflow
description: >-
  Guides incremental checkpoint-based development for AeroBalance. Use at the start of every session,
  when the user says "Continue from CONTEXT.md", when handling requirement changes, or when wrapping up
  and verifying a checkpoint.
---

# AeroBalance Checkpoint Workflow

Follow this protocol on every AeroBalance development session to preserve continuity and prevent scope drift.

## 1. Session Startup and State Recovery

1. Read root-level `CONTEXT.md` in full.
2. Read `.agents/rules/aerobalance-project-rules.md`.
3. Activate/read `aerobalance-aviation-domain` and/or `aerobalance-calculation-engine` when working on domain models, UI displays of aircraft data, envelope logic, or calculations.
4. Inspect the actual workspace files and run `git status`—never assume files or prior claims exist without verifying them directly.
5. Check the user's message for answers to open questions, corrections, or new requirements, and reconcile them with `CONTEXT.md` before writing code.

## 2. Define the Current Checkpoint Scope

Before editing files, identify and commit to only the next incomplete checkpoint from `CONTEXT.md`:
- Checkpoint ID and objective.
- Exact files to create or modify.
- Dependencies and prerequisites.
- Acceptance criteria and verification commands.

Do not implement subsequent phases early unless the user explicitly overrides the checkpoint protocol.

## 3. Plan, Implement, and Verify

1. Inspect any existing related modules before making edits.
2. Implement changes cleanly within the current checkpoint scope.
3. Review your diff for strict TypeScript, separation of concerns, accessibility, and aviation-data rules.
4. Run all applicable verification checks after the final edit:
   - Unit / component tests (`npm run test` once configured)
   - Type checking (`npm run typecheck` or `npx tsc --noEmit`)
   - Linting (`npm run lint`)
   - Production build (`npm run build` when applicable)
   - Browser / Playwright verification for user-facing changes
5. Fix any failures caused by the checkpoint. Never report a check as passing unless you executed it after your final edit and observed it pass.

## 4. Update Documentation and `CONTEXT.md`

Before finishing the checkpoint:
1. Update any `docs/*.md` files affected by new modules, decisions, or test commands.
2. Update `CONTEXT.md` accurately across all relevant sections (Current Development Position, Completed Work, Current Implementation State, Technical Decisions, Known Issues and Risks, User Decisions, Open Questions, Next Action, Change History).
3. Ensure `CONTEXT.md` contains zero secrets, credentials, or unverified claims.

## 5. Checkpoint Handoff and Stop

Deliver a concise report using these sections:
1. **Checkpoint Completed**
2. **Files Created or Modified**
3. **Verification** (clearly separating passed, failed, and unexecuted checks)
4. **Current Project Status**
5. **Questions / Decisions Needed** (only genuine blockers or next-phase choices)
6. **Next Instruction** ending with:

```text
To continue, send:

Continue from CONTEXT.md
```

Stop after presenting the report; wait for the user before beginning the next checkpoint.
