import { ProgramContent } from "../../../../components/admin/program-content";

export const metadata = { title: "Nội dung khoá" };

const CoursePage = async ({ params }: { params: Promise<{ courseId: string }> }) => <ProgramContent programId={(await params).courseId} />;

export default CoursePage;
