import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const devices = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/manifests/devices' }),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    vendor: z.string(),
    icon: z.string(),
    description: z.string(),
    tags: z.array(z.string()).optional(),
  }),
});

const scenarios = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/manifests/scenarios' }),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    deviceId: z.string(),
    templateId: z.string(),
    parameters: z.array(z.object({
      name: z.string(),
      type: z.enum(['string', 'number', 'password']),
      label: z.string(),
      placeholder: z.string().optional(),
      required: z.boolean().optional().default(false),
      default: z.union([z.string(), z.number()]).optional(),
      validation: z.object({
        pattern: z.string().optional(),
        min: z.number().optional(),
        max: z.number().optional(),
      }).optional(),
    })),
    dependencies: z.array(z.string()).optional(),
  }),
});

export const collections = { devices, scenarios };
