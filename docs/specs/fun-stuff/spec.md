# Fun Stuff: Bolts to Bots (SPEC-FS)

Status: implemented for review; publication awaits owner approval.

Owner request, 12 December 2026: add the finished career comic to the portfolio under a new **Fun Stuff** section.

## Requirements and acceptance

- **FS-01:** Add Fun Stuff after Podcasts in the page and both navigation bars, including the no-script fallback and existing closed section list. Preserve existing links and section highlighting.
- **FS-02:** Show the supplied eight-panel comic with a short first-person introduction, meaningful alternative text, explicit dimensions, lazy loading, and a full-size link. Use the original PNG, hosted with the site.
- **FS-03:** Provide all eight panels as an expandable, keyboard-accessible transcript. Identify imagined dialogue and the illustrative avatar.
- **FS-04:** Fit the existing light/dark themes and phone/tablet/desktop layouts, including 256 px reflow. No new scripts, external hosts, storage, admin controls, or change to CSP or token handling.

## Plan and design

Use semantic static HTML so the feature works without JavaScript. Reuse the section heading, item and button styles; add scoped comic layout rules. Register only the literal `fun-stuff` entry in SECTIONS. Keep image dimensions reserved to avoid layout movement and allow opening the original for phone readability. Keep the transcript collapsed by default. Update existing navigation expectations, without changing browser-harness behaviour.

## Traceability and verification

| Requirement | Verification | Files |
|---|---|---|
| FS-01 | Existing TC-UX-S01/N01/N02 and browser navigation cases, extended to five sections | index.html, js/app.js, navigation tests |
| FS-02/03 | TC-FS-01/02; browser image decode and transcript expansion | index.html, assets/bolts-to-bots.png, tests/fun-stuff.test.js |
| FS-04 | Site validator, full unit and browser suites, viewport/theme inspection | css/site.css and existing checks |

The comic is a static asset, not a new content schema or owner-editable feed. No content-contract or workflow change is needed. Main stays untouched until the owner approves the checked pull request; undoing the eventual feature commit restores the previous four-section page.
