import { DUEL_CODE_LENGTH, type DuelGame } from "@ielts/shared";

import { DUEL_INFO } from "./info";

/** The link opens the web app; in the mobile app the friend types the code. */
export const inviteMessage = (code: string, webUrl: string | undefined, game: DuelGame = "ghepchu"): string => {
  const { name, webPath } = DUEL_INFO[game];
  // Apps of before know only Ghép chữ.
  const needsNewApp = game === "ghepchu" ? "" : "\nCần app bản mới nhất, hoặc chơi trên web.";
  const text = `Đấu ${name} với mình nhé! Mã phòng: ${code}${needsNewApp}`;
  const base = webUrl?.trim().replace(/\/+$/, "");
  return base ? `${text}\nChơi trên web: ${base}${webPath}?code=${code}` : text;
};

/** The room code in what was typed or pasted: the code itself, the invite link or the whole invite message. */
export const extractCode = (text: string): string => {
  const found = /(?:[?&]code=|Mã phòng:\s*)([A-Za-z0-9]+)/i.exec(text)?.[1] ?? text;
  return found.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, DUEL_CODE_LENGTH);
};
