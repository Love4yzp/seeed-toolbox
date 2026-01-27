import { meta as esphomeConfigMeta } from './esphome-config/meta';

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
];

export function getToolById(id: string) {
  return tools.find(t => t.id === id);
}
