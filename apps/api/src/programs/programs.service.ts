import { randomUUID } from "node:crypto";
import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  groupsInputSchema,
  levelScaleInputSchema,
  placementsInputSchema,
  programCreateSchema,
  programUpdateSchema,
  unitOrderSchema,
  unitTypeSchema,
  type LevelScale,
  type Permission,
  type Program,
  type ProgramDetail,
  type Unit,
  type UnitPlacement,
  type UnitRef,
  type UnitStatus,
  type UnitType,
} from "@ielts/shared";
import type { ZodTypeAny, z } from "zod";
import { CMS_STORE, type CmsStore, type LessonRow } from "../cms/cms-store";
import { statusOf } from "../course/course.service";
import { COURSE_STORE, type CourseRow, type CourseStore } from "../course/course-store";
import { LessonsService } from "../lessons/lessons.service";
import { PROGRAM_STORE, type ProgramRow, type ProgramStore, type ScaleRow, type UnitRow } from "./program-store";

const STALE = "Người khác vừa sửa, hãy tải lại trang";

const invalid = (path: string, message: string) => new BadRequestException({ errors: [{ path, message }] });
const parse = <S extends ZodTypeAny>(schema: S, input: unknown): z.output<S> => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new BadRequestException({ errors: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
  }
  return parsed.data;
};
const repeated = (values: readonly string[]): boolean => new Set(values).size !== values.length;
/** Ids are kebab-case; anything else (such as a NUL byte) would reach the database and fail there as a 500. */
const assertId = (id: string): void => {
  if (!/^[a-z0-9-]+$/.test(id)) throw new NotFoundException();
};

const keyOf = ({ type, id }: UnitRef): string => `${type}:${id}`;
const refOf = (unit: UnitRow): UnitRef => ({ type: unit.type, id: unit.unitId });

/** What the rules need to know about a lesson or a card lesson. */
type Facts = { title: string; status: UnitStatus; published: boolean; rowVersion: number | null; deckId: string | null };

const PERMISSIONS: Record<UnitType, { read: Permission; edit: Permission; publish: Permission }> = {
  lesson: { read: "lesson.read_draft", edit: "lesson.edit", publish: "lesson.publish" },
  cards: { read: "vocab.read", edit: "vocab.edit", publish: "vocab.publish" },
};

@Injectable()
export class ProgramsService {
  constructor(
    @Inject(PROGRAM_STORE) private readonly store: ProgramStore,
    @Inject(CMS_STORE) private readonly cms: CmsStore,
    @Inject(COURSE_STORE) private readonly course: CourseStore,
    private readonly lessons: LessonsService,
  ) {}

  // ---- Programs -----------------------------------------------------------------------------------

  async list(userId: string): Promise<Program[]> {
    await this.requireReader(userId);
    const [programs, units] = await Promise.all([this.store.listPrograms(), this.store.listUnits()]);
    return programs.map((p) => ({ ...p, unitCount: units.filter((u) => u.programId === p.id).length }));
  }

  async detail(userId: string, programId: string): Promise<ProgramDetail> {
    await this.requireReader(userId);
    return this.load(programId);
  }

  async create(actorId: string, body: unknown): Promise<ProgramDetail> {
    const input = parse(programCreateSchema, body);
    await this.requireScale(input.levelScaleId);
    const sortOrder = input.sortOrder ?? Math.max(0, ...(await this.store.listPrograms()).map((p) => p.sortOrder)) + 1;
    if (!(await this.store.createProgram({ ...input, sortOrder }))) throw invalid("id", "Mã khoá đã có");
    await this.audit(actorId, "program.create", "program", input.id);
    return this.load(input.id);
  }

  async update(actorId: string, programId: string, body: unknown): Promise<ProgramDetail> {
    const { rowVersion, ...input } = parse(programUpdateSchema, body);
    const current = await this.require(programId);
    await this.requireScale(input.levelScaleId);
    if (input.levelScaleId !== current.levelScaleId) {
      const units = await this.store.listUnits({ programId });
      if (units.some((u) => u.levelCode !== null)) throw invalid("levelScaleId", "Khoá còn bài đang xếp theo trình độ của thang hiện tại");
    }
    const patch = { ...input, sortOrder: input.sortOrder ?? current.sortOrder };
    if (!(await this.store.updateProgram(programId, rowVersion, patch))) throw new ConflictException(STALE);
    await this.audit(actorId, "program.update", "program", programId);
    await this.lessons.refresh();
    return this.load(programId);
  }

