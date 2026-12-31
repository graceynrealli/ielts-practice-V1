import { describe, expect, it } from "vitest";
import { isInAppBrowser } from "./in-app-browser";

const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko)";

describe("isInAppBrowser", () => {
  it.each([
    ["Zalo on iOS", `${IOS} Mobile/15E148 Zalo iOS/520 ZaloTheme/light`],
    ["Zalo on Android", `${ANDROID} Chrome/126.0 Mobile Safari/537.36 Zalo android/12100`],
    ["Messenger on iOS", `${IOS} Mobile/15E148 [FBAN/MessengerForiOS;FBAV/470.0]`],
    ["Facebook on Android", `${ANDROID} Chrome/126.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/470.0]`],
    ["Instagram", `${IOS} Mobile/15E148 Instagram 340.0`],
    ["LINE", `${IOS} Mobile/15E148 Safari Line/14.0.0`],
    ["TikTok", `${ANDROID} Chrome/126.0 Mobile Safari/537.36 musical_ly_2023 BytedanceWebview`],
    ["an unnamed Android webview", "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36"],
  ])("detects %s", (_name, ua) => expect(isInAppBrowser(ua)).toBe(true));

  it.each([
    ["Safari on iOS", `${IOS} Version/18.0 Mobile/15E148 Safari/604.1`],
    ["Chrome on iOS", `${IOS} CriOS/126.0 Mobile/15E148 Safari/604.1`],
    ["Chrome on Android", `${ANDROID} Chrome/126.0 Mobile Safari/537.36`],
    ["desktop Firefox", "Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0"],
    ["an empty string", ""],
  ])("leaves %s alone", (_name, ua) => expect(isInAppBrowser(ua)).toBe(false));
});
