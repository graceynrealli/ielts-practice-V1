import { COURSE_POS_LABELS, allCardsOpened, flipCard, initialCards, moveCard, type CourseLesson } from "@ielts/shared";
import * as Speech from "expo-speech";
import { useState } from "react";
import { View } from "react-native";
import { GameCard } from "../game/card";
import { GameButton } from "../practice/game-button";
import { Text } from "../text";
import { course } from "./ui";

export function CardsView({ lesson, reversed, onDone, onExit }: { lesson: CourseLesson; reversed: boolean; onDone: () => void; onExit: () => void }) {
  const [session, setSession] = useState(initialCards);
  const card = lesson.cards[session.index];
  if (!card) return null;
  const total = lesson.cards.length;
  // Reversed: the meaning is the front and the English word the back.
  const showWord = session.flipped === reversed;

  return (
    <>
      <GameButton label="Thoát" tone="ghost" small onPress={onExit} />
      <GameCard style={course.center}>
        <Text style={course.sub}>{session.index + 1} / {total}</Text>
        {showWord ? (
          <>
            <Text style={course.word}>{card.word}</Text>
            <Text style={course.text}>/{card.ipa}/</Text>
            <GameButton label="Nghe" tone="plain" small hint={`Nghe từ ${card.word}`} onPress={() => Speech.speak(card.word, { language: "en-US", rate: 0.85 })} />
          </>
        ) : (
          <Text style={course.word}>{card.meaningVi}</Text>
        )}
        {session.flipped && (
          <>
            <Text style={course.sub}>{COURSE_POS_LABELS[card.pos]}</Text>
            {card.noteVi ? <Text style={course.text}>{card.noteVi}</Text> : null}
            <View style={course.examples}>
              {card.examples.map((e) => (
                <View key={e.en}>
                  <Text style={course.text}>{e.en}</Text>
                  <Text style={[course.sub, course.text]}>{e.vi}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </GameCard>
      <Text style={course.sub}>Đã mở {session.opened.length}/{total} thẻ</Text>
      <GameButton label="Lật thẻ" onPress={() => setSession(flipCard)} />
      <View style={course.pair}>
        <View style={course.fill}>
          <GameButton label="Trước" tone="plain" disabled={session.index === 0} onPress={() => setSession((s) => moveCard(s, -1, total))} />
        </View>
        <View style={course.fill}>
          <GameButton label="Sau" tone="plain" disabled={session.index === total - 1} onPress={() => setSession((s) => moveCard(s, 1, total))} />
        </View>
      </View>
      {allCardsOpened(session, total) && <GameButton label="Hoàn tất bài" tone="sun" onPress={onDone} />}
    </>
  );
}
