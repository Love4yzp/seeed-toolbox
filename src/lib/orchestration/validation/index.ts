import { z } from 'astro/zod';
import type { Parameter, CompilerError } from '../types';

export type ValidationResult =
  | { success: true; data: Record<string, unknown> }
  | { success: false; errors: CompilerError[] };

export function buildParamSchema(parameters: Parameter[]): z.ZodObject<any> {
  const shape: Record<string, z.ZodType> = {};

  for (const param of parameters) {
    let schema: z.ZodType;

    switch (param.type) {
      case 'string': {
        let stringSchema = z.string();
        if (param.required) {
          stringSchema = stringSchema.min(1, `${param.name} is required`);
        }
        if (param.validation?.pattern) {
          stringSchema = stringSchema.regex(new RegExp(param.validation.pattern));
        }
        if (!param.required && param.default === undefined) {
          schema = stringSchema.optional();
        } else if (!param.required && param.default !== undefined && typeof param.default === 'string') {
          schema = stringSchema.default(param.default);
        } else {
          schema = stringSchema;
        }
        break;
      }

      case 'number': {
        if (param.required) {
          let baseSchema: any = z.union([
            z.string().min(1),
            z.number(),
          ]).transform((val: string | number) => {
            if (typeof val === 'number') return val;
            return Number(val);
          }).refine((val: number) => !isNaN(val), { message: 'Must be a valid number' });
          
          if (param.validation?.min !== undefined) {
            baseSchema = baseSchema.refine((val: number) => val >= param.validation!.min!, 
              { message: `Must be at least ${param.validation.min}` });
          }
          if (param.validation?.max !== undefined) {
            baseSchema = baseSchema.refine((val: number) => val <= param.validation!.max!, 
              { message: `Must be at most ${param.validation.max}` });
          }
          schema = baseSchema;
        } else {
          let baseSchema: any = z.coerce.number().optional();
          if (param.validation?.min !== undefined) {
            baseSchema = baseSchema.refine((val: number | undefined) => val === undefined || val >= param.validation!.min!, 
              { message: `Must be at least ${param.validation.min}` });
          }
          if (param.validation?.max !== undefined) {
            baseSchema = baseSchema.refine((val: number | undefined) => val === undefined || val <= param.validation!.max!, 
              { message: `Must be at most ${param.validation.max}` });
          }
          if (param.default !== undefined && typeof param.default === 'number') {
            schema = baseSchema.default(param.default);
          } else {
            schema = baseSchema;
          }
        }
        break;
      }

      case 'password': {
        let passwordSchema = z.string().min(1, `${param.name} is required`);
        if (!param.required && param.default !== undefined && typeof param.default === 'string') {
          schema = passwordSchema.default(param.default);
        } else if (!param.required) {
          schema = passwordSchema.optional();
        } else {
          schema = passwordSchema;
        }
        break;
      }
    }

    shape[param.name] = schema;
  }

  return z.object(shape);
}

function mapZodIssueToError(issue: z.ZodIssue): CompilerError {
  const field = issue.path.join('.');

  switch (issue.code) {
    case 'invalid_type':
      if (issue.received === 'undefined') {
        return { field, message: `${field} is required`, kind: 'required' };
      }
      return { field, message: issue.message, kind: 'type' };

    case 'too_small':
      if (issue.minimum === 1 && issue.type === 'string') {
        return { field, message: `${field} is required`, kind: 'required' };
      }
      return { field, message: issue.message, kind: 'format' };

    case 'too_big':
      return { field, message: issue.message, kind: 'format' };

    case 'invalid_string':
      return { field, message: issue.message, kind: 'format' };

    case 'invalid_union': {
      const anyIssue = issue as any;
      if (anyIssue.unionErrors && anyIssue.unionErrors.length > 0) {
        for (const unionError of anyIssue.unionErrors) {
          if (unionError.errors && unionError.errors.length > 0) {
            for (const innerIssue of unionError.errors) {
              if (innerIssue.code === 'too_small' && innerIssue.minimum === 1 && innerIssue.type === 'string') {
                return { field, message: `${field} is required`, kind: 'required' };
              }
              if (innerIssue.code === 'invalid_type' && innerIssue.message === 'Required') {
                return { field, message: `${field} is required`, kind: 'required' };
              }
            }
          }
        }
      }
      return { field, message: issue.message, kind: 'unknown' };
    }

    default:
      return { field, message: issue.message, kind: 'unknown' };
  }
}

export function validateParams(
  parameters: Parameter[],
  params: Record<string, unknown>
): ValidationResult {
  const schema = buildParamSchema(parameters);
  const result = schema.safeParse(params);

  if (!result.success) {
    const errors = result.error.issues.map(mapZodIssueToError);
    return { success: false, errors };
  }

  return { success: true, data: result.data };
}
