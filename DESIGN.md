---
name: Sillage
description: Speed of club sailors by GPS, shown as soft blocks of signal flag colors.
colors:
  blue: "#0B3FA8"
  blueDeep: "#082F82"
  blueDeepPressed: "#06235F"
  blueLine: "#2A50A0"
  blueMist: "#C9D6F5"
  blueSoft: "#E6ECFA"
  blueSoftPressed: "#D3DDF3"
  wake: "#1146AF"
  white: "#FFFFFF"
  whitePressed: "#D3DDF3"
  whiteLine: "#D9E1F2"
  yellow: "#FFD200"
  yellowSoft: "#FFF1AE"
  yellowInk: "#5A4600"
  red: "#D7182A"
  redPressed: "#A90F1E"
  ink: "#0B1B3F"
  slate: "#45547A"
typography:
  speed:
    fontFamily: "Lexend_700Bold"
    fontSize: "143px"
    lineHeight: 1.25
  ready:
    fontFamily: "Lexend_700Bold"
    fontSize: "44px"
    lineHeight: "52px"
  headline:
    fontFamily: "Lexend_700Bold"
    fontSize: "32px"
    lineHeight: "41px"
  best:
    fontFamily: "Lexend_700Bold"
    fontSize: "36px"
    lineHeight: 1.25
  actionLarge:
    fontFamily: "Lexend_700Bold"
    fontSize: "28px"
    lineHeight: "36px"
  action:
    fontFamily: "Lexend_700Bold"
    fontSize: "22px"
    lineHeight: "30px"
  title:
    fontFamily: "Lexend_700Bold"
    fontSize: "28px"
    lineHeight: "36px"
  step:
    fontFamily: "Lexend_600SemiBold"
    fontSize: "20px"
    lineHeight: "28px"
  name:
    fontFamily: "Lexend_700Bold"
    fontSize: "26px"
    lineHeight: "34px"
  blockTitle:
    fontFamily: "Lexend_700Bold"
    fontSize: "20px"
    lineHeight: "28px"
  message:
    fontFamily: "Lexend_600SemiBold"
    fontSize: "22px"
    lineHeight: "32px"
  button:
    fontFamily: "Lexend_600SemiBold"
    fontSize: "18px"
    lineHeight: "26px"
  body:
    fontFamily: "Lexend_500Medium"
    fontSize: "16px"
    lineHeight: "25px"
  detail:
    fontFamily: "Lexend_500Medium"
    fontSize: "14px"
    lineHeight: "20px"
  tab:
    fontFamily: "Lexend_600SemiBold"
    fontSize: "13px"
    lineHeight: "20px"
rounded:
  field: "28px"
  action: "26px"
  block: "24px"
  control: "18px"
  cell: "14px"
  box: "10px"
spacing:
  half: "2px"
  one: "4px"
  two: "8px"
  three: "16px"
  gutter: "20px"
  four: "24px"
components:
  main-action-white:
    backgroundColor: "{colors.white}"
    textColor: "{colors.blue}"
    typography: "{typography.actionLarge}"
    rounded: "{rounded.action}"
    padding: "8px 16px"
    height: "84px"
  main-action-white-pressed:
    backgroundColor: "{colors.whitePressed}"
  main-action-red:
    backgroundColor: "{colors.red}"
    textColor: "{colors.white}"
    typography: "{typography.actionLarge}"
    rounded: "{rounded.action}"
    padding: "8px 16px"
    height: "84px"
  main-action-red-pressed:
    backgroundColor: "{colors.redPressed}"
  main-action-ashore:
    typography: "{typography.action}"
    height: "68px"
  main-action-waiting:
    backgroundColor: "{colors.blueDeep}"
    textColor: "{colors.blueMist}"
  button-blue:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.white}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
    height: "56px"
  button-blue-pressed:
    backgroundColor: "{colors.blueDeep}"
  button-soft:
    backgroundColor: "{colors.blueSoft}"
    textColor: "{colors.blue}"
    rounded: "{rounded.control}"
    height: "56px"
  button-soft-pressed:
    backgroundColor: "{colors.blueSoftPressed}"
  button-deep:
    backgroundColor: "{colors.blueDeep}"
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
    height: "56px"
  speed-field-ready:
    backgroundColor: "{colors.blueDeep}"
    textColor: "{colors.white}"
    typography: "{typography.ready}"
    rounded: "{rounded.field}"
  speed-field-live:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.speed}"
    rounded: "{rounded.field}"
  best-speed:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
    typography: "{typography.best}"
    rounded: "{rounded.block}"
    padding: "8px 20px"
  best-speed-flash:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.yellow}"
  choice-cell:
    backgroundColor: "{colors.blueDeep}"
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
    height: "64px"
  choice-cell-selected:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
  tab:
    backgroundColor: "{colors.white}"
    textColor: "{colors.slate}"
    typography: "{typography.tab}"
    height: "64px"
  tab-selected:
    textColor: "{colors.blue}"
