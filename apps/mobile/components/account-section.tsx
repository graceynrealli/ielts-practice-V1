import { StyleSheet, Text, View } from "react-native";
import { GOOGLE_NOT_CONFIGURED_MESSAGE } from "../lib/auth";
import { useSession } from "../lib/session";
import { Button } from "./practice/ui";
import { colors } from "./theme";

/** Account part of the "Của tôi" tab: who is signed in, sign in / out, and the merge notice. */
export function AccountSection() {
  const s = useSession();
  if (!s.ready) return <Text style={styles.body} accessibilityRole="text">Đang kiểm tra tài khoản...</Text>;

  if (s.user) {
    return (
      <View style={styles.box}>
        <Text style={styles.body} accessibilityLabel={`Đã đăng nhập: ${s.user.name}`}>Xin chào, {s.user.name}</Text>
        <Text style={styles.muted}>{s.user.email}</Text>
        {s.notice && (
          <View style={styles.notice} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Text style={styles.body}>{s.notice}</Text>
            <Button label="Đã hiểu" secondary onPress={s.dismissNotice} />
          </View>
        )}
        {s.pending > 0 && (
          <>
            <Text style={styles.muted}>Còn {s.pending} kết quả chưa gửi lên máy chủ.</Text>
            <Button label="Thử gửi lại" secondary onPress={() => { void s.retrySync(); }} />
          </>
        )}
        {s.error && <Text style={styles.error} accessibilityRole="alert">{s.error}</Text>}
        <Button label={s.busy ? "Đang đăng xuất..." : "Đăng xuất"} secondary disabled={s.busy} onPress={s.signOut} />
      </View>
    );
  }

  return (
    <View style={styles.box}>
      <Text style={styles.body}>Đăng nhập để lưu tiến độ trên mọi thiết bị.</Text>
      <Button
        label={s.busy ? "Đang đăng nhập..." : "Đăng nhập bằng Google"}
        disabled={s.busy}
        hint="Mở trang đăng nhập Google"
        onPress={s.signInGoogle}
      />
      {!s.googleConfigured && <Text style={styles.muted}>{GOOGLE_NOT_CONFIGURED_MESSAGE}</Text>}
      {s.mockEnabled && <Button label="Đăng nhập thử" secondary disabled={s.busy} hint="Chỉ dành cho người phát triển" onPress={s.signInMock} />}
      {s.error && <Text style={styles.error} accessibilityRole="alert">{s.error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12 },
  body: { fontSize: 18, color: colors.text },
  muted: { fontSize: 16, color: colors.muted },
  error: { fontSize: 16, color: colors.error },
  notice: { gap: 8, padding: 12, borderRadius: 8, backgroundColor: colors.tipBg },
});
