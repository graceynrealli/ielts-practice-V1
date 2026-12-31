import { notFound } from "next/navigation";
import { EditorStep } from "../../../../../../../components/admin/lesson-editor";
import { EDITOR_STEPS } from "../../../../../../../lib/editor-steps";

const StepPage = async ({ params }: { params: Promise<{ step: string }> }) => {
  const { step } = await params;
  const found = EDITOR_STEPS.find((s) => s.id === step);
  if (!found) notFound();
  return <EditorStep step={found.id} />;
};

export default StepPage;
