# Sillage mobile app

The Expo (React Native) app of Sillage. `AGENTS.md` describes its structure, its rules and its commands.

## Run the app

The map and the background location are native code: the app needs a development build, not Expo Go.

```bash
npm install
npx expo run:android # or run:ios
```

## Connect the app to a local API

The Carte tab reads the record areas from the API. `EXPO_PUBLIC_API_URL` gives its base URL. Without it, the map says that the areas aren't available.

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
