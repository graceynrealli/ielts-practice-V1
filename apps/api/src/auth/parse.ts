import { BadRequestException } from "@nestjs/common";
import type { z } from "zod";

export const parseBody = <T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> => {
  const result = schema.safeParse(body);
  if (!result.success) throw new BadRequestException(result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
  return result.data;
};
