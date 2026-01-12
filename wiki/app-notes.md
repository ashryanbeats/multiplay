# Multiplay app notes

## Summary

- Root concept: "Multiplay" app.
- IA splits into two main areas: Tables and Games.

## Information architecture

### Tables

- Order: 1, 5, 10, 9, 0, 11, 3, 6, 2, 4, 8, 7, 12.
- Tables include 0 through 12.
- For each table:
  - Tips.
  - Table mode: Skip counting (fill the skips), In order, or Random.
  - Skip counting is only available for tables 2 through 12.

### Games

- Random mode.
- Player can pick which tables are included.

## Implementation note

- A table is only unlocked in game mode when a certain mastery threshold is reached.
- Tables are only unlocked in the order listed in this document.
- Games mode stays locked until at least one table is mastered in Tables mode.
- Tables mode unlocks tables cumulatively in order; previous tables stay available.
- Mastery requirements (to unlock games):
  - Skip counting is completed for the table (tables 2-12 only).
  - In order: all 0-12 answers correct in a single pass.
  - Random: every multiplier (0-12) answered correctly at least twice.
- Base defaults:
  - Games start with 10 questions.
  - Progress saves locally in IndexedDB (per-table stats, session history, settings).