  async remove(actorId: string, programId: string): Promise<void> {
    const program = await this.require(programId);
    if (program.system) throw new ConflictException("Không xoá được khoá có sẵn của hệ thống");
    const unitCount = (await this.store.listUnits({ programId })).length;
    if (unitCount > 0) throw new ConflictException({ message: "Khoá còn bài, hãy chuyển bài đi trước", unitCount });
    await this.store.deleteProgram(programId);
    await this.audit(actorId, "program.delete", "program", programId);
  }

  async saveGroups(actorId: string, programId: string, body: unknown): Promise<ProgramDetail> {
    const { rowVersion, groups } = parse(groupsInputSchema, body);
    const program = await this.require(programId);
    if (program.rowVersion !== rowVersion) throw new ConflictException(STALE);
    if (repeated(groups.map((g) => g.code))) throw invalid("groups", "Có hai nhóm trùng mã");
    if (repeated(groups.flatMap((g) => (g.id ? [g.id] : [])))) throw invalid("groups", "Một nhóm xuất hiện hai lần");

    const current = await this.store.listGroups(programId);
    for (const [index, group] of groups.entries()) {
      if (!group.id) continue;
      const found = current.find((g) => g.id === group.id);
      if (!found) throw invalid(`groups.${index}.id`, "Nhóm không thuộc khoá này");
      if (found.code !== group.code) throw invalid(`groups.${index}.code`, "Không đổi được mã nhóm");
    }
    const removed = current.filter((g) => !groups.some((next) => next.id === g.id)).map((g) => g.id);
    const unitCount = (await this.store.listUnits({ programId })).filter((u) => removed.includes(u.groupId)).length;
    if (unitCount > 0) throw new ConflictException({ message: "Nhóm còn bài, hãy chuyển bài đi trước", unitCount });

    if (!(await this.store.saveGroups(programId, rowVersion, groups))) throw new ConflictException(STALE);
    await this.audit(actorId, "program.groups", "program", programId);
    return this.load(programId);
  }

  // ---- Content of a program -----------------------------------------------------------------------

  async units(userId: string, programId: string): Promise<Unit[]> {
    const granted = await this.requireReader(userId);
    await this.require(programId);
    const units = (await this.store.listUnits({ programId })).filter((u) => granted.includes(PERMISSIONS[u.type].read));
    const facts = await this.factsOf(units.map(refOf));
    const order = (await this.store.listGroups(programId)).map((g) => g.id);
    return units
      .flatMap((u) => {
        const found = facts.get(keyOf(refOf(u)));
        if (!found) return [];
        const { title, status, rowVersion } = found;
        return [{ type: u.type, id: u.unitId, title, groupId: u.groupId, levelCode: u.levelCode, position: u.position, status, rowVersion }];
      })
      .sort((a, b) => order.indexOf(a.groupId) - order.indexOf(b.groupId) || a.position - b.position || a.id.localeCompare(b.id));
  }

  async order(userId: string, programId: string, groupId: string, body: unknown): Promise<void> {
    const granted = await this.cms.permissionsOf(userId);
    // Before anything is read, as in place(): no edit or publish right, no answer about what exists.
    if (!Object.values(PERMISSIONS).some((r) => granted.includes(r.edit) || granted.includes(r.publish))) throw new ForbiddenException();
    const { units } = parse(unitOrderSchema, body);
    await this.require(programId);
    const current = (await this.store.listUnits({ programId })).filter((u) => u.groupId === groupId);
    const keys = units.map(keyOf);
    if (repeated(keys) || keys.length !== current.length || current.some((u) => !keys.includes(keyOf(refOf(u))))) {
      throw new ConflictException("Danh sách bài trong nhóm đã đổi, hãy tải lại trang");
    }
    const moved = current.filter((u) => keys.indexOf(keyOf(refOf(u))) + 1 !== u.position);
    if (moved.length === 0) return;
    const facts = await this.factsOf(moved.map(refOf));
    for (const unit of moved) this.requireMove(granted, unit.type, facts.get(keyOf(refOf(unit)))?.published ?? true);
    await this.store.setOrder(programId, groupId, units);
    await this.audit(userId, "program.order", "program", programId, { groupId });
    await this.lessons.refresh();
  }

  async placements(userId: string, type: string, unitId: string): Promise<UnitPlacement[]> {
    const ref = this.unitRef(type, unitId);
    const granted = await this.cms.permissionsOf(userId);
    if (!granted.includes(PERMISSIONS[ref.type].read)) throw new ForbiddenException();
    await this.requireFacts(ref);
    return this.placementsOf(ref);
  }

