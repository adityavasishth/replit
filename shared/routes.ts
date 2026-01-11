import { z } from 'zod';
import { insertStorySchema, stories } from './schema';
import type { JobStatus } from './schema';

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
        202: z.object({ jobId: z.string() }),
        400: errorSchemas.validation,
        500: errorSchemas.internal,
      },
    },
    getJobStatus: {
      method: 'GET' as const,
      path: '/api/stories/job/:jobId',
      responses: {
        200: z.custom<JobStatus>(),
        404: errorSchemas.notFound,
      },
    },
    getPdf: {
      method: 'GET' as const,
      path: '/api/stories/:id/pdf',
      responses: {
        200: z.any(),
        404: errorSchemas.notFound,
      },
    },
    sendEmail: {
      method: 'POST' as const,
      path: '/api/stories/:id/email',
      input: z.object({
        email: z.string().email()
      }),
      responses: {
        200: z.object({ message: z.string() }),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
        500: errorSchemas.internal,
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
