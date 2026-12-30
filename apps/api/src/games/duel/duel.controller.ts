import { Body, CanActivate, Controller, Get, HttpCode, Inject, Injectable, NotFoundException, Post, Req, UseGuards } from "@nestjs/common";
import type { DuelConfig, DuelRoomRef, DuelTicket } from "@ielts/shared";
import { JwtAuthGuard, type AuthedRequest } from "../../auth/jwt-auth.guard";
import { APP_CONFIG, type AppConfig } from "../../config";
import { isGameEnabled } from "./game-switch";
import { RoomsService } from "./rooms.service";
import { TicketService } from "./ticket.service";

const requireUserId = (request: AuthedRequest): string => {
  if (!request.userId) throw new Error("JwtAuthGuard must run before this handler");
  return request.userId;
};

/** While DUEL_ENABLED is off the duel does not exist. */
@Injectable()
export class DuelEnabledGuard implements CanActivate {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  canActivate(): boolean {
    if (!this.config.duelEnabled) throw new NotFoundException();
    return true;
  }
}

@Controller("games/duel")
@UseGuards(JwtAuthGuard)
export class DuelController {
  constructor(
    private readonly rooms: RoomsService,
    private readonly tickets: TicketService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get("config")
  settings(): DuelConfig {
    const on = (game: keyof DuelConfig["games"]) => isGameEnabled(this.config, game);
    return { enabled: this.config.duelEnabled, games: { ghepchu: on("ghepchu"), memory: on("memory"), wordsearch: on("wordsearch") } };
  }

  @Post("ticket")
  @UseGuards(DuelEnabledGuard)
  ticket(@Req() request: AuthedRequest): DuelTicket {
    return this.tickets.issue(requireUserId(request));
  }

  @Post("rooms")
  @UseGuards(DuelEnabledGuard)
  create(@Req() request: AuthedRequest, @Body() body: unknown): Promise<DuelRoomRef> {
    return this.rooms.create(requireUserId(request), body);
  }

  @Post("rooms/join")
  @HttpCode(200)
  @UseGuards(DuelEnabledGuard)
  join(@Req() request: AuthedRequest, @Body() body: unknown): Promise<DuelRoomRef> {
    return this.rooms.join(requireUserId(request), body);
  }

  @Post("reports")
  @HttpCode(204)
  @UseGuards(DuelEnabledGuard)
  report(@Req() request: AuthedRequest, @Body() body: unknown): Promise<void> {
    return this.rooms.report(requireUserId(request), body);
  }
}