  async place(userId: string, type: string, unitId: string, body: unknown): Promise<UnitPlacement[]> {
    const ref = this.unitRef(type, unitId);
    const granted = await this.cms.permissionsOf(userId);
    // Before anything is read: someone who may neither edit nor publish learns nothing from the answer.
    const rights = PERMISSIONS[ref.type];
    if (!granted.includes(rights.edit) && !granted.includes(rights.publish)) throw new ForbiddenException();
    const { placements } = parse(placementsInputSchema, body);
    const facts = await this.requireFacts(ref);
    if (repeated(placements.map((p) => p.programId))) throw invalid("placements", "Mỗi khoá chỉ xếp một chỗ");

    const [programs, scales, current] = await Promise.all([this.store.listPrograms(), this.store.listScales(), this.store.listUnits({ unit: ref })]);
    const next: Omit<UnitRow, "type" | "unitId">[] = [];
    let changed = placements.length !== current.length;
    let origin: string | undefined;
    for (const [index, { programId, groupId, levelCode }] of placements.entries()) {
      const program = programs.find((p) => p.id === programId);
      if (!program) throw invalid(`placements.${index}.programId`, "Không có khoá này");
      const group = (await this.store.listGroups(programId)).find((g) => g.id === groupId);
      if (!group) throw invalid(`placements.${index}.groupId`, "Nhóm không thuộc khoá");
      const scale = scales.find((s) => s.id === program.levelScaleId);
      if (levelCode !== null && !scale?.levels.some((l) => l.code === levelCode)) {
        throw invalid(`placements.${index}.levelCode`, "Trình độ không có trong thang của khoá");
      }
      const same = current.find((u) => u.programId === programId && u.groupId === groupId);
      if (!same || same.levelCode !== levelCode) changed = true;
      const position = same?.position ?? Math.max(0, ...(await this.store.listUnits({ programId })).filter((u) => u.groupId === groupId).map((u) => u.position)) + 1;
      next.push({ programId, groupId, levelCode, position });
    }
    if (ref.type === "cards") {
      // A card lesson lives in the deck of one group (R12); it may be linked elsewhere but not taken out of it.
      for (const unit of current) {
        const group = (await this.store.listGroups(unit.programId)).find((g) => g.id === unit.groupId);
        if (group?.deckId === facts.deckId) origin = `${unit.programId}/${unit.groupId}/${unit.levelCode}`;
      }
      if (origin && !next.some((p) => `${p.programId}/${p.groupId}/${p.levelCode}` === origin)) {
        throw invalid("placements", "Không đổi được nhóm và trình độ gốc của bài thẻ");
      }
    }
    if (changed) {
      this.requireMove(granted, ref.type, facts.published);
      await this.store.replacePlacements(ref, next);
      await this.audit(userId, "program.placements", ref.type, ref.id, { placements: next.map((p) => `${p.programId}/${p.levelCode ?? ""}`) });
      await this.lessons.refresh();
    }
    return this.placementsOf(ref);
  }

  // ---- Level scales -------------------------------------------------------------------------------

  async scales(userId: string): Promise<LevelScale[]> {
    await this.requireReader(userId);
    return this.scaleList();
  }

  async createScale(actorId: string, body: unknown): Promise<LevelScale> {
    const input = parse(levelScaleInputSchema, body);
    if (repeated(input.levels.map((l) => l.code))) throw invalid("levels", "Có hai mức trùng mã");
    const id = input.id ?? randomUUID();
    if (!(await this.store.createScale({ id, name: input.name, levels: input.levels }))) throw invalid("id", "Mã thang đã có");
    await this.audit(actorId, "level_scale.create", "level_scale", id);
    return this.loadScale(id);
  }

