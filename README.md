# Plumb prototype · UI SDK version

Second iteration of the Plumb desktop prototype, built on **Vercel's UI SDK** (`@ui-sdk/react` and `@ui-sdk/core`, beta) with **Tailwind CSS v4**. Same scenario and mock data as the shadcn version, with a more app-like interface.

Checkout is the interactive sample. Preview fixes, exceptions and rules last for the session. No tools or teammates are contacted.

## Run it

```bash
npm install
npm run dev      # app
npm test         # interaction and agent tests (Vitest + jsdom)
```

Desktop only, 1180px wide or more.

## Contributing

This is a group project, so everyone works from the same rules: the stack (UI SDK, Tailwind v4, React 19), the design rules from our FP1 deck, copy style, and what the tests check. They're in **[CLAUDE.md](./CLAUDE.md)**. Claude Code reads that file automatically, and `AGENTS.md` points other AI tools (Cursor, Codex, Copilot) to it.

Before pushing, run `npm run build`, `npm test` and `npm run lint`.

## What's different from the shadcn version

| | shadcn version | UI SDK version |
|---|---|---|
| Navigation | Labeled sidebar | Labeled sidebar that folds to an icon rail on Review (⌘\\ / Ctrl+\\), a toolbar on every screen |
| Finding things | Click through pages | ⌘K / Ctrl+K command palette (also runs flag actions and facilitator tools) |
| Screen review | Fixed two columns | Resizable canvas and inspector, with tabs |
| Flag list | Buttons | Listbox: arrow keys move between flags, pins and list stay in sync |
| Make it a rule | Three separate pages | Draft, review the scope, approve, then see what was saved |
| History | List of cards | Timeline with confirmation before reverting a rule added in this session |
| Reconnect | Fake spinner | Updates the sample connection without claiming a new check |
| Testing panel | Hidden panel (backtick key) | Facilitator commands in ⌘K |
| AI agents | Not supported | An agent can operate the UI; publishing and reverting need a person's approval |

## Walkthrough mode (for the class)

The prototype opens in Inbox. Choose **Walkthrough** above the app for help finding and reading the evidence, or start the review directly. The guide explains the choices without telling you which one to make. Hide or reopen it without losing any decisions. On screens under 1024px wide, a notice suggests a laptop first.

## Using it in testing

- **⌘K / Ctrl+K** opens the command palette. Under "Facilitator" you can **Send a new flag** to the Account settings sample mid-session, or **Reset demo** between participants.
- Each view has a URL: `#inbox`, `#review`, `#rules`, `#history`, `#tools`.
- Suggested task: "A teammate shipped a new checkout screen. Review it and decide what to do about each issue."

## The core flow (Week 9 interaction loop)

| Step | Where |
|---|---|
| 01 Trigger | Inbox: new Lovable screen with 4 flags |
| 02 Context | Review › "What Plumb compared" tab |
| 03 Interpret | Pins on the canvas and the flag list with confidence |
| 04 Propose | Flag detail: your rule vs. this screen, why, three choices |
| 05 Decide | Make it a rule › Define (reason is required) |
| 06 Act | Make it a rule › Review impact (explicit approval) › Rule saved |
| 07 Recover | Report a wrong flag, undo a decision in Review, or revert the latest rule added in this session |

## Agent-ready

UI SDK lets an AI agent read and operate the interface through the same components a person uses (`src/agent.ts`). In a browser that supports WebMCP, an agent can review flags and draft rules. Controls marked `data-agent-confirm` ask the person before publishing or reverting. The agent tests exercise review and publication approval.

## Stack

- React 19, Vite, TypeScript
- `@ui-sdk/react` + `@ui-sdk/core` (headless behaviors: focus, keyboard, ARIA, popups)
- Tailwind CSS v4 for all styling. `src/components/ui.tsx` holds the styled wrappers, `src/index.css` the Plumb tokens and the toast stack CSS
- Fonts: Space Grotesk, Inter, IBM Plex Mono (Fontsource)

UI SDK ships its docs inside the package: start at `node_modules/@ui-sdk/react/docs/llms.txt`.

## Where things live

```
src/
  data.ts                    mock screens, flags, rules, versions, tools
  store.tsx                  app state and URL sync
  actions.ts                 fix / allow / dismiss with inline undo
  agent.ts                   agent bridge and WebMCP registration
  components/
    ui.tsx                   styled wrappers over UI SDK parts
    frame.tsx                desk, app window, prototype strip with the walkthrough
    shell.tsx                sidebar (folds to a rail), toolbar, page layout
    command-palette.tsx      ⌘K
    rule-flow.tsx            stepped "Make it a rule" dialog
    checkout-mock.tsx        the screen being reviewed
  screens/
    inbox.tsx  review.tsx  library.tsx (rules, history, tools)
  test/
    agent.test.tsx  checkout-ux.test.tsx  rule-approval.test.tsx  setup.ts
```
