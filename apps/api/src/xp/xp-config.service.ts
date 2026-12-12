import { BadRequestException, ConflictException, Inject, Injectable } from "@nestjs/common";
import { DIFFICULTIES, xpConfigUpdateSchema, type XpConfigAdmin, type XpValues } from "@ielts/shared";
import { CMS_STORE, type CmsStore, type XpConfigRow } from "../cms/cms-store";

/** Fields are exactly the four of the contract; an extra one is a 400 so a typo never passes silently. */
const strictUpdate = xpConfigUpdateSchema.strict();

const toDto = (row: XpConfigRow): XpConfigAdmin => ({
  easy: row.easy, medium: row.medium, hard: row.hard, rowVersion: row.rowVersion, updatedBy: row.updatedBy, updatedAt: row.updatedAt.toISOString(),
});
const valuesOf = (row: XpValues): XpValues => ({ easy: row.easy, medium: row.medium, hard: row.hard });
const same = (a: XpValues, b: XpValues): boolean => DIFFICULTIES.every((d) => a[d] === b[d]);

/** Reading and changing the XP table from `/admin/xp-config` (permission `xp.manage`, checked by the guard). */
@Injectable()
export class XpConfigService {
  constructor(@Inject(CMS_STORE) private readonly store: CmsStore) {}

  async get(): Promise<XpConfigAdmin> {
    return toDto(await this.store.getXpConfig());
  }

  /**
   * 400 with per-field errors (nothing saved), 409 with the newer config when `rowVersion` is stale,
   * 200 without a new version or audit line when nothing changes (also when a stale request asks for what is already saved).
   * A change writes one `xp.config.update` audit line with the old and new values in the same transaction.
   */
  async update(body: unknown, actorId: string): Promise<XpConfigAdmin> {
    const parsed = strictUpdate.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        errors: parsed.error.issues.map((i) => ({
          path: i.code === "unrecognized_keys" ? i.keys.join(",") : i.path.join(".") || "body",
          message: i.message,
        })),
      });
    }
    const { rowVersion, ...next } = parsed.data;
    const current = await this.store.getXpConfig();
    if (same(valuesOf(current), next)) return toDto(current);
    if (current.rowVersion !== rowVersion) throw new ConflictException(toDto(current));
    const saved = await this.store.updateXpConfig(rowVersion, next, actorId, {
      actorId, action: "xp.config.update", entity: "xp_config", entityId: "1", detail: { old: valuesOf(current), new: next },
    });
    if (!saved) {
      // Someone saved between our read and our write.
      const latest = await this.store.getXpConfig();
      if (same(valuesOf(latest), next)) return toDto(latest);
      throw new ConflictException(toDto(latest));
    }
    return toDto(saved);
  }
}