---

# Design System: Sillage

## Overview

**Creative North Star: "The Flag Hoist, in Sailcloth"**

A screen is a few flat blocks of signal flag colors, each with one job, with the round corners and the quiet tones of a cloth. It must be read in one glance on the water, in full sun, with spray and wet hands. The number is the largest thing on the screen.

There is one daylight look, with no dark version, because a dark screen reflects the sun. It is the same on iOS, Android and web (ADR 0006). The system refuses gauges, stat cards, drawn flags or ropes, and the dark tracker look. The blue frame around a white field is the P flag, the preparatory signal in racing. It is accepted as a layout, and the app gives it no meaning.

This file describes the screens of the app as built. The section « Public pages » describes the web pages. The values come from `mobile/src/constants/theme.ts` and from the components. Sizes are in density-independent pixels, written `px` here.

**Key Characteristics:**

- Flat blocks with round corners, without shadow or gradient.
- White is what is read and what is selected. What waits rests in the ground, in deep blue.
- One job for each flag color, and two tones of text.
- One very large number, in cells that don't move.
- One main action, as wide as the column.
- One look, on every system.

## Colors

Four flag colors at full strength, and quiet tones of the blue and of the yellow around them. No color is transparent, except the fill of a record area, so that the map stays readable under it.

### Primary

- **Blue** (`blue`): the ground of the screens. It is also the action on a white block, and the selected tab.
- **White** (`white`): the live value, the content to read, the selected choice, the main action and the tab bar.
- **Deep blue** (`blueDeep`): what waits on the ground. The choices, the rows of the filters, a field without a measurement, an action that can't answer yet. `blueLine` separates its rows, and `blueMist` is its secondary text.

### Secondary

- **Red** (`red`): stopping, and nothing else. Errors and refusals are not red: they are ink text on a white block.

### Tertiary

- **Yellow** (`yellow`): the best result, and nothing else. It is the block of the best speed over 100 m, and of the 4 best speeds of the session that just stopped.
- **Pale yellow** (`yellowSoft`): the best results of the past sessions, in the list. `yellowInk` is the secondary text on the two yellows.

### Neutral

- **Ink** (`ink`): the main text on white and on yellow, a navy and not a black. It is also the ground of the flash of a new best, and the lines of the courses and the points of the clubs on the map.
- **Slate** (`slate`): the secondary text on white: a date, a unit, a club, an explanation.
- **Soft blue** (`blueSoft`): the quiet actions on a white block, the line of the sailor in the rankings, and the pressed state of a row.
- **White line** (`whiteLine`): the 1 px line between two rows of a white block.
- **Pressed tones** (`whitePressed`, `redPressed`, `blueDeepPressed`, `blueSoftPressed`): the pressed states only.
- **Wake** (`wake`, only in `wake.svg`): the arms of the wake, on deep blue.

### Contrast

| Pair | Ratio |
|------|-------|
| Ink on white | 16.9:1 |
| Slate on white | 7.5:1 |
| Slate on soft blue | 6.3:1 |
| Blue on soft blue | 7.7:1 |
| White on blue | 9.2:1 |
| White on deep blue | 12.1:1 |
| Mist on deep blue | 8.3:1 |
| White on wake | 8.3:1 |
| White on red | 5.2:1 |
| Ink on yellow | 11.6:1 |
| Yellow ink on yellow | 6.3:1 |
| Yellow ink on pale yellow | 8.0:1 |
| Deep blue on blue | 1.3:1, never the only sign of a state |
| Red on blue | 1.8:1, never side by side |
| Yellow on white | 1.5:1, never as text |

### Named Rules

**The One Job Rule.** A flag color keeps the same meaning on every screen. If a new element needs a color for another reason, it uses a blue, white or ink.

**The Resting Rule.** On the blue ground, what waits is deep blue and what is read or selected is white. On a white block, the same choice is soft blue, then blue.

**The White Edge Rule.** Red never touches blue. A 4 px white edge separates them, and it is the only thick edge of the app.

**The Words Too Rule.** A state is never given by the color alone. It also has a text or a check mark, such as « Mesure en cours », « Vous » or « Envoyée ».

## Typography

**Display Font:** Lexend Bold (`Lexend.bold`, weight 700)
**Label Font:** Lexend SemiBold (`Lexend.semiBold`, weight 600)
**Body Font:** Lexend Medium (`Lexend.medium`, weight 500)

