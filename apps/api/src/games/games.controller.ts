import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import type { FirstWin, GhepChuGiftResult, GhepChuHintResult, GhepChuProgress, RoundCheckResult, RoundCreated, RoundResult, TopicsResult } from "@ielts/shared";
import { JwtAuthGuard, type AuthedRequest } from "../auth/jwt-auth.guard";
import { GamesService } from "./games.service";
import { GhepChuService } from "./ghepchu/service";

const requireUserId = (request: AuthedRequest): string => {
  if (!request.userId) throw new Error("JwtAuthGuard must run before this handler");
  return request.userId;
};

@Controller("games")
@UseGuards(JwtAuthGuard)
export class GamesController {
  constructor(
    private readonly games: GamesService,
    private readonly ghepChu: GhepChuService,
  ) {}

  /** Vocabulary topics the learner can pick for Tìm từ. */
  @Get("topics")
  topics(): Promise<TopicsResult> {
    return this.games.topics();
  }

  @Get("first-win")
  firstWin(@Req() request: AuthedRequest): Promise<FirstWin> {
    return this.games.firstWin(requireUserId(request));
  }

  /** Deals a new ván: the server picks the words (different from the learner's recent ones). */
  @Post("rounds")
  start(@Req() request: AuthedRequest, @Body() body: unknown): Promise<RoundCreated> {
    return this.games.start(requireUserId(request), body);
  }

  /** Ghép chữ only: tells whether the letters placed for one word are right. */
  @Post("rounds/:id/check")
  check(@Req() request: AuthedRequest, @Param("id") id: string, @Body() body: unknown): Promise<RoundCheckResult> {
    return this.ghepChu.check(requireUserId(request), id, body);
  }

  @Post("rounds/:id/hint")
  hint(@Req() request: AuthedRequest, @Param("id") id: string, @Body() body: unknown): Promise<GhepChuHintResult> {
    return this.ghepChu.hint(requireUserId(request), id, body);
  }

  @Post("rounds/:id/reveal")
  reveal(@Req() request: AuthedRequest, @Param("id") id: string, @Body() body: unknown): Promise<{ revealed: true }> {
    return this.ghepChu.reveal(requireUserId(request), id, body);
  }

  @Get("ghepchu/progress")
  ghepChuProgress(@Req() request: AuthedRequest, @Query() query: unknown): Promise<GhepChuProgress> {
    return this.ghepChu.progress(requireUserId(request), query);
  }

  @Post("ghepchu/gift")
  ghepChuGift(@Req() request: AuthedRequest, @Body() body: unknown): Promise<GhepChuGiftResult> {
    return this.ghepChu.gift(requireUserId(request), body);
  }

  /** Ends a ván. The server re-checks the answers and decides the XP; sending it twice changes nothing. */
  @Post("rounds/:id/complete")
  complete(@Req() request: AuthedRequest, @Param("id") id: string, @Body() body: unknown): Promise<RoundResult> {
    return this.games.complete(requireUserId(request), id, body);
  }
}
