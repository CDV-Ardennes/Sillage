# 0011. Mobile map: MapLibre and OpenFreeMap

- Status: Accepted
- Date: 2026-12-22

## Context

The Carte tab shows the record areas on a map (issue #3). The public tile
servers of OpenStreetMap don't allow the use by an app.

## Decision

- **Map library**: `@maplibre/maplibre-react-native`, with its Expo config
  plugin. The areas are a GeoJSON source with a fill layer and a line layer.
- **Tiles**: OpenFreeMap, Positron style. It needs no key and has no limit of
  requests. The style is pale, so the areas stand out. The URL is in
  `mobile/src/constants/map.ts`.
- **Attribution**: the attribution button of the map stays visible.
  OpenStreetMap and OpenMapTiles require it.
- **Web**: a message instead of the map (`map-screen.web.tsx`). The library has
  no web version, and the web build is a secondary target.
- **API access**: the base URL is `EXPO_PUBLIC_API_URL`, set at build time.
  `mobile/src/api/client.ts` reads the collections with `fetch` and checks each
  member. There is no data-fetching library and no offline cache.

## Consequences

- The map needs a new native build: testers install a new APK (ADR 0008).
- OpenFreeMap gives no guarantee of service. Another provider of MapLibre styles
  only needs another URL.
- No production API exists yet. Without `EXPO_PUBLIC_API_URL`, as in the test
  app, the map says that the areas aren't available.
- Without network, the map has no tiles and no areas.
