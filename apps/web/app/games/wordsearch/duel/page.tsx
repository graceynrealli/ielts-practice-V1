import { DuelPage } from "../../../../components/games/duel/duel-page";

export const metadata = { title: "Đấu Tìm từ · IELTS Practice" };

const Page = async ({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) => {
  const { code } = await searchParams;
  return <DuelPage game="wordsearch" initialCode={typeof code === "string" ? code : ""} />;
};

export default Page;
