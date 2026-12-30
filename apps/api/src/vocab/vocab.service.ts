import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  VOCAB_LEVELS,
  adminVocabQuerySchema,
  hasPermission,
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

const FAILURE_MESSAGES: Record<Exclude<VocabWriteFailure, "not_found">, string> = {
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
    const result = await this.store.create(parse(vocabNewWordSchema, body), actorId);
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
    const { rowVersion, ...fields } = parse(vocabEditSchema, body);
    // R7: a live word stays live and the editor vouches for it. R1a: otherwise it needs review again.
    const patch: VocabPatch = live ? { ...fields, reviewedBy: actorId } : { ...fields, status: "draft", reviewedBy: null };
    // Only the statuses the permission was checked for, in case the word is published meanwhile.
    const expected: VocabExpected = { rowVersion, statuses: live ? ["published"] : ["draft", "in_review"] };
    const row = await this.store.change(id, expected, patch, actorId, "vocab.update");
    return row ? this.toWord(row) : this.refuse(id, rowVersion);
  }

  async move(actorId: string, id: string, move: VocabMove, body: unknown): Promise<AdminVocabWord> {
    const { rowVersion } = parse(vocabRowVersionSchema, body);
    const row = await this.apply(actorId, id, move, rowVersion);
    return row ? this.toWord(row) : this.refuse(id, rowVersion);
  }

  /** Each word succeeds or fails on its own. */
  async bulk(actorId: string, body: unknown): Promise<VocabBulkResult> {
    const { action, items }: { action: VocabBulkAction; items: { id: string; rowVersion: number }[] } = parse(vocabBulkSchema, body);
    const result: VocabBulkResult = { done: [], failed: [] };
    for (const { id, rowVersion } of items) {
      if (await this.apply(actorId, id, action, rowVersion)) result.done.push(id);
      else result.failed.push({ id, reason: failureOf(await this.store.get(id), rowVersion) });
    }
    return result;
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
      // A reviewer whose account is gone still counts as reviewed, with no name to show.
      reviewedBy: reviewedBy === null ? null : { id: reviewedBy, name: names.get(reviewedBy) ?? "" },
      updatedAt: updatedAt.toISOString(),
    }));
  }
}
