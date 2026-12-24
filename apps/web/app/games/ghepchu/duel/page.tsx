import { DuelPage } from "../../../../components/games/ghepchu/duel/duel";

export const metadata = { title: "Đấu Ghép chữ · IELTS Practice" };

const Page = async ({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) => {
  const { code } = await searchParams;
  return <DuelPage initialCode={typeof code === "string" ? code : ""} />;
};

export default Page;
