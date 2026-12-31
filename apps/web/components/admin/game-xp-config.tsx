"use client";

import { ApiError, MEMORY_RULES, memoryStage, type GameXpConfigAdmin } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { adminApi, Conflict, gameXpConflictConfig, UnexpectedResponse, ValidationFailed } from "../../lib/admin-api";
import {
  describeGameXpChanges, GAME_XP_GAMES, MODE_LABEL, modesFor, parseGameXpForm, RULE_SIDE_LABEL, serverGameXpErrors, sideOf,
  toGameXpFormText, WORD_SEARCH_LEVEL_FIELDS, type GameXpErrors, type GameXpFormText, type RuleKey, type RuleText,
} from "../../lib/game-xp-form";
import { hasRowVersionError } from "../../lib/xp-form";
import { useCan } from "./admin-shell";
import { ChangeSummary } from "./change-summary";
import { SelectField } from "./fields";

type Load = { status: "loading" } | { status: "error"; forbidden: boolean } | { status: "ready"; stored: GameXpConfigAdmin };

const TextInput = ({ label, value, error, errorId, onChange }: {
  label: string; value: string; error: string | undefined; errorId: string; onChange: (value: string) => void;
}) => (
  <div className="adm-xp-row">
    <label className="field adm-field adm-narrow">
      <span>{label}</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
    {error && <p id={errorId} className="adm-field-error" role="alert">{error}</p>}
  </div>
);

/** How one game pays, for solo play or for a match. */
const RuleFields = ({ ruleKey, unit, rule, errors, onChange }: {
  ruleKey: RuleKey; unit: string; rule: RuleText; errors: GameXpErrors; onChange: (rule: RuleText, field?: string) => void;
}) => {
  const input = (path: string, label: string, value: string, change: (value: string) => RuleText) => {
    const full = `games.${ruleKey}.${path}`;
    return <TextInput key={path} label={label} value={value} error={errors[full]} errorId={`${full}-error`} onChange={(v) => onChange(change(v), full)} />;
  };
  return (
    <fieldset className="adm-list">
      <legend>{RULE_SIDE_LABEL[sideOf(ruleKey)]}</legend>
      <SelectField
        label="Cách tính"
        value={rule.mode}
        options={modesFor(ruleKey).map((mode) => ({ value: mode, label: MODE_LABEL[mode] }))}
        onChange={(mode) => onChange({ ...rule, mode })}
      />
      {rule.mode === "per_word" && (
        <>
          {input("xp", "Số XP mỗi lần cộng", rule.xp, (xp) => ({ ...rule, xp }))}
          {input("every", `Cứ đúng bao nhiêu ${unit} thì được cộng XP`, rule.every, (every) => ({ ...rule, every }))}
          {input("max", "XP tối đa một ván (để trống là không giới hạn)", rule.max, (max) => ({ ...rule, max }))}
        </>
      )}
      {rule.mode === "per_round" && input("xp", "Số XP mỗi ván đạt yêu cầu", rule.roundXp, (roundXp) => ({ ...rule, roundXp }))}
      {rule.mode === "per_level" && ruleKey === "memory.solo" && (
        <>
          <p className="muted">Người chơi được cộng XP của từng bàn đã vượt qua.</p>
          {Array.from({ length: MEMORY_RULES.maxBoards }, (_, i) =>
            input(`boards.${i}`, `Bàn ${i + 1} (${memoryStage(i).pairs} ${unit})`, rule.boards[i] ?? "", (value) => ({
              ...rule, boards: rule.boards.map((board, j) => (j === i ? value : board)),
            })),
          )}
        </>
      )}
      {rule.mode === "per_level" && ruleKey === "wordsearch.solo" && (
        <>
          <p className="muted">XP theo độ khó, khi người chơi tìm đủ từ.</p>
          {WORD_SEARCH_LEVEL_FIELDS.map(({ key, label }) =>
            input(`levels.${key}`, label, rule.levels[key], (value) => ({ ...rule, levels: { ...rule.levels, [key]: value } })),
          )}
        </>
      )}
    </fieldset>
  );
};

