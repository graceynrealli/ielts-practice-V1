import { createHash, randomBytes } from "node:crypto";
import { Inject, Injectable, Logger, NotFoundException, OnModuleInit, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { AuthTokens } from "@ielts/shared";
import { APP_CONFIG, type AppConfig } from "../config";
import { CmsService } from "../cms/cms.service";
import { STORE, type Store } from "../store/store";
import { GOOGLE_VERIFIER, type GoogleVerifier } from "./google-verifier";
import { hashPassword, verifyPassword } from "./password-hash";

const MOCK_GOOGLE_SUB = "mock-demo-user";
const SAMPLE_LESSON_ID = "a1-05-so-huu";

/** Lock the account for this long after this many wrong passwords in a row. */
export const MAX_PASSWORD_FAILURES = 5;
export const LOCK_MINUTES = 15;

/** Same answer for every failure (unknown name, wrong password, locked): nothing tells an attacker which. */
const REJECTED = "Tên đăng nhập hoặc mật khẩu không đúng";

// Verified against when the name is unknown, so a miss costs the same time as a wrong password.
let dummyHash: Promise<string> | null = null;

const hashToken = (token: string): string => createHash("sha256").update(token).digest("hex");

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(STORE) private readonly store: Store,
    @Inject(GOOGLE_VERIFIER) private readonly google: GoogleVerifier,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly jwt: JwtService,
    private readonly cms: CmsService,
  ) {}

  /** Keeps the admin account from ADMIN_USERNAME / ADMIN_PASSWORD_HASH: env is the source of truth, so changing the hash resets the password. */
  async onModuleInit(): Promise<void> {
    const login = this.config.adminLogin;
    if (!login) return;
    const email = login.username.includes("@") ? login.username : `${login.username}@admin.local`;
    const user = await this.store.upsertUserByGoogle(`local:${login.username}`, email, "Quản trị viên");
    const existing = await this.store.findPasswordCredential(login.username);
    if (existing?.passwordHash !== login.passwordHash) await this.store.savePasswordCredential(user.id, login.username, login.passwordHash);
    await this.cms.grantAdminRole(user.id);
    this.logger.log(`Admin password login ready for "${login.username}"`);
  }

  async loginWithPassword(username: string, password: string): Promise<AuthTokens> {
    const name = username.trim().toLowerCase();
    const credential = await this.store.findPasswordCredential(name);
    const now = new Date();
    if (!credential) {
      dummyHash ??= hashPassword("dummy-password-for-timing");
      await verifyPassword(password, await dummyHash);
      throw new UnauthorizedException(REJECTED);
    }
    const locked = credential.lockedUntil !== null && credential.lockedUntil > now;
    // Still verify while locked so the time does not reveal the lock; a right password does not unlock early.
    const ok = await verifyPassword(password, credential.passwordHash);
    if (locked) throw new UnauthorizedException(REJECTED);
    if (!ok) {
      await this.store.addPasswordFailure(name, (count) =>
        count >= MAX_PASSWORD_FAILURES ? new Date(now.getTime() + LOCK_MINUTES * 60_000) : null,
      );
      throw new UnauthorizedException(REJECTED);
    }
    await this.store.clearPasswordFailures(name);
    return this.issueTokens(credential.userId);
  }

  async loginWithGoogle(idToken: string): Promise<AuthTokens> {
    const profile = await this.google.verify(idToken);
    if (!profile) throw new UnauthorizedException("Invalid Google token");
    const user = await this.store.upsertUserByGoogle(profile.sub, profile.email, profile.name);
    await this.cms.grantAdminIfListed(user.id, user.email);
    return this.issueTokens(user.id);
  }

  /** Dev only (controller refuses unless AUTH_MOCK=true): logs in a demo user with sample progress. */
  async loginAsMockUser(): Promise<AuthTokens> {
    if (!this.config.mockAuth) throw new NotFoundException();
    const user = await this.store.upsertUserByGoogle(MOCK_GOOGLE_SUB, "demo@example.com", "Demo");
    await this.cms.grantAdminIfListed(user.id, user.email);
    if ((await this.store.listProgress(user.id)).length === 0) {
      await this.store.upsertProgress(user.id, SAMPLE_LESSON_ID, "in_progress", null);
    }
    return this.issueTokens(user.id);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const userId = await this.store.consumeRefreshToken(hashToken(refreshToken), new Date());
    if (!userId) throw new UnauthorizedException("Invalid refresh token");
    return this.issueTokens(userId);
  }

  async logout(refreshToken: string): Promise<void> {
    await this.store.revokeRefreshToken(hashToken(refreshToken), new Date());
  }

  private async issueTokens(userId: string): Promise<AuthTokens> {
    const accessToken = await this.jwt.signAsync({ sub: userId }, { expiresIn: this.config.accessTtlSeconds });
    const refreshToken = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + this.config.refreshTtlSeconds * 1000);
    await this.store.saveRefreshToken(userId, hashToken(refreshToken), expiresAt);
    return { accessToken, refreshToken, expiresIn: this.config.accessTtlSeconds };
  }
}
