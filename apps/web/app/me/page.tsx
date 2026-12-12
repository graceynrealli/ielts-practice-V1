import type { Roadmap } from "@ielts/shared";
import { fetchRoadmap } from "../../lib/api";
import { MeView } from "../../components/me/me-view";
import { DEFAULT_TRACK } from "../../lib/tracks";

export const dynamic = "force-dynamic";

/** Works for guests too (AC1): the client picks server or device data. The roadmap is public. */
const MePage = async () => {
  let roadmap: Roadmap | null = null;
  try {
    roadmap = await fetchRoadmap(DEFAULT_TRACK);
  } catch {
    roadmap = null;
  }
  return <MeView roadmap={roadmap} />;
};

export default MePage;
