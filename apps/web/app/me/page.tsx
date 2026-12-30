import { MeView } from "../../components/me/me-view";
import { fetchMeContent } from "../../lib/me-content";

export const dynamic = "force-dynamic";

/** Works for guests too (AC1): the client picks server or device data. The content is public. */
const MePage = async () => <MeView {...await fetchMeContent()} />;

export default MePage;
