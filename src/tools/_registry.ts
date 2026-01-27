import { meta as esphomeConfigMeta } from './esphome-config/meta';
import { meta as nodeRedOrchestratorMeta } from './nodered-orchestration/meta';

export interface ToolMeta {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  tags: string[];
}

export const tools: ToolMeta[] = [
  esphomeConfigMeta,
  nodeRedOrchestratorMeta,
];

export function getToolById(id: string) {
  return tools.find(t => t.id === id);
}
