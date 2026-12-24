// Native modules have no implementation under Jest: use the packages' own mocks.
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("@react-native-community/netinfo", () =>
  jest.requireActual("@react-native-community/netinfo/jest/netinfo-mock.js"),
);
// Animations are off under Jest: Animated updates outside act() make tests noisy and timing-dependent.
// tests/use-reduce-motion.test.tsx exercises the real hook.
jest.mock("./lib/use-reduce-motion", () => ({ useReduceMotion: () => true }));
// Bắn chữ: the animation and canvas libraries need their native side. Animations jump to their end.
jest.mock("react-native-worklets", () => ({ scheduleOnRN: (run: (...args: unknown[]) => void, ...args: unknown[]) => run(...args) }));
jest.mock("react-native-reanimated", () => {
  const { View } = jest.requireActual("react-native");
  const { useRef } = jest.requireActual("react");
  return {
    __esModule: true,
    default: { View },
    useSharedValue: (value: unknown) => useRef({ value }).current,
    useAnimatedStyle: (style: () => object) => style(),
    withTiming: (to: unknown) => to,
    withDelay: (_ms: number, to: unknown) => to,
    withRepeat: (to: unknown) => to,
    withSequence: (...steps: unknown[]) => steps[steps.length - 1],
    cancelAnimation: () => undefined,
    Easing: { linear: 0, quad: 0, cubic: 0, in: () => 0, out: () => 0 },
  };
});
jest.mock("@shopify/react-native-skia", () => ({
  Atlas: () => null,
  Canvas: () => null,
  Circle: () => null,
  Group: () => null,
  Path: () => null,
  rect: () => ({}),
  useRSXformBuffer: () => ({}),
  useTexture: () => null,
}));
