import { describe, it, expect } from 'vitest';
import { buildParamSchema, validateParams } from '../index';
import type { Parameter } from '../../types';

describe('Parameter Validation', () => {
  describe('required field missing', () => {
    it('should fail when required string is undefined', () => {
      const parameters: Parameter[] = [
        {
          name: 'broker',
          type: 'string',
          label: 'Broker',
          required: true,
        },
      ];
      
      const result = validateParams(parameters, { broker: undefined });
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].field).toBe('broker');
        expect(result.errors[0].kind).toBe('required');
      }
    });

    it('should fail when required number is undefined', () => {
      const parameters: Parameter[] = [
        {
          name: 'port',
          type: 'number',
          label: 'Port',
          required: true,
        },
      ];
      
      const result = validateParams(parameters, {});
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].field).toBe('port');
        expect(result.errors[0].kind).toBe('required');
      }
    });
  });

  describe('required string as empty string', () => {
    it('should fail with kind: required when required string is empty ""', () => {
      const parameters: Parameter[] = [
        {
          name: 'broker',
          type: 'string',
          label: 'Broker',
          required: true,
        },
      ];
      
      const result = validateParams(parameters, { broker: '' });
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].field).toBe('broker');
        expect(result.errors[0].kind).toBe('required');
      }
    });
  });

  describe('type mismatch', () => {
    it('should fail when string expected but number provided', () => {
      const parameters: Parameter[] = [
        {
          name: 'broker',
          type: 'string',
          label: 'Broker',
          required: true,
        },
      ];
      
      const result = validateParams(parameters, { broker: 123 });
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].kind).toBe('type');
      }
    });
  });

  describe('valid parameters', () => {
    it('should succeed with valid params', () => {
      const parameters: Parameter[] = [
        {
          name: 'broker',
          type: 'string',
          label: 'Broker',
          required: true,
        },
        {
          name: 'port',
          type: 'number',
          label: 'Port',
          default: 1883,
        },
      ];
      
      const result = validateParams(parameters, { 
        broker: '192.168.1.100',
        port: '1883',
      });
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.broker).toBe('192.168.1.100');
        expect(result.data.port).toBe(1883);
      }
    });
  });

  describe('number coercion', () => {
    it('should coerce string "1883" to number 1883', () => {
      const parameters: Parameter[] = [
        {
          name: 'port',
          type: 'number',
          label: 'Port',
        },
      ];
      
      const result = validateParams(parameters, { port: '1883' });
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.port).toBe(1883);
        expect(typeof result.data.port).toBe('number');
      }
    });
  });

  describe('number with default value', () => {
    it('should use default when number is undefined', () => {
      const parameters: Parameter[] = [
        {
          name: 'port',
          type: 'number',
          label: 'Port',
          default: 1883,
        },
      ];
      
      const result = validateParams(parameters, {});
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.port).toBe(1883);
      }
    });
  });

  describe('number required but undefined', () => {
    it('should fail when required number is missing', () => {
      const parameters: Parameter[] = [
        {
          name: 'port',
          type: 'number',
          label: 'Port',
          required: true,
        },
      ];
      
      const result = validateParams(parameters, {});
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].field).toBe('port');
        expect(result.errors[0].kind).toBe('required');
      }
    });
  });

  describe('pattern validation', () => {
    it('should fail when regex pattern does not match', () => {
      const parameters: Parameter[] = [
        {
          name: 'email',
          type: 'string',
          label: 'Email',
          validation: {
            pattern: '^[^@]+@[^@]+$',
          },
        },
      ];
      
      const result = validateParams(parameters, { email: 'not-an-email' });
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].kind).toBe('format');
      }
    });
  });

  describe('password field handling', () => {
    it('should treat password like required string with min(1)', () => {
      const parameters: Parameter[] = [
        {
          name: 'token',
          type: 'password',
          label: 'Token',
          required: true,
        },
      ];
      
      const result = validateParams(parameters, { token: '' });
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].kind).toBe('required');
      }
    });
  });
});
