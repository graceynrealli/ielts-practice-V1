import { HistoryView } from "../../../components/me/history-view";
import { fetchRoadmap } from "../../../lib/api";
import { DEFAULT_TRACK } from "../../../lib/tracks";

export const dynamic = "force-dynamic";

const Page = async () => <HistoryView roadmap={await fetchRoadmap(DEFAULT_TRACK).catch(() => null)} />;

export default Page;
