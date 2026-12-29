import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { VOCAB_LEVELS, adminVocabQuerySchema, type AdminVocabPage, type AdminVocabWord, type VocabLevel } from "@ielts/shared";
import { VOCAB_STORE, type VocabRow, type VocabStore } from "./vocab-store";

@Injectable()
export class VocabService {
  constructor(@Inject(VOCAB_STORE) private readonly store: VocabStore) {}

  async list(query: unknown): Promise<AdminVocabPage> {
    const parsed = adminVocabQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException({ errors: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
    }
    const { page, pageSize, ...filter } = parsed.data;
    const [{ rows, total }, counts] = await Promise.all([
      this.store.list(filter, { skip: (page - 1) * pageSize, take: pageSize }),
      this.store.countPublishedByLevel(),
    ]);
    const publishedByLevel = Object.fromEntries(VOCAB_LEVELS.map((level) => [level, counts[level] ?? 0])) as Record<VocabLevel, number>;
    return { items: await this.toWords(rows), total, page, pageSize, publishedByLevel };
  }

  async get(id: string): Promise<AdminVocabWord> {
    const row = await this.store.get(id);
    const [word] = row ? await this.toWords([row]) : [];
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
