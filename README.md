# Study OS

A local-first workspace for studying technical subjects. Start with a question, read an explanation, test your intuition, link a note and review it later. The starter includes 17 connected lessons across mathematics, computer science, data science, machine learning and artificial intelligence.

## Try a Lesson

Open Machine Learning → Graph Neural Networks. Change station B from 6 to 7 and watch the neighbor mean change from 5.5 to 6. Try the knowledge check, then explain in a note why taking the mean can lose information. Use `[[Graph Attention]]` to link your next reading. Turn the note into a review card.

## Web

Use Node.js 22.14 or newer and npm from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3100](http://localhost:3100). Browse the [Lesson Atlas](http://localhost:3100/atlas) to see what connects to a lesson, then open the reader. `npm run check` runs tests, TypeScript checks and a production build. Run `npm start` after a successful build.

- Organize subjects, add web references or excerpts, and import a PDF, Markdown or text file up to 20 MiB.
- Read typeset equations and worked examples. Highlight text in supported readings, create linked Markdown notes and save bookmarks.
- Review due cards, adjust reader typography, choose a palette and start a focus timer. Sound is opt-in.
- The Study Desk starts in **Minimal** mode. Choose **Appearance → Study Desk → Illustrated** to enable optional artwork. Reset returns to Minimal.

Activity on first launch is illustrative. Use profile settings to clear example activity before starting your own work. The web workspace lives in this browser's IndexedDB. Clearing site data can erase it. Export JSON and individual Markdown notes for safekeeping. The starter has no full restore or cloud synchronization yet. PDFs use the browser's viewer and have no text annotations. Use non-sensitive material during development.

## Native Apple Apps

Open [the Apple guide](apps/apple/README.md) for macOS, iPadOS and iOS. The SwiftUI starter includes lesson browsing, bookmarks, progress, notes, quizzes and a graph experiment. Each installation saves locally. Equations currently display as selectable TeX on Apple. With Xcode and XcodeGen on a Mac, run `npm run apple:check`.

## Source Map

| Path | Responsibility |
| --- | --- |
| `content/courses.json` | Shared lesson IDs, prose, equations, related topics and checks |
| `apps/web/app` | Next.js App Router, atlas, desk mount, typography and responsive styles |
| `apps/web/lib/workspace.mjs` | Browser study tools and IndexedDB adapter, being migrated to typed components |
| `apps/apple` | Swift models, SwiftUI views, SwiftPM tests and XcodeGen specification |
| `tests` | Catalog, formula and DOM interaction tests |

The locally bundled DM Sans and Source Serif 4 font files include their license texts in `apps/web/public/fonts`. This repository contains sample study material. Keep imported books, personal workspaces, signing keys and development secrets out of Git.
