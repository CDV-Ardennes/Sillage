# 0012. Location on the map

- Status: Accepted
- Date: 2026-12-22

## Context

ADR 0005 says that the location must not be used outside a speed session. The
Carte tab shows the position of the user (issue #3), with or without a session.

## Decision

This ADR amends that rule of ADR 0005. The rest of ADR 0005 still applies.

- The app uses the location in two cases: during a speed session, and while the
  Carte tab is on the screen. The updates for the map stop when the user leaves
  the tab or the app.
- The permission is the same: "While in use". The map asks for it when the tab
  opens, only if the user never answered. After a refusal, the map works without
  the position and offers to open the settings.
- The position on the map stays on the phone. It is neither stored nor sent.
- MapLibre gives the position of the map (`UserLocation`). The speed session
  keeps its own updates.

## Consequences

- The permission text of iOS names both uses.
- The refusal of the location in one tab applies to the other.
