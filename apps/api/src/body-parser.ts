import type { IncomingMessage } from "node:http";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { ADMIN_BODY_MAX_BYTES } from "@ielts/shared";

const isAdminJson = (req: IncomingMessage): boolean =>
  !!req.url?.startsWith("/admin/") && !!req.headers["content-type"]?.startsWith("application/json");

/**
 * A lesson is larger than the 100 KB default of the JSON parser. Only admin routes take whole lessons,
 * so the public ones keep a smaller limit. Needs an app created with `bodyParser: false`.
 */
export const configureBodyParser = (app: NestExpressApplication): void => {
  app.useBodyParser("json", { limit: ADMIN_BODY_MAX_BYTES, type: isAdminJson });
  // Skips a body the parser above has already read.
  app.useBodyParser("json", { limit: "512kb" });
};