/** The "XP trò chơi" screen, `/admin/xp/games` (FEAT-032, FEAT-038). Renders nothing without `xp.manage`. */
export const GameXpConfig = () => {
  const allowed = useCan("xp.manage");
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [text, setText] = useState<GameXpFormText | null>(null);
  const [errors, setErrors] = useState<GameXpErrors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  /** Set on a 409: the newer config the other person saved. */
  const [conflict, setConflict] = useState<{ newer: GameXpConfigAdmin | null } | null>(null);

  const apply = useCallback((stored: GameXpConfigAdmin) => {
    setLoad({ status: "ready", stored });
    setText(toGameXpFormText(stored.config));
    setErrors({});
    setConflict(null);
    setMessage(null);
  }, []);

  /** `notice` stays on screen once the config has arrived. */
  const fetchConfig = useCallback((notice: string | null = null) => {
    setLoad({ status: "loading" });
    adminApi.gameXpConfig().then((stored) => {
      apply(stored);
      setMessage(notice);
    }).catch((error: unknown) => setLoad({ status: "error", forbidden: error instanceof ApiError && error.status === 403 }));
  }, [apply]);

  useEffect(() => {
    if (allowed) fetchConfig();
  }, [allowed, fetchConfig]);

  if (!allowed) return null;
  if (load.status === "error") {
    return (
      <div>
        <p className="empty" role="alert">{load.forbidden ? "Bạn chưa được cấp quyền xem XP trò chơi." : "Không tải được XP trò chơi."}</p>
        {!load.forbidden && <button type="button" className="btn" onClick={() => fetchConfig()}>Thử lại</button>}
      </div>
    );
  }
  if (load.status === "loading" || !text) {
    return (
      <div aria-busy="true" aria-label="Đang tải XP trò chơi">
        <div className="adm-card">{GAME_XP_GAMES.map((game) => <div key={game.id} className="lv-skeleton" aria-hidden="true" />)}</div>
      </div>
    );
  }

  const { stored } = load;
  /** `field` is the input that changed; without it (a new mode) every error of the old inputs goes. */
  const edit = (next: GameXpFormText, field?: string) => {
    setText(next);
    setErrors((cur) => (field ? { ...cur, [field]: undefined } : {}));
    setSaved(false);
    setMessage(null);
  };

  const save = async () => {
    const result = parseGameXpForm(text, stored.rowVersion);
    setSaved(false);
    if (!result.ok) {
      setErrors(result.errors);
      setMessage("Có ô chưa hợp lệ, chưa lưu gì.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      apply(await adminApi.saveGameXpConfig(result.body));
      setSaved(true);
    } catch (error) {
      if (error instanceof Conflict) {
        setConflict({ newer: gameXpConflictConfig(error) });
        setMessage("Có người vừa sửa XP trò chơi.");
      } else if (error instanceof ValidationFailed) {
        if (hasRowVersionError(error.errors)) {
          setConflict({ newer: null });
          setMessage("Cấu hình đã đổi từ lúc bạn mở trang. Tải lại rồi nhập lại giá trị.");
        } else {
          setErrors(serverGameXpErrors(error.errors));
          setMessage("Giá trị chưa hợp lệ, chưa lưu gì.");
        }
      } else if (error instanceof UnexpectedResponse) {
        // The server answered OK, so the save may have gone through: show what is stored instead of claiming failure.
        fetchConfig("Chưa đọc được phản hồi của máy chủ, nên chưa rõ đã lưu hay chưa. Đã tải lại giá trị đang dùng, hãy kiểm tra.");
      } else {
        setMessage("Không lưu được. Kiểm tra mạng rồi thử lại. Giá trị bạn nhập vẫn còn đó.");
      }
    } finally {
      setBusy(false);
    }
  };

  /** Keep what I typed but work from the newer version, so the next save is not a conflict again. */
  const reapply = () => {
    if (!conflict?.newer) return;
    setLoad({ status: "ready", stored: conflict.newer });
    setConflict(null);
    setMessage(null);
  };

  const newer = conflict?.newer ?? null;
  const parsed = parseGameXpForm(text, stored.rowVersion);
  const changes = parsed.ok ? describeGameXpChanges(stored.config, parsed.body.config) : [];
  const unchanged = parsed.ok && changes.length === 0;

  return (
    <div>
      <p className="muted">
        XP người học nhận khi chơi game. Thay đổi áp dụng cho ván kết thúc sau khi lưu (chậm nhất 30 giây), các ván đã chơi giữ nguyên.
      </p>
      <form noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <fieldset className="adm-fieldset" disabled={busy}>
          <div className="adm-card">
            <TextInput label="Trần XP game mỗi ngày" value={text.dailyCap} error={errors["dailyCap"]} errorId="game-xp-cap-error" onChange={(dailyCap) => edit({ ...text, dailyCap }, "dailyCap")} />
            <p className="muted">Số XP nhiều nhất một người nhận từ các ván game trong một ngày. Thưởng ván đầu ngày chỉ nằm trong trần khi bạn tích ô bên dưới.</p>
            <TextInput label="Thưởng ván đầu ngày (XP)" value={text.firstWinXp} error={errors["firstWin.xp"]} errorId="game-xp-first-win-error" onChange={(firstWinXp) => edit({ ...text, firstWinXp }, "firstWin.xp")} />
            <p className="muted">Mỗi người nhận một lần mỗi ngày, chung cho mọi game. Nhập 0 để tắt.</p>
            <label className="adm-check">
              <input type="checkbox" checked={text.countsTowardCap} onChange={(e) => edit({ ...text, countsTowardCap: e.target.checked }, "firstWin.countsTowardCap")} />
              <span>Tính thưởng vào trần ngày</span>
            </label>
          </div>
          {GAME_XP_GAMES.map((game) => (
            <fieldset key={game.id} className="adm-card adm-xp-game">
              <legend><strong>{game.label}</strong></legend>
              {game.rules.map((key) => (
                <RuleFields
                  key={key}
                  ruleKey={key}
                  unit={game.unit}
                  rule={text.rules[key]}
                  errors={errors}
                  onChange={(rule, field) => edit({ ...text, rules: { ...text.rules, [key]: rule } }, field)}
                />
              ))}
            </fieldset>
          ))}
        </fieldset>
        <ChangeSummary changes={changes} />
        <div className="adm-actions">
          <button type="submit" className="btn" disabled={busy}>{busy ? "Đang lưu…" : "Lưu XP trò chơi"}</button>
          {saved && <span className="adm-ok" role="status">Đã lưu</span>}
          {!saved && unchanged && !message && <span className="muted">Chưa có thay đổi.</span>}
        </div>
        <p className="muted">
          {stored.updatedAt
            ? `Cập nhật lần cuối: ${new Date(stored.updatedAt).toLocaleString("vi-VN")}.`
            : "Chưa lưu lần nào, đang dùng giá trị mặc định."}
        </p>
      </form>

      {message && !conflict && <p role="alert" className="adm-error">{message}</p>}
      {conflict && (
        <div className="adm-error" role="alert">
          <p>{message ?? "Có người vừa sửa XP trò chơi."}</p>
          {newer && (
            <>
              <p>Người đó đã đổi:</p>
              <ul>{describeGameXpChanges(stored.config, newer.config).map((line) => <li key={line}>{line}</li>)}</ul>
              <p>Nếu giữ giá trị của bạn rồi lưu, các thay đổi trên sẽ bị ghi đè.</p>
            </>
          )}
          <div className="adm-actions">
            {newer
              ? <button type="button" className="btn btn-secondary btn-small" onClick={() => apply(newer)}>Tải giá trị mới (bỏ thay đổi của bạn)</button>
              : <button type="button" className="btn btn-secondary btn-small" onClick={() => fetchConfig()}>Tải lại</button>}
            {newer && <button type="button" className="btn btn-secondary btn-small" onClick={reapply}>Giữ giá trị của tôi</button>}
          </div>
        </div>
      )}
    </div>
  );
};
