"use client";

import { continueItems, levelProgress, VN_TZ_OFFSET_MINUTES } from "@ielts/shared";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import type { MeContent } from "../../lib/me-content";
import { currentLevelValue } from "../../lib/me-summary";
import { useSettings } from "../../lib/settings";
import { DEFAULT_TRACK } from "../../lib/tracks";
import { useActivity } from "../../lib/use-activity";
import { useIsAdmin } from "../../lib/use-is-admin";
import { useSessionUser } from "../../lib/use-session-user";
import { BoltIcon, ChartIcon, ClockIcon, GridIcon, LogoutIcon, ShieldIcon, SoundIcon } from "../icons";
import { AppLink } from "../app-link";
import { LogoutControl } from "../logout-control";
import { WeekDots } from "../week-dots";
import { BlockError, BlockLoading } from "./block-states";
import { ContinueCard } from "./continue-card";
import { MenuGroup, MenuRow } from "./menu";
import { ProfileCard } from "./profile-card";
import { StatTiles } from "./stat-tiles";
import { useCourseProgress } from "./use-course-progress";
import { useMeData } from "./use-me-data";
import "../roadmap.css";
import "./me.css";

/** The "Của tôi" hub: who you are, where to go on, the numbers, and the doors to the rest. */
export const MeView = ({ roadmaps, decks }: MeContent) => {
  const router = useRouter();
  const { source, progress, reload: reloadData } = useMeData();
  const course = useCourseProgress(source);
  const activity = useActivity();
  const user = useSessionUser();
  const isAdmin = useIsAdmin();
  const { soundEnabled } = useSettings();
  const now = useMemo(() => new Date(), [activity.attemptDates]);

  const roadmap = roadmaps.find((r) => r.track === DEFAULT_TRACK) ?? null;
  // Without a roadmap, retrying must reload the server-rendered page, not just the client data.
  const reload = () => (roadmap ? reloadData() : router.refresh());
  const levels = roadmap && progress.status === "ready" ? levelProgress(roadmap, progress.data) : null;

  return (
    <div className="wmain me-page">
      <div className="me-main">
        {user ? <ProfileCard user={user} /> : <h1>Của tôi</h1>}
        {source === "local" ? (
          <p className="banner info">
            Bạn đang học với tư cách khách: tiến độ lưu trên máy này. <AppLink href="/welcome">Đăng nhập</AppLink> để lưu và đồng bộ.
          </p>
        ) : null}

        {!roadmap || progress.status === "error" ? (
          <BlockError onRetry={reload} />
        ) : progress.status === "loading" || course === null ? (
          <BlockLoading label="tiến độ" />
        ) : (
          <ContinueCard items={continueItems({ roadmaps, progress: progress.data, decks, course })} />
        )}

        <StatTiles
          totalXp={activity.ready ? activity.totalXp : null}
          streak={activity.streak}
          completed={levels ? levels.reduce((sum, l) => sum + l.completed, 0) : null}
          total={levels ? levels.reduce((sum, l) => sum + l.total, 0) : null}
        />
        {activity.attemptDates ? (
          <section className="card me-week">
            <h2>Tuần này</h2>
            <WeekDots dates={activity.attemptDates} now={now} tzOffsetMinutes={VN_TZ_OFFSET_MINUTES} />
          </section>
        ) : null}

        <MenuGroup title="Học tập">
          <MenuRow href="/me/progress" icon={<ChartIcon />} label="Theo trình độ" value={levels ? currentLevelValue(levels) : undefined} />
          <MenuRow href="/me/history" icon={<ClockIcon />} label="Lịch sử làm bài" value={activity.attemptsCount === null ? undefined : `${activity.attemptsCount} lần`} />
          <MenuRow href="/me/xp" icon={<BoltIcon />} label="XP theo cấp" value={activity.ready && activity.totalXp !== null ? `${activity.totalXp} XP` : undefined} />
        </MenuGroup>
        <MenuGroup title="Cài đặt">
          <MenuRow href="/settings" icon={<SoundIcon />} label="Âm thanh và hiệu ứng" value={soundEnabled ? "Bật" : "Tắt"} />
          <MenuRow href="/privacy" icon={<ShieldIcon />} label="Chính sách quyền riêng tư" />
          {isAdmin ? <MenuRow href="/admin" icon={<GridIcon />} label="Quản trị" /> : null}
        </MenuGroup>
        {user ? (
          <div className="me-logout">
            <LogoutControl icon={<LogoutIcon />} />
          </div>
        ) : null}
      </div>
    </div>
  );
};