Lexend is the only typeface, in these three weights only. It comes from `@expo-google-fonts/lexend` and is loaded in the root layout. If the loading fails, the system font is used.

### Hierarchy

- **Speed** (bold, line height 1.25): the live speed. The size is computed: it is the largest at which `99,9` fits in the field, with a limit of 17% of the window height. Every speed in knots has the same size, and in km/h too up to `99,9`. From 100 km/h, which is very rare, the size is the one at which `129,6` fits. The value of the front matter is the size on a 390 × 844 screen.
- **Ready** (bold, 44/52): the message before a session.
- **Best** (bold, 36, line height 1.25): the best speed over 100 m. Its label and its unit are semi-bold, 17/24, in yellow ink.
- **Headline** (bold, 32/41): the sentence of a deep blue field.
- **Action** (bold, 28/36 around a measurement, 22/30 ashore): the label of the main action.
- **Title** (bold, 28/36): the name of a place, such as a tab or a club page.
- **Step** (semi-bold, 20/28): the title of a step or of a state, such as « Mesure en cours » or « Votre support ».
- **Unit** (semi-bold, 28/36, slate): « nœuds » or « km/h », under the speed.
- **Name** (bold, 26/34): an area, a course or a club that is alone in its block.
- **Block title** (bold, 20/28): the title of a white block, and the boat type of a session.
- **Message** (semi-bold, 22/32): a refusal, an error, or the message of the web build, alone in its field. An error among other texts is 20/28, and a warning 18/27.
- **Button** (semi-bold, 18/26), **row** (semi-bold, 17/25) and **chip** (semi-bold, 16/24).
- **Body** (medium, 16/25, slate on white, white on blue): the explanations and the captions.
- **Detail** (medium, 14/20, slate): a date, a club, a state.
- **Tab** (semi-bold, 13/20, bold when selected): the labels of the tab bar.

### Named Rules

**The One Family Per Weight Rule.** Each weight is its own font family. Set `fontFamily`, never `fontWeight`.

**The Two Tones Rule.** On white, the main text is ink and what comes with it is slate. The weight follows: semi-bold or bold, then medium.

**The Equal Cells Rule.** Lexend has no tabular figures. A value that changes on the screen uses `Figure`, which gives the same cell to each digit, so that the value doesn't move.

**The Text Size Rule.** The live speed doesn't follow the system text size: it already fills the field. Everything else follows it. The tab labels stop at 200%, and shrink to stay on one line.

## Layout

One column in portrait, centered, 560 px wide at most (`MaxFieldWidth`). There is no breakpoint: on a tablet the blue ground gets wider, and the column stops growing. The public pages have their own layout.

- **Order:** the title and the duration, the field, the best speed during a session, the main action, the tab bar.
- **Spacing:** 20 px (`Gutter`) at the sides, under the action and inside a white block. 16 px (`three`) between the blocks. 24 px (`four`) inside a field. 8 px (`two`) and 4 px (`one`) inside a group.
- **Field:** it takes the height that is left, with a minimum of 240 px.
- **Best speed:** it is visible without scrolling from 360 × 640 up, at the normal text size, except above the two blocks of the stop confirmation. On a smaller screen it scrolls.
- **Header** (`ScreenHeader`): at least 40 px high, with or without an action. What is at the right goes to a second line when the text is too large.
- **Scrolling:** the header, the field and the best speed scroll when they don't fit. The main action stays outside, so that « Arrêter » is always in reach.
- **Safe areas:** the screen keeps the top, left and right insets. The tab bar adds the bottom one.

## Elevation & Depth

There is no shadow and no gradient. A block is separated by its color and its corners. Only two blocks are over another one: the band over the bottom of the map, and the corners of the tab bar over the blue.

On web, the focus ring is a 3 px ink outline with a 6 px white ring around the element. The white ring is written with `box-shadow`, without blur. It is not a shadow. Ink and white together are visible on blue, on white and on red.

### Motion

At launch, the splash screen fades out in 240 ms. When the measurement starts, the white fill goes up from the bottom of the field, like a flag, in 240 ms with `ease-out`. With reduced motion, the field is white at once.

When the best speed on the screen gets better, its block is inverted (yellow on ink) for 400 ms, without a fade. With reduced motion, only the value changes.

A swipe moves the screens with the finger, then they settle in 240 ms with `ease-out` (`SwipeTabSlot`). A press on the tab bar changes the screen at once. The thumb of a switch slides in 160 ms. With reduced motion, both go to their end at once. Nothing else moves in the app, and the pressed states change without transition.

## Shapes

