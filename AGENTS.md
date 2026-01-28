# AGENTS.md - Seeed Solution Toolbox

**Generated:** 2026-01-28 | **Commit:** 81b88c4 | **Branch:** main

## Overview

Multi-tool IoT platform. Astro 5 Islands + Vue 3.5 + Nanostores. Static output to Cloudflare Pages.

**Current Tools**: ESPHome Config Generator, NodeRED Orchestration Engine

## Tech Stack

| Layer | Tech | Notes |
|-------|------|-------|
| Framework | Astro 5.x | Static SSG, Islands architecture |
| UI | Vue 3.5 | Interactive components via `client:load` |
| State | Nanostores | Cross-island sync, `$` prefix convention |
| Styling | CSS Variables | Dark theme, `--color-*` tokens |
| Build | Bun | Package manager + runtime |
| Deploy | Cloudflare Pages | `wrangler deploy` |
| Types | TypeScript 5.x | Strict mode via `astro/tsconfigs/strict` |
| Test | Vitest 3.x | `bun run test`, co-located `__tests__/` |

## Structure

```
src/
├── pages/
│   ├── index.astro              # Homepage (tool catalog)
│   └── tools/[tool]/index.astro # Dynamic routing via registry
├── tools/
│   ├── _registry.ts             # Tool metadata + getToolById()
│   └── {tool-name}/             # Self-contained tool modules
│       ├── meta.ts              # id, name, icon, category, tags
│       ├── Tool.astro           # Entry + Vue Islands
│       ├── index.ts             # Public exports
│       ├── components/          # Vue components
│       ├── logic/               # Pure TS business logic
│       ├── stores/              # Nanostores ($prefix)
│       └── templates/           # Tool-specific templates
├── lib/
│   └── orchestration/           # See: src/lib/orchestration/AGENTS.md
├── content/
│   └── manifests/               # YAML device/scenario data
│       ├── devices/             # Device metadata
│       └── scenarios/           # Scenario + parameters
├── layouts/                     # BaseLayout, ToolLayout
├── components/                  # Shared: Header, ToolCard
├── styles/                      # variables.css, global.css
└── content.config.ts            # Astro Content Collections schema
```

## Where to Look

| Task | Location | Notes |
|------|----------|-------|
| Add new tool | `src/tools/{name}/` | Follow 6-step process below |
| Register tool | `src/tools/_registry.ts` | Import meta, add to array |
| Add device/scenario | `src/content/manifests/` | YAML files, glob-loaded |
| Shared state | `src/tools/{name}/stores/` | Nanostores atoms |
| Compiler logic | `src/lib/orchestration/` | Has own AGENTS.md |
| Global styles | `src/styles/variables.css` | CSS custom properties |
| Test files | `**/__tests__/*.ts` | Vitest, co-located |

## Anti-Patterns (THIS PROJECT)

| DO NOT | Reason |
|--------|--------|
| Use `@/` path aliases | Not configured; use relative paths |
| Use Pinia/Vuex | Nanostores is mandatory |
| Use Content Collections for tools | TypeScript registry pattern only |
| Import `zod` directly | Use `astro/zod` for Content Collections |
| Use SSR/hybrid output | Static only (`output: 'static'`) |
| Skip `client:load` on Vue | Components render as static HTML |
| Modify plan files | `.sisyphus/plans/*.md` are READ-ONLY |

## Conventions

| Type | Convention | Example |
|------|------------|---------|
| Tool ID | kebab-case | `nodered-orchestration` |
| Vue components | PascalCase | `ConfigPanel.vue` |
| Stores | $camelCase | `$selectedDevice` |
| CSS variables | kebab-case | `--color-bg-primary` |
| Test files | `*.test.ts` or `__tests__/` | `compiler.test.ts` |
| Imports | Relative paths | `../../../lib/orchestration/` |

## Commands

```bash
bun install          # Install dependencies
bun run dev          # Dev server at localhost:4321
bun run build        # Production build
bun run preview      # Preview production
bun run test         # Run Vitest
wrangler deploy      # Deploy to Cloudflare
```

## Adding a New Tool

1. Create directory: `mkdir -p src/tools/{name}/{components,logic,stores}`

2. Create `meta.ts`:
   ```typescript
   export const meta = {
     id: 'tool-name',
     name: 'Tool Display Name',
     description: 'What it does',
     icon: '🔧',
     category: 'iot',
     tags: ['tag1', 'tag2'],
   };
   ```

3. Create `Tool.astro`:
   ```astro
   ---
   import MyComponent from './components/MyComponent.vue';
   ---
   <MyComponent client:load />
   ```

4. Create `index.ts`:
   ```typescript
   export { meta } from './meta';
   export { default as Tool } from './Tool.astro';
   ```

5. Register in `_registry.ts`:
   ```typescript
   import { meta as newToolMeta } from './tool-name/meta';
   export const tools: ToolMeta[] = [...existing, newToolMeta];
   ```

6. Verify: `bun run build && bun run preview`

## Content Collections

Device/scenario manifests use Astro Content Collections:

```typescript
// src/content.config.ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';  // MUST use astro/zod

const devices = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/manifests/devices' }),
  schema: z.object({ id: z.string(), name: z.string(), ... }),
});
```

**Load in Astro frontmatter** (NOT in Vue):
```typescript
const devices = await getCollection('devices');
```

## Nanostores Pattern

```typescript
// stores/myStore.ts
import { atom, computed } from 'nanostores';

export const $state = atom<Type>(initial);
export const $derived = computed([$state], (s) => transform(s));

// Component.vue
import { useStore } from '@nanostores/vue';
const state = useStore($state);
```

## Gotchas

- **Handlebars import**: Use `import Handlebars from 'handlebars'` (default), NOT namespace import
- **Content config location**: `src/content.config.ts` (NOT `src/content/config.ts`)
- **Empty number inputs**: Delete key from params (let schema default work)
- **Empty string inputs**: Keep in params (triggers min(1) validation)
- **Vue hydration**: Always add `client:load` directive for interactivity

## Hierarchy

```
./AGENTS.md (this file)
└── src/lib/orchestration/AGENTS.md
```
