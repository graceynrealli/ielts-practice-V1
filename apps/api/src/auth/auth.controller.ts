import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import { googleLoginSchema, refreshSchema, type AuthTokens } from "@ielts/shared";
import { AuthService } from "./auth.service";
import { parseBody } from "./parse";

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
