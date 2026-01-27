import type { NodeDef } from '../types';

interface LayoutConfig {
  startX: number;
  startY: number;
  xGap: number;
  yGap: number;
}

const CONFIG: LayoutConfig = {
  startX: 150,
  startY: 100,
  xGap: 200,
  yGap: 80,
};

/**
 * Determines if a node needs layout positioning.
 * Config nodes (mqtt-broker, server, tls-config, http-config) and tabs
 * are excluded from layout calculations.
 */
function needsLayout(node: NodeDef): boolean {
  const configTypes = ['mqtt-broker', 'server', 'tls-config', 'http-config'];
  return !configTypes.includes(node.type) && node.type !== 'tab';
}

/**
 * Calculates horizontal layout for nodes.
 *
 * Algorithm:
 * - Config nodes and tabs are passed through unchanged
 * - Nodes with existing x/y coordinates are preserved
 * - Other nodes are assigned coordinates in horizontal sequence:
 *   - x increases by xGap for each node
 *   - y remains constant at startY
 *
 * @param nodes Array of NodeDef objects to layout
 * @returns Array of NodeDef objects with x/y coordinates assigned
 */
export function calculateLayout(nodes: NodeDef[]): NodeDef[] {
  let x = CONFIG.startX;
  const y = CONFIG.startY;

  return nodes.map((node) => {
    // Skip nodes that don't need layout
    if (!needsLayout(node)) {
      return node;
    }

    // If node already has x/y, preserve them
    if (node.x !== undefined && node.y !== undefined) {
      return node;
    }

    // Assign coordinates and move right for next node
    const positioned = { ...node, x, y };
    x += CONFIG.xGap;
    return positioned;
  });
}
