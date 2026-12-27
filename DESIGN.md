---
name: Sillage
description: Speed of club sailors by GPS, shown as flat blocks of signal flag colors.
colors:
  blue: "#0B3FA8"
  white: "#FFFFFF"
  whitePressed: "#D3DDF3"
  yellow: "#FFD200"
  red: "#D7182A"
  redPressed: "#A90F1E"
  ink: "#0A0A0A"
typography:
  speed:
    fontFamily: "Lexend_700Bold"
    fontSize: "140px"
    lineHeight: 1.25
  ready:
    fontFamily: "Lexend_700Bold"
    fontSize: "44px"
    lineHeight: "54px"
  action:
    fontFamily: "Lexend_700Bold"
    fontSize: "28px"
    lineHeight: "36px"
  unit:
    fontFamily: "Lexend_600SemiBold"
    fontSize: "28px"
    lineHeight: "36px"
  message:
    fontFamily: "Lexend_600SemiBold"
    fontSize: "24px"
    lineHeight: "34px"
  best:
    fontFamily: "Lexend_700Bold"
    fontSize: "36px"
    lineHeight: 1.25
  duration:
    fontFamily: "Lexend_700Bold"
    fontSize: "22px"
    lineHeight: 1.25
  title:
    fontFamily: "Lexend_600SemiBold"
    fontSize: "20px"
    lineHeight: "28px"
  secondaryAction:
    fontFamily: "Lexend_700Bold"
    fontSize: "20px"
    lineHeight: "28px"
  signal:
    fontFamily: "Lexend_600SemiBold"
    fontSize: "18px"
    lineHeight: "26px"
  tab:
    fontFamily: "Lexend_600SemiBold"
    fontSize: "14px"
    lineHeight: "20px"
  tabSelected:
    fontFamily: "Lexend_700Bold"
    fontSize: "14px"
    lineHeight: "20px"
rounded:
  none: "0px"
spacing:
  half: "2px"
  one: "4px"
  two: "8px"
  three: "16px"
  four: "24px"
components:
  block-button-white:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.none}"
    padding: "8px 16px"
    height: "84px"
  block-button-white-pressed:
    backgroundColor: "{colors.whitePressed}"
  block-button-red:
    backgroundColor: "{colors.red}"
    textColor: "{colors.white}"
    typography: "{typography.action}"
    rounded: "{rounded.none}"
    padding: "8px 16px"
    height: "84px"
  block-button-red-pressed:
    backgroundColor: "{colors.redPressed}"
  block-button-busy:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.white}"
  settings-button:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.white}"
    typography: "{typography.secondaryAction}"
    rounded: "{rounded.none}"
    padding: "8px 16px"
    height: "56px"
  settings-button-pressed:
    backgroundColor: "{colors.ink}"
  speed-field-hollow:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.white}"
    typography: "{typography.ready}"
    rounded: "{rounded.none}"
  speed-field-live:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.speed}"
    rounded: "{rounded.none}"
  speed-field-message:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.message}"
    rounded: "{rounded.none}"
    padding: "24px"
  best-speed:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
    typography: "{typography.best}"
    rounded: "{rounded.none}"
    padding: "8px"
  best-speed-flash:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.yellow}"
  tab:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.tab}"
    height: "64px"
  tab-pressed:
    backgroundColor: "{colors.whitePressed}"
  tab-selected:
    textColor: "{colors.blue}"
    typography: "{typography.tabSelected}"
---

# Design System: Sillage

## Overview

**Creative North Star: "The Flag Hoist"**

A screen is a few flat blocks of signal flag colors, each with one job. It must be read in one glance on the water, in full sun, with spray and wet hands. The number is the largest thing on the screen.

There is one daylight look, with no dark version, because a dark screen reflects the sun. It is the same on iOS, Android and web (ADR 0006). The system refuses gauges, stat cards, drawn flags or ropes, and the dark tracker look. The blue frame around a white field is the P flag, the preparatory signal in racing. It is accepted as a layout, and the app gives it no meaning.

This file describes the Vitesse screen, the Sessions screen, the import, the Records screen, the Carte screen, the screens of the account, the pages of the clubs and the tab bar, as built. The section « Public pages » describes the web pages. The values come from `mobile/src/constants/theme.ts` and from the components. Sizes are in density-independent pixels, written `px` here.

