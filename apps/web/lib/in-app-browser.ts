/**
 * Browsers built into chat and social apps. Google refuses sign-in from embedded webviews, so a friend who opens an
 * invite link there has to move to Chrome or Safari first.
 */
const IN_APP_MARKS: readonly RegExp[] = [
  /\bZalo/i,
  /FBAN|FBAV|FB_IAB/, // Facebook and Messenger
  /Instagram/,
  /\bLine\//,
  /musical_ly|BytedanceWebview/i, // TikTok
  /MicroMessenger/, // WeChat
  /; wv\)/, // any other Android webview
];

export const isInAppBrowser = (userAgent: string): boolean => IN_APP_MARKS.some((mark) => mark.test(userAgent));
