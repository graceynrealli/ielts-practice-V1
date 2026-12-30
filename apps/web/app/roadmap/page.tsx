import { fetchCourseDecks, fetchRoadmap } from "../../lib/api";
import { ProgressProvider } from "../../components/progress-provider";
import { RoadmapView } from "../../components/roadmap-view";
import { parseTrack } from "../../lib/tracks";

const RoadmapPage = async ({ searchParams }: { searchParams: Promise<{ track?: string | string[] }> }) => {
  const track = parseTrack((await searchParams).track);
  const [roadmap, decks] = await Promise.all([fetchRoadmap(track), track === "cefr" ? fetchCourseDecks() : Promise.resolve([])]);

  return (
    <ProgressProvider>
      <RoadmapView roadmap={roadmap} track={track} decks={decks} />
    </ProgressProvider>
  );
};

export default RoadmapPage;
