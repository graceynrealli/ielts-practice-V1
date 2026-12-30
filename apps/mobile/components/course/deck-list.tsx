import type { CourseDeckSummary } from "@ielts/shared";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { GameCard } from "../game/card";
import { Text } from "../text";
import { course } from "./ui";

export function DeckList({ decks }: { decks: readonly CourseDeckSummary[] }) {
  const router = useRouter();
  return (
    <>
      {decks.map((deck) => (
        <Pressable
          key={deck.id}
          accessibilityRole="button"
          accessibilityLabel={`${deck.title}, ${deck.cardCount} thẻ, ${deck.lessonCount} bài`}
          onPress={() => router.push({ pathname: "/course/[deckId]", params: { deckId: deck.id } })}
        >
          <GameCard style={course.row}>
            <View style={course.badge}><Text style={course.badgeText}>{deck.level}</Text></View>
            <View style={course.fill}>
              <Text style={course.heading}>{deck.title}</Text>
              <Text style={course.sub}>{deck.cardCount} thẻ · {deck.lessonCount} bài</Text>
            </View>
          </GameCard>
        </Pressable>
      ))}
    </>
  );
}
