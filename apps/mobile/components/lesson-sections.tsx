import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { Section } from "@ielts/shared";
import { InlineText } from "./inline-text";
import { colors } from "./theme";

const MIN_COL = 120;

export function SectionView({ section }: { section: Section }) {
  switch (section.type) {
    case "text":
      return (
        <View style={styles.block}>
          {section.title ? <Text style={styles.heading} accessibilityRole="header">{section.title}</Text> : null}
          <InlineText text={section.body} style={styles.body} />
        </View>
      );
    case "table":
      return (
        <View style={styles.block}>
          {section.title ? <Text style={styles.heading} accessibilityRole="header">{section.title}</Text> : null}
          <ScrollView horizontal accessibilityLabel="Bảng, vuốt ngang để xem thêm" showsHorizontalScrollIndicator>
            <View style={styles.table}>
              <View style={styles.row}>
                {section.headers.map((h, i) => (
                  <Text key={i} style={[styles.cell, styles.headCell]}>{h}</Text>
                ))}
              </View>
              {section.rows.map((row, r) => (
                <View key={r} style={styles.row}>
                  {row.map((cell, c) => (
                    <InlineText key={c} text={cell} style={styles.cell} />
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      );
    case "example":
      return (
        <View style={[styles.block, styles.example]}>
          <Text style={styles.en}>{section.en}</Text>
          <Text style={styles.body}>{section.vi}</Text>
          {section.note ? <InlineText text={section.note} style={styles.note} /> : null}
        </View>
      );
    case "tip": {
      const warning = section.kind === "warning";
      const label = warning ? "Lưu ý" : "Mẹo";
      return (
        <View style={[styles.block, styles.tip, warning && styles.warning]} accessibilityLabel={label}>
          <Text style={styles.heading}>{section.title ?? label}</Text>
          <InlineText text={section.body} style={styles.body} />
        </View>
      );
    }
  }
}

const styles = StyleSheet.create({
  block: { gap: 8, marginBottom: 16 },
  heading: { fontSize: 20, fontWeight: "700", color: colors.text },
  body: { fontSize: 18, lineHeight: 28, color: colors.text },
  note: { fontSize: 16, lineHeight: 24, color: colors.muted },
  en: { fontSize: 20, fontWeight: "600", color: colors.text },
  example: { borderLeftWidth: 4, borderLeftColor: colors.primary, paddingLeft: 12 },
  tip: { backgroundColor: colors.tipBg, borderRadius: 8, padding: 12 },
  warning: { backgroundColor: colors.warnBg },
  table: { borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: "row" },
  cell: { minWidth: MIN_COL, width: MIN_COL, padding: 8, fontSize: 16, color: colors.text, borderWidth: 0.5, borderColor: colors.border },
  headCell: { fontWeight: "700", backgroundColor: colors.soft },
});
