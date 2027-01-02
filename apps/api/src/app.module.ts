import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthController } from "./auth/auth.controller";
import { AuthService } from "./auth/auth.service";
import { GOOGLE_VERIFIER, GoogleIdTokenVerifier } from "./auth/google-verifier";
import { JwtAuthGuard } from "./auth/jwt-auth.guard";
import { APP_CONFIG, loadConfig, type AppConfig } from "./config";
import { AdminController } from "./cms/admin.controller";
import { CMS_STORE } from "./cms/cms-store";
import { CmsService } from "./cms/cms.service";
import { PermissionGuard } from "./cms/permission.guard";
import { PrismaCmsStore } from "./cms/prisma-cms-store";
import { BanChuController } from "./games/ban-chu/ban-chu.controller";
import { BanChuService } from "./games/ban-chu/ban-chu.service";
import { DuelController, DuelEnabledGuard } from "./games/duel/duel.controller";
import { DUEL_CLOCK, systemClock } from "./games/duel/duel-clock";
import { DuelGateway } from "./games/duel/duel.gateway";
import { DealService } from "./games/duel/deal.service";
import { MatchRecordService } from "./games/duel/match-record.service";
import { MatchService } from "./games/duel/match.service";
import { DUEL_STORE } from "./games/duel/duel-store";
import { PrismaDuelStore } from "./games/duel/prisma-duel-store";
import { RoomsService } from "./games/duel/rooms.service";
import { TicketService } from "./games/duel/ticket.service";
import { GamesController } from "./games/games.controller";
import { GAMES_STORE } from "./games/games-store";
import { GamesService } from "./games/games.service";
import { GhepChuService } from "./games/ghepchu/service";
import { PrismaGamesStore } from "./games/prisma-games-store";
import { AdminCourseController, CourseController, MeCourseController } from "./course/course.controller";
import { CourseService } from "./course/course.service";
import { COURSE_STORE } from "./course/course-store";
import { PrismaCourseStore } from "./course/prisma-course-store";
import { HealthController } from "./health.controller";
import { LessonsController } from "./lessons/lessons.controller";
import { LessonsService } from "./lessons/lessons.service";
import { MeController } from "./me/me.controller";
import { GameConfigService } from "./games/game-config.service";
import { XpConfigService } from "./xp/xp-config.service";
import { GameXpConfigService } from "./xp/game-xp-config.service";
import { XpController } from "./xp/xp.controller";
import { PrismaStore } from "./store/prisma-store";
import { PrismaVocabStore } from "./vocab/prisma-vocab-store";
import { TopicsController, VocabController } from "./vocab/vocab.controller";
import { VocabService } from "./vocab/vocab.service";
import { VOCAB_STORE } from "./vocab/vocab-store";
import { STORE } from "./store/store";
import { PrismaProgramStore } from "./programs/prisma-program-store";
import { PROGRAM_STORE } from "./programs/program-store";
import { ProgramsController } from "./programs/programs.controller";
import { ProgramsService } from "./programs/programs.service";
import { PrismaStatsStore } from "./stats/prisma-stats-store";
import { STATS_STORE } from "./stats/stats-store";
import { StatsController } from "./stats/stats.controller";
import { StatsService } from "./stats/stats.service";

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
  controllers: [HealthController, AuthController, LessonsController, MeController, AdminController, XpController, GamesController, BanChuController, DuelController, VocabController, CourseController, MeCourseController, AdminCourseController, ProgramsController, TopicsController, StatsController],
  providers: [
    AuthService,
    LessonsService,
    CmsService,
    XpConfigService,
    GameXpConfigService,
    GameConfigService,
    GamesService,
    BanChuService,
    GhepChuService,
    VocabService,
    CourseService,
    ProgramsService,
    StatsService,
    RoomsService,
    MatchService,
    MatchRecordService,
    DealService,
    DuelGateway,
    { provide: DUEL_CLOCK, useValue: systemClock },
    TicketService,
    DuelEnabledGuard,
    JwtAuthGuard,
    PermissionGuard,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_CONFIG, useFactory: loadConfig },
    { provide: STORE, useClass: PrismaStore },
    { provide: CMS_STORE, useClass: PrismaCmsStore },
    { provide: GAMES_STORE, useClass: PrismaGamesStore },
    { provide: DUEL_STORE, useClass: PrismaDuelStore },
    { provide: VOCAB_STORE, useClass: PrismaVocabStore },
    { provide: COURSE_STORE, useClass: PrismaCourseStore },
    { provide: PROGRAM_STORE, useClass: PrismaProgramStore },
    { provide: STATS_STORE, useClass: PrismaStatsStore },
    {
      provide: GOOGLE_VERIFIER,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => new GoogleIdTokenVerifier(config.googleClientIds),
    },
  ],
})
export class AppModule {}
