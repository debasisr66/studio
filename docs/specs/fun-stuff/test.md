# SPEC-FS verification

Tested locally on 12 December 2026.

| Check | Result |
|---|---|
| Test-first regression | New comic checks and extended navigation expectations failed before implementation |
| Full unit suite | 459 passed, 0 failed |
| Content/site validator | 0 errors, 0 warnings; existing code-size budgets retained |
| Existing browser suite plus four FS cases | 173 passed, including image decoding, transcript expansion and section links |
| Final targeted unit checks | 22 passed after the header layout adjustment |
| Layout sweep | 256, 375, 620, 621, 768, 860, 861, 900, 1024, 1120 and 1280 CSS px; light and dark; no horizontal overflow with transcript open |
| Keyboard and no-script fallback | Native summary toggles with Enter; all eight text panels available with JavaScript disabled |
| Visual inspection | Phone and desktop section previews, light and dark |

The page uses the original 1024 × 1536 PNG (about 2.9 MB), lazy-loaded below existing sections. On small screens, use the full-size link or text transcript to read the speech bubbles comfortably. There are no new external requests or visitor data collection. CSP, token handling, content schemas and deployment workflows are unchanged.

GitHub CI must pass on the pull request before owner approval and merge. The new section becomes public only after that merge and GitHub Pages deployment.
