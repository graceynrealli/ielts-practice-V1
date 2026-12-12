import { StyleSheet, View } from "react-native";
import { Text } from "../text";
import { SAVE_MESSAGES } from "../../lib/save-result";
import { useSession } from "../../lib/session";
import { colors } from "../theme";
import { Button } from "./ui";

/** A status line, never a modal: it must not block reading the result. */
export function SaveNotice() {
  const { saveStatus, pending, retrySync } = useSession();
  if (saveStatus === "idle") return null;
  return (
    <View style={styles.box}>
      <Text style={styles.text} accessibilityLiveRegion="polite">{SAVE_MESSAGES[saveStatus]}</Text>
      {(saveStatus === "queued" || (saveStatus === "dropped" && pending > 0)) && <Button label="Thử gửi lại" secondary onPress={() => { void retrySync(); }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 12, gap: 8, backgroundColor: colors.soft },
  text: { fontSize: 16, color: colors.text },
});
