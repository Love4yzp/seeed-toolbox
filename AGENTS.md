# AGENTS.md - Seeed Solution Toolbox

Multi-tool IoT platform. Astro 5 Islands + Vue 3.5 + Nanostores. Static output to Cloudflare Pages.

**Tools**: ESPHome Config Generator, NodeRED Orchestration Engine

## Commands

```bash
bun install                    # Install dependencies
bun run dev                    # Dev server at localhost:4321
bun run build                  # Production build
bun run preview                # Preview production build
bun run test                   # Run all tests
bun run test src/lib/orchestration/compiler  # Run tests in directory
bun run test -- --testNamePattern="should inject"  # Run tests matching name
bun run create-tool <id>       # Scaffold new tool (interactive)
wrangler deploy                # Deploy to Cloudflare Pages
```

## Tech Stack

| Layer | Tech | Notes |
|-------|------|-------|
| Framework | Astro 5.x | Static SSG, Islands architecture |
| UI | Vue 3.5 | Interactive components via `client:load` |
| State | Nanostores | Cross-island sync, `$` prefix convention |
| Styling | CSS Variables | Dark theme, `--color-*` tokens |
| Build | Bun | Package manager + runtime |
| Types | TypeScript 5.x | Strict mode via `astro/tsconfigs/strict` |
| Test | Vitest 3.x | Co-located `__tests__/` directories |

## Structure

```
src/
├── pages/                     # Astro routes
├── tools/                     # Self-contained tool modules
│   ├── _registry.ts           # Tool metadata + getToolById()
│   └── {tool-name}/           # Each tool is independent
│       ├── meta.ts            # id, name, icon, category, tags
│       ├── Tool.astro         # Entry + Vue Islands
│       ├── index.ts           # Public exports
│       ├── components/        # Vue SFCs
│       ├── logic/             # Pure TS business logic
│       └── stores/            # Nanostores ($prefix)
├── lib/orchestration/         # See: src/lib/orchestration/AGENTS.md
├── content/manifests/         # YAML device/scenario data
├── layouts/                   # BaseLayout, ToolLayout
├── components/                # Shared: Header, ToolCard
└── styles/variables.css       # CSS custom properties
```

## Code Style

### Imports
```typescript
import { useStore } from '@nanostores/vue';  // External packages first
import { onMounted, computed } from 'vue';
import type { DeviceManifest } from '../../../lib/orchestration/types';  // Relative paths only
import { $selectedDevice } from '../stores/orchestrationStore';  // Local imports last
```

### Naming
| Type | Convention | Example |
|------|------------|---------|
| Tool ID | kebab-case | `nodered-orchestration` |
| Vue components | PascalCase.vue | `ConfigPanel.vue` |
| Stores | $camelCase | `$selectedDevice` |
| CSS variables | kebab-case | `--color-bg-primary` |
| Test files | `__tests__/*.ts` | `compiler.test.ts` |

### Types
- Use explicit types, not `any`
- Prefer interfaces for object shapes
- Use discriminated unions for results: `{ success: true; data } | { success: false; errors }`

### Error Handling
```typescript
// Return errors, don't throw (for predictable control flow)
function validate(params): ValidationResult {
  if (!params.required) {
    return { success: false, errors: [{ field: 'required', kind: 'required' }] };
  }
  return { success: true, data: params };
}

// Only throw for truly exceptional cases
if (!result.success) throw new Error('Expected success: true');  // In tests
```

### Vue Components
```vue
<script setup lang="ts">
import { useStore } from '@nanostores/vue';
import { computed } from 'vue';
import { $state } from '../stores/store';

const state = useStore($state);
const derived = computed(() => state.value.toUpperCase());
</script>

<template>
  <div class="component-name">
    {{ derived }}
  </div>
</template>

<style scoped>
.component-name {
  background: var(--color-bg-secondary);
}
</style>
```

## Anti-Patterns

| DO NOT | DO INSTEAD |
|--------|------------|
| `@/` path aliases | Relative paths `../lib/` |
| Pinia/Vuex | Nanostores |
| `import * as Handlebars` | `import Handlebars from 'handlebars'` |
| `import { z } from 'zod'` | `import { z } from 'astro/zod'` |
| Skip `client:load` on Vue | Always add for interactivity |
| SSR/hybrid output | Static only |
| Empty catch blocks | Handle or re-throw with context |

## Adding a New Tool

**Quick**: `bun run create-tool my-tool-name`

**Manual**:
1. `mkdir -p src/tools/{name}/{components,logic,stores}`
2. Create `meta.ts`, `Tool.astro`, `index.ts`
3. Register in `_registry.ts`
4. Verify: `bun run build`

## Nanostores Pattern

```typescript
// stores/myStore.ts
import { atom, computed } from 'nanostores';

export const $state = atom<Type>(initial);
export const $derived = computed([$state], (s) => transform(s));

// Component.vue
import { useStore } from '@nanostores/vue';
const state = useStore($state);  // Reactive ref
```

## Testing Pattern

```typescript
import { describe, it, expect } from 'vitest';
import { compile } from '../index';

describe('compile()', () => {
  it('should return success with valid input', () => {
    const result = compile(scenario, template, params);
    
    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Expected success');  // Type narrowing
    
    expect(result.flow).toBeDefined();
  });

  it('should return error on invalid input', () => {
    const result = compile(scenario, template, {});
    
    expect(result.success).toBe(false);
    if (result.success) throw new Error('Expected failure');
    
    expect(result.errors[0].kind).toBe('required');
  });
});
```

## Gotchas

- **Handlebars**: Default import only, not namespace
- **Content config**: `src/content.config.ts` (not `src/content/config.ts`)
- **Empty number inputs**: Delete key from params (let default work)
- **Empty string inputs**: Keep in params (triggers validation)
- **Vue hydration**: Missing `client:load` = static HTML only

## Hierarchy

```
./AGENTS.md (this file)
└── src/lib/orchestration/AGENTS.md
```
