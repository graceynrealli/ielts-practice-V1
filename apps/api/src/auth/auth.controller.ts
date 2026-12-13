import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { googleLoginSchema, passwordLoginSchema, logoutSchema, refreshSchema, type AuthTokens } from "@ielts/shared";
import { AuthService } from "./auth.service";
import { parseBody } from "./parse";

// Stricter than the global limit: these endpoints accept guessable credentials.
@Throttle({ default: { ttl: 60_000, limit: 10 } })
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("google")
  @HttpCode(200)
  google(@Body() body: unknown): Promise<AuthTokens> {
    return this.auth.loginWithGoogle(parseBody(googleLoginSchema, body).idToken);
  }

  /** Admin accounts only (no signup exists). Per-IP class limit above, plus a per-account lock after repeated failures. */
  @Post("password")
  @HttpCode(200)
  password(@Body() body: unknown): Promise<AuthTokens> {
    const { username, password } = parseBody(passwordLoginSchema, body);
    return this.auth.loginWithPassword(username, password);
  }

  /** 404 unless AUTH_MOCK=true; the config refuses that flag in production. */
  @Post("mock")
  @HttpCode(200)
  mock(): Promise<AuthTokens> {
    return this.auth.loginAsMockUser();
  }

  @Post("refresh")
  @HttpCode(200)
  refresh(@Body() body: unknown): Promise<AuthTokens> {
    return this.auth.refresh(parseBody(refreshSchema, body).refreshToken);
  }

  /** No access token needed (it may have expired); always 204 so unknown tokens are not revealed. */
  @Post("logout")
  @HttpCode(204)
  async logout(@Body() body: unknown): Promise<void> {
    await this.auth.logout(parseBody(logoutSchema, body).refreshToken);
  }
}
