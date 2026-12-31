import { XpConfig } from "../../../../components/admin/xp-config";
import { PageHeader } from "../../../../components/admin/page-header";
import { XpTabs } from "../../../../components/admin/xp-tabs";

const Page = () => (
  <>
    <PageHeader route="/admin/xp/lessons" title="Điểm XP bài học" purpose="XP người học nhận khi qua một mức của bài." />
    <XpTabs active="/admin/xp/lessons" />
    <XpConfig />
  </>
);

export default Page;
