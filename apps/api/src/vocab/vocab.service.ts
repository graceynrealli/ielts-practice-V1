import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  VOCAB_LEVELS,
  adminVocabQuerySchema,
  hasPermission,
  isSpellable,
  topicsInputSchema,
  vocabImportSchema,
  type TopicList,
  type VocabImportResult,
  vocabMissing,
  vocabBulkSchema,
  vocabEditSchema,
  vocabNewWordSchema,
  vocabRowVersionSchema,
  type AdminVocabPage,
  type AdminVocabWord,
  type VocabBulkAction,
  type VocabBulkResult,
  type VocabLevel,
  type VocabStatus,
  type VocabWriteFailure,
} from "@ielts/shared";
import type { ZodError, ZodTypeAny, z } from "zod";
import { CMS_STORE, type CmsStore } from "../cms/cms-store";
import { PROGRAM_STORE, type ProgramStore } from "../programs/program-store";
import { VOCAB_STORE, type VocabAction, type VocabExpected, type VocabPatch, type VocabRow, type VocabStore } from "./vocab-store";

type Move = { from: readonly VocabStatus[]; action: VocabAction; patch: (actorId: string) => VocabPatch };
export type VocabMove = "submit" | "publish" | "hide";

/** The status changes, shared by the single-word and the bulk endpoints (spec R1, R6). */
const MOVES: Record<VocabMove | "review", Move> = {
  submit: { from: ["draft"], action: "vocab.submit", patch: () => ({ status: "in_review" }) },
  publish: { from: ["draft", "in_review"], action: "vocab.publish", patch: (actorId) => ({ status: "published", reviewedBy: actorId }) },
  hide: { from: ["published"], action: "vocab.hide", patch: () => ({ status: "draft" }) },
  review: { from: ["draft", "in_review", "published"], action: "vocab.review", patch: (actorId) => ({ reviewedBy: actorId }) },
};

const FAILURE_MESSAGES: Record<Exclude<VocabWriteFailure, "not_found" | "incomplete">, string> = {
  stale: "Từ này vừa được người khác sửa.",
  wrong_status: "Trạng thái hiện tại của từ không cho làm thao tác này.",
};

/** One entry per field; an unknown key is reported under its own name. */
const fieldErrors = (error: ZodError) =>
  error.issues.flatMap((issue) =>
    issue.code === "unrecognized_keys"
      ? issue.keys.map((key) => ({ path: [...issue.path, key].join("."), message: "Không được gửi trường này." }))
      : [{ path: issue.path.join("."), message: issue.message }],
  );

const parse = <S extends ZodTypeAny>(schema: S, input: unknown): z.output<S> => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new BadRequestException({ errors: fieldErrors(parsed.error) });
  return parsed.data;
};

/** Why `change` matched nothing, judged from the row as it is now. */
const failureOf = (current: VocabRow | null, rowVersion: number): VocabWriteFailure =>
  !current ? "not_found" : current.rowVersion !== rowVersion ? "stale" : "wrong_status";

@Injectable()
export class VocabService {
  constructor(
    @Inject(VOCAB_STORE) private readonly store: VocabStore,
    @Inject(CMS_STORE) private readonly cms: CmsStore,
    @Inject(PROGRAM_STORE) private readonly programs: ProgramStore,
  ) {}

  async list(query: unknown): Promise<AdminVocabPage> {
    const { page, pageSize, ...filter } = parse(adminVocabQuerySchema, query);
    const [{ rows, total }, counts] = await Promise.all([
      this.store.list(filter, { skip: (page - 1) * pageSize, take: pageSize }),
      this.store.countPublishedByLevel(),
    ]);
    const publishedByLevel = Object.fromEntries(VOCAB_LEVELS.map((level) => [level, counts[level] ?? 0])) as Record<VocabLevel, number>;
    return { items: await this.toWords(rows), total, page, pageSize, publishedByLevel };
  }

  async get(id: string): Promise<AdminVocabWord> {
    return this.toWord(await this.find(id));
  }

  async create(actorId: string, body: unknown): Promise<AdminVocabWord> {
    const word = parse(vocabNewWordSchema, body);
    await this.requireTopic(word.topic);
    const programIds = await this.knownPrograms(word.programIds);
    const result = await this.store.create({ ...word, programIds }, actorId);
    if ("existingId" in result) throw new ConflictException({ message: "Từ này đã có.", existingId: result.existingId });
    return this.toWord(result.row);
  }

