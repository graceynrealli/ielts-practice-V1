import { z } from "zod";

export * from "./lesson";
export * from "./difficulty";
export * from "./xp";
export * from "./grading";
export * from "./practice";
export * from "./fix-targets";
export * from "./content-rules";
export * from "./admin";
export * from "./program";
export * from "./lesson-transfer";
export * from "./api";
export * from "./merge";
export * from "./progress";
export * from "./practice-flow";
export * from "./me-data";

export const trackSchema = z.enum(["ielts", "cefr", "grammar"]);
export type Track = z.infer<typeof trackSchema>;

export const healthSchema = z.object({ status: z.literal("ok") });
export type Health = z.infer<typeof healthSchema>;
export * from "./client";
export * from "./lesson-segments";
export * from "./design-tokens";
export * from "./sound";
export * from "./vocab";
export * from "./vocab-admin";
export * from "./games";
export * from "./ipa";
export * from "./course";
export * from "./continue";