**Key Characteristics:**

- Flat blocks, square corners, 4 px white edges.
- One job for each color.
- One very large number, in cells that don't move.
- One main action, as wide as the column and at least 84 px high.
- One look, on every system.

## Colors

Four flag colors and an ink, at full strength, with no tint and no transparency. The fill of a record area is the only exception: blue at 35%, so that the map stays readable under it.

### Primary

- **Blue** (`blue`): the ground of the screens that measure. It is also the action inside a white field, and the selected tab.
- **White** (`white`): the live value, the messages, the controls on the blue ground, and the tab bar. It is the color of the edges and of the text on blue and on red.

### Secondary

- **Red** (`red`): stopping, and nothing else. Errors and refusals are not red: they are ink text in the white field.

### Tertiary

- **Yellow** (`yellow`): the best result, and nothing else. It is the block of the best speed over 100 m, and of the 4 best speeds of a finished session.

### Neutral

- **Ink** (`ink`): the text on white and on yellow. It is also the ground of the flash of a new best. It is also the pressed state of a blue button, the selected cell of a choice, the line of the sailor in the rankings, and the lines of the courses and the points of the clubs on the map.
- **Pressed white** (`whitePressed`) and **pressed red** (`redPressed`): the pressed states only.

### Contrast

| Pair | Ratio |
|------|-------|
| Ink on white | 19.8:1 |
| White on blue | 9.2:1 |
| White on red | 5.2:1 |
| White on pressed red | 7.6:1 |
| Ink on pressed white | 14.5:1 |
| Blue on pressed white | 6.7:1 |
| Ink on yellow | 13.6:1 |
| Red on blue | 1.8:1, never side by side |
| Yellow on white | 1.5:1, never as text |

### Named Rules

**The One Job Rule.** A flag color keeps the same meaning on every screen. If a new element needs a color for another reason, it uses blue, white or ink.

**The White Edge Rule.** Red never touches blue. A 4 px white edge separates them.

**The Words Too Rule.** A state is never given by the color alone. It also has a text, such as « Mesure en cours » or « Arrêter ».

## Typography

**Display Font:** Lexend Bold (`Lexend.bold`, weight 700)
**Body Font:** Lexend SemiBold (`Lexend.semiBold`, weight 600)

Lexend is the only typeface, in these two weights only. It comes from `@expo-google-fonts/lexend` and is loaded in the root layout. If the loading fails, the system font is used.

### Hierarchy

- **Speed** (bold, line height 1.25): the live speed. The size is computed: it is the largest at which `99,9` fits in the field, with a limit of 17% of the window height. Every speed in knots has the same size, and in km/h too up to `99,9`. From 100 km/h, which is very rare, the size is the one at which `129,6` fits. The value of the front matter is the size on a 390 × 844 screen.
- **Ready** (bold, 44/54): the message before a session.
- **Action** (bold, 28/36): the label of the main action.
- **Unit** (semi-bold, 28/36): « nœuds » or « km/h », under the speed.
- **Message** (semi-bold, 24/34): a refusal, an error, or the message of the web build.
- **Best** (bold, 36, line height 1.25): the best speed over 100 m. Its label and its unit are semi-bold, 18/26.
- **Duration** (bold, 22, line height 1.25): the time since the start.
- **Title** (semi-bold, 20/28): the name of the app, then the state of the session.
- **Secondary action** (bold, 20/28): a button inside the white field.
- **Signal** (semi-bold, 18/26): « Recherche du signal GPS… ».
- **Tab** (semi-bold, 14/20, bold when selected): the labels of the tab bar.

### Named Rules

**The One Family Per Weight Rule.** Each weight is its own font family. Set `fontFamily`, never `fontWeight`.

**The Equal Cells Rule.** Lexend has no tabular figures. A value that changes on the screen uses `Figure`, which gives the same cell to each digit, so that the value doesn't move.

**The Text Size Rule.** The live speed doesn't follow the system text size: it already fills the field. Everything else follows it. The tab labels stop at 200%, and shrink to stay on one line.

## Layout

One column in portrait, centered, 560 px wide at most (`MaxFieldWidth`). There is no breakpoint: on a tablet the blue ground gets wider, and the column stops growing. The public pages have their own layout.

