---
name: seeed-tool-creator
description: Create new tools for Seeed Solution Toolbox using the scaffolding script. Use when asked to create a new tool, add a tool, scaffold a tool module, or generate tool boilerplate for this Astro+Vue+Nanostores project.
---

# Seeed Tool Creator

Scaffold new tools for the Seeed Solution Toolbox platform using `bun run create-tool`.

## Workflow

### Step 1: Gather Requirements

Before running the script, collect:

| Field | Description | Example |
|-------|-------------|---------|
| `id` | kebab-case identifier | `mqtt-debugger` |
| `name` | Display name | `MQTT Debugger` |
| `description` | What it does | `Debug MQTT connections and messages` |
| `icon` | Emoji | `🔌` |
| `category` | Tool category | `iot`, `networking`, `data` |
| `tags` | Search keywords | `mqtt, debug, broker` |

### Step 2: Run Scaffolding Script

```bash
bun run create-tool <tool-id>
```

The script prompts interactively for name, description, icon, category, and tags.

**Generated structure:**
```
src/tools/{tool-id}/
├── meta.ts              # Tool metadata
├── Tool.astro           # Entry component with Vue island
├── index.ts             # Public exports
├── components/
│   └── {ToolId}Panel.vue  # Main Vue component
├── stores/
│   └── store.ts         # Nanostores state
└── logic/
    └── index.ts         # Business logic placeholder
```

### Step 3: Register in Registry

Add to `src/tools/_registry.ts`:

```typescript
import { meta as newToolMeta } from './new-tool/meta';

export const tools: ToolMeta[] = [
  // ... existing tools
  newToolMeta,
];
```

### Step 4: Implement the Tool

1. **Define state** in `stores/store.ts` using Nanostores pattern:
   ```typescript
   import { atom, computed } from 'nanostores';
   export const $state = atom<StateType>(initialValue);
   ```

2. **Build UI** in `components/{Name}Panel.vue`:
   ```vue
   <script setup lang="ts">
   import { useStore } from '@nanostores/vue';
   import { $state } from '../stores/store';
   const state = useStore($state);
   </script>
   ```

3. **Add logic** in `logic/index.ts` for pure business functions

### Step 5: Verify

```bash
bun run build && bun run dev
```

Visit `http://localhost:4321/tools/{tool-id}/`

## Project Conventions

See [references/project-conventions.md](references/project-conventions.md) for:
- Import ordering (external → vue → types → local)
- Naming conventions (kebab-case IDs, PascalCase components, $camelCase stores)
- Error handling patterns (return errors, don't throw)
- Anti-patterns to avoid

## Quick Reference

| Pattern | Convention |
|---------|------------|
| State management | Nanostores only, no Pinia/Vuex |
| Imports | Relative paths, no `@/` aliases |
| Vue hydration | Always use `client:load` |
| Zod imports | `import { z } from 'astro/zod'` |
| Handlebars | Default import only |
