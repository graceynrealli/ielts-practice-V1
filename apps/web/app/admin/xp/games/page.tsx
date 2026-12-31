import { GameXpConfig } from "../../../../components/admin/game-xp-config";
import { PageHeader } from "../../../../components/admin/page-header";
import { XpTabs } from "../../../../components/admin/xp-tabs";

const Page = () => (
  <>
    <PageHeader route="/admin/xp/games" title="Điểm XP trò chơi" purpose="XP người học nhận khi chơi game, và trần mỗi ngày." />
    <XpTabs active="/admin/xp/games" />
    <GameXpConfig />
  </>
);

export default Page;
