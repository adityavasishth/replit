import { z } from 'zod';
import { insertStorySchema, stories } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  stories: {
    create: {
      method: 'POST' as const,
      path: '/api/stories/generate',
      input: insertStorySchema,
      responses: {
        201: z.custom<typeof stories.$inferSelect>(),
        400: errorSchemas.validation,
        500: errorSchemas.internal,
      },
    },
    getPdf: {
      method: 'GET' as const,
      path: '/api/stories/:id/pdf',
      responses: {
        // PDF binary response, strictly typed as void here but handled as stream/buffer
        200: z.any(),
        404: errorSchemas.notFound,
      },
    }
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
