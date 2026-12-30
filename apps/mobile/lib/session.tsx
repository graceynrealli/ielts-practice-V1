import type { Me } from "@ielts/shared";
import NetInfo from "@react-native-community/netinfo";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert, AppState, Platform } from "react-native";
import { api } from "./api";
import { activateUser, syncAccount } from "./account-sync";
import {
  GOOGLE_NOT_CONFIGURED_MESSAGE,
  MOCK_ENABLED,
  clientIdFor,
  googleClientIds,
  loginErrorMessage,
  loginWithGoogleIdToken,
  loginWithMock,
  mergeApi,
  restoreSession,
  revokeSession,
  sendSyncJob,
  type GoogleClientIds,
} from "./auth";
import { LOGOUT_ERROR_MESSAGE, performLogout, unsentMessage } from "./logout-flow";
import { claimQueue, mergeNotice } from "./merge-guest";
import { markStarted as markStartedImpl, pendingCount, saveResult as saveResultImpl, statusAfterFlush, type FinishInput, type SaveStatus } from "./save-result";
import { deviceStore } from "./storage";
import type { XpReceipt } from "./xp-view";
import { flushQueue } from "./sync-queue";
import { tokenStore } from "./token-store";

WebBrowser.maybeCompleteAuthSession();

export interface Session {
  /** false until the saved session (if any) was checked. */
  ready: boolean;
  user: Me | null;
  /** One-time message after guest progress was merged. */
  notice: string | null;
  dismissNotice: () => void;
  /** Error from the last sign-in / sign-out attempt, shown next to the button. */
  error: string | null;
  busy: boolean;
  googleConfigured: boolean;
  mockEnabled: boolean;
  signInGoogle: () => void;
  signInMock: () => void;
  signOut: () => void;
  saveStatus: SaveStatus;
  pending: number;
  markStarted: (lessonId: string) => Promise<void>;
  /** Saves a finished run; resolves with the XP the result screen shows. */
  saveResult: (input: FinishInput) => Promise<XpReceipt>;
  /** Counts up on every save: lets the XP chip reload at once, even when the save status did not change. */
  savedCount: number;
  /** A game result was counted: reload the XP on screen. */
  refreshXp: () => void;
  retrySync: () => Promise<void>;
}

const noop = async (): Promise<void> => {};

/** Used when no provider is mounted (tests, previews): a guest with no actions. */
const GUEST_SESSION: Session = {
  ready: true, user: null, notice: null, dismissNotice: () => {}, error: null, busy: false,
  googleConfigured: false, mockEnabled: false, signInGoogle: () => {}, signInMock: () => {}, signOut: () => {},
  saveStatus: "idle", pending: 0, markStarted: noop, saveResult: async () => ({ kind: "unknown" }), savedCount: 0, refreshXp: () => {}, retrySync: noop,
};

const SessionContext = createContext<Session>(GUEST_SESSION);
export const useSession = (): Session => useContext(SessionContext);

/** Rendered only when a client id exists, because the Google hook throws without one. */
const GoogleBridge = ({ ids, onReady, onIdToken, onFailed }: {
  ids: GoogleClientIds;
  onReady: (prompt: () => Promise<unknown>) => void;
  onIdToken: (idToken: string) => void;
  onFailed: () => void;
}) => {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    ...(ids.android ? { androidClientId: ids.android } : {}),
    ...(ids.ios ? { iosClientId: ids.ios } : {}),
    ...(ids.web ? { webClientId: ids.web } : {}),
  });
  useEffect(() => {
    onReady(request ? () => promptAsync() : () => Promise.resolve());
  }, [request, promptAsync, onReady]);
  useEffect(() => {
    if (!response) return;
    if (response.type === "success") {
      const idToken = response.params["id_token"];
      if (idToken) onIdToken(idToken);
      else onFailed();
    } else if (response.type === "error") {
      onFailed();
    }
  }, [response, onIdToken, onFailed]);
  return null;
};

