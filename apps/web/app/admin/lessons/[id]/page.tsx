import { LessonRedirect } from "../../../../components/admin/lesson-redirect";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ v?: string }> };

/** The old address of the editor (FEAT-038 AC2). */
const OldLessonPage = async ({ params, searchParams }: Props) => {
  const { id } = await params;
  const { v } = await searchParams;
  return <LessonRedirect lessonId={decodeURIComponent(id)} version={v} />;
};

export default OldLessonPage;
