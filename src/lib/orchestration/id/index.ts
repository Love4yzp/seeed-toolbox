export const TYPE_ABBREV: Record<string, string> = {
  'tab': 'tab',
  'mqtt-broker': 'mqbr',
  'mqtt in': 'mqin',
  'mqtt out': 'mqou',
  'function': 'func',
  'switch': 'swit',
  'change': 'chng',
  'comment': 'cmnt',
  'server': 'serv',
  'api-call-service': 'apis',
};

export function getTypeAbbrev(type: string): string {
  return TYPE_ABBREV[type] || type.replace(/[^a-z]/g, '').slice(0, 4);
}

function djb2Hash(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
  }
  return hash >>> 0;
}

export function generateId(type: string): string {
  const abbrev = getTypeAbbrev(type);
  const random = crypto.randomUUID().replace(/-/g, '').slice(0, 8);
  return `oe_${abbrev}_${random}`;
}

export function generateDeterministicIdSync(type: string, seed: string): string {
  const abbrev = getTypeAbbrev(type);
  const hash = djb2Hash(seed).toString(16).padStart(8, '0');
  return `oe_${abbrev}_${hash}`;
}
