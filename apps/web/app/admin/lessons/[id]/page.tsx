import { LessonEditor } from "../../../../components/admin/lesson-editor";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ v?: string }> };

const EditLessonPage = async ({ params, searchParams }: Props) => {
  const { id } = await params;
  const { v } = await searchParams;
  const parsed = v === undefined ? NaN : Number(v);
  return <LessonEditor lessonId={decodeURIComponent(id)} {...(Number.isInteger(parsed) && parsed > 0 ? { versionNumber: parsed } : {})} />;
};

export default EditLessonPage;
