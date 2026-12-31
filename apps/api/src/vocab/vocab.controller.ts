import { Body, Controller, Get, HttpCode, Param, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard, type AuthedRequest } from "../auth/jwt-auth.guard";
import { PermissionGuard, RequirePermission } from "../cms/permission.guard";
import { VocabService, type VocabMove } from "./vocab.service";

const actor = (req: AuthedRequest): string => req.userId ?? "";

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

  @Post()
  @RequirePermission("vocab.read", "vocab.edit")
  create(@Req() req: AuthedRequest, @Body() body: unknown) {
    return this.vocab.create(actor(req), body);
  }

  @Post("import")
  @HttpCode(200)
  @RequirePermission("vocab.read", "vocab.edit")
  import(@Req() req: AuthedRequest, @Body() body: unknown) {
    return this.vocab.import(actor(req), body);
  }

  @Post("bulk")
  @HttpCode(200)
  @RequirePermission("vocab.read", "vocab.publish")
  bulk(@Req() req: AuthedRequest, @Body() body: unknown) {
    return this.vocab.bulk(actor(req), body);
  }

  /** The service adds vocab.edit or vocab.publish, depending on the word's status. */
  @Put(":id")
  @RequirePermission("vocab.read")
  edit(@Req() req: AuthedRequest, @Param("id") id: string, @Body() body: unknown) {
    return this.vocab.edit(actor(req), id, body);
  }

  @Post(":id/submit")
  @HttpCode(200)
  @RequirePermission("vocab.read", "vocab.edit")
  submit(@Req() req: AuthedRequest, @Param("id") id: string, @Body() body: unknown) {
    return this.move(req, id, "submit", body);
  }

  @Post(":id/publish")
  @HttpCode(200)
  @RequirePermission("vocab.read", "vocab.publish")
  publish(@Req() req: AuthedRequest, @Param("id") id: string, @Body() body: unknown) {
    return this.move(req, id, "publish", body);
  }

  @Post(":id/hide")
  @HttpCode(200)
  @RequirePermission("vocab.read", "vocab.publish")
  hide(@Req() req: AuthedRequest, @Param("id") id: string, @Body() body: unknown) {
    return this.move(req, id, "hide", body);
  }

  private move(req: AuthedRequest, id: string, move: VocabMove, body: unknown) {
    return this.vocab.move(actor(req), id, move, body);
  }
}

@Controller("admin/topics")
@UseGuards(JwtAuthGuard, PermissionGuard)
export class TopicsController {
  constructor(private readonly vocab: VocabService) {}

  @Get()
  @RequirePermission("vocab.read")
  list() {
    return this.vocab.topicList();
  }

  @Put()
  @RequirePermission("program.manage")
  save(@Req() req: AuthedRequest, @Body() body: unknown) {
    return this.vocab.saveTopics(actor(req), body);
  }
}
