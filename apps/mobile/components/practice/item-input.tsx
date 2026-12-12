import { splitWords, type Exercise, type ItemResponse } from "@ielts/shared";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { InlineText } from "../inline-text";
import { MIN_TOUCH, colors } from "../theme";
import { TapItem } from "./tap-item";
import { Button, Chip, shared } from "./ui";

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

function Prompt({ text }: { text: string }) {
  return <InlineText text={text} style={shared.prompt} />;
}

function Hint({ text }: { text: string }) {
  const [shown, setShown] = useState(false);
  if (text === "") return null;
  return shown ? (
    <View accessibilityLiveRegion="polite"><InlineText text={`Gợi ý: ${text}`} style={shared.muted} /></View>
  ) : (
    <Button label="Gợi ý" secondary onPress={() => setShown(true)} />
  );
}

function ChoiceInput({ exercise, itemIndex, locked, onChange }: SubProps<Of<"choice">>) {
  const item = exercise.items[itemIndex];
  const [picked, setPicked] = useState<number | null>(null);
  if (!item) return null;
  return (
    <View>
      <Prompt text={item.prompt} />
      <View accessibilityRole="radiogroup" accessibilityLabel="Chọn một đáp án">
        {item.options.map((option, index) => {
          const selected = picked === index;
          return (
            <Pressable
              key={index}
              style={[styles.option, selected && styles.optionPicked]}
              accessibilityRole="radio"
              accessibilityLabel={option}
              accessibilityState={{ selected, disabled: locked }}
              disabled={locked}
              onPress={() => {
                setPicked(index);
                onChange({ type: "choice", index });
              }}
            >
              <Text style={styles.optionMark}>{selected ? "●" : "○"}</Text>
              <Text style={styles.optionText}>{option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function FillInput({ exercise, itemIndex, locked, onChange }: SubProps<Of<"fill">>) {
  const item = exercise.items[itemIndex];
  const [text, setText] = useState("");
  if (!item) return null;
  return (
    <View>
      <Prompt text={item.prompt} />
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
      <Prompt text={item.prompt} />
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
      {!locked && chosen.length > 0 && <Button label="Xóa hết" secondary onPress={() => update([])} />}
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
      <Prompt text={item.prompt} />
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
      <Prompt text={item.prompt} />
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
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: MIN_TOUCH,
    padding: 12,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 8,
  },
  optionPicked: { borderColor: colors.primary, backgroundColor: colors.tipBg },
  optionMark: { fontSize: 20, color: colors.primary },
  optionText: { flex: 1, fontSize: 18, color: colors.text },
  answerLine: { minHeight: MIN_TOUCH, padding: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
});
