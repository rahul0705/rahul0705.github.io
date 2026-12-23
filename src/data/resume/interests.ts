import { z } from 'astro/zod';

import exploring from './exploring.json';

export interface ResumeInterest {
  name: string;
  keywords?: string[];
  href?: string;
}

const schema = z.object({ interests: z.array(z.string().trim().min(1)).max(3).default([]) });
export const readInterests = (data: unknown): ResumeInterest[] =>
  schema.parse(data).interests.map((name) => ({ name }));
export const interests = readInterests(exploring);