Every block is a rectangle with round corners, continuous on iOS (`Rounded`). The larger the block, the rounder: a field (28 px), the main action (26), a white block of a column (24), a button, a cell or a group of rows (18), a cell inside a control (14), a checkbox (10). A chip and a tag are fully round. The logo of Sillage keeps its square corners.

Rows that belong together are one block, with 1 px lines between them (`RowGroup`). In a long list, the first row and the last one have the corners of the block.

**The Wake.** A deep blue field has the two arms of the wake of the logo behind its content (`Wake`), tone on tone, starting under its text. It is only where nothing is measured: before a session, at the login, without any session, and during an import. It is never behind a value.

The icons are drawn lines: 24 px, 2 px strokes, round ends, one color. The check mark has 3 px strokes.

## Components

### Main action (`BlockButton`)

A block as wide as the column. There is one per screen at most, at the bottom.

- **Size:** `large` around a measurement (Vitesse), at least 84 px high, for a wet thumb. `medium` ashore, at least 68 px.
- **White:** « Démarrer ». White block, blue label. Pressed: `whitePressed`.
- **Red:** « Arrêter ». Red block, white label, 4 px white edge. Pressed: `redPressed`.
- **Busy:** « Démarrage… ». The block goes back into the ground: deep blue, with a label in `blueMist`. It doesn't answer, and screen readers get the busy and disabled states.
- **Disabled:** « Confirmer » before a choice. Like busy.
- **Absent:** the web build can't measure, so it has no main action. The Profil screen has none either.

### Field (`SpeedField`)

The large block of the screen. It always has the same place, and its content depends on the session.

- **Before a session:** deep blue with the wake, « Prêt à mesurer » in white at the top left, and the logo of the publisher at the bottom left.
- **Live:** white, with the speed, the unit and the line of the signal, centered. The line of the signal keeps its place when it is empty, so that the speed doesn't move.
- **No signal:** the speed is `–,–`, with « Recherche du signal GPS… » under the unit.
- **Message:** white, with an ink text aligned on the left. A refusal, an error and the web build use it.

### Best speed (`BestSpeed`)

A yellow block under the field, during a session only: « Meilleure sur 100 m » and the unit in yellow ink, and the value in ink. The value is `—` until 100 m are covered. It keeps the width of the widest speed, `70,0` in knots and `129,6` in km/h, so that the label doesn't move. A change of unit doesn't make it flash. With a large text size, the value goes under the label. Screen readers read one sentence, and are not told about each new best.

### Button (`FieldButton`)

At least 56 px high, less than the main action, with a semi-bold label. Its tone gives its weight:

- **Blue:** the action that a white block asks for, such as « Ouvrir les réglages », « Voir les records » or « Rejoindre ». Pressed: `blueDeep`.
- **Soft:** a quiet action on a white block, or one to think about: « Changer de pseudo », « Déconnecter Garmin », « Supprimer définitivement ». Soft blue with a blue label.
- **Deep:** on the blue ground: « Se déconnecter ».

### Text action (`TextButton`)

An action that must not compete with the content.

- **Chip:** a deep blue block on the blue ground, 40 px high with a target of 48: « Annuler », « Retour » and « Importer » at the right of a title.
- **Underlined:** a text on the blue ground, for the links of the login and « Supprimer mon compte ».
- **Blue:** a blue text on a white block, without a line: « Retirer des records ».

The target of a text is 48 px high. Screen readers announce a link for a page outside the app.

### Rows (`Row`, `RowGroup`)

A line that answers to a tap, at least 56 px high: a label, a value at the right or a detail under it, and an icon. With a large text, the value goes under the label. A chevron goes on in the app, an arrow opens the browser. On the blue ground, the group is deep blue, with the name of a choice in `blueMist` and its value in white. On white, the rows are in a `Section`.

### Section (`Section`)

A white block for one subject, with its title (Block title) and a state at its right, such as « Connecté ». The Profil screen is a column of sections.

### State (`IconText`)

An icon and its text: « Envoyée » with a check mark, « En attente d’envoi » with a clock. The icon never replaces the text.

### Switch (`Toggle`)

56 × 34 px, blue with a white thumb when it is on, a slate edge and thumb when it is off. The row around it answers to the tap. It is the same on every system.

### Value (`Figure`)

A value made of digits, with a cell for each character. The cells are 0.64 em wide for a digit or a dash, and 0.28 em for `,` and `:`, and 1 em for `—`. It accepts digits, `,`, `:`, `–` and `—` only. The caller gives the size, the color and the label for screen readers, which read one value and not separate digits.

`Figure` doesn't follow the system text size by itself. The caller multiplies the size by `fontScale`, as for the duration. Only the live speed doesn't.

