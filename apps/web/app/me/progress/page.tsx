import { ProgressView } from "../../../components/me/progress-view";
import { fetchRoadmap } from "../../../lib/api";
import { DEFAULT_TRACK } from "../../../lib/tracks";

export const dynamic = "force-dynamic";

const Page = async () => <ProgressView roadmap={await fetchRoadmap(DEFAULT_TRACK).catch(() => null)} />;

export default Page;
