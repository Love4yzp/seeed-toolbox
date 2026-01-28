# Seeed Solution Toolbox - Project Conventions

Extracted from AGENTS.md for quick reference.

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Astro 5.x (Static SSG, Islands) |
| UI | Vue 3.5 (`client:load` required) |
| State | Nanostores (`$` prefix) |
| Build | Bun |
| Types | TypeScript 5.x strict |
| Test | Vitest 3.x (`__tests__/`) |

## Import Order

```typescript
import { useStore } from '@nanostores/vue';     // 1. External packages
import { onMounted, computed } from 'vue';
import type { DeviceManifest } from '../types'; // 2. Type imports
import { $selectedDevice } from '../stores';    // 3. Local imports
```

## Naming

| Type | Convention | Example |
|------|------------|---------|
| Tool ID | kebab-case | `nodered-orchestration` |
| Vue components | PascalCase.vue | `ConfigPanel.vue` |
| Stores | $camelCase | `$selectedDevice` |
| CSS variables | kebab-case | `--color-bg-primary` |

## Error Handling

Return errors, don't throw:

```typescript
function validate(params): ValidationResult {
  if (!params.required) {
    return { success: false, errors: [{ field: 'required', kind: 'required' }] };
  }
  return { success: true, data: params };
}
```

## Anti-Patterns

| DO NOT | DO INSTEAD |
|--------|------------|
| `@/` path aliases | Relative paths `../lib/` |
| Pinia/Vuex | Nanostores |
| `import * as Handlebars` | `import Handlebars from 'handlebars'` |
| `import { z } from 'zod'` | `import { z } from 'astro/zod'` |
| Skip `client:load` | Always add for Vue interactivity |
| SSR/hybrid output | Static only |
| Empty catch blocks | Handle or re-throw |

## Vue Component Template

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

## Nanostores Pattern

```typescript
import { atom, computed } from 'nanostores';

export const $state = atom<Type>(initial);
export const $derived = computed([$state], (s) => transform(s));

export function updateState(value: Type) {
  $state.set(value);
}
```

## Testing

```bash
bun run test                                    # All tests
bun run test src/lib/orchestration/compiler     # Directory
bun run test -- --testNamePattern="pattern"     # By name
```

Test pattern with discriminated unions:

```typescript
it('should succeed', () => {
  const result = compile(scenario, template, params);
  expect(result.success).toBe(true);
  if (!result.success) throw new Error('Expected success');
  expect(result.flow).toBeDefined();
});
```
