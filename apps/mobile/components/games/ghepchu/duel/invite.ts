/** The link opens the web app; in the mobile app the friend types the code. */
export const inviteMessage = (code: string, webUrl: string | undefined): string => {
  const text = `Đấu Ghép chữ với mình nhé! Mã phòng: ${code}`;
  const base = webUrl?.trim().replace(/\/+$/, "");
  return base ? `${text}\nChơi trên web: ${base}/games/ghepchu/duel?code=${code}` : text;
};
