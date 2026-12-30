import { VocabForm } from "../../../../components/admin/vocab-form";

export const metadata = { title: "Sửa từ" };

type Props = { params: Promise<{ id: string }> };

const EditVocabPage = async ({ params }: Props) => {
  const { id } = await params;
  const wordId = decodeURIComponent(id);
  // Following a link from one word to another must not keep the old form.
  return <VocabForm key={wordId} wordId={wordId} />;
};

export default EditVocabPage;
