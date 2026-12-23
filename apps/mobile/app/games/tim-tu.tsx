import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { WordSearchScreen } from "../../components/games/word-search";
import { game } from "../../components/theme";

export default function WordSearchRoute() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.safe}>
      <WordSearchScreen onExit={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: game.bg } });