  /** Which permission an edit needs depends on the word's status, so the controller cannot check it. */
  async edit(actorId: string, id: string, body: unknown): Promise<AdminVocabWord> {
    const current = await this.find(id);
    const live = current.status === "published";
    const permissions = await this.cms.permissionsOf(actorId);
    if (!hasPermission(permissions, "vocab.edit") && !hasPermission(permissions, "vocab.publish")) throw new ForbiddenException();
    // A late save is a conflict (AC8), even when the newer status also needs another permission.
    const sent = vocabEditSchema.safeParse(body);
    if (sent.success && sent.data.rowVersion !== current.rowVersion) return this.refuse(id, sent.data.rowVersion);
    if (!hasPermission(permissions, live ? "vocab.publish" : "vocab.edit")) throw new ForbiddenException();
    const { rowVersion, programIds, ...values } = parse(vocabEditSchema, body);
    // A live word stays filled in.
    const missing = live ? vocabMissing(values) : [];
    if (missing.length) throw new BadRequestException({ errors: missing });
    await this.requireTopic(values.topic);
    const fields: VocabPatch = { ...values, ...(programIds ? { programIds: await this.knownPrograms(programIds) } : {}) };
    // R7: a live word stays live and the editor vouches for it. R1a: otherwise it needs review again.
    const patch: VocabPatch = live ? { ...fields, reviewedBy: actorId } : { ...fields, status: "draft", reviewedBy: null };
    // Only the statuses the permission was checked for, in case the word is published meanwhile.
    const expected: VocabExpected = { rowVersion, statuses: live ? ["published"] : ["draft", "in_review"] };
    const row = await this.store.change(id, expected, patch, actorId, "vocab.update");
    return row ? this.toWord(row) : this.refuse(id, rowVersion);
  }

  async move(actorId: string, id: string, move: VocabMove, body: unknown): Promise<AdminVocabWord> {
    const { rowVersion } = parse(vocabRowVersionSchema, body);
    if (move !== "hide") {
      const current = await this.find(id);
      const missing = current.rowVersion === rowVersion ? vocabMissing(current) : [];
      if (missing.length) throw new BadRequestException({ errors: missing });
    }
    const row = await this.apply(actorId, id, move, rowVersion);
    return row ? this.toWord(row) : this.refuse(id, rowVersion);
  }

  /** Each word succeeds or fails on its own. */
  async bulk(actorId: string, body: unknown): Promise<VocabBulkResult> {
    const { action, items }: { action: VocabBulkAction; items: { id: string; rowVersion: number }[] } = parse(vocabBulkSchema, body);
    const result: VocabBulkResult = { done: [], failed: [] };
    for (const { id, rowVersion } of items) {
      const current = action === "publish" ? await this.store.get(id) : null;
      if (current?.rowVersion === rowVersion && vocabMissing(current).length) result.failed.push({ id, reason: "incomplete" });
      else if (await this.apply(actorId, id, action, rowVersion)) result.done.push(id);
      else result.failed.push({ id, reason: failureOf(await this.store.get(id), rowVersion) });
    }
    return result;
  }

  async topicList(): Promise<TopicList> {
    const [{ rowVersion, topics }, counts] = await Promise.all([this.store.topics(), this.store.countByTopic()]);
    return { rowVersion, topics: topics.map((t) => ({ ...t, wordCount: counts.get(t.key) ?? 0 })) };
  }

  async saveTopics(actorId: string, body: unknown): Promise<TopicList> {
    const { rowVersion, topics } = parse(topicsInputSchema, body);
    const [current, counts] = await Promise.all([this.store.topics(), this.store.countByTopic()]);
    const kept = new Set(topics.map((t) => t.key));
    const used = current.topics.filter((t) => !kept.has(t.key) && (counts.get(t.key) ?? 0) > 0);
    if (current.rowVersion === rowVersion && used.length) {
      throw new ConflictException({ reason: "in_use", message: `Không bỏ được chủ đề đang có từ: ${used.map((t) => t.name).join(", ")}.` });
    }
    if (!(await this.store.saveTopics(rowVersion, topics, actorId))) {
      throw new ConflictException({ reason: "stale", message: "Danh sách chủ đề vừa được người khác sửa, hãy tải lại." });
    }
    return this.topicList();
  }

