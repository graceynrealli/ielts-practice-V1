import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { overviewQuerySchema, type Overview } from "@ielts/shared";
import { parseBody } from "../auth/parse";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionGuard, RequirePermission } from "../cms/permission.guard";
import { StatsService } from "./stats.service";

/** FEAT-039: read-only numbers for the admin overview page. */
@Controller("admin")
@UseGuards(JwtAuthGuard, PermissionGuard)
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  @Get("overview")
  @RequirePermission("stats.read")
  overview(@Query() query: unknown): Promise<Overview> {
    return this.stats.overview(parseBody(overviewQuerySchema, query));
  }
}
