import { ProgramSettings } from "../../../../../components/admin/program-settings";

export const metadata = { title: "Cài đặt khoá" };

const CourseSettingsPage = async ({ params }: { params: Promise<{ courseId: string }> }) => <ProgramSettings programId={(await params).courseId} />;

export default CourseSettingsPage;
