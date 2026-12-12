import { StyleSheet, View } from "react-native";
import { Text } from "./text";
import { GOOGLE_NOT_CONFIGURED_MESSAGE } from "../lib/auth";
import { useSession } from "../lib/session";
import { GameCard } from "./game/card";
import { GoogleButton } from "./game/google-button";
import { GameButton } from "./practice/game-button";
import { Mascot } from "./practice/mascot";
import { game } from "./theme";

/** Account part of the "Của tôi" tab: who is signed in, sign in / out, and the merge notice. */
export function AccountSection() {
  const s = useSession();
  if (!s.ready) return <Text style={styles.muted} accessibilityRole="text">Đang kiểm tra tài khoản...</Text>;

  if (s.user) {
    const initial = (s.user.name.trim()[0] ?? s.user.email[0] ?? "?").toUpperCase();
    return (
      <GameCard>
        <View style={styles.who}>
          <View style={styles.avatar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.whoText}>
            <Text style={styles.body} accessibilityLabel={`Đã đăng nhập: ${s.user.name}`}>Xin chào, {s.user.name}</Text>
            <Text style={styles.muted}>{s.user.email}</Text>
          </View>
        </View>
        {s.notice && (
          <View style={styles.notice} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Text style={styles.noticeText}>{s.notice}</Text>
            <GameButton label="Đã hiểu" tone="plain" onPress={s.dismissNotice} />
          </View>
        )}
        {s.pending > 0 && (
          <>
            <Text style={styles.muted}>Còn {s.pending} kết quả chưa gửi lên máy chủ.</Text>
            <GameButton label="Thử gửi lại" tone="plain" onPress={() => { void s.retrySync(); }} />
          </>
        )}
        {s.error && <Text style={styles.error} accessibilityRole="alert">{s.error}</Text>}
        <GameButton label={s.busy ? "Đang đăng xuất..." : "Đăng xuất"} tone="plain" disabled={s.busy} onPress={s.signOut} />
      </GameCard>
    );
  }

  return (
    <GameCard style={styles.login}>
      <Mascot mood="happy" size={84} decorative />
      <Text style={styles.loginText}>Đăng nhập để lưu tiến độ trên mọi thiết bị.</Text>
      <View style={styles.full}>
        <GoogleButton
          label={s.busy ? "Đang đăng nhập..." : "Đăng nhập bằng Google"}
          disabled={s.busy}
          hint="Mở trang đăng nhập Google"
          onPress={s.signInGoogle}
        />
      </View>
      {!s.googleConfigured && <Text style={styles.muted}>{GOOGLE_NOT_CONFIGURED_MESSAGE}</Text>}
      {s.mockEnabled && (
        <View style={styles.full}>
          <GameButton label="Đăng nhập thử" tone="plain" disabled={s.busy} hint="Chỉ dành cho người phát triển" onPress={s.signInMock} />
        </View>
      )}
      {s.error && <Text style={styles.error} accessibilityRole="alert">{s.error}</Text>}
    </GameCard>
  );
}

const styles = StyleSheet.create({
  login: { alignItems: "center", gap: 12, padding: 16, borderBottomWidth: 5 },
  full: { alignSelf: "stretch" },
  loginText: { fontSize: 18, fontWeight: "800", color: game.ink, textAlign: "center" },
  who: { flexDirection: "row", alignItems: "center", gap: 12 },
  whoText: { flex: 1 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: game.sun,
    borderBottomWidth: 3,
    borderBottomColor: game.sunDark,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 20, fontWeight: "900", color: game.onSun },
  body: { fontSize: 18, fontWeight: "800", color: game.ink },
  muted: { fontSize: 16, fontWeight: "600", color: game.muted },
  error: { fontSize: 16, fontWeight: "700", color: game.redInk },
  notice: { gap: 8, padding: 12, borderRadius: 14, backgroundColor: game.sunSoft, borderWidth: 2, borderColor: game.sun },
  noticeText: { fontSize: 17, fontWeight: "700", color: game.ink },
});
