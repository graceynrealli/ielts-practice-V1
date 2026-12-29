import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable, SetMetadata } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { hasPermission, type Permission } from "@ielts/shared";
import type { AuthedRequest } from "../auth/jwt-auth.guard";
import { CMS_STORE, type CmsStore } from "./cms-store";

const PERMISSION_KEY = "required-permission";

/** The handler needs all of these permissions. A handler with no decorator is refused, so a forgotten one fails closed. */
export const RequirePermission = (...permissions: [Permission, ...Permission[]]) => SetMetadata(PERMISSION_KEY, permissions);
/** The handler only needs a signed-in user. */
export const AnySignedInUser = () => SetMetadata(PERMISSION_KEY, "any");

/** Runs after JwtAuthGuard: loads the user's permissions from their roles on every request. */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(CMS_STORE) private readonly cms: CmsStore,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const needed = this.reflector.get<Permission[] | "any" | undefined>(PERMISSION_KEY, context.getHandler());
    if (needed === undefined) throw new ForbiddenException();
    if (needed === "any") return true;
    const { userId } = context.switchToHttp().getRequest<AuthedRequest>();
    if (!userId) throw new ForbiddenException();
    const granted = await this.cms.permissionsOf(userId);
    if (!needed.every((permission) => hasPermission(granted, permission))) throw new ForbiddenException();
    return true;
  }
}
