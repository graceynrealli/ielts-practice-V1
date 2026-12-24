import { DUEL_CODE_LENGTH } from "@ielts/shared";

/** The link opens the web app; in the mobile app the friend types the code. */
export const inviteMessage = (code: string, webUrl: string | undefined): string => {
  const text = `Đấu Ghép chữ với mình nhé! Mã phòng: ${code}`;
  const base = webUrl?.trim().replace(/\/+$/, "");
  return base ? `${text}\nChơi trên web: ${base}/games/ghepchu/duel?code=${code}` : text;
};

/** The room code in what was typed or pasted: the code itself, the invite link or the whole invite message. */
export const extractCode = (text: string): string => {
  const found = /(?:[?&]code=|Mã phòng:\s*)([A-Za-z0-9]+)/i.exec(text)?.[1] ?? text;
  return found.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, DUEL_CODE_LENGTH);
};
