import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { configureBodyParser } from "./body-parser";
import { loadConfig } from "./config";

const bootstrap = async (): Promise<void> => {
  const config = loadConfig();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  configureBodyParser(app);
  app.enableCors({ origin: config.webOrigin });
  await app.listen(Number(process.env["PORT"] ?? 3001));
};

void bootstrap();
