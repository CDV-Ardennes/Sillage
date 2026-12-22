---
version: 1
slug: "mobile-src-components-speed-screen-tsx"
primary_target: "mobile/src/components/speed-screen.tsx"
related_targets: []
---

# Vitesse: the whole session

- **Mode:** Operate. **Audience:** club sailors, at a glance on the water with a mounted phone (sun, spray, wet hands), then ashore.
- **Job:** read the current speed in one second, then the best over 100 m. Never lose a session to a ghost tap.
- **Scope:** four states of one portrait screen: ready, boat choice, live, result. Built now: ready, live, no signal, errors (#1). Later: the 100 m best (#2); boat choice, stop confirmation and result (#5).
- **Unchanged:** the GPS filter and the measurement (ADR 0005).
- **Constraints:** WCAG 2.2 AA, 48 px targets, system text size, reduced motion, never colour alone, French with *vous*. Same look on iOS, Android and web. One daylight appearance, no dark version. The screen stays awake during the live view.
- **Not wanted:** gauges, drawn flags or ropes, a dark tracker look, stat cards.
- **Accepted:** the blue frame around a white field is the P flag (preparatory signal); it is layout only.

## Later states

- Boat choice: 10 large equal cells, the last one selected, then Confirmer.
- Arrêter is replaced in place by Continuer and Arrêter la session, the confirming button away from the first tap. Measuring continues.
- Result: boat type, duration, 4 best speeds, `—` for a distance not reached, until Terminé or the next Démarrer.
- A new best makes the yellow block flash inverted.

## Direction contract

- **THESIS:** The screen is a flag hoist: a few flat colour blocks, each with one job, read from the other end of the boat. It refuses the dark tracker with a gauge and stat cards.
- **OWN-WORLD:** Blue ground, white field, yellow block, red block, black ink. Square corners, flat fills, white edging where red meets blue. Lexend, very large figures in fixed-width cells.
- **STORY:** Before a session: the field is hollow. Measuring: the field is white and holds the speed. A refusal, an error or the web build: the message is in the white field (approved brief). Red always means stopping, yellow always means the best.
- **FIRST VIEWPORT:** State and duration on the blue ground, then a white field across the width with the speed filling it and "nœuds" below, the yellow best block under it (with #2), a full-width action 84 px high, a white tab bar.
- **FORM:** Signal flags, candidate 1 of 7, picked by the user over the assigned candidate 5. seed:f88ab012642f35e6
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