- **Order:** the title and the duration, the field, the best speed during a session, the main action, the tab bar.
- **Spacing:** 24 px (`four`) at the sides, between the blocks and under the action. 16 px (`three`) and 8 px (`two`) inside the blocks. 4 px (`one`) and 2 px (`half`) inside a tab.
- **Field:** it takes the height that is left, with a minimum of 240 px.
- **Best speed:** it is visible without scrolling from 360 × 640 up, at the normal text size. On a smaller screen it scrolls.
- **Header:** at least 32 px high. The duration goes to a second line when the text is too large.
- **Scrolling:** the header, the field and the best speed scroll when they don't fit. The main action stays outside, so that « Arrêter » is always in reach.
- **Safe areas:** the screen keeps the top, left and right insets. The tab bar adds the bottom one.

## Elevation & Depth

There is no shadow and no gradient, and no block floats over another one. Depth doesn't exist in this system: a block is separated by its color and its edge.

On web, the focus ring is a 3 px ink outline with a 6 px white ring around the element. The white ring is written with `box-shadow`, without blur. It is not a shadow. Ink and white together are visible on blue, on white and on red.

### Motion

There are three movements. At launch, the splash screen fades out in 240 ms. When the measurement starts, the white fill goes up from the bottom of the field, like a flag, in 240 ms with `ease-out`. With reduced motion, the field is white at once.

When the best speed on the screen gets better, its block is inverted (yellow on ink) for 400 ms, without a fade. With reduced motion, only the value changes. Nothing else moves, and the pressed states change without transition.

## Shapes

Every block is a rectangle with square corners. The edges are 4 px, always white. The top line of the tab bar is the exception: 2 px, blue.

A block is full or hollow. A hollow block is the blue ground with a white edge.

**The Hollow Block Rule.** Hollow means that nothing is measured yet, or that the button is busy or needs a choice first. A full block holds the live value or a message, or answers to a tap.

A white fill that reaches the edge of a block covers this edge too. Side by side, a thin blue line shows between them.

The icons of the tab bar are the only drawn lines: 24 px, 2 px strokes, round ends, one color.

## Components

### Main action (`BlockButton`)

A block as wide as the column, large enough for a wet thumb. There is one per screen, at the bottom.

- **Shape:** at least 84 px high, 4 px white edge, 8 px and 16 px of padding, centered label.
- **White:** « Démarrer ». White block, ink label. Pressed: `whitePressed`.
- **Red:** « Arrêter ». Red block, white label, white edge. Pressed: `redPressed`.
- **Busy:** « Démarrage… ». The block is hollow, with a white label. It doesn't answer, and screen readers get the busy and disabled states.
- **Disabled:** « Confirmer » before a choice. Hollow, like busy.
- **Absent:** the web build can't measure, so it has no main action.

### Field (`SpeedField`)

The large block of the screen. It always has the same place, and its content depends on the session.

- **Before a session:** hollow, with « Prêt à mesurer » in white at the top left, and the logo of the publisher at the bottom left.
- **Live:** white, with the speed, the unit and the line of the signal, centered. The line of the signal keeps its place when it is empty, so that the speed doesn't move.
- **No signal:** the speed is `–,–`, with « Recherche du signal GPS… » under the unit.
- **Message:** white, with an ink text aligned on the left. A refusal, an error and the web build use it.

### Best speed (`BestSpeed`)

A yellow block without edge under the field, during a session only: « Meilleure sur 100 m », the value and its unit, in ink. The value is `—` until 100 m are covered. It keeps the width of the widest speed, `70,0` in knots and `129,6` in km/h, so that the label doesn't move. A change of unit doesn't make it flash. With a large text size, the value goes under the label. Screen readers read one sentence, and are not told about each new best.

### Button in the field (`FieldButton`)

« Ouvrir les réglages », under the message of a refusal, or « Réessayer » in the band of the map. It is a blue block without edge, at least 56 px high, with a white label. Pressed: ink. It is less high than the main action.

### Text action (`TextButton`)

