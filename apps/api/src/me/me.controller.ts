import { BadRequestException, Body, Controller, Get, NotFoundException, Param, PayloadTooLargeException, Post, Put, Query, Req, UnauthorizedException, UseGuards } from "@nestjs/common";
import { Inject } from "@nestjs/common";
import { z } from "zod";
import {
  attemptCreateSchema,
  computeStreak,
  progressUpdateSchema,
  type AttemptCreated,
  type AttemptSummary,
  type Difficulty,
  type Lesson,
  type Me,
  type ProgressEntry,
  type ProgressPutResult,
  type Stats,
} from "@ielts/shared";
import { parseBody } from "../auth/parse";
import { JwtAuthGuard, type AuthedRequest } from "../auth/jwt-auth.guard";
import { LessonsService } from "../lessons/lessons.service";
import { STORE, type Store } from "../store/store";
import { verifiedPass } from "./verify-pass";

/** Max size of `answers` after JSON encoding (api-contract: 64 KB). */
const MAX_ANSWERS_BYTES = 64 * 1024;

const attemptsQuerySchema = z.object({
  lessonId: z.string().min(1).max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
const statsQuerySchema = z.object({
  tzOffsetMinutes: z.coerce.number().int().min(-720).max(840).default(420),
});

const parseQuery = <T extends z.ZodTypeAny>(schema: T, query: unknown): z.infer<T> => {
  const result = schema.safeParse(query);
  if (!result.success) throw new BadRequestException("Invalid query");
  return result.data;
};

/**
 * The server decides "passed", not the client. When the difficulty has graded items, the answers must
 * really be right (a client saying `passed: false` still wins, it can only lose XP). Only a difficulty
 * with nothing to grade (open items only) takes the client's word, or `score == 100` when it sent none.
 */
const resolvePassed = (lesson: Lesson, difficulty: Difficulty, answers: Record<string, unknown>, score: number, clientPassed: boolean | undefined): boolean => {
  const verified = verifiedPass(lesson, difficulty, answers);
  if (verified === null) return clientPassed ?? score === 100;
  return verified && clientPassed !== false;
};

const requireUserId = (request: AuthedRequest): string => {
  if (!request.userId) throw new Error("JwtAuthGuard must run before this handler");
  return request.userId;
};

@Controller("me")
@UseGuards(JwtAuthGuard)
export class MeController {
  constructor(
    @Inject(STORE) private readonly store: Store,
    private readonly lessons: LessonsService,
  ) {}

  @Get()
  async me(@Req() request: AuthedRequest): Promise<Me> {
    const user = await this.store.findUser(requireUserId(request));
    if (!user) throw new UnauthorizedException();
    return { id: user.id, email: user.email, name: user.name };
  }

  @Get("progress")
  async progress(@Req() request: AuthedRequest): Promise<ProgressEntry[]> {
    const rows = await this.store.listProgress(requireUserId(request));
    return rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }));
  }

  @Put("progress/:lessonId")
  async updateProgress(
    @Req() request: AuthedRequest,
    @Param("lessonId") lessonId: string,
    @Body() body: unknown,
  ): Promise<ProgressPutResult> {
    this.assertLesson(lessonId);
    const { status, score, difficulty, levels } = parseBody(progressUpdateSchema, body);
    const row = await this.store.upsertProgress(requireUserId(request), lessonId, status, score ?? null, {
      availableDifficulties: this.lessons.difficultiesOf(lessonId),
      ...(difficulty === undefined ? {} : { difficulty }),
      ...(levels === undefined ? {} : { levels: levels.map(({ difficulty: d, status: st, score: sc }) => ({ difficulty: d, status: st, ...(sc === undefined ? {} : { score: sc }) })) }),
    });
    return { ...row, updatedAt: row.updatedAt.toISOString() };
  }

  @Post("attempts")
  async createAttempt(@Req() request: AuthedRequest, @Body() body: unknown): Promise<AttemptCreated> {
    const { lessonId, answers, score, clientAttemptId, difficulty, mode, passed } = parseBody(attemptCreateSchema, body);
    const lesson = this.lessons.findById(lessonId);
    if (!lesson) throw new NotFoundException("Lesson not found");
    // 413 (as in the contract) rather than 400: the shape is valid, the payload is too big.
    if (Buffer.byteLength(JSON.stringify(answers), "utf8") > MAX_ANSWERS_BYTES) {
      throw new PayloadTooLargeException("answers exceeds 64 KB");
    }
    // A level that vanished from the published lesson still gets a 201 (XP 0), so a queued result is not dropped by the client.
    const levelExists = difficulty !== undefined && this.lessons.hasDifficulty(lessonId, difficulty);
    return this.store.recordAttempt({
      userId: requireUserId(request),
      lessonId,
      answers,
      score,
      levelExists,
      passed: difficulty !== undefined && levelExists ? resolvePassed(lesson, difficulty, answers, score, passed) : false,
      ...(clientAttemptId === undefined ? {} : { clientAttemptId }),
      ...(difficulty === undefined ? {} : { difficulty }),
      ...(mode === undefined ? {} : { mode }),
    });
  }

  @Get("attempts")
  async attempts(@Req() request: AuthedRequest, @Query() query: unknown): Promise<AttemptSummary[]> {
    const { lessonId, limit } = parseQuery(attemptsQuerySchema, query);
    const rows = await this.store.listAttempts(requireUserId(request), { limit, ...(lessonId === undefined ? {} : { lessonId }) });
    return rows.map((r) => ({ id: r.id, lessonId: r.lessonId, score: r.score, createdAt: r.createdAt.toISOString(), difficulty: r.difficulty, xpAwarded: r.xpAwarded }));
  }

  @Get("stats")
  async stats(@Req() request: AuthedRequest, @Query() query: unknown): Promise<Stats> {
    const { tzOffsetMinutes } = parseQuery(statsQuerySchema, query);
    const userId = requireUserId(request);
    const [dates, counts, xp] = await Promise.all([
      this.store.listAttemptDates(userId),
      this.store.countUserActivity(userId),
      this.store.xpTotals(userId),
    ]);
    return { ...computeStreak(dates, new Date(), tzOffsetMinutes), ...counts, ...xp };
  }

  private assertLesson(lessonId: string): void {
    if (!this.lessons.exists(lessonId)) throw new NotFoundException("Lesson not found");
  }
}
