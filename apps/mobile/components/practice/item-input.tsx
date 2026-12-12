import { fixTargets, splitWords, type Exercise, type ItemResponse } from "@ielts/shared";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "../text";
import { InlineText } from "../inline-text";
import { GameButton } from "./game-button";
import { EDGE, GAME_TOUCH, game } from "../theme";
import { TapItem } from "./tap-item";
import { Chip, shared } from "./ui";

interface Props {
  exercise: Exercise;
  itemIndex: number;
  /** true after "Kiểm tra": the answer can no longer change. */
  locked: boolean;
  /** Current answer, or null while it is not ready to check. */
  onChange: (response: ItemResponse | null) => void;
}

type Of<T extends Exercise["type"]> = Extract<Exercise, { type: T }>;
interface SubProps<E> { exercise: E; itemIndex: number; locked: boolean; onChange: Props["onChange"] }

function Hint({ text }: { text: string }) {
  const [shown, setShown] = useState(false);
  if (text === "") return null;
  return shown ? (
    <View accessibilityLiveRegion="polite"><InlineText text={`Gợi ý: ${text}`} style={shared.muted} /></View>
  ) : (
    <GameButton label="Gợi ý" tone="plain" onPress={() => setShown(true)} />
  );
}

function ChoiceInput({ exercise, itemIndex, locked, onChange }: SubProps<Of<"choice">>) {
  const item = exercise.items[itemIndex];
  const [picked, setPicked] = useState<number | null>(null);
  if (!item) return null;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Chọn một đáp án" style={styles.options}>
      {item.options.map((option, index) => {
        const selected = picked === index;
        const status = locked ? (index === item.answer ? "right" : selected ? "wrong" : null) : null;
        return (
          <Pressable
            key={index}
            style={({ pressed }) => [
              styles.option,
              selected && !locked && styles.optionPicked,
              status === "right" && styles.optionRight,
              status === "wrong" && styles.optionWrong,
              pressed && !locked && styles.optionPressed,
            ]}
            accessibilityRole="radio"
            accessibilityLabel={option}
            accessibilityState={{ selected, disabled: locked }}
            disabled={locked}
            onPress={() => {
              setPicked(index);
              onChange({ type: "choice", index });
            }}
          >
            <View style={[styles.key, selected && !locked && styles.keyPicked]}>
              <Text style={[styles.keyText, selected && !locked && styles.keyTextPicked]}>
                {status === "right" ? "✓" : status === "wrong" ? "✗" : String.fromCharCode(65 + index)}
              </Text>
            </View>
            <Text style={styles.optionText}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function FillInput({ exercise, itemIndex, locked, onChange }: SubProps<Of<"fill">>) {
  const item = exercise.items[itemIndex];
  const [text, setText] = useState("");
  if (!item) return null;
  return (
    <View>
      <Text style={shared.label}>Gõ đáp án của bạn</Text>
      <TextInput
        style={shared.input}
        value={text}
        editable={!locked}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Gõ đáp án của bạn"
        onChangeText={(value) => {
          setText(value);
          onChange(value.trim() === "" ? null : { type: "fill", text: value });
        }}
      />
    </View>
  );
}

function OrderInput({ exercise, itemIndex, locked, onChange }: SubProps<Of<"order">>) {
  const item = exercise.items[itemIndex];
  /** Indices into `item.words`, in the order tapped (words can repeat, so track positions). */
  const [chosen, setChosen] = useState<readonly number[]>([]);
  if (!item) return null;
  const update = (next: readonly number[]) => {
    setChosen(next);
    onChange(next.length === 0 ? null : { type: "order", words: next.map((i) => item.words[i] ?? "") });
  };
  return (
    <View>
      <Text style={shared.label}>Câu của bạn</Text>
      <View style={[shared.row, styles.answerLine]} accessibilityLiveRegion="polite">
        {chosen.length === 0 && <Text style={shared.muted}>Chạm các từ bên dưới để ghép câu</Text>}
        {chosen.map((wordIndex, position) => (
          <Chip
            key={position}
            label={item.words[wordIndex] ?? ""}
            selected
            disabled={locked}
            accessibilityLabel={`Bỏ từ ${item.words[wordIndex] ?? ""}`}
            onPress={() => update(chosen.filter((_, p) => p !== position))}
          />
        ))}
      </View>
      <Text style={shared.label}>Các từ</Text>
      <View style={shared.row}>
        {item.words.map((word, index) => (
          <Chip key={index} label={word} disabled={locked || chosen.includes(index)} onPress={() => update([...chosen, index])} />
        ))}
      </View>
      {!locked && chosen.length > 0 && <GameButton label="Xóa hết" tone="plain" onPress={() => update([])} />}
    </View>
  );
}

function FixInput({ exercise, itemIndex, locked, onChange }: SubProps<Of<"fix">>) {
  const item = exercise.items[itemIndex];
  const [picked, setPicked] = useState<number | null>(null);
  const [text, setText] = useState("");
  if (!item) return null;
  const remove = item.remove === true;
  const emit = (wordIndex: number | null, typed: string) => {
    if (wordIndex === null || (!remove && typed.trim() === "")) onChange(null);
    else onChange({ type: "fix", wordIndex, text: remove ? "" : typed });
  };
  return (
    <View>
      <Text style={shared.muted}>Chạm vào từ sai{remove ? "." : ", rồi gõ từ đúng."}</Text>
      <View style={shared.row} accessibilityLabel="Chạm vào từ sai">
        {splitWords(item.sentence).map((word, index) => (
          <Chip
            key={index}
            label={word}
            selected={picked === index}
            status={locked ? (fixTargets(item).some((t) => t.index === index) ? "right" : picked === index ? "wrong" : undefined) : undefined}
            disabled={locked}
            onPress={() => {
              setPicked(index);
              emit(index, text);
            }}
          />
        ))}
      </View>
      {!remove && (
        <>
          <Text style={shared.label}>Gõ từ đúng</Text>
          <TextInput
            style={shared.input}
            value={text}
            editable={!locked}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Gõ từ đúng"
            onChangeText={(value) => {
              setText(value);
              emit(picked, value);
            }}
          />
        </>
      )}
      {!locked && <Hint text={item.hint ?? ""} />}
    </View>
  );
}

function TextAreaInput({ label, locked, onText }: { label: string; locked: boolean; onText: (value: string) => void }) {
  const [text, setText] = useState("");
  return (
    <View>
      <Text style={shared.label}>{label}</Text>
      <TextInput
        style={[shared.input, shared.multiline]}
        value={text}
        editable={!locked}
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={label}
        onChangeText={(value) => {
          setText(value);
          onText(value);
        }}
      />
    </View>
  );
}

function TranslateInput({ exercise, itemIndex, locked, onChange }: SubProps<Of<"translate">>) {
  const item = exercise.items[itemIndex];
  if (!item) return null;
  return (
    <View>
      <TextAreaInput
        label="Gõ câu tiếng Anh"
        locked={locked}
        onText={(v) => onChange(v.trim() === "" ? null : { type: "translate", text: v })}
      />
      {!locked && <Hint text={item.hint ?? ""} />}
    </View>
  );
}

function OpenInput({ exercise, itemIndex, locked, onChange }: SubProps<Of<"open">>) {
  const item = exercise.items[itemIndex];
  if (!item) return null;
  return (
    <View>
      <TextAreaInput
        label="Gõ câu trả lời của bạn"
        locked={locked}
        onText={(v) => onChange(v.trim() === "" ? null : { type: "open", text: v })}
      />
    </View>
  );
}

/** One item of any of the 7 exercise types. Remount (change `key`) for each new item to reset the draft. */
export function ItemInput({ exercise, itemIndex, locked, onChange }: Props) {
  const common = { itemIndex, locked, onChange };
  switch (exercise.type) {
    case "choice": return <ChoiceInput exercise={exercise} {...common} />;
    case "fill": return <FillInput exercise={exercise} {...common} />;
    case "order": return <OrderInput exercise={exercise} {...common} />;
    case "fix": return <FixInput exercise={exercise} {...common} />;
    case "translate": return <TranslateInput exercise={exercise} {...common} />;
    case "open": return <OpenInput exercise={exercise} {...common} />;
    case "tap": {
      const item = exercise.items[itemIndex];
      return item ? <TapItem item={item} locked={locked} onChange={onChange} /> : null;
    }
  }
}

const styles = StyleSheet.create({
  options: { gap: 10 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: GAME_TOUCH + 2,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 2,
    borderBottomWidth: EDGE,
    borderColor: game.line,
    borderRadius: 16,
    backgroundColor: game.card,
  },
  optionPicked: { borderColor: game.sky, backgroundColor: game.skySoft },
  optionRight: { borderColor: game.mint, backgroundColor: game.mintSoft },
  optionWrong: { borderColor: game.red, backgroundColor: game.redSoft },
  optionPressed: { borderBottomWidth: 2, marginTop: EDGE - 2 },
  key: { width: 32, height: 32, borderRadius: 10, borderWidth: 2, borderColor: game.line, alignItems: "center", justifyContent: "center" },
  keyPicked: { backgroundColor: game.sky, borderColor: game.sky },
  keyText: { fontSize: 15, fontWeight: "900", color: game.muted },
  keyTextPicked: { color: "#06203a" },
  optionText: { flex: 1, fontSize: 19, fontWeight: "800", color: game.ink },
  answerLine: { minHeight: GAME_TOUCH, padding: 8, borderWidth: 2, borderStyle: "dashed", borderColor: game.line, borderRadius: 16 },
});
