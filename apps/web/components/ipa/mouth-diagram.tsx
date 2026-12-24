import { MOUTH_LABELS, MOUTH_VIEW_BOX, mouthShapes, type Pose } from "@ielts/shared";

/** Side view of the mouth. The geometry is shared with the app; only the colours live here. */
export const MouthDiagram = ({ pose, label }: { pose: Pose; label: string }) => (
  <svg className="mouth" viewBox={MOUTH_VIEW_BOX} role="img" aria-label={label}>
    {mouthShapes(pose).map((s) => (
      <path
        key={s.id}
        className={`mouth-${s.role}${s.role === "voice" && pose.voiced ? " mouth-voice-on" : ""}`}
        d={s.d}
        style={{ opacity: s.opacity }}
      />
    ))}
    <g className="mouth-label">
      {MOUTH_LABELS.map((l) => (
        <text key={l.text} x={l.x} y={l.y}>{l.text}</text>
      ))}
    </g>
  </svg>
);
