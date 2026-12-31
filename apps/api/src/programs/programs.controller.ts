import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard, type AuthedRequest } from "../auth/jwt-auth.guard";
import { AnySignedInUser, PermissionGuard, RequirePermission } from "../cms/permission.guard";
import { ProgramsService } from "./programs.service";

const actor = (req: AuthedRequest): string => req.userId ?? "";

/**
 * FEAT-038. Routes marked "any signed-in user" check permissions in the service, where the answer depends on
 * the content: either kind of reader may list, and moving content needs rights that follow its type and state.
 */
@Controller("admin")
@UseGuards(JwtAuthGuard, PermissionGuard)
export class ProgramsController {
  constructor(private readonly programs: ProgramsService) {}

  @Get("programs")
  @AnySignedInUser()
  list(@Req() req: AuthedRequest) {
    return this.programs.list(actor(req));
  }

  @Post("programs")
  @RequirePermission("program.manage")
  create(@Req() req: AuthedRequest, @Body() body: unknown) {
    return this.programs.create(actor(req), body);
  }

  @Get("programs/:programId")
  @AnySignedInUser()
  detail(@Req() req: AuthedRequest, @Param("programId") programId: string) {
    return this.programs.detail(actor(req), programId);
  }

  @Put("programs/:programId")
  @RequirePermission("program.manage")
  update(@Req() req: AuthedRequest, @Param("programId") programId: string, @Body() body: unknown) {
    return this.programs.update(actor(req), programId, body);
  }

  @Delete("programs/:programId")
  @HttpCode(204)
  @RequirePermission("program.manage")
  remove(@Req() req: AuthedRequest, @Param("programId") programId: string) {
    return this.programs.remove(actor(req), programId);
  }

  @Put("programs/:programId/groups")
  @RequirePermission("program.manage")
  groups(@Req() req: AuthedRequest, @Param("programId") programId: string, @Body() body: unknown) {
    return this.programs.saveGroups(actor(req), programId, body);
  }

  @Get("programs/:programId/units")
  @AnySignedInUser()
  units(@Req() req: AuthedRequest, @Param("programId") programId: string) {
    return this.programs.units(actor(req), programId);
  }

  @Put("programs/:programId/groups/:groupId/order")
  @HttpCode(204)
  @AnySignedInUser()
  order(@Req() req: AuthedRequest, @Param("programId") programId: string, @Param("groupId") groupId: string, @Body() body: unknown) {
    return this.programs.order(actor(req), programId, groupId, body);
  }

  @Get("units/:type/:unitId/placements")
  @AnySignedInUser()
  placements(@Req() req: AuthedRequest, @Param("type") type: string, @Param("unitId") unitId: string) {
    return this.programs.placements(actor(req), type, unitId);
  }

  @Put("units/:type/:unitId/placements")
  @AnySignedInUser()
  place(@Req() req: AuthedRequest, @Param("type") type: string, @Param("unitId") unitId: string, @Body() body: unknown) {
    return this.programs.place(actor(req), type, unitId, body);
  }

  @Get("level-scales")
  @AnySignedInUser()
  scales(@Req() req: AuthedRequest) {
    return this.programs.scales(actor(req));
  }

  @Post("level-scales")
  @RequirePermission("program.manage")
  createScale(@Req() req: AuthedRequest, @Body() body: unknown) {
    return this.programs.createScale(actor(req), body);
  }

  @Put("level-scales/:scaleId")
  @RequirePermission("program.manage")
  updateScale(@Req() req: AuthedRequest, @Param("scaleId") scaleId: string, @Body() body: unknown) {
    return this.programs.updateScale(actor(req), scaleId, body);
  }
}
