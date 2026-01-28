// === Device & Scenario Manifests ===
export interface DeviceManifest {
  id: string;
  name: string;
  vendor: string;
  icon: string;
  description: string;
  tags?: string[];
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface Parameter {
  name: string;
  type: 'string' | 'number' | 'password' | 'select';
  label: string;
  placeholder?: string;
  required?: boolean;
  default?: string | number;
  options?: SelectOption[];  // Required when type is 'select'
  validation?: {
    pattern?: string;
    min?: number;
    max?: number;
  };
}

export interface ScenarioManifest {
  id: string;
  name: string;
  description: string;
  deviceId: string;
  templateId: string;
  parameters: Parameter[];
  dependencies?: string[];
}

// === Node-RED Flow Types ===
export interface NodeDef {
  id: string;
  type: string;
  z?: string;        // Tab ID (config nodes optional)
  name?: string;
  x?: number;        // Normal nodes required
  y?: number;        // Normal nodes required
  wires?: string[][]; // Normal nodes required
  [key: string]: unknown;  // Other type-specific properties
}

export type NodeRedFlow = NodeDef[];  // Flow is array of nodes

// === Compiler Types ===
export interface CompileResult {
  success: true;
  flow: NodeDef[];
  nodeCount: number;
  tabId: string;
}

export interface CompileError {
  success: false;
  stage: 'validation' | 'template' | 'parse' | 'layout';
  errors: CompilerError[];
}

export interface CompilerError {
  field?: string;
  message: string;
  kind: 'required' | 'format' | 'type' | 'template_syntax' | 'template_render' | 'json_parse' | 'unknown';
}

export type CompileOutput = CompileResult | CompileError;

export interface InjectContext {
  params: Record<string, unknown>;
  engine: { version: string };
  timestamp: string;
}

export type InjectResult = 
  | { success: true; rendered: string }
  | { success: false; errors: CompilerError[] };