  /** CSV rows: new words become drafts; words the store has, or the file repeats, are skipped (AC21). */
  async import(actorId: string, body: unknown): Promise<VocabImportResult> {
    const { dryRun, programId, rows } = parse(vocabImportSchema, body);
    if (programId !== null) await this.knownPrograms([programId]);
    const topics = new Set((await this.store.topics()).topics.map((t) => t.key));
    const checked = rows.map((row, index) => {
      // An empty cell means "not given".
      const given = Object.fromEntries(Object.entries(row).filter(([, value]) => value !== "" && value !== null));
      const parsed = vocabNewWordSchema.safeParse({ ...given, ...(programId === null ? {} : { programIds: [programId] }) });
      const errors = parsed.success ? [] : fieldErrors(parsed.error);
      if (parsed.success && parsed.data.topic !== null && !topics.has(parsed.data.topic)) errors.push({ path: "topic", message: "Không có chủ đề này." });
      return { index, word: typeof row["word"] === "string" ? row["word"].trim() : "", data: parsed.success && !errors.length ? parsed.data : null, errors };
    });
    const existing = await this.store.existingWords(checked.flatMap((r) => (r.data ? [r.data.word] : [])));
    const seen = new Set<string>();
    const result: VocabImportResult = { rows: [], created: 0 };
    for (const { index, word, data, errors } of checked) {
      if (!data) {
        result.rows.push({ index, word, action: "invalid", errors });
        continue;
      }
      const action = existing.has(data.word) ? "exists" : seen.has(data.word) ? "duplicate_in_file" : "create";
      seen.add(data.word);
      result.rows.push({ index, word: data.word, action, errors: [] });
      // The unique index still decides if someone added the word meanwhile.
      if (action === "create" && !dryRun && "row" in (await this.store.create(data, actorId))) result.created += 1;
    }
    return result;
  }

  private async requireTopic(key: string | null): Promise<void> {
    if (key === null || (await this.store.topics()).topics.some((t) => t.key === key)) return;
    throw new BadRequestException({ errors: [{ path: "topic", message: "Không có chủ đề này." }] });
  }

  private async knownPrograms(ids: readonly string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    const known = new Set((await this.programs.listPrograms()).map((p) => p.id));
    if (ids.some((id) => !known.has(id))) throw new BadRequestException({ errors: [{ path: "programIds", message: "Không có khoá này." }] });
    return [...new Set(ids)].sort();
  }

  private apply(actorId: string, id: string, move: VocabMove | "review", rowVersion: number): Promise<VocabRow | null> {
    const { from, action, patch } = MOVES[move];
    return this.store.change(id, { rowVersion, statuses: from }, patch(actorId), actorId, action);
  }

  private async find(id: string): Promise<VocabRow> {
    const row = await this.store.get(id);
    if (!row) throw new NotFoundException();
    return row;
  }

  /** Explains a write that did not happen: 404, or 409 carrying the word as it is now. */
  private async refuse(id: string, rowVersion: number): Promise<never> {
    const current = await this.find(id);
    const reason = failureOf(current, rowVersion) as keyof typeof FAILURE_MESSAGES;
    throw new ConflictException({ ...(await this.toWord(current)), reason, message: FAILURE_MESSAGES[reason] });
  }

  private async toWord(row: VocabRow): Promise<AdminVocabWord> {
    const [word] = await this.toWords([row]);
    if (!word) throw new NotFoundException();
    return word;
  }

  private async toWords(rows: readonly VocabRow[]): Promise<AdminVocabWord[]> {
    const reviewers = [...new Set(rows.flatMap((row) => row.reviewedBy ?? []))];
    const names = reviewers.length ? await this.store.userNames(reviewers) : new Map<string, string>();
    return rows.map(({ reviewedBy, updatedAt, ...row }) => ({
      ...row,
      spellable: isSpellable(row.word),
      // A reviewer whose account is gone still counts as reviewed, with no name to show.
      reviewedBy: reviewedBy === null ? null : { id: reviewedBy, name: names.get(reviewedBy) ?? "" },
      updatedAt: updatedAt.toISOString(),
    }));
  }
}
