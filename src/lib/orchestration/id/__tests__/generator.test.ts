import { describe, it, expect } from 'vitest';
import {
  generateId,
  generateDeterministicIdSync,
  getTypeAbbrev,
  TYPE_ABBREV,
} from '../index';

describe('ID Generator Module', () => {
  describe('TYPE_ABBREV mapping', () => {
    it('should have all required type abbreviations', () => {
      expect(TYPE_ABBREV['tab']).toBe('tab');
      expect(TYPE_ABBREV['mqtt-broker']).toBe('mqbr');
      expect(TYPE_ABBREV['mqtt in']).toBe('mqin');
      expect(TYPE_ABBREV['mqtt out']).toBe('mqou');
      expect(TYPE_ABBREV['function']).toBe('func');
      expect(TYPE_ABBREV['switch']).toBe('swit');
      expect(TYPE_ABBREV['change']).toBe('chng');
      expect(TYPE_ABBREV['comment']).toBe('cmnt');
      expect(TYPE_ABBREV['server']).toBe('serv');
      expect(TYPE_ABBREV['api-call-service']).toBe('apis');
    });
  });

  describe('getTypeAbbrev', () => {
    it('should return mapped abbreviation for known types', () => {
      expect(getTypeAbbrev('tab')).toBe('tab');
      expect(getTypeAbbrev('mqtt-broker')).toBe('mqbr');
      expect(getTypeAbbrev('function')).toBe('func');
    });

    it('should fallback to first 4 letters for unknown types', () => {
      // 'custom-type' → 'cust'
      const abbrev = getTypeAbbrev('custom-type');
      expect(abbrev).toBe('cust');
    });

    it('should handle types with numbers by removing them', () => {
      // 'my-type-123' → 'myty' (removes numbers, first 4 letters)
      const abbrev = getTypeAbbrev('my-type-123');
      expect(abbrev).toBe('myty');
    });

    it('should handle short unknown types', () => {
      // 'ab' → 'ab' (only 2 letters, takes what it can)
      const abbrev = getTypeAbbrev('ab');
      expect(abbrev).toBe('ab');
    });
  });

  describe('generateId - random ID generation', () => {
    it('should generate ID for tab type with correct format', () => {
      const id = generateId('tab');
      expect(id).toMatch(/^oe_tab_[a-f0-9]{8}$/);
    });

    it('should generate ID for mqtt-broker with correct format', () => {
      const id = generateId('mqtt-broker');
      expect(id).toMatch(/^oe_mqbr_[a-f0-9]{8}$/);
    });

    it('should generate ID for function with correct format', () => {
      const id = generateId('function');
      expect(id).toMatch(/^oe_func_[a-f0-9]{8}$/);
    });

    it('should generate different IDs on multiple calls', () => {
      const id1 = generateId('tab');
      const id2 = generateId('tab');
      expect(id1).not.toBe(id2);
    });

    it('should generate ID for unknown type with correct format', () => {
      const id = generateId('unknown-type');
      expect(id).toMatch(/^oe_unkn_[a-f0-9]{8}$/);
    });

    it('should preserve format consistency across different types', () => {
      const types = ['tab', 'mqtt-broker', 'function', 'switch'];
      types.forEach(type => {
        const id = generateId(type);
        expect(id).toMatch(/^oe_[a-z]{3,4}_[a-f0-9]{8}$/);
      });
    });
  });

  describe('generateDeterministicIdSync - deterministic ID generation', () => {
    it('should generate deterministic ID for tab with seed', () => {
      const id1 = generateDeterministicIdSync('tab', 'my-seed');
      const id2 = generateDeterministicIdSync('tab', 'my-seed');
      expect(id1).toBe(id2);
    });

    it('should return correct format for tab', () => {
      const id = generateDeterministicIdSync('tab', 'seed123');
      expect(id).toMatch(/^oe_tab_[a-f0-9]{8}$/);
    });

    it('should generate different IDs for different seeds', () => {
      const id1 = generateDeterministicIdSync('tab', 'seed1');
      const id2 = generateDeterministicIdSync('tab', 'seed2');
      expect(id1).not.toBe(id2);
    });

    it('should generate different IDs for different types with same seed', () => {
      const id1 = generateDeterministicIdSync('tab', 'seed');
      const id2 = generateDeterministicIdSync('mqtt-broker', 'seed');
      expect(id1).not.toBe(id2);
    });

    it('should be deterministic across multiple calls with same seed and type', () => {
      const seed = 'consistent-seed';
      const id1 = generateDeterministicIdSync('function', seed);
      const id2 = generateDeterministicIdSync('function', seed);
      const id3 = generateDeterministicIdSync('function', seed);
      expect(id1).toBe(id2);
      expect(id2).toBe(id3);
    });

    it('should handle empty seed', () => {
      const id1 = generateDeterministicIdSync('tab', '');
      const id2 = generateDeterministicIdSync('tab', '');
      expect(id1).toBe(id2);
      expect(id1).toMatch(/^oe_tab_[a-f0-9]{8}$/);
    });

    it('should handle long seed strings', () => {
      const longSeed = 'a'.repeat(1000);
      const id1 = generateDeterministicIdSync('tab', longSeed);
      const id2 = generateDeterministicIdSync('tab', longSeed);
      expect(id1).toBe(id2);
      expect(id1).toMatch(/^oe_tab_[a-f0-9]{8}$/);
    });

    it('should handle special characters in seed', () => {
      const seed = 'seed!@#$%^&*()_+-=[]{}|;:,.<>?/~`';
      const id1 = generateDeterministicIdSync('tab', seed);
      const id2 = generateDeterministicIdSync('tab', seed);
      expect(id1).toBe(id2);
      expect(id1).toMatch(/^oe_tab_[a-f0-9]{8}$/);
    });
  });

  describe('Edge cases', () => {
    it('should handle type with only special characters', () => {
      const id = generateId('@#$%');
      expect(id).toMatch(/^oe_[a-z]*_[a-f0-9]{8}$/);
    });

    it('should generate valid IDs for all TYPE_ABBREV entries', () => {
      Object.keys(TYPE_ABBREV).forEach(type => {
        const id = generateId(type);
        expect(id).toMatch(/^oe_[a-z]{3,4}_[a-f0-9]{8}$/);
      });
    });

    it('should generate consistent deterministic IDs for all TYPE_ABBREV entries', () => {
      Object.keys(TYPE_ABBREV).forEach(type => {
        const id1 = generateDeterministicIdSync(type, 'test-seed');
        const id2 = generateDeterministicIdSync(type, 'test-seed');
        expect(id1).toBe(id2);
        expect(id1).toMatch(/^oe_[a-z]{3,4}_[a-f0-9]{8}$/);
      });
    });
  });
});
