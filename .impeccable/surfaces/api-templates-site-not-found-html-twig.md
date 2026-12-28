---
version: 1
slug: "api-templates-site-not-found-html-twig"
primary_target: "api/templates/site/not_found.html.twig"
related_targets: ["api/assets/site/page.css"]
---

# The 404 page

- **Mode:** Persuade. **Audience:** anyone who follows a broken or mistyped link, often not a sailor.
- **Job:** see that this is still Sillage, smile, and go back to the landing page in one click (#67).
- **Scope:** one public page, for every unknown address opened in a browser. The header, the footer, the colours and the font are those of the other public pages.
- **Constraints:** no script, no cookie, nothing from another site (ADR 0030). WCAG 2.2 AA, reduced motion, readable at 360 px. French with *vous*, through translation keys.
- **Not wanted:** yellow or red, a gradient, a shadow, a drawn flag or rope, a picture in a box.

## Direction contract

- **THESIS:** The visitor is the sailor who has just capsized: nothing serious, you wait on the hull, then you go home. It refuses the giant « 404 » alone on an empty page.
- **OWN-WORLD:** The blue ground is the sky and the deep blue is the water, over the whole width of the window down to the footer. A white hull upside down, flat shapes with round ends, the mast and the sail in a quiet blue under the surface. Lexend.
- **STORY:** The title says that the page went out to sea. The text says plainly that it is an error 404. The sailor sits on the hull and looks for the page, a small paper boat that sails away (added by the builder, seen by the user, who only asked for a taller sail). The button goes back to port.
- **FIRST VIEWPORT:** Wide: the title, the text and a white action 84 px high at the left, the dinghy at the right, more than 500 px wide, on one waterline that crosses the window. Phone: the title, the text, the action, then the dinghy. The hull rocks for about 4 seconds, then nothing moves.
- **FORM:** One scene on one waterline. seed: none (pinned): « Capsized dinghy », « Rocks, then settles », chosen by the user, and the content of #67.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
