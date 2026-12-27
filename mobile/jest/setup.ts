import '@/i18n';

// The resolver of Reanimated gives the web version of Worklets, whose UI runtime throws. Gesture Handler does without
// one when it is missing.
jest.mock('react-native-worklets', () => ({
  ...jest.requireActual('react-native-worklets'),
  getUIRuntimeHolder: undefined,
}));
