import { z } from "zod";

export const SPEND_BANDS = ["<1k", "1k-10k", "10k-50k", "50k+"] as const;
export type SpendBand = (typeof SPEND_BANDS)[number];

const REPORT_ID_RE = /^[0-9A-Za-z_-]{6,32}$/;

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null));

const optionalSpendBand = z
  .union([z.enum(SPEND_BANDS), z.literal("")])
  .optional()
  .nullable()
  .transform((value): SpendBand | null =>
    value && value.length > 0 ? value : null,
  );

const optionalReportId = z
  .union([z.string().trim().regex(REPORT_ID_RE), z.literal("")])
  .optional()
  .nullable()
  .transform((value): string | null =>
    value && value.length > 0 ? value : null,
  );

export const LeadInputSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .max(254, "Email address is too long.")
    .email("Enter a valid email address."),
  reportId: optionalReportId,
  company: optionalTrimmedString(120),
  role: optionalTrimmedString(80),
  spendBand: optionalSpendBand,
  wantsCall: z.boolean().optional().default(false),
  priceAlerts: z.boolean().optional().default(false),
  /** Honeypot field: real users leave this blank; bots that fill it are silently dropped. */
  website: z.string().max(200).optional().default(""),
});

export type LeadInput = z.infer<typeof LeadInputSchema>;
