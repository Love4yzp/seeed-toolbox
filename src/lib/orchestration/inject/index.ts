import * as Handlebars from 'handlebars';
import type { InjectContext, InjectResult, CompilerError } from '../types';
import { generateId } from '../id';

const nodeIdCache: Map<string, string> = new Map();

function clearNodeIdCache(): void {
  nodeIdCache.clear();
}

function registerHelpers(): void {
  Handlebars.registerHelper('nodeId', function (name: string, type: string) {
    if (!name || !type) {
      throw new Error('nodeId helper requires both name and type arguments');
    }

    const cacheKey = name;
    if (!nodeIdCache.has(cacheKey)) {
      nodeIdCache.set(cacheKey, generateId(type));
    }
    return nodeIdCache.get(cacheKey);
  });

  Handlebars.registerHelper('randomHex', function (count: number) {
    const uuid = crypto.randomUUID().replace(/-/g, '');
    return uuid.slice(0, count);
  });
}

registerHelpers();

export function injectParams(
  template: string,
  context: InjectContext
): InjectResult {
  clearNodeIdCache();

  try {
    const compiled = Handlebars.compile(template);
    const rendered = compiled(context);
    return { success: true, rendered };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    const isSyntaxError =
      message.includes('Parse error') ||
      message.includes('Unexpected') ||
      message.includes('unclosed');

    const kind = isSyntaxError ? 'template_syntax' : 'template_render';

    return {
      success: false,
      errors: [{ message, kind }],
    };
  }
}
