# Sri Rama Vaibhavam V2

Appearance-only theme based on the 13 user-approved optimized PNGs.
- Admin trust screens use Rama Vaibhavam. Village Admin uses the existing selected village's slug; only `bodabanda` maps to this theme. Unknown slugs fall back to the unchanged original CSS. No database or auth changes.
- The current member page is hard-coded as Mana Bodabanda in the existing site; it declares `data-srmdc-village-slug="bodabanda"`. Future village-specific pages must set their own verified slug. This is presentation only and is not an authorization mechanism.
- The theme engine maps existing controls, retains IDs, handlers, text labels, notification counters and table data. The Chakra rotates only while an existing refresh button is disabled; reduced-motion disables rotation.
- To add a new theme, add a scoped stylesheet and an explicit village slug mapping. Default means existing appearance; it does not remove older devotional artwork from existing page templates.
- Existing source scripts, the module refresh handlers, and all report/export logic are unchanged apart from one optional theme call after the existing village selection.
- Test on localhost before publishing: desktop/mobile, signed-in admin and member, refresh all modules, navigate tabs, switch assigned villages, notifications, reports and logout. No live backend tests were performed in this package.