### Tab bar (`AppTabs`)

The same custom bar on every system, instead of the native tabs. White, with round corners at the top over the blue, and 5 tabs of equal width, at least 64 px high: Vitesse, Sessions, Records, Carte, Profil. On the map, whose band is white too, a 1 px line replaces the corners. A label that is too large shrinks.

- **Default:** slate icon and label.
- **Selected:** blue icon, blue bold label, and a blue notch (36 × 5 px) at the top, as if the tab were open to the ground.
- **Pressed:** `blueSoft`.

**Swipe (`SwipeTabSlot`).** A swipe across a screen leads to the next tab or to the former one, and the screen follows the finger. It goes on from a third of the width or with a quick flick, and stops at the first tab and at the last one. Two exceptions:

- During a measurement, nothing swipes from the Vitesse screen: spray and wet hands touch it. The tab bar still works.
- On the map, which moves with the same gesture, the swipe starts from the band.

### Map (`MapScreen`)

The Carte screen: a pale map up to the edges, and a white band with round corners over its bottom. The band is always there, so that the map only moves when a text needs more height.

- **Area:** blue fill at 22%, 2 px blue outline. The selected area has a fill at 35% and an outline of 6 px, and the band gives its name: the color is never alone.
- **Course:** two ink lines, 4 px, 8 px when selected, over the areas. « Départ » and « Arrivée » are above them, in ink with a white halo, in the font of the map (Noto Sans Bold, 16). The intermediate lines are lighter: 2 px, 4 px when selected, with their number (14). A one-way course has an ink arrow on each line (28, or 20 on an intermediate line), towards the next one. A touch on a line wins over the area under it.
- **Club:** an ink point, 8 px of radius, 12 px when selected, with a 3 px white edge. It is over the areas and the courses. The map opens on the areas, so a distant club doesn't zoom it out.
- **Band:** at least 92 px high, 24 px and 20 px of padding, text aligned on the left. The name of an area or of a course is in the Name style, with « Voir les records » (`FieldButton`) under it, which opens the Records screen on it. A course also has its direction in words, in the Body style: « Sens unique », « Sens libre » or « Aller-retour ». With intermediate lines, the order is under it, in the same style: « Départ, 1, 2, Arrivée ». A club has its town in the Body style and « Voir le club ». The other texts are in the Body style: « Touchez une zone, une ligne de parcours ou un club pour voir son nom. », the loading, a failure with « Réessayer », a refusal of the location with « Ouvrir les réglages ».
- **Position:** the dot of MapLibre, with its circle of accuracy.
- **Web:** a white field on the blue ground, with a message.

### Account screens (`AccountView`)

Login, nickname, missing profile and Profil use the column of the Vitesse screen: a title, then one field with the main action under it, or a column of sections.

- **Login:** the logo and the name in place of the title, then a deep blue field with the wake, a sentence in white (Headline) and the logo of the publisher. « Se connecter avec Coupée » is the main action. After a failure, the field is white with the message. Under the field, on the blue ground: « En vous connectant, vous acceptez les conditions d’utilisation. » (Body, white), then the links to the terms and to the privacy policy.
- **Nickname and missing profile:** a white field. The other actions are soft buttons.
- **Profil:** a section for the nickname (bold, 32/40), « Mon club », « Garmin », « Unités » and « Informations légales ». Then, on the ground, « Se déconnecter » (deep button) and « Supprimer mon compte » (underlined). There is no main action: nobody opens this screen to leave.
- **Club:** without a club, a sentence and « Choisir un club » (blue button). With one, two rows: its name with « Voir mon club », and « Chercher un autre club ».
- **Garmin:** « Connecté » at the right of the title, or a sentence, and « Connecter Garmin » (blue) or « Déconnecter Garmin » (soft). Once connected, on Android: « Me prévenir des nouvelles activités », a row with a switch. Right after the connection, a sentence, « Me prévenir » (blue button) and « Plus tard » (blue text) take its place. After a refusal of Android, a sentence and « Ouvrir les réglages » (blue button) are under it.
- **Units:** two choice cells on white, « Nœuds et milles » and « km/h et km ». They are also under the message of a build without login.
- **Legal pages:** three rows that open the browser. An error is under them. At the login, it is white on the blue ground.
- **Changing the nickname, deleting the account:** a white field takes the place of the sections. For the deletion it has the warning, with « Supprimer définitivement » (soft), and « Annuler » is the main action. Nothing is red, because red only means stopping.
- **Error:** ink text, semi-bold 20/28.

### Text field (`TextField`)

