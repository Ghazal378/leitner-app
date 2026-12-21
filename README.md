# Leitner Box (جعبه لایتنر)

A client-side spaced repetition flashcard web application built with **React**, **TypeScript**, and **Vite**, featuring a Persian (RTL) interface, pure domain logic, and resilient LocalStorage persistence.

## Features

- **Deck & Card Management:** Create, edit, and delete decks and flashcards with form validation and live due counters.
- **Basic & Cloze-Deletion Cards:** Supports standard Q&A cards and `[[cloze]]` cards. Editing a cloze template preserves the box level and review schedule of unchanged blanks.
- **5-Box Leitner Algorithm:** Moves cards across boxes 1–5 with intervals of 1, 2, 4, 8, and 16 days (or minutes in **Test Mode**).
- **Normal & Timed Study Sessions:**
  - Resume unfinished sessions seamlessly after a page refresh.
  - **15-second Timed Mode** powered by an absolute deadline timer with 5-second visual warnings, duplicate-click protection, and safe tab-switching behavior.
  - Early finish and detailed session summary (accuracy, duration, box changes, timeouts).
- **Search & Filtering:** Search across all cards (questions and answers) combined with status filters (`all`, `due`, `not-due`).
- **Resilient Persistence & JSON Transfer:**
  - Automatic saving to LocalStorage (`leitner:v1`) with transactional rollback on storage errors (e.g., `QuotaExceededError`).
  - Manual runtime type guards for safe recovery from corrupted LocalStorage data and strict validation for JSON import/export.
- **Undo / Redo:** In-memory undo/redo stack for normal study sessions.
- **Written Quiz:** Independent in-memory quiz mode (`/quiz/:deckId`) covering all cards in a deck without affecting Leitner boxes or schedules.
- **Accessible & Responsive UI:** Persian RTL layout, mobile-friendly design, CSS variables, and `prefers-reduced-motion` support.

## Tech Stack

- **UI:** React + TypeScript + React Router
- **Build & Package Manager:** Vite + pnpm
- **Testing:** Vitest (248 tests across 13 test files)
- **Persistence:** Browser LocalStorage + JSON Import/Export

## Project Structure

```text
src/
├── domain/       # Pure Leitner, cloze, session, search, undo/redo, and quiz logic (no React/DOM)
├── storage/      # LocalStorage persistence, JSON import/export, and manual type guards
├── state/        # App store, reducer, React Context, and rollback-safe auto-save
├── pages/        # Route-level pages (Decks, Deck, Study, Cards, Settings, Quiz)
├── components/   # Modular UI components grouped by feature
├── hooks/        # Custom hooks (deadline countdown timer, review clock, session launch)
├── styles/       # CSS variables, global RTL/responsive styles, and page stylesheets
└── utils/        # Persian number and date formatting helpers
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- pnpm

### Installation

```bash
pnpm install
```

### Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Vite development server |
| `pnpm typecheck` | Run TypeScript type checking |
| `pnpm test` | Run the Vitest test suite (248 tests) |
| `pnpm build` | Build the production bundle into `dist/` |
| `pnpm preview` | Preview the production build locally |

## Documentation

- `PRD.md` — Product requirements, acceptance criteria, and technical decisions.
- `AGENTS.md` — Development guidelines, architecture rules, and coding constraints.
