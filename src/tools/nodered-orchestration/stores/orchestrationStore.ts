import { atom, computed } from 'nanostores';
import type { DeviceManifest, ScenarioManifest, CompileOutput } from '../../../lib/orchestration/types';

interface ManifestData {
  devices: DeviceManifest[];
  scenarios: ScenarioManifest[];
  templates: Record<string, string>;
}

// Initial values
export const $manifestData = atom<ManifestData>({ 
  devices: [], 
  scenarios: [], 
  templates: {} 
});

export const $selectedDevice = atom<DeviceManifest | null>(null);
export const $selectedScenario = atom<ScenarioManifest | null>(null);
export const $params = atom<Record<string, unknown>>({});

// Compile output (set by FlowPreview.vue via debounced watch)
export const $compileOutput = atom<CompileOutput | null>(null);

// Convenience derived stores (read-only)
export const $compiledFlow = computed([$compileOutput], (output) => 
  output && 'flow' in output && output.success ? output.flow : null
);

export const $compileErrors = computed([$compileOutput], (output) => 
  output && !('flow' in output) && !output.success ? output.errors : []
);