An underlined label (bold), for an action that must not compete with the content: « Annuler » on the blue ground (white, 20/28, pressed: ink), « Retirer des records » on a white block (ink, 18/26, pressed: `whitePressed`). Its target is 48 px high. A link to a page outside the app uses it too, and screen readers announce a link.

### Value (`Figure`)

A value made of digits, with a cell for each character. The cells are 0.64 em wide for a digit or a dash, and 0.28 em for `,` and `:`, and 1 em for `—`. It accepts digits, `,`, `:`, `–` and `—` only. The caller gives the size, the color and the label for screen readers, which read one value and not separate digits.

`Figure` doesn't follow the system text size by itself. The caller multiplies the size by `fontScale`, as for the duration. Only the live speed doesn't.

### Tab bar (`AppTabs`)

The same custom bar on every system, instead of the native tabs. White, with 5 tabs of equal width, at least 64 px high: Vitesse, Sessions, Records, Carte, Profil. A tab is 72 px wide on a phone of 360 px, so a label that is too large shrinks.

- **Default:** ink icon and label, 2 px blue line at the top.
- **Selected:** blue icon, blue bold label, and an 8 px blue band at the top. Over a blue screen, the tab looks open to the ground.
- **Pressed:** `whitePressed`.

### Map (`MapScreen`)

The Carte screen: a pale map up to the edges, and a white band under it. The band is always there, so that the map only moves when a text needs more height.

- **Area:** blue fill at 35%, 2 px blue outline. The outline of the selected area is 6 px, and the band gives its name: the color is never alone.
- **Course:** two ink lines, 4 px, 8 px when selected, over the areas. « Départ » and « Arrivée » are above them, in ink with a white halo, in the font of the map (Noto Sans Bold, 16). The intermediate lines are lighter: 2 px, 4 px when selected, with their number (14). A one-way course has an ink arrow on each line (28, or 20 on an intermediate line), towards the next one. A touch on a line wins over the area under it.
- **Club:** an ink point, 8 px of radius, 12 px when selected, with a 3 px white edge. It is over the areas and the courses. The map opens on the areas, so a distant club doesn't zoom it out.
- **Band:** at least 84 px high, 24 px and 16 px of padding, text aligned on the left. The name of an area or of a course is in the Action style, with « Voir les records » (`FieldButton`) under it, which opens the Records screen on it. A course also has its direction in words, in the Signal style: « Sens unique », « Sens libre » or « Aller-retour ». With intermediate lines, the order is under it, in the same style: « Départ, 1, 2, Arrivée ». A club has its town in the Signal style and « Voir le club ». The other texts are in the Signal style: « Touchez une zone, une ligne de parcours ou un club pour voir son nom. », the loading, a failure with « Réessayer », a refusal of the location with « Ouvrir les réglages ».
- **Position:** the dot of MapLibre, with its circle of accuracy.
- **Web:** a white field on the blue ground, with a message.

### Account screens (`AccountView`)

Login, nickname, missing profile and Profil use the column of the Vitesse screen: a title, one field, and the main action under it.

- **Login:** the logo and the name in place of the title, then a hollow field with a sentence in white (bold, 36/45) and the logo of the publisher. « Se connecter avec Coupée » is the main action. After a failure, the field is white with the message. Under the field, on the blue ground: « En vous connectant, vous acceptez les conditions d’utilisation. » (Signal, white), then the links to the terms and to the privacy policy (`TextButton`).
- **Nickname, missing profile and Profil:** a white field with ink texts in the Signal style. The nickname is bold, 36/45. The other actions are `FieldButton`.
- **Club:** a part of the Profil field, « Mon club » (bold, 28/36). Without a club: a sentence and « Choisir un club » (`FieldButton`). With one: its name (bold, 20/28), « Voir mon club » (`FieldButton`) and « Chercher un autre club » (`TextButton`).
- **Garmin:** a part of the Profil field, with its title (bold, 28/36), « Connecté » (bold, 20/28) or a sentence, and « Connecter Garmin » or « Déconnecter Garmin » (`FieldButton`). Once connected, on Android: « Me prévenir des nouvelles activités », a row of 56 px at least with the checkbox of the import and a bold text (18/26), which is a switch for the screen readers. Right after the connection, a sentence, « Me prévenir » (`FieldButton`) and « Plus tard » (`TextButton`) take its place. After a refusal of Android, a sentence and « Ouvrir les réglages » (`FieldButton`) are under it.
- **Units:** a part of the Profil field, « Unités » (bold, 28/36), with two choice cells: « Nœuds et milles » and « km/h et km ». It is also under the message of a build without login.
- **Legal pages:** the last part of the Profil field, « Informations légales » (bold, 28/36), with three links (`TextButton`), one per row. They open in the browser. An error is under them, in the Error style. At the login, it is white on the blue ground.
- **Deletion:** the warning replaces the content of the field, with « Supprimer définitivement ». « Annuler » is the main action. Nothing is red, because red only means stopping.
- **Error:** ink text in the Secondary action style.

