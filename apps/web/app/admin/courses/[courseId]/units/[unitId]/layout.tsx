import { Suspense, type ReactNode } from "react";
import { EditorLayout } from "../../../../../../components/admin/editor-layout";

type Props = { params: Promise<{ courseId: string; unitId: string }>; children: ReactNode };

const UnitLayout = async ({ params, children }: Props) => {
  const { courseId, unitId } = await params;
  return (
    <Suspense>
      <EditorLayout courseId={decodeURIComponent(courseId)} unitId={decodeURIComponent(unitId)}>{children}</EditorLayout>
    </Suspense>
  );
};

export default UnitLayout;