A white block with round corners and a 2 px slate edge, at least 60 px high, semi-bold 22. The edge is blue when it has the focus. Its label is above (semi-bold, 16/24). On the blue ground, the edge is white, then ink with the focus, and the label is white: the search of a club uses it. The nickname (`NicknameField`) has its rules under it (Detail), then the error.

### Logo (`AppLogo`)

A white square field with a wake cut out of it: one boat at the top right, seen from above, and the two arms that open behind it. It is flat, in one color, and always white on the blue ground. The cuts show the ground.

- **Source:** `mobile/assets/images/logo.svg`. The PNG files are drawn from its path: `icon.png` (iOS, and older Android), `android-icon-foreground.png` and `android-icon-monochrome.png` (adaptive icon), `splash-icon.png` and `favicon.png`. The admin has `sillage.svg` and `sillage-icon.png` in `api/public`.
- **Margins:** the field takes 59% of the icon, 43% of the Android layers so that a round mask doesn't cut its corners, and 75% of the favicon.
- **With the name:** 52 px, then « Sillage » (bold, 40/50), 16 px apart. The login has it in place of the title.
- **Splash screen:** the logo alone, 120 px wide, on `blue`. It fades out in 240 ms.

### Publisher logo

The CDV Voile Ardennes logo (`mobile/assets/images/cdv-voile-ardennes.png`) is 120 px wide, on a white block with round corners, 20 px from the bottom left of a deep blue field (Vitesse and login), with 10 px and 16 px of padding. It has blue and red parts, so it needs a white ground. Its colors are not colors of the system.

### Choice cells (`ChoiceGrid`, `ChoiceCells`)

- **Grid (`ChoiceGrid`):** cells in two columns on the blue ground, at least 64 px high, 10 px apart, for the boat types and the areas. Deep blue with a white label (semi-bold, 17/23). The selected cell is white, with an ink label and a blue check mark. The cells go in one column when the text is large.
- **Track (`ChoiceCells`):** a few short options in one deep blue block, with cells of 48 px. The selected cell is white. The view of the rankings and the distances use it. They go two by two when the text is large.
- **Track on white:** soft blue with blue labels, and the selected cell is blue with a white label. The units use it. The cells go in one column when the text is large.

### Boat choice (`BoatTypeChoice`)

« Démarrer » opens « Votre support »: 11 choice cells. « Autre » is alone on the last row and takes its whole width. They share the height of the screen, and scroll when it is too small.

- **Selected:** the last choice on the phone.
- **Actions:** « Confirmer » is the main action. It waits in the ground until a cell is selected, which only happens before the first session. « Annuler » is a chip at the right of the title.

### Stop confirmation

« Arrêter » becomes two blocks, and the title says « La mesure continue ». « Continuer » (white) takes the exact place of « Arrêter », and « Arrêter la session » (red) is above it: a double tap never stops the session. The speed, the duration and the best stay on the screen.

### Result (`SessionResult`)

A white field in place of the live speed: the boat type (Name), the duration (bold, 26, slate), the best speeds, a sentence that says if the session is saved, with a check mark when it is, and « Terminé » (soft button). « Démarrer » stays the main action.

### Best speeds of a session (`BestSpeeds`)

The 4 best speeds, `—` for a distance not reached. The result has them two by two in a yellow block (bold, 44, distance in 16/24). The list has them in one pale yellow row at the bottom of the session (bold, 22, distance in 14/20), which wraps when the text is large. The unit is in the sentence above: « Meilleures vitesses, en nœuds » or « en km/h ».

### Sessions (`SessionsScreen`)

A list on the blue ground, the newest session first, 16 px apart. Each session is a white block with the date (Detail), the boat type (Block title) and the duration (slate), « Envoyée » or « En attente d’envoi » with its icon (only with a login), and the pale yellow row of its best speeds. « Envoyée, retirée des records » replaces « Envoyée » for a session taken out. « Importée », or « Garmin, fenix 8 », is next to it for an imported session. Without any session, a deep blue field with the wake says where to start one. When the sessions can't be read, and on web, a white field has the message.

A session already sent has a line for each course that it completed, under a 1 px line: the name (semi-bold, 17/25) and the time (bold, 20), in ink. Under it, the split times are in the order sailed (medium, 16/24, slate), 16 px apart, and go to the next line when there is no room: « 1 : 4:10 », « 2 : 8:35 ». The turn of a round trip has the name of its line. The screen readers read one sentence for the course. When the times can't be loaded, a sentence under the title says it, and the rest of the list doesn't change.

A session that is sent and has a best speed or a time on a course has an action (blue text), above the yellow row: « Retirer des records » or « Remettre dans les records ». It asks for no confirmation, because it can be undone. An error is under it. « Autre » has no ranking, so it doesn't have this action.

