import { notFound } from "next/navigation";
import { CoursePath } from "../../../components/course/course-path";
import { fetchCourseDeck } from "../../../lib/api";

export const revalidate = 60;
export const generateStaticParams = (): { deckId: string }[] => [];

const CourseDeckPage = async ({ params }: { params: Promise<{ deckId: string }> }) => {
  const deck = await fetchCourseDeck((await params).deckId);
  if (!deck) notFound();
  return <CoursePath deck={deck} />;
};

export default CourseDeckPage;
