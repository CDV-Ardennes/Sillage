# Sillage mobile app

The Expo (React Native) app of Sillage. `AGENTS.md` describes its structure, its rules and its commands.

## Install the test app

Android only, on a 64-bit phone: download [`sillage.apk`](https://github.com/CDV-Ardennes/Sillage/releases/download/preview/sillage.apk) on the phone and open it. It updates itself after that.

## Run the app

The map and the background location are native code, and Coupée only comes back to the scheme of the app: it needs a development build, not Expo Go.

```bash
npm install
npx expo run:android # or run:ios
```

## Connect the app to a local API

`EXPO_PUBLIC_API_URL` gives the base URL of the API. Without it, the app has no login and no profile, and the map says that the areas aren't available.

With it, the app asks for a login with a real Coupée account (https://coupee.cdv-ardennes.fr), in development too. The profile stays in your local database.

A phone doesn't trust the local TLS certificate, so the API must also answer in HTTP on the address of your computer (`192.168.1.10` in this example):

```bash
# in api/
SERVER_NAME="localhost, http://192.168.1.10" make up
make reset # creates the areas
```

Then, in `mobile/.env.local` (ignored by git):

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.10
```

Restart `npx expo start` after a change of this file.