Every session has « Supprimer » (blue text), at the right of the action on the records, or under it when there is no room. Alone, it is at the left. A tap replaces it with the warning (semi-bold, 18/27), over the whole width, then « Supprimer définitivement » (soft) and « Annuler » (blue), 12 px apart. The warning is at the place of the button, so a double tap deletes nothing. Nothing is red, because red only means stopping. An error is under the warning, in the Error style.

« Importer » (chip) is at the right of the title. It is absent without a login, during a measurement and on web.

A sailor connected to Garmin has a group of rows under the title (`GarminLine`): « Activités Garmin à importer : 3 », only when there are some, then « Synchroniser ». A failure is a white sentence under it, only when the sailor has asked. « Afficher les activités ignorées » is a third row when nothing else is offered.

### Import (`ImportView`)

It takes the place of the Sessions screen, with « Annuler » (chip) at the right of the title.

- **Progress:** a deep blue field with the wake, « Fichier 2 sur 12… », then « Session 2 sur 12… » (Headline), and a white bar at its bottom for what is done.
- **List:** a sentence on the files (Body, white), a row « Support » as on the Records screen, then a white block per session, 16 px apart: the date (Detail), the sport (Block title), the duration and the distance (Body).
- **Checkbox:** a 32 px square with round corners and a 2 px slate edge, blue with a white check mark when it is ticked. The whole block answers to the tap. A ticked session has its own « Support : … » (blue text) under it.
- **Not possible:** no checkbox, and the reason in ink (semi-bold, 16/24). A refused file has its name in place of the session.
- **Action:** « Importer (3) », outside the scrolling part. It waits in the ground without a ticked session, without a boat type and during a measurement, which a sentence explains.
- **Garmin:** the same list for the activities of Garmin, with another title and another sentence. « Afficher les activités ignorées » (chip) is above the sessions. Without any tick, the action is « Ignorer (3) ».
- **Result:** a white field with a check mark, the number of sessions (Name), and « Terminé » as the main action.

### Records (`RecordsScreen`)

The rankings, on the blue ground. The choices are deep blue and the ranking is white, so that the list stands out. They scroll together.

- **View:** a track of two cells at the top, « Vitesse » and « Parcours ». They share the boat type.
- **Choices:** « Support » and « Zone » are two rows of one group. A tap opens choice cells on the whole screen, with « Annuler » at the right of the title, and a tap on a cell closes them. The boat types don't have « Autre ». The areas start with « Partout ».
- **Distances:** a track of 4 cells.
- **Caption:** « Meilleures vitesses sur 100 m, en nœuds » or « en km/h », so that the selected distance is also in words.
- **List:** one white block, with a 1 px line between two sailors: the rank (bold, 18, slate), the nickname (bold, 18/26), the club and the day under it (Detail, one row each) and the speed (bold, 26). Without a club, its row isn't there. When the text is too large for one row, the speed goes under the nickname, at the right. Yellow is not used: it is the best result of the sailor, and here every value is a best.
- **Courses:** « Parcours » replaces « Zone », and starts on the first course. There are no distances. The caption gives the direction: « Sens libre : meilleurs temps ». A line has a time in place of the speed. For a course in any direction, the direction sailed is next to the day.
- **Own line:** a soft blue ground over the whole width, with the rank and the value in blue, and the tag « Vous » next to the nickname. When the sailor is beyond the 100 lines, this line stays under the list, as a block of its own.
- **Messages:** a white block for the boat type to choose, the loading, an empty ranking, and a failure with « Réessayer ».
- **Without login, and on web:** a white field with a message.

### Clubs (`ClubsScreen`, `ClubScreen`)

Two pages above the tabs: they cover the tab bar, and appear without a movement. « Retour » (chip) is at the right of the title, as « Annuler » in a choice (`ScreenHeader`).

- **Search:** « Nom ou commune » on the blue ground, then one white block with a row for each club: the name and the town under it. The list follows the text at each letter.
- **Club:** a section with the logo (96 px high, aligned on the left), the name (Name), the town and « Membres : 36 » (Body), then « Rejoindre » (blue button), or « C’est votre club. » with a check mark and « Quitter le club » (soft). A club without a logo starts with its name: nothing takes the place of the logo.
- **Change of club:** a sentence with the names of the two clubs replaces « Rejoindre », with « Changer de club » (blue) and « Annuler » (soft).
- **Rankings:** those of the Records screen under the section, with the same choices. The lines don't repeat the club. Everything scrolls together.
- **Messages:** a white block for the loading, a failure with « Réessayer », and a search without a result.

### Public pages

