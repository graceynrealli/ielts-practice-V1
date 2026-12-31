import { ImportScreen } from "../../../../../components/admin/import-screen";

export const metadata = { title: "Nhập file" };

const ImportPage = async ({ params }: { params: Promise<{ courseId: string }> }) => <ImportScreen programId={(await params).courseId} />;

export default ImportPage;