  async updateScale(actorId: string, scaleId: string, body: unknown): Promise<LevelScale> {
    const input = parse(levelScaleInputSchema, body);
    if (input.rowVersion === undefined) throw invalid("rowVersion", "Thiếu rowVersion");
    if (repeated(input.levels.map((l) => l.code))) throw invalid("levels", "Có hai mức trùng mã");
    const current = await this.loadScale(scaleId);
    if (current.rowVersion !== input.rowVersion) throw new ConflictException(STALE);
    const unitCount = current.levels
      .filter((level) => !input.levels.some((next) => next.code === level.code))
      .reduce((sum, level) => sum + level.unitCount, 0);
    if (unitCount > 0) throw new ConflictException({ message: "Mức đang được dùng, hãy chuyển bài sang mức khác trước", unitCount });
    const changed = await this.store.updateScale(scaleId, input.rowVersion, { name: input.name, levels: input.levels });
    if (!changed) throw new ConflictException(STALE);
    await this.audit(actorId, "level_scale.update", "level_scale", scaleId);
    return this.loadScale(scaleId);
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  private async requireReader(userId: string): Promise<Permission[]> {
    const granted = await this.cms.permissionsOf(userId);
    if (!["lesson.read_draft", "vocab.read", "program.manage"].some((p) => granted.includes(p as Permission))) throw new ForbiddenException();
    return granted;
  }

  private requireMove(granted: readonly Permission[], type: UnitType, published: boolean): void {
    const needed = published ? PERMISSIONS[type].publish : PERMISSIONS[type].edit;
    if (!granted.includes(needed)) throw new ForbiddenException("Đổi vị trí bài đang xuất bản cần quyền xuất bản");
  }

  private async require(programId: string): Promise<ProgramRow> {
    assertId(programId);
    const found = (await this.store.listPrograms()).find((p) => p.id === programId);
    if (!found) throw new NotFoundException();
    return found;
  }

  private async load(programId: string): Promise<ProgramDetail> {
    const program = await this.require(programId);
    const [groups, units] = await Promise.all([this.store.listGroups(programId), this.store.listUnits({ programId })]);
    return {
      ...program,
      unitCount: units.length,
      groups: groups.map(({ id, code, name, description }) => ({ id, code, name, description, unitCount: units.filter((u) => u.groupId === id).length })),
    };
  }

  private async requireScale(scaleId: string | null): Promise<void> {
    if (scaleId !== null && !(await this.store.listScales()).some((s) => s.id === scaleId)) throw invalid("levelScaleId", "Không có thang này");
  }

  private async scaleList(): Promise<LevelScale[]> {
    const [scales, programs, units] = await Promise.all([this.store.listScales(), this.store.listPrograms(), this.store.listUnits()]);
    const count = (scale: ScaleRow, code: string): number =>
      units.filter((u) => u.levelCode === code && programs.find((p) => p.id === u.programId)?.levelScaleId === scale.id).length;
    return scales.map((scale) => ({ ...scale, levels: scale.levels.map((l) => ({ ...l, unitCount: count(scale, l.code) })) }));
  }

  private async loadScale(scaleId: string): Promise<LevelScale> {
    const found = (await this.scaleList()).find((s) => s.id === scaleId);
    if (!found) throw new NotFoundException();
    return found;
  }

  private unitRef(type: string, id: string): UnitRef {
    const parsed = unitTypeSchema.safeParse(type);
    if (!parsed.success) throw new NotFoundException();
    assertId(id);
    return { type: parsed.data, id };
  }

  private async placementsOf(ref: UnitRef): Promise<UnitPlacement[]> {
    return (await this.store.listUnits({ unit: ref })).map(({ programId, groupId, levelCode, position }) => ({ programId, groupId, levelCode, position }));
  }

  private async lessonFacts(row: LessonRow): Promise<Facts | null> {
    const latest = (await this.cms.listVersions(row.id)).at(-1);
    if (!latest) return null;
    const title = (latest.content as { title?: unknown }).title;
    const published = row.publishedNumber !== null;
    let status: UnitStatus = latest.status === "in_review" ? "in_review" : "draft";
    if (published) status = latest.status === "published" ? "published" : "published_with_draft";
    if (row.archived) status = "archived";
    return { title: typeof title === "string" ? title : row.id, status, published, rowVersion: null, deckId: null };
  }

  private cardFacts(row: CourseRow): Facts {
    return {
      title: row.draftTitle ?? row.publishedTitle ?? "",
      status: statusOf(row),
      published: row.publishedCards !== null,
      rowVersion: row.rowVersion,
      deckId: row.deckId,
    };
  }

  private async factsOf(refs: readonly UnitRef[]): Promise<Map<string, Facts>> {
    const facts = new Map<string, Facts>();
    const wanted = new Set(refs.map(keyOf));
    if (refs.some((r) => r.type === "lesson")) {
      const rows = (await this.cms.listLessons()).filter((row) => wanted.has(`lesson:${row.id}`));
      await Promise.all(
        rows.map(async (row) => {
          const found = await this.lessonFacts(row);
          if (found) facts.set(`lesson:${row.id}`, found);
        }),
      );
    }
    if (refs.some((r) => r.type === "cards")) {
      for (const deck of await this.course.listDecks()) {
        for (const row of deck.lessons) facts.set(`cards:${row.id}`, this.cardFacts(row));
      }
    }
    return facts;
  }

  private async requireFacts(ref: UnitRef): Promise<Facts> {
    if (ref.type === "cards") {
      const row = await this.course.getLesson(ref.id);
      if (!row) throw new NotFoundException();
      return this.cardFacts(row);
    }
    const row = await this.cms.getLesson(ref.id);
    const found = row && (await this.lessonFacts(row));
    if (!found) throw new NotFoundException();
    return found;
  }

  private async audit(actorId: string, action: string, entity: string, entityId: string, detail?: Record<string, unknown>): Promise<void> {
    await this.cms.appendAudit({ actorId, action, entity, entityId, ...(detail ? { detail } : {}) });
  }
}
