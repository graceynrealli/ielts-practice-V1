import { authTokensSchema, meSchema, type AuthTokens, type Me } from "@ielts/shared";
import * as SecureStore from "expo-secure-store";

/** Tokens and the cached profile live only in the OS keychain/keystore (expo-secure-store). Never in AsyncStorage. */
export const TOKENS_KEY = "ielts-auth-tokens-v1";
export const ME_KEY = "ielts-auth-me-v1";

export interface SecureLike {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
}

export const createTokenStore = (secure: SecureLike) => {
  const listeners = new Set<() => void>();

  const readJson = async (key: string): Promise<unknown> => {
    try {
      const raw = await secure.getItemAsync(key);
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  };

  const clear = async (): Promise<void> => {
    for (const key of [TOKENS_KEY, ME_KEY]) {
      try {
        await secure.deleteItemAsync(key);
      } catch {
        // Keychain refused: nothing more to do.
      }
    }
  };

  return {
    readTokens: async (): Promise<AuthTokens | null> => {
      const parsed = authTokensSchema.safeParse(await readJson(TOKENS_KEY));
      return parsed.success ? parsed.data : null;
    },
    writeTokens: async (tokens: AuthTokens): Promise<void> => {
      await secure.setItemAsync(TOKENS_KEY, JSON.stringify(tokens));
    },
    readMe: async (): Promise<Me | null> => {
      const parsed = meSchema.safeParse(await readJson(ME_KEY));
      return parsed.success ? parsed.data : null;
    },
    writeMe: async (me: Me): Promise<void> => {
      await secure.setItemAsync(ME_KEY, JSON.stringify(me));
    },
    /** Removes tokens and the cached profile. Does not tell listeners (the caller already knows). */
    clear,
    /** The refresh token was rejected, so the session is over. */
    endSession: async (): Promise<void> => {
      await clear();
      for (const listener of listeners) listener();
    },
    onSessionEnded: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};

export const tokenStore = createTokenStore(SecureStore);
