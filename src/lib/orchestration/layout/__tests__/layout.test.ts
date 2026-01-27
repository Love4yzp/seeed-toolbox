import { describe, it, expect } from 'vitest';
import { calculateLayout } from '../index';
import type { NodeDef } from '../../types';

describe('calculateLayout', () => {
  it('should assign horizontal layout to 3 chained nodes', () => {
    const nodes: NodeDef[] = [
      { id: 'node1', type: 'function', wires: [] },
      { id: 'node2', type: 'debug', wires: [] },
      { id: 'node3', type: 'http request', wires: [] },
    ];

    const result = calculateLayout(nodes);

    expect(result[0].x).toBe(150);
    expect(result[0].y).toBe(100);
    expect(result[1].x).toBe(350);
    expect(result[1].y).toBe(100);
    expect(result[2].x).toBe(550);
    expect(result[2].y).toBe(100);
  });

  it('should preserve existing x/y coordinates when present', () => {
    const nodes: NodeDef[] = [
      { id: 'node1', type: 'function', x: 200, y: 150, wires: [] },
      { id: 'node2', type: 'debug', wires: [] },
    ];

    const result = calculateLayout(nodes);

    // First node preserves its coordinates
    expect(result[0].x).toBe(200);
    expect(result[0].y).toBe(150);
    // Second node gets default layout
    expect(result[1].x).toBe(150);
    expect(result[1].y).toBe(100);
  });

  it('should skip config nodes (mqtt-broker) from layout', () => {
    const nodes: NodeDef[] = [
      { id: 'mqtt1', type: 'mqtt-broker', wires: [] },
      { id: 'func1', type: 'function', wires: [] },
    ];

    const result = calculateLayout(nodes);

    // mqtt-broker node should not have x/y assigned
    expect(result[0].x).toBeUndefined();
    expect(result[0].y).toBeUndefined();
    // function node should get layout
    expect(result[1].x).toBe(150);
    expect(result[1].y).toBe(100);
  });

  it('should skip tab nodes from layout', () => {
    const nodes: NodeDef[] = [
      { id: 'tab1', type: 'tab', wires: [] },
      { id: 'func1', type: 'function', wires: [] },
    ];

    const result = calculateLayout(nodes);

    // tab node should not have x/y assigned
    expect(result[0].x).toBeUndefined();
    expect(result[0].y).toBeUndefined();
    // function node should get layout
    expect(result[1].x).toBe(150);
    expect(result[1].y).toBe(100);
  });

  it('should handle mixed nodes: normal + config + tab', () => {
    const nodes: NodeDef[] = [
      { id: 'func1', type: 'function', wires: [] },
      { id: 'mqtt1', type: 'mqtt-broker', wires: [] },
      { id: 'func2', type: 'debug', wires: [] },
      { id: 'tab1', type: 'tab', wires: [] },
      { id: 'http1', type: 'http request', wires: [] },
    ];

    const result = calculateLayout(nodes);

    // func1: gets first position
    expect(result[0].x).toBe(150);
    expect(result[0].y).toBe(100);
    // mqtt1: skipped, no coordinates
    expect(result[1].x).toBeUndefined();
    expect(result[1].y).toBeUndefined();
    // func2: gets second position (incremented x despite mqtt1 being skipped)
    expect(result[2].x).toBe(350);
    expect(result[2].y).toBe(100);
    // tab1: skipped, no coordinates
    expect(result[3].x).toBeUndefined();
    expect(result[3].y).toBeUndefined();
    // http1: gets third position
    expect(result[4].x).toBe(550);
    expect(result[4].y).toBe(100);
  });
});
