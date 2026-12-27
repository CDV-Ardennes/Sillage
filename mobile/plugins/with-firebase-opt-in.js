// Without it, Firebase registers every phone at Google when the app starts. The app asks for a token itself, once the
// sailor has turned the notifications on (ADR 0033).
// https://firebase.google.com/docs/cloud-messaging/android/get-started
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const { addMetaDataItemToMainApplication, getMainApplicationOrThrow } = AndroidConfig.Manifest;

module.exports = function withFirebaseOptIn(config) {
  return withAndroidManifest(config, (modified) => {
    addMetaDataItemToMainApplication(
      getMainApplicationOrThrow(modified.modResults),
      'firebase_messaging_auto_init_enabled',
      'false',
    );

    return modified;
  });
};
