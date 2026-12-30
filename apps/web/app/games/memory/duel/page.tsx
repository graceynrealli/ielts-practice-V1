import { DuelPage } from "../../../../components/games/duel/duel-page";

export const metadata = { title: "Đấu Lật thẻ · IELTS Practice" };

const Page = async ({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) => {
  const { code } = await searchParams;
  return <DuelPage game="memory" initialCode={typeof code === "string" ? code : ""} />;
};

export default Page;
