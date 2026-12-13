import { z } from "zod";
import { infills, materials, printingConfig, qualities, type MaterialId, type QualityId } from "@/config/printing";

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(100),
  email: z.string().trim().email("Enter an email address we can reply to.").max(200),
  phone: z.string().trim().max(30),
  notes: z.string().trim().max(2000, "Keep notes under 2,000 characters."),
});

const size = z.number().positive().max(10_000);

const partSchema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("model"),
    fileName: z.string().min(1).max(255),
    volumeMm3: z.number().positive().max(1e9),
    areaMm2: z.number().positive().max(1e9),
    sizeMm: z.object({ x: size, y: size, z: size }),
  }),
  z.object({
    source: z.literal("sliced"),
    grams: z.number().positive().max(100_000),
    minutes: z.number().positive().max(60 * 24 * 30),
  }),
]);

export const jobSchema = z
  .object({
    part: partSchema,
    material: z.enum(Object.keys(materials) as [MaterialId, ...MaterialId[]]),
    colour: z.string().max(30),
    quality: z.enum(Object.keys(qualities) as [QualityId, ...QualityId[]]),
    infill: z.number().refine((value) => infills.some((option) => option.percent === value)),
    supports: z.boolean(),
    quantity: z.number().int().min(1).max(printingConfig.maxQuantity),
  })
  .refine((job) => (materials[job.material].colours as readonly string[]).includes(job.colour), {
    message: "That colour isn't available in this material.",
    path: ["colour"],
  });

export const quoteRequestSchema = contactSchema.extend({
  turnstileToken: z.string().optional(),
  job: jobSchema,
});

export type QuoteJob = z.infer<typeof jobSchema>;
export type QuoteRequest = z.infer<typeof quoteRequestSchema>;
