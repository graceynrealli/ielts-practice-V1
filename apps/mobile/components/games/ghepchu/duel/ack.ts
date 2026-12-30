import type { DuelSessionReply } from "@ielts/shared";

import { ackMessage } from "../../duel/messages";

/** Ghép chữ speaks of words. */
export const ghepChuAckMessage = (reply: DuelSessionReply): string | null => ackMessage(reply, { WRONG_ROUND: "Từ này đã qua rồi." });
