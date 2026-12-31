"use client";

import { motionEnabled } from "@ielts/shared";
import { useEffect, useState } from "react";
import { ChevronRightIcon, ShieldIcon } from "./icons";
import { updateSettings, useSettings } from "../lib/settings";
import { readVibration, vibrate, writeVibration } from "../lib/haptics";
import { playSound, preloadSounds } from "../lib/sound";
import { AppLink } from "./app-link";
import { AccountSection } from "./account-section";

const Switch = ({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch${on ? " switch-on" : ""}`} onClick={onToggle}>
    <span className="switch-knob" aria-hidden="true" />
  </button>
);

/** Settings page (FEAT-015): sound on/off, volume, motion. Changes apply at once and are kept on this device. */
export const SettingsView = () => {
  const settings = useSettings();
  const [systemReduced, setSystemReduced] = useState(false);
  const [tested, setTested] = useState(false);
  // Null on devices that cannot vibrate, where the row is not shown.
  const [vibration, setVibration] = useState<boolean | null>(null);

  useEffect(() => {
    setSystemReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    preloadSounds(["correct"]);
    if ("vibrate" in navigator) setVibration(readVibration(window.localStorage));
  }, []);

  const animated = motionEnabled(settings, systemReduced);
  const test = () => {
    playSound("correct");
    setTested(true);
  };

  return (
    <div className="settings">
      <h1>Cài đặt</h1>
      <h2 className="settings-group">Âm thanh và hiệu ứng</h2>
      <section className="card settings-card" aria-label="Âm thanh và hiệu ứng">
        <div className="settings-row">
          <div className="settings-text">
            <span className="settings-title">Hiệu ứng âm thanh</span>
            <span className="sub">Phát âm khi trả lời đúng, sai, hết giờ và hoàn thành bài.</span>
          </div>
          <Switch
            on={settings.soundEnabled}
            label="Hiệu ứng âm thanh"
            onToggle={() => {
              updateSettings({ soundEnabled: !settings.soundEnabled });
              setTested(false);
            }}
          />
        </div>
        <div className={`settings-row settings-col${settings.soundEnabled ? "" : " settings-off"}`}>
          <div className="settings-line">
            <label htmlFor="volume" className="settings-title">Âm lượng</label>
            <span className="settings-value" aria-hidden="true">{settings.volume}%</span>
          </div>
          <input
            id="volume"
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.volume}
            disabled={!settings.soundEnabled}
            aria-valuetext={`${settings.volume} phần trăm`}
            onChange={(e) => {
              updateSettings({ volume: Number(e.target.value) });
              setTested(false);
            }}
          />
        </div>
        <div className="settings-row">
          <span className="sub" role="status">{tested ? `Đã phát thử âm "đúng" ở mức ${settings.volume}%` : 'Phát thử âm "đúng" ở mức âm lượng hiện tại'}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={test} disabled={!settings.soundEnabled}>
            Nghe thử
          </button>
        </div>
        {vibration !== null && (
          <div className="settings-row">
            <div className="settings-text">
              <span className="settings-title">Rung</span>
              <span className="sub">Rung nhẹ khi ghép đúng hoặc sai trong game Lật thẻ.</span>
            </div>
            <Switch
              on={vibration}
              label="Rung"
              onToggle={() => {
                writeVibration(window.localStorage, !vibration);
                vibrate("match", navigator, !vibration);
                setVibration(!vibration);
              }}
            />
          </div>
        )}
        <div className="settings-row">
          <div className="settings-text">
            <span className="settings-title">Hiệu ứng chuyển động</span>
            <span className="sub">Pháo giấy, Mầm nhảy và thanh tiến độ. Tắt nếu bạn thấy chóng mặt.{settings.motion === "system" ? " Đang theo cài đặt của thiết bị." : ""}</span>
          </div>
          <Switch on={animated} label="Hiệu ứng chuyển động" onToggle={() => updateSettings({ motion: animated ? "off" : "on" })} />
        </div>
      </section>
      <AppLink href="/privacy" className="card settings-link">
        <span className="settings-ico" aria-hidden="true"><ShieldIcon /></span>
        <span className="settings-title">Chính sách quyền riêng tư</span>
        <span className="settings-chev" aria-hidden="true"><ChevronRightIcon /></span>
      </AppLink>
      <AppLink href="/data-sources" className="card settings-link">
        <span className="settings-ico" aria-hidden="true"><ShieldIcon /></span>
        <span className="settings-title">Nguồn dữ liệu</span>
        <span className="settings-chev" aria-hidden="true"><ChevronRightIcon /></span>
      </AppLink>
      <AccountSection />
    </div>
  );
};
