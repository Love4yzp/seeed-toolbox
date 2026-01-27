# AGENTS.md - Seeed Solution Toolbox

## Project Overview

**Seeed Solution Toolbox** is a multi-tool hosting platform built with Astro Islands architecture. It provides a collection of IoT development and hardware configuration tools with a unified UI experience.

### Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Framework | Astro 5.x | Static site generation with Islands |
| UI Components | Vue 3.5 | Interactive Islands |
| State Management | Nanostores | Lightweight reactive state |
| Styling | CSS Variables | Dark theme design system |
| Build | Bun | Fast package manager |
| Deploy | Cloudflare Pages | Static hosting |
| Types | TypeScript 5.x | Strict type safety |

---

## Architecture

### Directory Structure

```
solution-tools/
├── src/
│   ├── layouts/                 # Astro layouts
│   │   ├── BaseLayout.astro     # HTML shell + global styles
│   │   └── ToolLayout.astro     # Tool page wrapper
│   │
│   ├── components/              # Shared Astro components
│   │   ├── ToolCard.astro       # Tool grid card
│   │   └── Header.astro         # Site header
│   │
│   ├── styles/                  # Design system
│   │   ├── variables.css        # CSS custom properties
│   │   └── global.css           # Global styles (dark theme)
│   │
│   ├── lib/                     # Shared utilities
│   │   ├── templates/           # Reusable templates (future)
│   │   └── utils/               # Helper functions (future)
│   │
│   ├── pages/                   # Astro routes
│   │   ├── index.astro          # Homepage (tool catalog)
│   │   └── tools/
│   │       └── [tool]/
│   │           └── index.astro  # Dynamic tool routing
│   │
│   └── tools/                   # Tool modules
│       ├── _registry.ts         # Central tool registry
│       └── {tool-name}/         # Each tool is self-contained
│           ├── meta.ts          # Tool metadata
│           ├── Tool.astro       # Entry component
│           ├── index.ts         # Public exports
│           ├── components/      # Vue Islands
│           ├── logic/           # Business logic
│           └── stores/          # Nanostores state
│
├── astro.config.mjs             # Astro configuration
├── tsconfig.json                # TypeScript config
├── package.json                 # Dependencies
├── wrangler.toml                # Cloudflare Pages config
└── dist/                        # Build output
```

### Tool Module Structure

Each tool follows this pattern:

```
src/tools/{tool-name}/
├── meta.ts          # Metadata for registry
├── Tool.astro       # Entry point with Vue Islands
├── index.ts         # Public exports
├── components/      # Vue components (Islands)
├── logic/           # Business logic (pure TS)
└── stores/          # Nanostores state
```

---

## Key Patterns

### 1. Tool Registry

Tools are registered in `src/tools/_registry.ts`:

```typescript
import { meta as toolMeta } from './tool-name/meta';

export interface ToolMeta {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  tags: string[];
}

export const tools: ToolMeta[] = [toolMeta];

export function getToolById(id: string) {
  return tools.find(t => t.id === id);
}
```

### 2. Dynamic Routing

Routes are generated at build time via `getStaticPaths()`:

```typescript
// src/pages/tools/[tool]/index.astro
export function getStaticPaths() {
  return tools.map(tool => ({
    params: { tool: tool.id },
  }));
}
```

### 3. Vue Islands with Nanostores

State is shared across Vue components using Nanostores:

```typescript
// stores/configStore.ts
import { atom, computed } from 'nanostores';

export const $state = atom<StateType>(initialValue);
export const $derived = computed([$state], (s) => transform(s));

// Component.vue
import { useStore } from '@nanostores/vue';
const state = useStore($state);
```

### 4. Static Output

All pages are pre-rendered at build time:

```javascript
// astro.config.mjs
export default defineConfig({
  output: 'static',
  integrations: [vue()],
});
```

---

## Development Commands

```bash
bun install       # Install dependencies
bun run dev       # Start dev server
bun run build     # Build for production
bun run preview   # Preview production build
wrangler deploy   # Deploy to Cloudflare
```

---

## Adding a New Tool

1. **Create tool directory**:
   ```bash
   mkdir -p src/tools/new-tool/{components,logic,stores}
   ```

2. **Create metadata** (`src/tools/new-tool/meta.ts`):
   ```typescript
   export const meta = {
     id: 'new-tool',
     name: 'New Tool Name',
     description: 'Tool description',
     icon: '🛠️',
     category: 'category',
     tags: ['tag1', 'tag2'],
   };
   ```

3. **Create entry component** (`src/tools/new-tool/Tool.astro`):
   ```astro
   ---
   import MyComponent from './components/MyComponent.vue';
   ---
   <MyComponent client:load />
   ```

4. **Create exports** (`src/tools/new-tool/index.ts`):
   ```typescript
   export { meta } from './meta';
   export { default as Tool } from './Tool.astro';
   ```

5. **Register in registry** (`src/tools/_registry.ts`):
   ```typescript
   import { meta as newToolMeta } from './new-tool/meta';
   export const tools: ToolMeta[] = [esphomeConfigMeta, newToolMeta];
   ```

6. **Build and test**:
   ```bash
   bun run build && bun run preview
   # Visit http://localhost:4321/tools/new-tool/
   ```

---

## Conventions

| Type | Convention | Example |
|------|------------|---------|
| Tool ID | kebab-case | `esphome-config` |
| Vue components | PascalCase | `ConfigSidebar.vue` |
| Stores | camelCase with $ prefix | `$globalParams` |
| CSS variables | kebab-case | `--color-bg-primary` |

---

## References

- [Astro Documentation](https://docs.astro.build/)
- [Vue 3 Documentation](https://vuejs.org/)
- [Nanostores](https://github.com/nanostores/nanostores)
- [Cloudflare Pages](https://developers.cloudflare.com/pages/)
