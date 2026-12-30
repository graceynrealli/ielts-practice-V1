import type { VocabBulkAction, VocabBulkResult, VocabLevel, VocabStatus, VocabWriteFailure } from "@ielts/shared";

/** Logic of the /admin/vocab list (FEAT-027), kept out of the component so it can be tested. */

export type VocabListFilter = { q: string; level: VocabLevel | ""; topic: string; status: VocabStatus | ""; unreviewed: boolean };

export const EMPTY_VOCAB_FILTER: VocabListFilter = { q: "", level: "", topic: "", status: "", unreviewed: false };

export const VOCAB_STATUS_LABEL: Record<VocabStatus, string> = { draft: "Nháp", in_review: "Chờ duyệt", published: "Đang đăng" };

export const VOCAB_POS_LABEL: Record<string, string> = { n: "danh từ", v: "động từ", adj: "tính từ", adv: "trạng từ" };

export const vocabListQuery = ({ q, level, topic, status, unreviewed }: VocabListFilter, page: number): string => {
  const params = new URLSearchParams();
  const entries: [string, string][] = [["q", q.trim()], ["level", level], ["topic", topic], ["status", status], ["unreviewed", unreviewed ? "true" : ""]];
  for (const [key, value] of entries) if (value) params.set(key, value);
  params.set("page", String(page));
  return `?${params}`;
};

export const hasVocabFilter = (filter: VocabListFilter): boolean => vocabListQuery(filter, 1) !== vocabListQuery(EMPTY_VOCAB_FILTER, 1);

export const pageCount = (total: number, pageSize: number): number => Math.max(1, Math.ceil(total / pageSize));

const DONE_VERB: Record<VocabBulkAction, string> = { review: "Đã rà", publish: "Đã xuất bản", hide: "Đã ẩn" };

const FAILURE_TEXT: Record<VocabWriteFailure, string> = {
  not_found: "không còn từ này",
  stale: "vừa được người khác sửa",
  wrong_status: "trạng thái hiện tại không cho phép",
};

export const bulkReport = (action: VocabBulkAction, result: VocabBulkResult, words: readonly { id: string; word: string }[]): { done: string; failed: string[] } => ({
  done: `${DONE_VERB[action]} ${result.done.length} từ.`,
  failed: result.failed.map(({ id, reason }) => `${words.find((w) => w.id === id)?.word ?? id}: ${FAILURE_TEXT[reason]}`),
});
