import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { loadConfig } from "./config";

const bootstrap = async (): Promise<void> => {
  const config = loadConfig();
  // A lesson saved from the admin editor is larger than the 100 KB default of the JSON parser.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  app.useBodyParser("json", { limit: "512kb" });
  app.enableCors({ origin: config.webOrigin });
  await app.listen(Number(process.env["PORT"] ?? 3001));
};

void bootstrap();
