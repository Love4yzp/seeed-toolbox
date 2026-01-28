# AGENTS.md - Orchestration Library

**Generated:** 2026-01-28 | **Parent:** [../../AGENTS.md](../../AGENTS.md)

## Overview

Node-RED flow compiler pipeline. Transforms scenario manifests + Handlebars templates into valid Node-RED JSON with deterministic IDs and auto-layout.

## Pipeline Flow

```
ScenarioManifest + Template + Params
         │
         ▼
    ┌─────────────┐
    │  validate   │  Zod schema from parameters
    └─────────────┘
         │
         ▼
    ┌─────────────┐
    │   inject    │  Handlebars + custom helpers
    └─────────────┘
         │
         ▼
    ┌─────────────┐
    │  id/tabId   │  Deterministic djb2 hash
    └─────────────┘
         │
         ▼
    ┌─────────────┐
    │ JSON.parse  │  String → NodeDef[]
    └─────────────┘
         │
         ▼
    ┌─────────────┐
    │   layout    │  Horizontal x/y positioning
    └─────────────┘
         │
         ▼
    CompileOutput (success | error)
```

## Structure

```
orchestration/
├── types.ts           # All type definitions (source of truth)
├── compiler/          # Main pipeline orchestrator
│   ├── index.ts       # compile() function
│   └── __tests__/     # Integration tests
├── validation/        # Zod schema builder
│   ├── index.ts       # validateParams(), buildParamSchema()
│   └── __tests__/     # Validation edge cases
├── inject/            # Handlebars template engine
│   ├── index.ts       # injectParams(), helpers
│   └── __tests__/     # Template rendering tests
├── id/                # ID generation
│   ├── index.ts       # generateId(), generateDeterministicIdSync()
│   └── __tests__/     # ID format/uniqueness tests
└── layout/            # Node positioning
    ├── index.ts       # calculateLayout()
    └── __tests__/     # Layout algorithm tests
```

## Module APIs

### compiler/index.ts
```typescript
compile(scenario: ScenarioManifest, template: string, params: Record<string, unknown>): CompileOutput
```
- Orchestrates full pipeline
- Returns `{ success: true, flow, nodeCount, tabId }` or `{ success: false, stage, errors }`

### validation/index.ts
```typescript
validateParams(parameters: Parameter[], params: Record<string, unknown>): ValidationResult
```
- Builds Zod schema dynamically from Parameter[]
- Handles type coercion (string → number)
- Maps Zod errors to `CompilerError` with `kind: 'required' | 'type' | 'format'`

### inject/index.ts
```typescript
injectParams(template: string, context: InjectContext): InjectResult
```
- Handlebars compilation + rendering
- Custom helpers: `{{nodeId 'name' 'type'}}`, `{{randomHex N}}`
- nodeId cache cleared per call (ensures fresh IDs)

### id/index.ts
```typescript
generateId(type: string): string                           // Random: oe_func_a1b2c3d4
generateDeterministicIdSync(type: string, seed: string): string  // Deterministic: oe_tab_96e788d3
```
- ID format: `oe_{abbrev}_{8-hex}`
- djb2 hash for deterministic IDs
- TYPE_ABBREV maps node types to 4-char codes

### layout/index.ts
```typescript
calculateLayout(nodes: NodeDef[]): NodeDef[]
```
- Horizontal sequence: x starts 150, gap 200
- Skips config nodes (mqtt-broker, server, tls-config, http-config)
- Skips tab nodes
- Preserves existing x/y if set

## Key Types (types.ts)

| Type | Purpose |
|------|---------|
| `DeviceManifest` | Device metadata (id, name, vendor, icon) |
| `ScenarioManifest` | Scenario + parameters + templateId |
| `Parameter` | Form field definition (name, type, required, default) |
| `NodeDef` | Node-RED node structure |
| `CompileOutput` | Union: CompileResult \| CompileError |
| `InjectContext` | Handlebars context: params, engine, timestamp |

## Conventions

| Pattern | Example |
|---------|---------|
| ID prefix | `oe_` (orchestration engine) |
| Type abbreviation | `mqtt-broker` → `mqbr` |
| Tab ID placeholder | `__TAB_ID__` in templates |
| Tab ID seed | `{deviceId}_{scenarioId}_{mqtt_broker}` |
| Error stages | `validation`, `template`, `parse`, `layout` |

## Testing

```bash
bun run test src/lib/orchestration           # All modules
bun run test src/lib/orchestration/compiler  # Specific module
```

**Test counts**: 55 total (22 id, 10 validation, 9 inject, 8 compiler, 5 layout, 1 example)

## Anti-Patterns

| DO NOT | Reason |
|--------|--------|
| Import `zod` directly | Use `astro/zod` for consistency |
| Use namespace Handlebars import | Default import required for SSR |
| Mutate input nodes | calculateLayout returns new array |
| Call clearNodeIdCache manually | inject module handles internally |
| Use async ID generation | generateDeterministicIdSync is sync |

## Extension Points

1. **New node types**: Add to `TYPE_ABBREV` in `id/index.ts`
2. **New Handlebars helpers**: Register in `inject/index.ts`
3. **New validation rules**: Extend `buildParamSchema()` in `validation/index.ts`
4. **Layout algorithms**: Modify `calculateLayout()` in `layout/index.ts`