The landing page, the contact form and the legal pages (ADR 0030), served by the API and not by the app. They have the colors, the corners and the typeface of the app. The values are in `api/assets/site/page.css`, in `rem`, so that they follow the text size of the browser.

- **Typeface:** Lexend in the same three weights. On these pages only, it is one family with `font-weight` 500, 600 and 700.
- **Ground:** blue, as in the app. What is read is on white blocks as wide as the window, with round corners (40 px).
- **Wide layout:** the content of a page is 1120 px wide at most, and centered. From 768 px, the text and the capture are side by side, and the features are in two columns. Under 768 px, there is one column. A page of text is 672 px wide at most.
- **Landing page:** bands over the whole width, on the ground and on white in turn. The introduction, the prices and the installation are on the ground. The wake is behind the introduction only, in `#0A3A9C`, a tone between the blue and the deep blue.
- **Header and footer:** the header is on the ground, with the logo (40 px) and the name (bold, 24). The footer is white, because the logo of the publisher needs a white ground. It has round corners under a blue band, as the tab bar, and a 1 px line under a page of text. On a short page, it stays at the bottom of the window.
- **Hierarchy:** title (bold, 32, then 44 on the wide layout), section (bold, 28, then 36), text (medium, 18). « Gratuit pour les voileux et pour les clubs de la FFVoile. » has the size of the title. The text of a feature and the first line of a page of text are slate.
- **Main action:** a block at least 84 px high and 560 px wide at most, bold 24, with the corners of the app (26 px). Blue on white (hover and pressed: `whitePressed`), or white on blue (hover and pressed: `blueDeep`). The other actions are blue blocks, at least 56 px high (semi-bold, 18).
- **Features:** a title (bold, 20) and a sentence, under a 1 px line. No card and no icon.
- **Requests:** « Inscrire mon club » and « Proposer une zone ou un parcours » are two soft blue blocks, with a sentence and a button.
- **Captures:** the real screens of the app with made-up data, 390 × 780 px at twice the size, with round corners and a 6 px edge, deep blue on the ground and soft blue on white. Under the features, four of them are in one row, or two by two under 768 px. Yellow and red only appear in them. A capture of the map keeps the credits of the map. A change of a screen needs a new capture, here and in `.docs/design/google-play` (1080 × 1920 px, 8 at most).
- **404 page:** the only page with a drawing. A capsized dinghy floats on one waterline that crosses the window: the blue ground is the sky, and the deep blue is the water, down to the footer. Its sailor sits on the hull and looks for the page, a paper boat. The shapes are flat, in white, `blueMist`, `ink` and `slate`. Under the water, the mast and the sail have the proportions of a real dinghy (the sail is more than twice as tall as wide, and the footer can hide its tip), in `#3A62B4`, a tone for this drawing only (2:1 on the deep blue), and the swell and the wake of the paper boat are tone on tone (`wake`). The text and the action stay over the water, at the left, or above the dinghy under 768 px. The dinghy rocks for 4 s when the page opens, less and less, and the paper boat a little faster. Then nothing moves. With reduced motion, it is still from the start. The drawing is decorative: the text says everything.
- **Form:** the text fields of the app, with a 2 px slate edge, blue with the focus. The subjects are choice cells on white, soft blue, then blue when selected, with a radio button. Only the fields of the chosen subject are visible. An error is ink text (semi-bold) under its field, and an ink block with white text at the top sums them up.

## Do's and Don'ts

### Do:

- **Do** take the colors from `Colors`, and give each flag color its one job.
- **Do** take the corners from `Rounded`, and put rows that belong together in one block.
- **Do** put a 4 px white edge around a red block on the blue ground.
- **Do** use `Figure` for a value that changes on the screen.
- **Do** make the main action at least 84 px high around a measurement, and every target at least 48 px.
- **Do** keep the main action outside the scrolling part.
- **Do** put the CDV Voile Ardennes logo on a white ground, and the Sillage logo in white on `blue`.
- **Do** check a new screen with a large system text size and with reduced motion.
- **Do** write the interface in French, with *vous*, through translation keys (ADR 0004).

### Don't:

- **Don't** use yellow for anything other than the best result, or red for anything other than stopping.
- **Don't** add a shadow, a gradient or a thick edge.
- **Don't** put a white block on the ground for something that waits: it is deep blue.
- **Don't** put more than one blue button in a white block.
- **Don't** add a dark version, or a different look for one system.
- **Don't** set `fontWeight`, or add a fourth weight or another typeface.
- **Don't** let a changing value move the elements around it, or put the wake behind a value.
- **Don't** add a gauge, a stat card, or a drawn flag or rope.
- **Don't** give a state by its color alone.
