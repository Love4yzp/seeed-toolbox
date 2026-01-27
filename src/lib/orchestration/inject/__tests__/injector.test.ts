import { describe, it, expect } from 'vitest';
import { injectParams } from '../index';

describe('Parameter Injector (inject module)', () => {
  // Test 1: Simple parameter replacement
  it('should replace simple params', () => {
    const template = '{"name": "{{params.name}}"}';
    const result = injectParams(template, {
      params: { name: 'test-device' },
      engine: { version: '1.0.0' },
      timestamp: '2024-01-01T00:00:00Z',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.rendered).toContain('test-device');
    }
  });

  // Test 2: Conditional syntax
  it('should handle conditional syntax', () => {
    const template = '{{#if params.enabled}}enabled{{else}}disabled{{/if}}';
    const result = injectParams(template, {
      params: { enabled: true },
      engine: { version: '1.0.0' },
      timestamp: '2024-01-01T00:00:00Z',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.rendered).toBe('enabled');
    }
  });

  // Test 3: nodeId helper with correct format
  it('should generate nodeId with correct format', () => {
    const template = '{"id": "{{nodeId \'decoder\' \'function\'}}"}';
    const result = injectParams(template, {
      params: {},
      engine: { version: '1.0.0' },
      timestamp: '2024-01-01T00:00:00Z',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      // Should match format: oe_func_[8-hex-chars]
      expect(result.rendered).toMatch(/oe_func_[a-f0-9]{8}/);
    }
  });

  // Test 4: nodeId consistency within same call
  it('should return same nodeId for same name within single call', () => {
    const template = '{"id1": "{{nodeId \'decoder\' \'function\'}}","id2": "{{nodeId \'decoder\' \'function\'}}"}';
    const result = injectParams(template, {
      params: {},
      engine: { version: '1.0.0' },
      timestamp: '2024-01-01T00:00:00Z',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      const matches = result.rendered.match(/oe_func_[a-f0-9]{8}/g);
      expect(matches).toHaveLength(2);
      expect(matches![0]).toBe(matches![1]);
    }
  });

  // Test 5: nodeId cache clearing between calls
  it('should clear nodeId cache between separate injectParams calls', () => {
    const template = '{"id": "{{nodeId \'decoder\' \'function\'}}"}';

    const result1 = injectParams(template, {
      params: {},
      engine: { version: '1.0.0' },
      timestamp: '2024-01-01T00:00:00Z',
    });

    const result2 = injectParams(template, {
      params: {},
      engine: { version: '1.0.0' },
      timestamp: '2024-01-01T00:00:00Z',
    });

    expect(result1.success).toBe(true);
    expect(result2.success).toBe(true);

    if (result1.success && result2.success) {
      const id1 = result1.rendered.match(/oe_func_[a-f0-9]{8}/)?.[0];
      const id2 = result2.rendered.match(/oe_func_[a-f0-9]{8}/)?.[0];
      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(id1).not.toBe(id2); // Different IDs because cache was cleared
    }
  });

  // Test 6: Number output without quotes
  it('should output numbers without quotes', () => {
    const template = '{"port": {{params.port}} }';
    const result = injectParams(template, {
      params: { port: 1883 },
      engine: { version: '1.0.0' },
      timestamp: '2024-01-01T00:00:00Z',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.rendered).toContain('"port": 1883');
    }
  });

  // Test 7: Syntax error detection
  it('should detect template syntax errors', () => {
    const template = '{{#if unclosed';
    const result = injectParams(template, {
      params: {},
      engine: { version: '1.0.0' },
      timestamp: '2024-01-01T00:00:00Z',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].kind).toBe('template_syntax');
    }
  });

  // Test 8: Render error from helper with missing arguments
  it('should detect render error when nodeId lacks required arguments', () => {
    const template = '{"id": "{{nodeId}}"}';
    const result = injectParams(template, {
      params: {},
      engine: { version: '1.0.0' },
      timestamp: '2024-01-01T00:00:00Z',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].kind).toBe('template_render');
    }
  });

  // Test 9: randomHex helper
  it('should generate random hex strings with randomHex helper', () => {
    const template = '{"hex": "{{randomHex 4}}"}';
    const result = injectParams(template, {
      params: {},
      engine: { version: '1.0.0' },
      timestamp: '2024-01-01T00:00:00Z',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      // Should contain 4 hex characters
      expect(result.rendered).toMatch(/[a-f0-9]{4}/);
    }
  });
});
