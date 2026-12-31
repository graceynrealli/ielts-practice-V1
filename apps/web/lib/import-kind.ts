/** Which importer takes the chosen files: a deck file names a deck and its lessons, anything else is lesson content. */
export const isDeckFile = (text: string): boolean => {
  try {
    const value: unknown = JSON.parse(text.replace(/^\uFEFF/, ""));
    return typeof value === "object" && value !== null && "deck" in value;
  } catch {
    // The lesson importer says what is wrong with a file that is not JSON.
    return false;
  }
};
