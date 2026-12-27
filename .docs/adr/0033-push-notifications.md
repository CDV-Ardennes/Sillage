# 0033. Push notifications

- Date: 2026-12-27

## Context

A sailor comes back from the water and their watch syncs. Nothing told them that Sillage had received the
activity: they had to open the app to find out (#60). The app is on Android only (ADR 0008), and the API has no
worker (ADR 0016).

## Decision

### What is sent

- **One use: a new activity of Garmin to import** (ADR 0028). A tap opens the Sessions tab, which reads Garmin
  again. Nothing is imported without the sailor.
- **One notification for each request of Garmin**, whatever the number of activities in it. An activity counts when
  it is new and can be imported: not one that is refused, already received, ignored or imported, nor one during a
  session that the API has.
- **The text says nothing of the activity nor of the sailor**, because it goes through Expo and Google.

### How it is sent

- **The push service of Expo**, with a plain HTTP request. Google (Firebase Cloud Messaging) then delivers it. The
  service account key of Google is on Expo, never in the repository nor in the cluster.
- `google-services.json` is in the repository: it only has public identifiers.
- **After the answer to Garmin** (`kernel.terminate`), with a short timeout and no other try. A failure is logged: the
  activity is in the app anyway. The counts travel in the request, because the worker of FrankenPHP keeps its services
  from one request to the next.
- **The nightly job of Garmin reads the receipts** of Expo, which keeps them for 24 hours. A phone that is
  `DeviceNotRegistered` is deleted, at the sending or at night. The job fails for the other errors, such as
  `InvalidCredentials`: they mean that the key on Expo is wrong.

### The choice

- **Off at first, for each phone.** The app offers it right after the connection to Garmin, then a switch stays in the
  Profil tab. Android asks for its permission only after a yes, because it stops asking after two refusals and the start
  of a session already asks for the same one (ADR 0005).
- **Without this choice, nothing goes to Google nor to Expo.** Firebase registers each phone at launch by default: the
  config plugin `mobile/plugins/with-firebase-opt-in.js` turns it off.
- **The phone makes an id** each time the choice is turned on, and sends its token to
  `PUT /api/push_devices/{id}`. The API never sends the token back and never logs it. The phone of another sailor is a
  `404`. Whoever has the token has the phone, so a phone that changes sailor keeps one row.
- The app sends its token again once per launch, because it can change.

### The end of the choice

- Turning it off, logging out, disconnecting Garmin (in the app, on another phone or at Garmin) and deleting the account
  delete the token from the API.
- **The phone also ends its token at Google.** When the API can't be told (no network, or a login that has expired), the
  next notification is then answered `DeviceNotRegistered`, and the API deletes the phone. Without any network, the phone
  does it at the next launch.
- When Android takes the permission back, the app turns the choice off at the next reading of Garmin.

### On the phone

- **App on the screen**: no notification, the app reads Garmin again. During a measurement, it does nothing.
- **Measurement with the screen locked: Android shows the notification.** The measurement continues, and a tap doesn't
  leave the speed screen.
- The Android channel « Activités Garmin » (`garmin-activities`) is apart from the one of the measurement. The API names
  it in each notification: its id never changes.

## Alternatives

- Firebase without Expo: one recipient less, but one more secret in the cluster, and the API would sign the requests of
  Google itself.
- An access token of Expo: nobody else could then send a notification to a token that leaks. It is one more secret, for a
  text that says nothing.
- A silent message that the app turns into a notification, or not during a measurement: Android delays or drops these
  messages, mostly when the app is closed, which is the main case.

## Consequences

- A native module: the testers must install a new APK, and Google Play needs a new release.
- Sillage only knows an activity once the watch has synced with Garmin Connect, and Garmin has sent it.
- A sailor who measures with the phone and the watch can be notified of an activity that the app then hides, when the
  phone hasn't sent its session yet.
- After a logout without any network, the phone can still be notified until the app is opened again.
- The restrictions of the API key of `google-services.json`, when it has some, must allow the Firebase Installations API,
  the FCM Registration API, and the two signing keys of the app (ADR 0008).
- The data safety form of Google Play must mention the identifier of the phone.
