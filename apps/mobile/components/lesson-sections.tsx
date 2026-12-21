import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "./text";
import type { Section } from "@ielts/shared";
import { groupSections } from "../lib/lesson-view";
import { GameCard } from "./game/card";
import { InlineText } from "./inline-text";
import { Mascot } from "./practice/mascot";
import { game } from "./theme";

const MIN_COL = 120;

/** Content of one reading segment: a white card for text/table/example, tips as coloured notes under it. */
export function SegmentView({ sections }: { sections: readonly Section[] }) {
  return (
    <View style={styles.segment}>
      {groupSections(sections).map((group, i) =>
        group.kind === "tip" ? (
          <SectionView key={i} section={group.section} />
        ) : (
          <GameCard key={i} style={styles.cardGap}>
            {group.sections.map((section, j) => (
              <SectionView key={j} section={section} />
            ))}
          </GameCard>
        ),
      )}
    </View>
  );
}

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
        <View style={styles.example}>
          <Text style={styles.en}>{section.en}</Text>
          <Text style={styles.vi}>{section.vi}</Text>
          {section.note ? <InlineText text={section.note} style={styles.note} /> : null}
        </View>
      );
    case "pronunciation":
      return (
        <View style={styles.block}>
          {section.title ? <Text style={styles.heading} accessibilityRole="header">{section.title}</Text> : null}
          {section.items.map((item, i) => (
            <View key={i} style={styles.example}>
              <Text style={styles.en}>{item.word}  /{item.ipa}/</Text>
              {item.note ? <InlineText text={item.note} style={styles.note} /> : null}
            </View>
          ))}
        </View>
      );
    case "tip": {
      const warning = section.kind === "warning";
      const label = warning ? "Lưu ý" : "Mẹo";
      return (
        <View style={[styles.tip, warning && styles.warning]} accessibilityLabel={label}>
          <Mascot mood={warning ? "worry" : "happy"} size={40} decorative />
          <View style={styles.tipText}>
            <Text style={styles.tipTitle}>{section.title ?? label}</Text>
            <InlineText text={section.body} style={styles.body} />
          </View>
        </View>
      );
    }
  }
}

const styles = StyleSheet.create({
  segment: { gap: 14 },
  cardGap: { gap: 14, padding: 16 },
  block: { gap: 8 },
  heading: { fontSize: 20, fontWeight: "900", color: game.ink },
  body: { fontSize: 18, lineHeight: 28, fontWeight: "600", color: game.ink },
  note: { fontSize: 16, lineHeight: 24, fontWeight: "600", color: game.muted },
  en: { fontSize: 20, fontWeight: "800", color: game.ink },
  vi: { fontSize: 17, lineHeight: 25, fontWeight: "600", color: game.muted },
  example: {
    gap: 2,
    borderLeftWidth: 5,
    borderLeftColor: game.mint,
    backgroundColor: game.bg,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  tip: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 12,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: game.sun,
    backgroundColor: game.sunSoft,
  },
  warning: { borderColor: game.red, backgroundColor: game.redSoft },
  tipText: { flex: 1, gap: 4 },
  tipTitle: { fontSize: 18, fontWeight: "900", color: game.ink },
  table: { borderWidth: 2, borderColor: game.line, borderRadius: 12, overflow: "hidden", backgroundColor: game.card },
  row: { flexDirection: "row" },
  cell: { minWidth: MIN_COL, width: MIN_COL, padding: 10, fontSize: 16, fontWeight: "600", color: game.ink, borderWidth: 0.5, borderColor: game.line },
  headCell: { fontWeight: "900", backgroundColor: game.mintSoft, color: game.mintInk },
});
