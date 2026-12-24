import { z } from 'astro/zod';

const label = z.string().trim().min(1);
const date = z.iso.date();
const blankToUndefined = (value: unknown) => (value === '' ? undefined : value);
const verification = z.url({ protocol: /^https$/, hostname: z.regexes.domain }).refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password && !url.hostname.endsWith('.local');
});
const schema = z.object({
  certifications: z
    .array(
      z
        .object({
          draft: z.boolean().default(true),
          issuer: label,
          title: label,
          issued: date,
          expires: z.preprocess(blankToUndefined, date.optional()),
          url: z.preprocess(blankToUndefined, verification.optional()),
        })
        .refine((item) => !item.expires || item.expires >= item.issued, 'Expiry must follow issue date'),
    )
    .default([]),
  courses: z
    .array(
      z.object({
        draft: z.boolean().default(true),
        provider: label,
        course: label,
        status: z.enum(['Completed', 'In progress']),
        date,
      }),
    )
    .default([]),
});

export function readTraining(input: unknown, today = new Date().toISOString().slice(0, 10)) {
  const { certifications, courses } = schema.parse(input);
  return {
    certifications: certifications.flatMap(({ draft, ...item }) =>
      draft ? [] : [{ ...item, expired: Boolean(item.expires && item.expires < today) }],
    ),
    courses: courses.flatMap(({ draft, ...item }) => (draft ? [] : [item])),
  };
}
export type Training = ReturnType<typeof readTraining>;

export const trainingSections = ({ certifications, courses }: Training) =>
  [
    {
      heading: 'Certifications',
      items: certifications.map(({ title, issuer, issued, expires, expired, url }) => ({
        text: [title, issuer, 'Issued ' + issued, expires && (expired ? 'Expired ' : 'Expires ') + expires]
          .filter(Boolean)
          .join(' — '),
        url,
      })),
    },
    {
      heading: 'Continuing education',
      items: courses.map(({ course, provider, date, status }) => ({
        text: [course, provider, status + ' ' + date].join(' — '),
        url: undefined,
      })),
    },
  ].filter((group) => group.items.length);
