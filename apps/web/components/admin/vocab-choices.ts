"use client";

import { VOCAB_TOPIC_LABELS } from "@ielts/shared";
import { useEffect, useState } from "react";
import { adminApi } from "../../lib/admin-api";

export type Choice = readonly [value: string, label: string];

/** Topics and programs for the word screens. The built-in topic names stand in until the list is read. */
export const useVocabChoices = (): { topics: Choice[]; programs: Choice[] } => {
  const [topics, setTopics] = useState<Choice[]>(() => Object.entries(VOCAB_TOPIC_LABELS));
  const [programs, setPrograms] = useState<Choice[]>([]);
  useEffect(() => {
    let live = true;
    const read = async () => {
      // Each on its own: the screen still works with the other one.
      await Promise.allSettled([
        (async () => {
          const list = await adminApi.topics();
          if (live) setTopics(list.topics.map((t) => [t.key, t.name] as const));
        })(),
        (async () => {
          const list = await adminApi.programs();
          if (live) setPrograms(list.map((p) => [p.id, p.name] as const));
        })(),
      ]);
    };
    void read();
    return () => {
      live = false;
    };
  }, []);
  return { topics, programs };
};
