import { Body, Controller, Get, NotFoundException, Param, PayloadTooLargeException, Post, Put, Req, UnauthorizedException, UseGuards } from "@nestjs/common";
import { Inject } from "@nestjs/common";
import {
  attemptCreateSchema,
  progressUpdateSchema,
  type Me,
  type ProgressEntry,
} from "@ielts/shared";
import { parseBody } from "../auth/parse";
import { JwtAuthGuard, type AuthedRequest } from "../auth/jwt-auth.guard";
import { LessonsService } from "../lessons/lessons.service";
import { STORE, type Store } from "../store/store";

/** Max size of `answers` after JSON encoding (api-contract: 64 KB). */
const MAX_ANSWERS_BYTES = 64 * 1024;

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
  ): Promise<ProgressEntry> {
    this.assertLesson(lessonId);
    const { status, score } = parseBody(progressUpdateSchema, body);
    const row = await this.store.upsertProgress(requireUserId(request), lessonId, status, score ?? null);
    return { ...row, updatedAt: row.updatedAt.toISOString() };
  }

  @Post("attempts")
  async createAttempt(@Req() request: AuthedRequest, @Body() body: unknown): Promise<{ id: string }> {
    const { lessonId, answers, score, clientAttemptId } = parseBody(attemptCreateSchema, body);
    this.assertLesson(lessonId);
    // 413 (as in the contract) rather than 400: the shape is valid, the payload is too big.
    if (Buffer.byteLength(JSON.stringify(answers), "utf8") > MAX_ANSWERS_BYTES) {
      throw new PayloadTooLargeException("answers exceeds 64 KB");
    }
    return this.store.createAttempt(requireUserId(request), lessonId, answers, score, clientAttemptId);
  }

  private assertLesson(lessonId: string): void {
    if (!this.lessons.exists(lessonId)) throw new NotFoundException("Lesson not found");
  }
}
