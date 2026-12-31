import { HomeView } from "../components/home/home-view";
import { fetchMeContent } from "../lib/me-content";

export const dynamic = "force-dynamic";

/** The content is public; the learner's own numbers are read by the client. */
const HomePage = async () => <HomeView {...await fetchMeContent()} />;

export default HomePage;
