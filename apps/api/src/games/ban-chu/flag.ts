/** Bắn chữ stays off unless the host sets BAN_CHU_ENABLED to exactly "true" (AC51). Read per request. */
export const isBanChuEnabled = (): boolean => process.env["BAN_CHU_ENABLED"] === "true";
