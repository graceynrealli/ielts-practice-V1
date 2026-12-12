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
