#!/usr/bin/env bun
/**
 * Tool Scaffolding Script
 * Usage: bun run scripts/create-tool.ts <tool-id>
 * Example: bun run scripts/create-tool.ts mqtt-debugger
 */

import { mkdir, writeFile, exists } from 'fs/promises';
import { join } from 'path';

const TOOLS_DIR = join(import.meta.dir, '../src/tools');

interface ToolConfig {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  tags: string[];
}

function toKebabCase(str: string): string {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

function toPascalCase(str: string): string {
  return str
    .split(/[-_\s]+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
}

function generateMeta(config: ToolConfig): string {
  return `export const meta = {
  id: '${config.id}',
  name: '${config.name}',
  description: '${config.description}',
  icon: '${config.icon}',
  category: '${config.category}',
  tags: [${config.tags.map(t => `'${t}'`).join(', ')}],
};
`;
}

function generateToolAstro(componentName: string): string {
  return `---
import ${componentName} from './components/${componentName}.vue';
---

<div class="container">
  <${componentName} client:load />
</div>

<style>
  .container {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    padding: 1rem;
    gap: 1rem;
  }
</style>
`;
}

function generateIndex(): string {
  return `export { meta } from './meta';
export { default as Tool } from './Tool.astro';
`;
}

function generateVueComponent(componentName: string): string {
  return `<script setup lang="ts">
import { useStore } from '@nanostores/vue';
import { $state } from '../stores/store';

const state = useStore($state);
</script>

<template>
  <div class="${componentName.toLowerCase()}">
    <h2>{{ state }}</h2>
    <!-- TODO: Implement UI -->
  </div>
</template>

<style scoped>
.${componentName.toLowerCase()} {
  background: var(--color-bg-secondary);
  border-radius: 8px;
  padding: 1.5rem;
}
</style>
`;
}

function generateStore(): string {
  return `import { atom, computed } from 'nanostores';

// Main state atom
export const $state = atom<string>('Hello from new tool!');

// Computed derived state
export const $derivedState = computed([$state], (state) => {
  return state.toUpperCase();
});

// Actions
export function updateState(value: string) {
  $state.set(value);
}
`;
}

function generateRegistryPatch(id: string): string {
  const varName = id.replace(/-([a-z])/g, (_, c) => c.toUpperCase()) + 'Meta';
  return `
// Add to _registry.ts:
// 1. Add import at top:
import { meta as ${varName} } from './${id}/meta';

// 2. Add to tools array:
export const tools: ToolMeta[] = [
  // ... existing tools
  ${varName},
];
`;
}

async function promptUser(question: string, defaultValue = ''): Promise<string> {
  process.stdout.write(`${question}${defaultValue ? ` (${defaultValue})` : ''}: `);
  for await (const line of console) {
    return line.trim() || defaultValue;
  }
  return defaultValue;
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log('Usage: bun run scripts/create-tool.ts <tool-id>');
    console.log('Example: bun run scripts/create-tool.ts mqtt-debugger');
    process.exit(1);
  }

  const toolId = toKebabCase(args[0]);
  const toolDir = join(TOOLS_DIR, toolId);

  if (await exists(toolDir)) {
    console.error(`Error: Tool "${toolId}" already exists at ${toolDir}`);
    process.exit(1);
  }

  console.log(`\nCreating new tool: ${toolId}\n`);

  const config: ToolConfig = {
    id: toolId,
    name: await promptUser('Tool name (display)', toPascalCase(toolId)),
    description: await promptUser('Description', `A tool for ${toolId}`),
    icon: await promptUser('Icon emoji', '🔧'),
    category: await promptUser('Category', 'iot'),
    tags: (await promptUser('Tags (comma-separated)', toolId)).split(',').map(t => t.trim()),
  };

  const componentName = toPascalCase(toolId) + 'Panel';

  console.log('\nCreating directories...');
  await mkdir(toolDir, { recursive: true });
  await mkdir(join(toolDir, 'components'), { recursive: true });
  await mkdir(join(toolDir, 'stores'), { recursive: true });
  await mkdir(join(toolDir, 'logic'), { recursive: true });

  console.log('Writing files...');
  
  await writeFile(join(toolDir, 'meta.ts'), generateMeta(config));
  await writeFile(join(toolDir, 'Tool.astro'), generateToolAstro(componentName));
  await writeFile(join(toolDir, 'index.ts'), generateIndex());
  await writeFile(join(toolDir, 'components', `${componentName}.vue`), generateVueComponent(componentName));
  await writeFile(join(toolDir, 'stores', 'store.ts'), generateStore());
  await writeFile(join(toolDir, 'logic', 'index.ts'), '// Business logic goes here\nexport {};\n');

  console.log('\n✅ Tool scaffolded successfully!\n');
  console.log(`Location: ${toolDir}`);
  console.log('\nNext steps:');
  console.log(generateRegistryPatch(toolId));
  console.log('3. Run: bun run dev');
  console.log(`4. Visit: http://localhost:4321/tools/${toolId}/`);
}

main().catch(console.error);
