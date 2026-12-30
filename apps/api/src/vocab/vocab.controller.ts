import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionGuard, RequirePermission } from "../cms/permission.guard";
import { VocabService } from "./vocab.service";

@Controller("admin/vocab")
@UseGuards(JwtAuthGuard, PermissionGuard)
export class VocabController {
  constructor(private readonly vocab: VocabService) {}

  @Get()
  @RequirePermission("vocab.read")
  list(@Query() query: unknown) {
    return this.vocab.list(query);
  }

  @Get(":id")
  @RequirePermission("vocab.read")
  get(@Param("id") id: string) {
    return this.vocab.get(id);
  }
}
