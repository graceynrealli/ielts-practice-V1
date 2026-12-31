import { vocabEditSchema, vocabNewWordSchema, type AdminVocabWord, type VocabEdit, type VocabNewWord, type VocabStatus } from "@ielts/shared";

/** Logic of the add and edit word screens (FEAT-027), kept out of the component so it can be tested. */

export type VocabDraft = { word: string; pos: string; meaningVi: string; level: string; topic: string; exampleEn: string; ipa: string; programIds: string[] };
export type VocabFieldError = { path: string; message: string };
export type VocabMoveName = "submit" | "publish" | "hide";
export type VocabFormAction = "save" | VocabMoveName;

export const EMPTY_VOCAB_DRAFT: VocabDraft = { word: "", pos: "n", meaningVi: "", level: "A1", topic: "", exampleEn: "", ipa: "", programIds: [] };

/** A field that is not filled in yet shows as empty. */
export const draftOf = ({ word, pos, meaningVi, level, topic, exampleEn, ipa, programIds }: AdminVocabWord): VocabDraft => ({
  word, pos: pos ?? "", meaningVi, level: level ?? "", topic: topic ?? "", exampleEn, ipa, programIds,
});

/** Everything but the spelling, which cannot change once the word exists. */
const fieldsOf = ({ pos, meaningVi, level, topic, exampleEn, ipa, programIds }: VocabDraft) => ({
  pos: pos || null, meaningVi: meaningVi.trim(), level: level || null, topic: topic || null, exampleEn: exampleEn.trim(), ipa: ipa.trim(), programIds,
});

export const isDirty = (word: AdminVocabWord, draft: VocabDraft): boolean => JSON.stringify(fieldsOf(draftOf(word))) !== JSON.stringify(fieldsOf(draft));

export const draftErrors = (draft: VocabDraft, mode: "new" | "edit"): VocabFieldError[] => {
  const parsed =
    mode === "new" ? vocabNewWordSchema.safeParse({ ...fieldsOf(draft), word: draft.word }) : vocabEditSchema.safeParse({ ...fieldsOf(draft), rowVersion: 1 });
  return parsed.success ? [] : parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
};

/** Which buttons the screen offers; `status` is null for a word not created yet. The API checks the same rules. */
export const vocabFormRules = (status: VocabStatus | null, canEdit: boolean, canPublish: boolean): { editable: boolean; actions: VocabFormAction[] } => {
  if (status === "published") return { editable: canPublish, actions: canPublish ? ["hide", "save"] : [] };
  // Creating a word needs vocab.edit, even for someone who may publish.
  if (status === null && !canEdit) return { editable: false, actions: [] };
  const actions: VocabFormAction[] = [];
  if (canEdit) actions.push("save");
  if (canEdit && status !== "in_review") actions.push("submit");
  if (canPublish) actions.push("publish");
  return { editable: canEdit, actions };
};

export type VocabFormApi = {
  create: (word: VocabNewWord) => Promise<AdminVocabWord>;
  save: (id: string, edit: VocabEdit) => Promise<AdminVocabWord>;
  move: (id: string, move: VocabMoveName, rowVersion: number) => Promise<AdminVocabWord>;
};

/** Writes what was typed (if anything changed), then moves the status. `onSaved` sees every word the API returns. */
export const runVocabAction = async (
  api: VocabFormApi,
  action: VocabFormAction,
  word: AdminVocabWord | null,
  draft: VocabDraft,
  canSave: boolean,
  onSaved: (word: AdminVocabWord) => void,
): Promise<void> => {
  let current = word;
  if (!current) {
    // The draft has passed draftErrors, so the narrower field types hold.
    current = await api.create({ ...fieldsOf(draft), word: draft.word } as VocabNewWord);
    onSaved(current);
  } else if (canSave && action !== "hide" && isDirty(current, draft)) {
    current = await api.save(current.id, { ...fieldsOf(draft), rowVersion: current.rowVersion } as VocabEdit);
    onSaved(current);
  }
  if (action !== "save") onSaved(await api.move(current.id, action, current.rowVersion));
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** The word as it is now, out of a 409 body; null when the body is not one. */
export const conflictWord = (body: unknown): AdminVocabWord | null => {
  if (!isRecord(body) || typeof body.id !== "string" || typeof body.rowVersion !== "number" || typeof body.word !== "string") return null;
  // Everything but what the 409 adds to the word.
  return Object.fromEntries(Object.entries(body).filter(([key]) => key !== "message" && key !== "reason")) as AdminVocabWord;
};

/** The id of the word that already has this spelling, out of a 409 body. */
export const duplicateId = (body: unknown): string | null => (isRecord(body) && typeof body.existingId === "string" ? body.existingId : null);

export const VOCAB_LIST_PATH = "/admin/vocab";

/** The word an admin vocabulary address points at; null for the list and the new-word screen. */
export const wordIdFromPath = (pathname: string): string | null => {
  const id = pathname.startsWith(`${VOCAB_LIST_PATH}/`) ? pathname.slice(VOCAB_LIST_PATH.length + 1) : "";
  return id === "" || id === "new" ? null : decodeURIComponent(id);
};
