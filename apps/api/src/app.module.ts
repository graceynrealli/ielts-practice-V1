import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthController } from "./auth/auth.controller";
import { AuthService } from "./auth/auth.service";
import { GOOGLE_VERIFIER, GoogleIdTokenVerifier } from "./auth/google-verifier";
import { JwtAuthGuard } from "./auth/jwt-auth.guard";
import { APP_CONFIG, loadConfig, type AppConfig } from "./config";
import { HealthController } from "./health.controller";
import { LessonsController } from "./lessons/lessons.controller";
import { LessonsService } from "./lessons/lessons.service";
import { MeController } from "./me/me.controller";
import { PrismaStore } from "./store/prisma-store";
import { STORE } from "./store/store";

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: loadConfig().jwtSecret,
        signOptions: { algorithm: "HS256" },
        verifyOptions: { algorithms: ["HS256"] },
      }),
    }),
  ],
  controllers: [HealthController, AuthController, LessonsController, MeController],
  providers: [
    AuthService,
    LessonsService,
    JwtAuthGuard,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_CONFIG, useFactory: loadConfig },
    { provide: STORE, useClass: PrismaStore },
    {
      provide: GOOGLE_VERIFIER,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => new GoogleIdTokenVerifier(config.googleClientIds),
    },
  ],
})
export class AppModule {}
