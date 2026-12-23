import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import type { RoundCheckResult, RoundCreated, RoundResult, TopicsResult } from "@ielts/shared";
import { JwtAuthGuard, type AuthedRequest } from "../auth/jwt-auth.guard";
import { GamesService } from "./games.service";

const requireUserId = (request: AuthedRequest): string => {
  if (!request.userId) throw new Error("JwtAuthGuard must run before this handler");
  return request.userId;
};

@Controller("games")
@UseGuards(JwtAuthGuard)
export class GamesController {
  constructor(private readonly games: GamesService) {}

  /** Vocabulary topics the learner can pick for Tìm từ. */
  @Get("topics")
  topics(): Promise<TopicsResult> {
    return this.games.topics();
  }

  /** Deals a new ván: the server picks the words (different from the learner's recent ones). */
  @Post("rounds")
  start(@Req() request: AuthedRequest, @Body() body: unknown): Promise<RoundCreated> {
    return this.games.start(requireUserId(request), body);
  }

  /** Ghép chữ only: tells whether the letters placed for one word are right. */
  @Post("rounds/:id/check")
  check(@Req() request: AuthedRequest, @Param("id") id: string, @Body() body: unknown): Promise<RoundCheckResult> {
    return this.games.check(requireUserId(request), id, body);
  }

  /** Ends a ván. The server re-checks the answers and decides the XP; sending it twice changes nothing. */
  @Post("rounds/:id/complete")
  complete(@Req() request: AuthedRequest, @Param("id") id: string, @Body() body: unknown): Promise<RoundResult> {
    return this.games.complete(requireUserId(request), id, body);
  }
}
