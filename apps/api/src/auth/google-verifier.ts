import { OAuth2Client } from "google-auth-library";

export type GoogleProfile = { sub: string; email: string; name: string };

export type GoogleVerifier = {
  /** Returns the verified profile, or null if the token is invalid for our client id. */
  verify(idToken: string): Promise<GoogleProfile | null>;
};

export const GOOGLE_VERIFIER = Symbol("GOOGLE_VERIFIER");

export class GoogleIdTokenVerifier implements GoogleVerifier {
  private readonly client = new OAuth2Client();

  constructor(private readonly audience: string[]) {}

  async verify(idToken: string): Promise<GoogleProfile | null> {
    try {
      const ticket = await this.client.verifyIdToken({ idToken, audience: this.audience });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email || payload.email_verified !== true) return null;
      return { sub: payload.sub, email: payload.email, name: payload.name ?? payload.email };
    } catch {
      return null;
    }
  }
}
