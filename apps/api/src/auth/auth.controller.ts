import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { googleLoginSchema, refreshSchema, type AuthTokens } from "@ielts/shared";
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

  @Post("refresh")
  @HttpCode(200)
  refresh(@Body() body: unknown): Promise<AuthTokens> {
    return this.auth.refresh(parseBody(refreshSchema, body).refreshToken);
  }
}