### Text field (`TextField`)

A white block with a 4 px ink edge, at least 56 px high, semi-bold 24. The edge is blue when it has the focus. Its label is above, in the Signal style. The nickname (`NicknameField`) has its rules under it (semi-bold, 14/20), then the error. The search of a club uses the same field.

### Logo (`AppLogo`)

A white square field with a wake cut out of it: one boat at the top right, seen from above, and the two arms that open behind it. It is flat, in one color, and always white on the blue ground. The cuts show the ground.

- **Source:** `mobile/assets/images/logo.svg`. The PNG files are drawn from its path: `icon.png` (iOS, and older Android), `android-icon-foreground.png` and `android-icon-monochrome.png` (adaptive icon), `splash-icon.png` and `favicon.png`. The admin has `sillage.svg` and `sillage-icon.png` in `api/public`.
- **Margins:** the field takes 59% of the icon, 43% of the Android layers so that a round mask doesn't cut its corners, and 75% of the favicon.
- **With the name:** 56 px, then « Sillage » (bold, 44/54), 16 px apart. The login has it in place of the title.
- **Splash screen:** the logo alone, 120 px wide, on `blue`. It fades out in 240 ms.

### Publisher logo

The CDV Voile Ardennes logo (`mobile/assets/images/cdv-voile-ardennes.png`) is 128 px wide, on a white block at the bottom left of a hollow field (Vitesse and login), with 8 px and 16 px of padding. It has blue and red parts, so it needs a white ground. Its colors are not colors of the system.

### Choice cells (`ChoiceGrid`)

Cells in two columns, at least 64 px high, 8 px apart. The boat types, the areas and the units use it.

- **Cell:** white, 4 px white edge, ink label (semi-bold, 18/24). Pressed: `whitePressed`.
- **Selected:** ink, with a white label and a check mark.
- **In a white field:** the edge is ink, as for a text field. The cells go in one column when the text is large.

### Boat choice (`BoatTypeChoice`)

« Démarrer » opens « Votre support »: 11 choice cells. « Autre » is alone on the last row and takes its whole width. They share the height of the screen, and scroll when it is too small.

- **Selected:** the last choice on the phone.
- **Actions:** « Confirmer » is the main action. It is hollow until a cell is selected, which only happens before the first session. « Annuler » is a `TextButton` at the right of the title.

### Stop confirmation

« Arrêter » becomes two blocks, and the title says « La mesure continue ». « Continuer » (white) takes the exact place of « Arrêter », and « Arrêter la session » (red) is above it: a double tap never stops the session. The speed, the duration and the best stay on the screen.

### Result (`SessionResult`)

A white field in place of the live speed: the boat type (bold, 28/36), the duration (bold, 28), the best speeds, a sentence that says if the session is saved, and « Terminé » (`FieldButton`). « Démarrer » stays the main action.

### Best speeds of a session (`BestSpeeds`)

A yellow block with the 4 best speeds, `—` for a distance not reached. The result has them two by two (bold, 44, distance in 18/26). The list has them in one row (bold, 22, distance in 14/20), which wraps when the text is large. The unit is in the sentence above: « Meilleures vitesses, en nœuds » or « en km/h ».

### Sessions (`SessionsScreen`)

A list on the blue ground, the newest session first, 16 px apart. Each session is a white block with the date (semi-bold, 14/20), the boat type (bold, 20/28) and the duration, « Envoyée » or « En attente d’envoi » (semi-bold, 14/20, only with a login), and the yellow row of its best speeds. « Envoyée, retirée des records » replaces « Envoyée » for a session taken out. Without any session, a hollow field says where to start one. When the sessions can't be read, and on web, a white field has the message.

