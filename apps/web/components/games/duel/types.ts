import type { DuelCreateRoom, DuelRoomView, DuelSession } from "@ielts/shared";
import type { ComponentType, ReactNode } from "react";

/** The plug of one game's screens into the duel frame (FEAT-029 T2). */

/** Everything from the end of the countdown to the result. */
export type DuelMatchProps<V extends DuelRoomView = DuelRoomView> = {
  view: V;
  /** `session.move(event, key, body)` sends a game's own moves. */
  session: DuelSession<V>;
  clockOffset: number;
  online: boolean;
  /** Leaves at once: for a finished match. */
  onLeave: () => void;
  /** Asks first: leaving a running match loses it. */
  onAskLeave: () => void;
  /** The frame's confirm dialog; render it inside the screen's root element. */
  dialog: ReactNode;
  /** Back to the waiting room, once the opponent has walked out. */
  onWaitingRoom: () => void;
};

export type DuelOptionsProps<O> = { value: O; onChange: (value: O) => void };

export type DuelGameUi<V extends DuelRoomView = DuelRoomView, O = unknown> = {
  title: string;
  tagline: string;
  /** Topic keys a room can be made of; "Trộn tất cả" is always offered. */
  loadTopics: () => Promise<string[]>;
  /** What the creator picks besides the topic, shown under it. */
  Options: ComponentType<DuelOptionsProps<O>> | null;
  defaultOptions: O;
  createInput: (topic: string | null, options: O) => DuelCreateRoom;
  /** One line about the room, in the waiting room. */
  settingsSummary: (view: V, topicName: string) => string;
  rulesText: string;
  /** When leaving a running match does not count as a loss. */
  leaveWarning: string;
  Match: ComponentType<DuelMatchProps<V>>;
};

/** The registry holds packages of different views. The server only ever sends a package its own game's view. */
export const defineDuelUi = <V extends DuelRoomView, O>(ui: DuelGameUi<V, O>): DuelGameUi => ui as unknown as DuelGameUi;
