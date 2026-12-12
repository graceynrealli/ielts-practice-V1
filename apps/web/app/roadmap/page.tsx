import { fetchRoadmap } from "../../lib/api";
import { ProgressProvider } from "../../components/progress-provider";
import { RoadmapView } from "../../components/roadmap-view";
import { parseTrack } from "../../lib/tracks";

export const dynamic = "force-dynamic";

const RoadmapPage = async ({ searchParams }: { searchParams: Promise<{ track?: string | string[] }> }) => {
  const track = parseTrack((await searchParams).track);
  const roadmap = await fetchRoadmap(track);

  return (
    <ProgressProvider>
      <RoadmapView roadmap={roadmap} track={track} />
    </ProgressProvider>
  );
};

export default RoadmapPage;
