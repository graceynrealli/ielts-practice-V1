export type TextPart = { text: string; bold: boolean };

/** Splits `**bold**` markers; an unmatched trailing marker stays as plain text. */
export const splitBold = (text: string): TextPart[] => {
  const pieces = text.split("**");
  const parts: TextPart[] = [];
  pieces.forEach((piece, index) => {
    const isLast = index === pieces.length - 1;
    const bold = index % 2 === 1;
    if (bold && isLast) {
      // odd number of markers: the last piece was never closed
      const prev = parts[parts.length - 1];
      if (prev && !prev.bold) prev.text += `**${piece}`;
      else parts.push({ text: `**${piece}`, bold: false });
      return;
    }
    if (piece !== "") parts.push({ text: piece, bold });
  });
  return parts;
};
