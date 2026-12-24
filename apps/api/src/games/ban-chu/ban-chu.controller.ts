import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import type { BanChuConfig, BanChuResult, BanChuRound } from "@ielts/shared";
import { JwtAuthGuard, type AuthedRequest } from "../../auth/jwt-auth.guard";
import { BanChuService } from "./ban-chu.service";
import { isBanChuEnabled } from "./flag";

const requireUserId = (request: AuthedRequest): string => {
  if (!request.userId) throw new Error("JwtAuthGuard must run before this handler");
  return request.userId;
};

@Controller("games/ban-chu")
export class BanChuController {
  constructor(private readonly banChu: BanChuService) {}

  /** Public, so a signed-out app can still show the entry. */
  @Get("config")
  config(): BanChuConfig {
    return { enabled: isBanChuEnabled() };
  }

  @Post("rounds")
  @UseGuards(JwtAuthGuard)
  start(@Req() request: AuthedRequest): Promise<BanChuRound> {
    return this.banChu.start(requireUserId(request));
  }

  @Post("rounds/:id/complete")
  @UseGuards(JwtAuthGuard)
  complete(@Req() request: AuthedRequest, @Param("id") id: string, @Body() body: unknown): Promise<BanChuResult> {
    return this.banChu.complete(requireUserId(request), id, body);
  }
}
