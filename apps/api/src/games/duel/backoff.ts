const FIRST_MS = 1_000;
const MAX_MS = 30_000;

/** How long to wait before trying again after `failures` failures in a row. */
export const retryDelay = (failures: number): number => Math.min(MAX_MS, FIRST_MS * 2 ** (failures - 1));
