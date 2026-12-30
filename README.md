# Dev Toolbox

Free, open-source tools for formatting, converting, and debugging data. Search the catalog by name or task, press Ctrl+K or ⌘+K to jump to a tool, or star tools to keep them in your favorites.

| Category | Tools                                                                |
| -------- | -------------------------------------------------------------------- |
| Format   | JSON formatter, SQL formatter, XML formatter, Markdown editor, text cleaner |
| Convert  | YAML ↔ JSON, CSV ↔ JSON, timestamps, CSS units, colors, number bases, cURL to Fetch, JSON to TypeScript, image converter |
| Encode   | Base64 and Base64URL, URL components and form values, string escaper |
| Generate | UUID v4, random strings, SHA digests, temporary email, seeded JSON and CSV fixtures, QR codes, CSS clamp(), color shades |
| Inspect  | Regular expressions, text and JSON diffs, URLs, JWT header and payload, cron schedules, JSONPath queries, JSON Schema, CSV tables, Unicode, color contrast, .env comparison, npm SemVer ranges, HAR files, JSON Lines, .gitignore patterns, translation files, CSS specificity |

Tool inputs stay in the browser. Favorites and theme preferences are saved locally. The temporary email workspace connects to [Maildrop](https://maildrop.cc/), which provides public inboxes for sample messages. Markdown previews display image descriptions without requesting remote images.

## Run locally

Use Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For a production build, run `npm run build` followed by `npm start`.

## Codebase

The app uses Next.js App Router, React, TypeScript, and CSS. [The catalog](src/tools/catalog.ts) controls tool routes, search, and category filters. [Transform implementations](src/tools/transforms.ts) share an input and output workspace. Tools with specialized interactions have their own workspace in [src/components](src/components). Run `npm test`, `npm run lint`, and `npm run typecheck` before contributing.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the project’s contribution workflow.
