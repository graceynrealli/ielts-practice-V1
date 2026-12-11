import type { ReactNode } from "react";

/** Renders `**bold**` markers from lesson text; everything else stays plain text. */
export const InlineText = ({ text }: { text: string }): ReactNode =>
  text.split("**").map((part, index) => (index % 2 === 1 ? <strong key={index}>{part}</strong> : part));
