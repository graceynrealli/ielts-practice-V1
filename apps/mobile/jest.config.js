module.exports = {
  preset: "jest-expo",
  // The first test of a file pays the cold Babel transform of React Native on CI runners; 5 s is too tight.
  testTimeout: 30000,
  setupFiles: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: { "^@ielts/shared$": "<rootDir>/../../packages/shared/src/index.ts" },
  transformIgnorePatterns: [
    "node_modules/(?!(.pnpm/)?((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|@expo-google-fonts\\+.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg))",
  ],
};
