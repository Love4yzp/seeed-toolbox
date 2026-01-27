import { describe, it, expect } from 'vitest';
import { compile } from '../index';
import type { ScenarioManifest, NodeDef } from '../../types';

const testTemplate = `[
  {
    "id": "__TAB_ID__",
    "type": "tab",
    "label": "Test Flow"
  },
  {
    "id": "{{nodeId 'mqtt_broker' 'mqtt-broker'}}",
    "type": "mqtt-broker",
    "z": "__TAB_ID__",
    "broker": "{{params.mqtt_broker}}",
    "port": {{params.mqtt_port}}
  },
  {
    "id": "{{nodeId 'mqtt_in' 'mqtt in'}}",
    "type": "mqtt in",
    "z": "__TAB_ID__",
    "broker": "{{nodeId 'mqtt_broker' 'mqtt-broker'}}",
    "wires": [["{{nodeId 'func' 'function'}}"]]
  },
  {
    "id": "{{nodeId 'func' 'function'}}",
    "type": "function",
    "z": "__TAB_ID__",
    "wires": [[]]
  }
]`;

const testScenario: ScenarioManifest = {
  id: 'test-scenario',
  name: 'Test Scenario',
  description: 'Test scenario for compiler',
  deviceId: 'test-device',
  templateId: 'test-template',
  parameters: [
    {
      name: 'mqtt_broker',
      type: 'string',
      label: 'MQTT Broker',
      placeholder: '192.168.1.1',
      required: true,
    },
    {
      name: 'mqtt_port',
      type: 'number',
      label: 'MQTT Port',
      required: true,
      default: 1883,
    },
  ],
};

describe('compile() function', () => {
  it('should successfully compile valid params and return CompileResult', () => {
    const params = { mqtt_broker: '192.168.1.100', mqtt_port: 1883 };
    const result = compile(testScenario, testTemplate, params);

    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Expected success: true');

    expect(result.flow).toBeDefined();
    expect(Array.isArray(result.flow)).toBe(true);
    expect(result.nodeCount).toBe(3);
    expect(result.tabId).toBeDefined();
    expect(result.tabId.startsWith('oe_tab_')).toBe(true);
  });

  it('should inject params correctly into template', () => {
    const params = { mqtt_broker: '192.168.1.50', mqtt_port: 8883 };
    const result = compile(testScenario, testTemplate, params);

    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Expected success: true');

    const brokerNode = result.flow.find((n: NodeDef) => n.type === 'mqtt-broker');
    expect(brokerNode).toBeDefined();
    expect(brokerNode?.broker).toBe('192.168.1.50');
    expect(brokerNode?.port).toBe(8883);
  });

  it('should replace __TAB_ID__ deterministically and consistently', () => {
    const params = { mqtt_broker: '192.168.1.100', mqtt_port: 1883 };
    const result = compile(testScenario, testTemplate, params);

    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Expected success: true');

    const tabNode = result.flow.find((n: NodeDef) => n.type === 'tab');
    expect(tabNode).toBeDefined();
    const tabId = tabNode?.id;

    result.flow.forEach((node: NodeDef) => {
      if (node.z !== undefined) {
        expect(node.z).toBe(tabId);
      }
    });

    const result2 = compile(testScenario, testTemplate, params);
    expect(result2.success).toBe(true);
    if (!result2.success) throw new Error('Expected success: true');
    const tabNode2 = result2.flow.find((n: NodeDef) => n.type === 'tab');
    expect(tabNode2?.id).toBe(tabId);
  });

  it('should replace {{nodeId}} helpers with valid node IDs in wires', () => {
    const params = { mqtt_broker: '192.168.1.100', mqtt_port: 1883 };
    const result = compile(testScenario, testTemplate, params);

    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Expected success: true');

    const nodeIds = new Set(result.flow.map((n: NodeDef) => n.id));

    const mqttInNode = result.flow.find((n: NodeDef) => n.type === 'mqtt in');
    expect(mqttInNode?.wires).toBeDefined();
    const funcId = result.flow.find((n: NodeDef) => n.type === 'function')?.id;
    expect(mqttInNode?.wires?.[0]?.[0]).toBe(funcId);
    expect(nodeIds.has(mqttInNode?.wires?.[0]?.[0] as string)).toBe(true);
  });

  it('should parse numbers correctly from template (not strings)', () => {
    const params = { mqtt_broker: '192.168.1.100', mqtt_port: 1883 };
    const result = compile(testScenario, testTemplate, params);

    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Expected success: true');

    const brokerNode = result.flow.find((n: NodeDef) => n.type === 'mqtt-broker');
    expect(typeof brokerNode?.port).toBe('number');
    expect(brokerNode?.port).toBe(1883);
  });

  it('should not assign x/y/wires to config nodes (mqtt-broker)', () => {
    const params = { mqtt_broker: '192.168.1.100', mqtt_port: 1883 };
    const result = compile(testScenario, testTemplate, params);

    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Expected success: true');

    const brokerNode = result.flow.find((n: NodeDef) => n.type === 'mqtt-broker');
    expect(brokerNode?.x).toBeUndefined();
    expect(brokerNode?.y).toBeUndefined();
    expect(brokerNode?.wires).toBeUndefined();
  });

  it('should assign x/y/wires to normal nodes and skip tab node', () => {
    const params = { mqtt_broker: '192.168.1.100', mqtt_port: 1883 };
    const result = compile(testScenario, testTemplate, params);

    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Expected success: true');

    const tabNode = result.flow.find((n: NodeDef) => n.type === 'tab');
    expect(tabNode).toBeDefined();
    expect(tabNode?.x).toBeUndefined();
    expect(tabNode?.y).toBeUndefined();

    const mqttInNode = result.flow.find((n: NodeDef) => n.type === 'mqtt in');
    expect(typeof mqttInNode?.x).toBe('number');
    expect(typeof mqttInNode?.y).toBe('number');
    expect(mqttInNode?.wires).toBeDefined();

    const funcNode = result.flow.find((n: NodeDef) => n.type === 'function');
    expect(typeof funcNode?.x).toBe('number');
    expect(typeof funcNode?.y).toBe('number');
    expect(funcNode?.wires).toBeDefined();
  });

  it('should return CompileError with validation stage on missing required param', () => {
    const params = { mqtt_port: 1883 };
    const result = compile(testScenario, testTemplate, params);

    expect(result.success).toBe(false);
    if (result.success) throw new Error('Expected success: false');

    expect(result.stage).toBe('validation');
    expect(result.errors).toBeDefined();
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].field).toBe('mqtt_broker');
    expect(result.errors[0].kind).toBe('required');
  });
});
