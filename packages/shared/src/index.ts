import { z } from "zod";

export const trackSchema = z.enum(["ielts", "cefr", "grammar"]);
export type Track = z.infer<typeof trackSchema>;

export const healthSchema = z.object({ status: z.literal("ok") });
export type Health = z.infer<typeof healthSchema>;
