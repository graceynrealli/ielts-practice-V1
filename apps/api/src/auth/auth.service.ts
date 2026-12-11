import { createHash, randomBytes } from "node:crypto";
import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { AuthTokens } from "@ielts/shared";
import { APP_CONFIG, type AppConfig } from "../config";
import { STORE, type Store } from "../store/store";
import { GOOGLE_VERIFIER, type GoogleVerifier } from "./google-verifier";

const hashToken = (token: string): string => createHash("sha256").update(token).digest("hex");

@Injectable()
export class AuthService {
  constructor(
    @Inject(STORE) private readonly store: Store,
    @Inject(GOOGLE_VERIFIER) private readonly google: GoogleVerifier,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly jwt: JwtService,
  ) {}

  async loginWithGoogle(idToken: string): Promise<AuthTokens> {
    const profile = await this.google.verify(idToken);
    if (!profile) throw new UnauthorizedException("Invalid Google token");
    const user = await this.store.upsertUserByGoogle(profile.sub, profile.email, profile.name);
    return this.issueTokens(user.id);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const userId = await this.store.consumeRefreshToken(hashToken(refreshToken), new Date());
    if (!userId) throw new UnauthorizedException("Invalid refresh token");
    return this.issueTokens(userId);
  }

  private async issueTokens(userId: string): Promise<AuthTokens> {
    const accessToken = await this.jwt.signAsync({ sub: userId }, { expiresIn: this.config.accessTtlSeconds });
    const refreshToken = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + this.config.refreshTtlSeconds * 1000);
    await this.store.saveRefreshToken(userId, hashToken(refreshToken), expiresAt);
    return { accessToken, refreshToken, expiresIn: this.config.accessTtlSeconds };
  }
}