A session already sent has a line for each course that it completed: the name (semi-bold, 18/26) and the time (bold, 20), in ink. Under it, the split times are in the order sailed (semi-bold, 18/26), 16 px apart, and go to the next line when there is no room: « 1 : 4:10 », « 2 : 8:35 ». The turn of a round trip has the name of its line. The screen readers read one sentence for the course. When the times can't be loaded, a sentence under the title says it, and the rest of the list doesn't change.

A session that is sent and has a best speed or a time on a course has an action (`TextButton`), above the yellow row: « Retirer des records » or « Remettre dans les records ». It asks for no confirmation, because it can be undone. An error is under it. « Autre » has no ranking, so it doesn't have this action.

Every session has « Supprimer » (`TextButton`), at the right of the action on the records, or under it when there is no room. Alone, it is at the left. A tap replaces it with the warning (Signal, ink), over the whole width, then « Supprimer définitivement » and « Annuler » (`FieldButton`), 16 px apart. The warning is at the place of the button, so a double tap deletes nothing. Nothing is red, because red only means stopping. An error is under the warning, in the Error style.

« Importer » (`TextButton`) is at the right of the title. It is absent without a login, during a measurement and on web. An imported session has « Importée » under its date, or « Garmin, fenix 8 » when it comes from Garmin.

A sailor connected to Garmin has a block under the title (`GarminLine`): « Activités Garmin à importer : 3 » (`FieldButton` with a 4 px white edge, because it is on the blue ground), only when there are some, then « Synchroniser » (`TextButton`). A failure is a white sentence under it, only when the sailor has asked. « Afficher les activités ignorées » (`TextButton`) is next to « Synchroniser » when nothing else is offered.

### Import (`ImportView`)

It takes the place of the Sessions screen, with « Annuler » (`TextButton`) at the right of the title.

- **Progress:** a hollow field with « Fichier 2 sur 12… », then « Session 2 sur 12… » (bold, 36/45).
- **List:** a sentence on the files (Signal), a white row « Support » as on the Records screen, then a white block per session, 16 px apart: the date (semi-bold, 14/20), the sport (bold, 20/28), the duration and the distance (Signal).
- **Checkbox:** a 32 px square with a 4 px ink edge, ink with a white check mark when it is ticked. The whole block answers to the tap. A ticked session has its own « Support : … » (`TextButton`) under it.
- **Not possible:** no checkbox, and the reason in ink (bold, 18/26). A refused file has its name in place of the session.
- **Action:** « Importer (3) », outside the scrolling part. It is hollow without a ticked session, without a boat type and during a measurement, which a sentence explains.
- **Garmin:** the same list for the activities of Garmin, with another title and another sentence. « Afficher les activités ignorées » (`TextButton`) is above the sessions. Without any tick, the action is « Ignorer (3) ».
- **Result:** a white field with the number of sessions (Action), and « Terminé » as the main action.

### Records (`RecordsScreen`)

The rankings, on the blue ground. The choices and the list scroll together.

- **View:** two cells at the top, « Vitesse » and « Parcours », in the style of the distances. They share the boat type.
- **Choices:** « Support » and « Zone » are white rows, at least 56 px high, with the name (semi-bold, 18/26), the value (bold, 20/28) at the right and a chevron. A tap opens choice cells on the whole screen, with « Annuler » at the right of the title, and a tap on a cell closes them. The boat types don't have « Autre ». The areas start with « Partout ».
- **Distances:** 4 cells in one row, at least 56 px high, ink when selected. They go two by two when the text is large.
- **Caption:** « Meilleures vitesses sur 100 m, en nœuds » or « en km/h », so that the selected distance is also in words.
- **Line:** a white block for each sailor, 4 px apart: the rank (bold, 20), the nickname, the club and the day under it (semi-bold, 14/20, one row each) and the speed (bold, 28). Without a club, its row isn't there. When the text is too large for one row, the speed goes under the nickname, at the right. Yellow is not used: it is the best result of the sailor, and here every value is a best.
- **Courses:** « Parcours » replaces « Zone », and starts on the first course. There are no distances. The caption gives the direction: « Sens libre : meilleurs temps ». A line has a time in place of the speed. For a course in any direction, the direction sailed is next to the day.
- **Own line:** ink, with white texts and « Vous ». When the sailor is beyond the 100 lines, this line stays under the list, with a 4 px white edge above it.
- **Messages:** a white field for the boat type to choose, the loading, an empty ranking, and a failure with « Réessayer ».
- **Without login, and on web:** a white field with a message.

