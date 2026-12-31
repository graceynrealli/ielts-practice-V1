/** The winding road from the middle of one node to the middle of the next, and the trees beside it. */
export const Road = ({ from }: { from: "left" | "right" }) => {
  const [a, b] = from === "left" ? [25, 75] : [75, 25];
  const d = `M ${a} 0 C ${a} 50, ${b} 50, ${b} 100`;
  return (
    <svg className="course-road-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="course-road-base" d={d} />
      <path className="course-road-dash" d={d} />
    </svg>
  );
};

export const Trees = () => (
  <svg width="70" height="60" viewBox="0 0 70 60" focusable="false">
    <ellipse cx="35" cy="54" rx="34" ry="6" fill="#d8e6da" />
    <path d="M20 36v16M46 44v9" stroke="#8a6a3f" strokeWidth="5" />
    <path d="M20 8l14 28H6z" fill="#22b573" />
    <path d="M46 18l13 26H33z" fill="#128a54" />
  </svg>
);
