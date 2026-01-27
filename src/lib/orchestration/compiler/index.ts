import type { ScenarioManifest, CompileOutput, InjectContext, NodeDef } from '../types';
import { validateParams } from '../validation';
import { injectParams } from '../inject';
import { generateDeterministicIdSync } from '../id';
import { calculateLayout } from '../layout';

export function compile(
  scenario: ScenarioManifest,
  template: string,
  params: Record<string, unknown>,
): CompileOutput {
  const validation = validateParams(scenario.parameters, params);
  if (!validation.success) {
    return { success: false, stage: 'validation', errors: validation.errors };
  }

  const context: InjectContext = {
    params: validation.data,
    engine: { version: '1.0.0' },
    timestamp: new Date().toISOString(),
  };

  const injectResult = injectParams(template, context);
  if (!injectResult.success) {
    return { success: false, stage: 'template', errors: injectResult.errors };
  }

  const tabIdSeed = `${scenario.deviceId}_${scenario.id}_${context.params.mqtt_broker}`;
  const tabId = generateDeterministicIdSync('tab', tabIdSeed);
  const renderedWithTabId = injectResult.rendered.replaceAll('__TAB_ID__', tabId);

  let flow: NodeDef[];
  try {
    flow = JSON.parse(renderedWithTabId);
  } catch (e) {
    return {
      success: false,
      stage: 'parse',
      errors: [{ message: `Invalid JSON: ${(e as Error).message}`, kind: 'json_parse' }],
    };
  }

  flow = calculateLayout(flow);

  const nodeCount = flow.length - 1;
  return { success: true, flow, nodeCount, tabId };
}

export type { CompileOutput, CompileResult, CompileError, CompilerError } from '../types';
