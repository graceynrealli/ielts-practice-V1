"use client";

import type { ContinueItem } from "@ielts/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MeContent } from "../../lib/me-content";
import { useSessionUser } from "../../lib/use-session-user";
import { CardsIcon, MicIcon } from "../icons";
import { BlockError, BlockLoading } from "../me/block-states";
import { ContinueCard } from "../me/continue-card";
import { useCourseProgress } from "../me/use-course-progress";
import { useMeData, type Block } from "../me/use-me-data";
import { Mascot } from "../practice/mascot";
import { hasDefaultRoadmap, homeContinueState } from "./continue-state";
import "../me/me.css";
import "./home.css";

const TILES = [
  { href: "/phat-am", tone: "sky", Icon: MicIcon, name: "Phát âm", text: "Nghe mẫu từng âm" },
  { href: "/games", tone: "sun", Icon: CardsIcon, name: "Game", text: "Chơi để nhớ từ" },
] as const;

type ContentProps = { name: string | null; state: Block<ContinueItem[]>; onRetry: () => void };

/** The home page without its data: greeting, mascot, where to go on, and more practice. XP and streak are in the header. */
export const HomeContent = ({ name, state, onRetry }: ContentProps) => (
  <div className="home">
    <h1 className="home-hello">{name ? `Chào, ${name}` : "Chào bạn"}</h1>
    <div className="home-top">
      <div className="home-hero" aria-hidden="true">
        <Mascot mood="happy" size={200} />
      </div>
      {state.status === "error" ? (
        <BlockError onRetry={onRetry} />
      ) : state.status === "loading" ? (
        <BlockLoading label="tiến độ" />
      ) : (
        <ContinueCard items={state.data} />
      )}
    </div>
    <section className="home-more" aria-labelledby="home-more-title">
      <h2 id="home-more-title">Luyện thêm</h2>
      <ul className="home-tiles">
        {TILES.map(({ href, tone, Icon, name: title, text }) => (
          <li key={href}>
            <Link className="home-tile" data-tone={tone} href={href}>
              <span className="home-tile-ico" aria-hidden="true"><Icon /></span>
              <b>{title}</b>
              <span>{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  </div>
);

export const HomeView = ({ roadmaps, decks }: MeContent) => {
  const router = useRouter();
  const { source, progress, reload } = useMeData();
  const [attempt, setAttempt] = useState(0);
  const course = useCourseProgress(source, attempt);
  const user = useSessionUser();
  // Without a roadmap, retrying must reload the server-rendered page, not just the client data.
  const retry = () => {
    if (!hasDefaultRoadmap(roadmaps)) return router.refresh();
    setAttempt((n) => n + 1);
    reload();
  };

  return <HomeContent name={user?.name ?? null} state={homeContinueState({ roadmaps, decks, progress, course })} onRetry={retry} />;
};
