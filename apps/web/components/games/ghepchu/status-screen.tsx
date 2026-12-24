import { Mascot } from "../../practice/mascot";
import type { RunnerStatus } from "../round-runner";

/** Loading and errors in the game's own frame. */
export const StatusScreen = ({ status, onExit }: { status: RunnerStatus; onExit: () => void }) => (
  <div className="gc">
    <div className="gc-column gc-center" role="status">
      <Mascot mood={status.kind === "loading" ? "happy" : "worry"} size={96} />
      <p>{status.kind === "loading" ? "Đang gieo hạt…" : status.text}</p>
      {status.kind === "error" && (
        <>
          <button type="button" className="gc-primary" onClick={status.onAction}>{status.label}</button>
          <button type="button" onClick={onExit}>Về bản đồ</button>
        </>
      )}
    </div>
  </div>
);