### Clubs (`ClubsScreen`, `ClubScreen`)

Two pages above the tabs: they cover the tab bar, and appear without a movement. « Retour » (`TextButton`) is at the right of the title, as « Annuler » in a choice (`ScreenHeader`).

- **Search:** a white field with « Nom ou commune », then a white row for each club, at least 56 px high and 4 px apart: the name (bold, 20/28) and the town (Signal). The list follows the text at each letter.
- **Club:** a white block with the logo (96 px high, aligned on the left), the name (Action), the town and « Membres : 36 » (Signal), then « Rejoindre » or « Quitter le club » (`FieldButton`). A club without a logo starts with its name: nothing takes the place of the logo.
- **Change of club:** a sentence with the names of the two clubs replaces « Rejoindre », with « Changer de club » and « Annuler ».
- **Rankings:** those of the Records screen under the block, with the same choices. The lines don't repeat the club. Everything scrolls together.
- **Messages:** a white field for the loading, a failure with « Réessayer », and a search without a result.

### Public pages

The landing page, the contact form and the legal pages (ADR 0030), served by the API and not by the app. They have the same colors, square corners and typeface. The values are in `api/assets/site/page.css`, in `rem`, so that they follow the text size of the browser.

- **Typeface:** Lexend in the same two weights. On these pages only, it is one family with `font-weight` 600 and 700.
- **Wide layout:** the content of a page is 1120 px wide at most, and centered. From 768 px, the text and the capture are side by side, the features are in two columns, and the steps of the installation are next to the action. Under 768 px, there is one column. A page of text is 720 px wide at most.
- **Bands:** the landing page is a stack of bands over the whole width, blue and white in turn. The introduction, the prices and the installation are blue.
- **Header and footer:** the header is blue, with the logo (40 px) and the name (bold, 24). The footer is white, with a 4 px blue line above it, because the logo of the publisher needs a white ground.
- **Hierarchy:** title (bold, 32, then 44 on the wide layout), section (bold, 28, then 36), text (semi-bold, 18). « Gratuit pour les marins et pour les clubs de la FFVoile. » has the size of the title.
- **Main action:** a block at least 84 px high and 560 px wide at most, without edge, bold 24. White on blue (hover and pressed: `whitePressed`), or blue on white (hover and pressed: ink). The other actions are blue blocks, at least 56 px high.
- **Features:** a title (bold, 20) and a sentence, under a 4 px blue line. No card and no icon.
- **Captures:** the real screens of the app with made-up data, with a 4 px edge, white on blue and ink on white. Yellow and red only appear in them.
- **Form:** the text fields of the app, with an ink edge. The subjects are choice cells, ink when selected, with a radio button. Only the fields of the chosen subject are visible. An error is ink text (bold) under its field, and an ink block with white text at the top sums them up.

## Do's and Don'ts

### Do:

- **Do** take the colors from `Colors`, and give each flag color its one job.
- **Do** put a 4 px white edge around a red block on the blue ground.
- **Do** use `Figure` for a value that changes on the screen.
- **Do** make the main action at least 84 px high, and every other target at least 48 px.
- **Do** keep the main action outside the scrolling part.
- **Do** put the CDV Voile Ardennes logo on a white ground, and the Sillage logo in white on `blue`.
- **Do** check a new screen with a large system text size and with reduced motion.
- **Do** write the interface in French, with *vous*, through translation keys (ADR 0004).

### Don't:

- **Don't** use yellow for anything other than the best result, or red for anything other than stopping.
- **Don't** add a rounded corner, a shadow or a gradient.
- **Don't** add a dark version, or a different look for one system.
- **Don't** set `fontWeight`, or add a third weight or another typeface.
- **Don't** let a changing value move the elements around it.
- **Don't** add a gauge, a stat card, or a drawn flag or rope.
- **Don't** give a state by its color alone.
