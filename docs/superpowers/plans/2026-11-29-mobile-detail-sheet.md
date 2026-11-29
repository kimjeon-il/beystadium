# Mobile detail sheet implementation plan

**Goal:** Use a nonmodal bottom sheet below 40rem while preserving the current desktop dialog.

**Architecture:** Reuse the existing dialog, detail markup and routes. Mobile uses `show()` with no page lock or scrim; desktop retains `showModal()` and its existing styling. Keep mobile overrides scoped to the sheet presentation.

**Approved design:** Background remains interactive, details can be replaced from the list, close/back and refresh still work, page scroll is retained. No drag gestures in this iteration. Initial height is 65% of the visible viewport with room above the sheet.

**Tasks**
- [x] Add focused browser coverage for background input/scroll, close/back/reload, all detail layouts, and desktop/mobile resize.
- [x] Split presentation and scroll lifecycle in modal-controller; adjust close, route restoration and pagehide persistence.
- [x] Add mobile-only sheet geometry, controls and motion; update cache versions.
- [x] Update old mobile modal expectations to the sheet contract; run affected scenarios and desktop comparison.

**Review:** Focused read-only review found no blocking issues. Added the two identified coverage gaps: modified background query/scroll across refresh, and nonzero scroll across mobile/desktop transitions. Actual mobile software-keyboard behavior is not covered by desktop Chromium emulation.

**Constraints:** Preserve existing uncommitted badge and desktop size work. No commit, push or deployment requested. No new dependencies.
