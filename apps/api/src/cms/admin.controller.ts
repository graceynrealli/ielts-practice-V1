import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import { z } from "zod";
import { adminAuditQuerySchema, adminUsersQuerySchema, exportQuerySchema, importPreviewRequestSchema, importRequestSchema, roleInputSchema, saveContentSchema, versionActionSchema, type Permission , placementInputSchema } from "@ielts/shared";
import { parseBody } from "../auth/parse";
import { JwtAuthGuard, type AuthedRequest } from "../auth/jwt-auth.guard";
import { GameConfigService } from "../games/game-config.service";
import { XpConfigService } from "../xp/xp-config.service";
import { GameXpConfigService } from "../xp/game-xp-config.service";
import { CmsService } from "./cms.service";
import { AnySignedInUser, PermissionGuard, RequirePermission } from "./permission.guard";

const actor = (request: AuthedRequest): string => {
  if (!request.userId) throw new Error("JwtAuthGuard must run before this handler");
  return request.userId;
};

const userRolesSchema = z.object({ roleIds: z.array(z.string().min(1)) });
const createLessonSchema = z.object({ content: z.unknown(), placement: placementInputSchema.optional() });

@Controller("admin")
@UseGuards(JwtAuthGuard, PermissionGuard)
export class AdminController {
  constructor(
    private readonly cms: CmsService,
    private readonly xp: XpConfigService,
    private readonly gameXp: GameXpConfigService,
    private readonly games: GameConfigService,
  ) {}

  @Get("me")
  @AnySignedInUser()
  async me(@Req() request: AuthedRequest): Promise<{ permissions: Permission[] }> {
    return { permissions: await this.cms.permissionsOf(actor(request)) };
  }

  @Get("lessons")
  @RequirePermission("lesson.read_draft")
  lessons() {
    return this.cms.listLessons();
  }

  @Get("lessons/export")
  @RequirePermission("lesson.read_draft")
  exportLessons(@Req() request: AuthedRequest, @Query() query: unknown) {
    const { ids, source } = parseBody(exportQuerySchema, query);
    return this.cms.exportLessons(ids, source, actor(request));
  }

  @Post("lessons/import/preview")
  @HttpCode(200)
  @RequirePermission("lesson.edit")
  previewImport(@Body() body: unknown) {
    const { content, placement } = parseBody(importPreviewRequestSchema, body);
    return this.cms.previewImport(content, placement);
  }

  @Post("lessons/import")
  @RequirePermission("lesson.edit")
  importLesson(@Req() request: AuthedRequest, @Body() body: unknown) {
    const { content, expectedLatest, placement } = parseBody(importRequestSchema, body);
    return this.cms.importLesson(content, expectedLatest, actor(request), placement);
  }

  @Post("lessons")
  @RequirePermission("lesson.edit")
  createLesson(@Req() request: AuthedRequest, @Body() body: unknown) {
    const { content, placement } = parseBody(createLessonSchema, body);
    return this.cms.createLesson(content, actor(request), placement);
  }

  @Get("lessons/:id/versions")
  @RequirePermission("lesson.read_draft")
  versions(@Param("id") id: string) {
    return this.cms.listVersions(id);
  }

  @Post("lessons/:id/versions")
  @RequirePermission("lesson.edit")
  createDraft(@Req() request: AuthedRequest, @Param("id") id: string) {
    return this.cms.createDraft(id, actor(request));
  }

  @Get("lessons/:id/versions/:number")
  @RequirePermission("lesson.read_draft")
  version(@Param("id") id: string, @Param("number", ParseIntPipe) number: number) {
    return this.cms.getVersion(id, number);
  }

  @Put("lessons/:id/versions/:number")
  @RequirePermission("lesson.edit")
  save(@Req() request: AuthedRequest, @Param("id") id: string, @Param("number", ParseIntPipe) number: number, @Body() body: unknown) {
    const { content, rowVersion } = parseBody(saveContentSchema, body);
    return this.cms.saveDraft(id, number, content, rowVersion, actor(request));
  }

  @Post("lessons/:id/versions/:number/submit")
  @HttpCode(200)
  @RequirePermission("lesson.submit")
  submit(@Req() request: AuthedRequest, @Param("id") id: string, @Param("number", ParseIntPipe) number: number, @Body() body: unknown) {
    const { rowVersion } = parseBody(versionActionSchema, body);
    return this.cms.submit(id, number, rowVersion, actor(request));
  }

  @Post("lessons/:id/versions/:number/publish")
  @HttpCode(200)
  @RequirePermission("lesson.publish")
  publish(@Req() request: AuthedRequest, @Param("id") id: string, @Param("number", ParseIntPipe) number: number, @Body() body: unknown) {
    const { rowVersion } = parseBody(versionActionSchema, body);
    return this.cms.publish(id, number, rowVersion, actor(request));
  }

  @Post("lessons/:id/archive")
  @HttpCode(204)
  @RequirePermission("lesson.archive")
  async archive(@Req() request: AuthedRequest, @Param("id") id: string): Promise<void> {
    await this.cms.archive(id, actor(request));
  }

  @Get("users")
  @RequirePermission("user.manage")
  users(@Query() query: unknown) {
    return this.cms.searchUsers(parseBody(adminUsersQuerySchema, query));
  }

  @Put("users/:userId/roles")
  @RequirePermission("user.manage")
  async setUserRoles(@Req() request: AuthedRequest, @Param("userId") userId: string, @Body() body: unknown) {
    await this.cms.setUserRoles(userId, parseBody(userRolesSchema, body).roleIds, actor(request));
    return { ok: true };
  }

  @Get("roles")
  @RequirePermission("role.manage")
  roles() {
    return this.cms.listRoles();
  }

  @Post("roles")
  @RequirePermission("role.manage")
  createRole(@Req() request: AuthedRequest, @Body() body: unknown) {
    return this.cms.createRole(parseBody(roleInputSchema, body), actor(request));
  }

  @Put("roles/:roleId")
  @RequirePermission("role.manage")
  updateRole(@Req() request: AuthedRequest, @Param("roleId") roleId: string, @Body() body: unknown) {
    return this.cms.updateRole(roleId, parseBody(roleInputSchema, body), actor(request));
  }

  @Get("xp-config")
  @RequirePermission("xp.manage")
  xpConfig() {
    return this.xp.get();
  }

  @Put("xp-config")
  @RequirePermission("xp.manage")
  saveXpConfig(@Req() request: AuthedRequest, @Body() body: unknown) {
    return this.xp.update(body, actor(request));
  }

  @Get("game-xp-config")
  @RequirePermission("xp.manage")
  gameXpConfig() {
    return this.gameXp.get();
  }

  @Put("game-xp-config")
  @RequirePermission("xp.manage")
  saveGameXpConfig(@Req() request: AuthedRequest, @Body() body: unknown) {
    return this.gameXp.update(body, actor(request));
  }

  @Get("game-config/memory")
  @RequirePermission("game.manage")
  memoryConfig() {
    return this.games.memoryConfig();
  }

  @Put("game-config/memory")
  @RequirePermission("game.manage")
  saveMemoryConfig(@Req() request: AuthedRequest, @Body() body: unknown) {
    return this.games.saveMemoryConfig(body, actor(request));
  }

  @Get("audit")
  @RequirePermission("audit.read")
  async audit(@Query() query: unknown) {
    const found = await this.cms.searchAudit(parseBody(adminAuditQuerySchema, query));
    return { ...found, items: found.items.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })) };
  }
}