const confirmUnsent = (count: number): Promise<boolean> =>
  new Promise((resolve) => {
    Alert.alert("Còn kết quả chưa lưu", unsentMessage(count), [
      { text: "Ở lại", style: "cancel", onPress: () => resolve(false) },
      { text: "Vẫn đăng xuất", style: "destructive", onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<Me | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [pending, setPending] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const userRef = useRef<Me | null>(null);
  const promptRef = useRef<(() => Promise<unknown>) | null>(null);

  const ids = useMemo(() => googleClientIds(), []);
  const googleConfigured = clientIdFor(ids, Platform.OS) !== null;

  const applyUser = useCallback((me: Me | null) => {
    userRef.current = me;
    setUser(me);
  }, []);

  /** Claim queue, merge guest data, send waiting results. Safe to call often. */
  const sync = useCallback(async (me: Me): Promise<void> => {
    const { merge, flush } = await syncAccount(deviceStore, me, mergeApi, sendSyncJob);
    if (userRef.current?.id !== me.id) return; // signed out meanwhile
    if (merge.status === "merged") setNotice(mergeNotice(merge.lessons, merge.skipped, { server: merge.xp, guest: merge.guestXp }));
    setPending(flush.pending);
    if (flush.sent > 0 || merge.status === "merged") setSavedCount((n) => n + 1);
    if (flush.dropped > 0) setSaveStatus("dropped");
    else if (flush.pending > 0) setSaveStatus("queued");
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      let me: Me | null = null;
      try {
        me = await restoreSession();
      } catch {
        me = null;
      }
      if (!alive) return;
      if (me) await activateUser(deviceStore, me, applyUser);
      else applyUser(null);
      if (!alive) return;
      setReady(true);
      if (me) await sync(me);
    })();
    const unsubscribeEnded = tokenStore.onSessionEnded(() => applyUser(null));
    return () => {
      alive = false;
      unsubscribeEnded();
    };
  }, [applyUser, sync]);

  // Try again when the app comes to the front or the network returns.
  useEffect(() => {
    const retry = () => {
      const me = userRef.current;
      if (me) void sync(me);
    };
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") retry();
    });
    const net = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) retry();
    });
    return () => {
      appState.remove();
      net();
    };
  }, [sync]);

  const completeLogin = useCallback(async (login: () => Promise<Me>): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      const me = await login();
      await activateUser(deviceStore, me, applyUser);
      setSaveStatus("idle");
      await sync(me);
    } catch (e) {
      setError(loginErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }, [applyUser, sync]);

  const onIdToken = useCallback((idToken: string) => { void completeLogin(() => loginWithGoogleIdToken(idToken)); }, [completeLogin]);
  const onFailed = useCallback(() => { setError(loginErrorMessage(null)); setBusy(false); }, []);
  const onReady = useCallback((prompt: () => Promise<unknown>) => { promptRef.current = prompt; }, []);

  const signInGoogle = useCallback(() => {
    setError(null);
    if (!promptRef.current) {
      setError(googleConfigured ? "Đang chuẩn bị đăng nhập, hãy thử lại sau giây lát." : GOOGLE_NOT_CONFIGURED_MESSAGE);
      return;
    }
    setBusy(true);
    promptRef.current().then(() => setBusy(false), () => onFailed());
  }, [googleConfigured, onFailed]);

  const signInMock = useCallback(() => { void completeLogin(loginWithMock); }, [completeLogin]);

  const signOut = useCallback(() => {
    if (busy) return;
    void (async () => {
      setBusy(true);
      setError(null);
      try {
        const outcome = await performLogout({ store: deviceStore, send: sendSyncJob, confirmUnsent, revoke: revokeSession, clearTokens: tokenStore.clear });
        if (outcome === "done") {
          applyUser(null);
          setNotice(null);
          setSaveStatus("idle");
          setPending(0);
        } else if (outcome === "failed") {
          setError(LOGOUT_ERROR_MESSAGE);
        }
      } finally {
        setBusy(false);
      }
    })();
  }, [busy, applyUser]);

  const deps = useCallback(() => ({ store: deviceStore, signedIn: userRef.current !== null, ...(userRef.current ? { userId: userRef.current.id } : {}), send: sendSyncJob }), []);

  const markStarted = useCallback(async (lessonId: string): Promise<void> => {
    await markStartedImpl({ ...deps(), putProgress: async (id, update) => { await api.putProgress(id, update); } }, lessonId);
  }, [deps]);

  const saveResult = useCallback(async (input: FinishInput): Promise<XpReceipt> => {
    const { status, receipt } = await saveResultImpl(deps(), input);
    setSaveStatus(status);
    setPending(await pendingCount(deviceStore));
    setSavedCount((n) => n + 1);
    return receipt;
  }, [deps]);

  const refreshXp = useCallback(() => setSavedCount((n) => n + 1), []);

  const retrySync = useCallback(async (): Promise<void> => {
    const me = userRef.current;
    if (!me) return;
    await claimQueue(deviceStore, me.id);
    const { sent, dropped, pending: left } = await flushQueue(deviceStore, sendSyncJob);
    setPending(left);
    setSaveStatus(statusAfterFlush(left, sent, dropped));
    if (sent > 0) setSavedCount((n) => n + 1);
  }, []);

  const value = useMemo<Session>(() => ({
    ready, user, notice, dismissNotice: () => setNotice(null), error, busy, googleConfigured, mockEnabled: MOCK_ENABLED,
    signInGoogle, signInMock, signOut, saveStatus, pending, markStarted, saveResult, savedCount, refreshXp, retrySync,
  }), [ready, user, notice, error, busy, googleConfigured, signInGoogle, signInMock, signOut, saveStatus, pending, markStarted, saveResult, savedCount, refreshXp, retrySync]);

  return (
    <SessionContext.Provider value={value}>
      {googleConfigured && <GoogleBridge ids={ids} onReady={onReady} onIdToken={onIdToken} onFailed={onFailed} />}
      {children}
    </SessionContext.Provider>
  );
}
