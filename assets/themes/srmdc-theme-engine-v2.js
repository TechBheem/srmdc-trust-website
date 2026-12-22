/* SRMDC appearance adapter. No auth, storage, database or network operations. */
(() => {
  "use strict";
  const RAMA = "rama-vaibhavam";
  const villageThemes = Object.freeze({ bodabanda: RAMA });
  const tabs = Object.freeze({
    overview:"kodandam", activities:"hanuman-gada", donations:"kalasham",
    expenses:"golden-scroll", temple:"akhanda-jyoti", documents:"talapatra-grantham",
    gallery:"pushpaka-vimanam", receipts:"golden-scroll", settings:"dharma-kavacham"
  });
  const cards = Object.freeze({
    "Trust Profile":"padmam", "Home Page":"kodandam", "Activities":"hanuman-gada",
    "Temple Updates":"akhanda-jyoti", "Gallery":"pushpaka-vimanam",
    "Documents":"talapatra-grantham", "Announcements":"shankham", "Trustees":"padmam",
    "Contact":"shankham", "Receipt Verification":"golden-scroll",
    "Users & Roles":"dharma-kavacham", "Audit Log":"talapatra-grantham",
    "Village Management":"kodandam"
  });
  const cardIds = Object.freeze({
    profileLinkRequestsCard:"talapatra-grantham", donationVerificationCard:"kalasham",
    donorProfileCard:"kalasham", trustPublicSettingsCard:"padmam", reportsAnalyticsCard:"talapatra-grantham"
  });
  const meanings = Object.freeze({
    "sudarshana-chakra":"Sudarshana Chakra · renewal",
    "kodandam":"Kodandam · righteous purpose", "hanuman-gada":"Hanuman Gada · service",
    "kalasham":"Kalasham · abundance", "akhanda-jyoti":"Akhanda Jyoti · devotion",
    "talapatra-grantham":"Palm-leaf manuscript · knowledge",
    "pushpaka-vimanam":"Pushpaka Vimanam · journeys and memories",
    "golden-scroll":"Golden scroll · accountability", "padmam":"Padmam · compassion",
    "temple-bell":"Temple bell · awareness", "shankham":"Shankha · announcements",
    "rama-baanam":"Rama Baanam · direction", "dharma-kavacham":"Dharma Kavacham · protection"
  });
  const choose = slug => typeof slug === "string" && Object.prototype.hasOwnProperty.call(villageThemes, slug.trim().toLowerCase()) ? villageThemes[slug.trim().toLowerCase()] : "default";
  function setScope(element, theme) {
    if (element) element.dataset.srmdcTheme = theme;
  }
  // Only the authenticated admin's existing village selection supplies this slug.
  function setVillage(slug) {
    const view = document.getElementById("villageAdminView");
    setScope(view, choose(slug));
    view?.querySelectorAll("[data-srmdc-icon]").forEach(syncTooltip);
  }
  window.SRMDCThemeV2 = Object.freeze({ setVillage, themeForVillage: choose });
  const candidates = "button, a.secondary-button";
  const refreshText = /^(?:[↻⟳]\s*)?(?:refresh(?:\s+configuration)?|రిఫ్రెష్)$/i;
  function wrapLegacyGlyph(button, pattern) {
    const first = button.firstChild;
    if (first?.nodeType !== Node.TEXT_NODE) return;
    const match = first.nodeValue.match(pattern);
    if (!match) return;
    const glyph = document.createElement("span");
    glyph.className = "srmdc-legacy-glyph";
    glyph.setAttribute("aria-hidden","true");
    glyph.textContent = match[0];
    first.nodeValue = first.nodeValue.slice(match[0].length);
    button.insertBefore(glyph, first);
  }
  function syncTooltip(button) {
    const active = button.closest('[data-srmdc-theme="rama-vaibhavam"]');
    if (active && !button.hasAttribute("title")) {
      button.title = meanings[button.dataset.srmdcIcon];
      button.dataset.srmdcTooltip = "owned";
    } else if (!active && button.dataset.srmdcTooltip === "owned") {
      if (button.title === meanings[button.dataset.srmdcIcon]) button.removeAttribute("title");
      delete button.dataset.srmdcTooltip;
    }
  }
  function decorate(button) {
    if (button.dataset.srmdcIcon) return;
    let icon, kind;
    if (button.matches(".village-nav .nav-link[data-section], .village-admin-tab[data-village-tab]")) {
      icon = tabs[button.dataset.section || button.dataset.villageTab]; kind = "nav";
    } else if (button.matches(".module-card")) {
      icon = cards[button.dataset.module] || cardIds[button.id]; kind = "card";
    } else if (button.matches(".srmdc-module-refresh button") || refreshText.test(button.textContent.trim())) {
      icon = "sudarshana-chakra"; kind = "refresh";
      wrapLegacyGlyph(button, /^\s*[↻⟳]\s*/);
    } else if (button.matches("#vaNoticeToggle, .village-member-notices > button")) {
      icon = "temple-bell"; kind = "notice";
      wrapLegacyGlyph(button, /^\s*🔔\s*/u);
    } else if (button.matches("[data-open], [data-open-village-tab], #villageAdminBack")) {
      icon = "rama-baanam"; kind = "direction";
    } else if (button.matches("#villageLogout, #logoutButton")) {
      icon = "dharma-kavacham"; kind = "account";
    }
    if (!icon) return;
    button.dataset.srmdcIcon = icon;
    button.dataset.srmdcControl = kind;
    // Native tooltip only; labels, IDs, event handlers and form values remain unchanged.
    syncTooltip(button);
  }
  function scopeAdminView(element) {
    if (document.body.dataset.srmdcPortal !== "admin") return;
    if (element.matches("#villageAdminView")) {
      if (!element.dataset.srmdcTheme) setScope(element, "default");
    } else if (element.matches(".admin-shell > section:not(.auth-card), .admin-shell > .admin-view, .admin-shell > .editor-view")) {
      setScope(element, RAMA);
    }
  }
  function scan(node) {
    if (!(node instanceof Element)) return;
    scopeAdminView(node);
    node.querySelectorAll(".admin-shell > section, .admin-shell > .admin-view, .admin-shell > .editor-view").forEach(scopeAdminView);
    if (node.matches(candidates)) decorate(node);
    node.querySelectorAll(candidates).forEach(decorate);
  }
  function start() {
    if (document.body.dataset.srmdcPortal === "village") {
      setScope(document.getElementById("villagePortal"), choose(document.body.dataset.srmdcVillageSlug));
    }
    scan(document.body);
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) scan(node);
    }).observe(document.body, {childList:true, subtree:true});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, {once:true});
  else start();
})();


/* SRMDC_CHAKRA_LOADING_V1 */

(() => {
    "use strict";

    const minimumDuration = 4000;
    const states = new WeakMap();

    function start(button) {
        const previous = states.get(button);

        if (previous) clearTimeout(previous.timer);

        const state = {
            started: Date.now(),
            timer: null
        };

        states.set(button, state);
        button.classList.add("srmdc-chakra-spinning");

        state.timer = setTimeout(() => {
            if (!button.disabled) {
                button.classList.remove("srmdc-chakra-spinning");
                states.delete(button);
            }
        }, minimumDuration);
    }

    function finish(button) {
        const state = states.get(button);

        if (!state) return;

        clearTimeout(state.timer);

        const remaining = Math.max(
            0,
            minimumDuration - (Date.now() - state.started)
        );

        state.timer = setTimeout(() => {
            if (!button.disabled) {
                button.classList.remove("srmdc-chakra-spinning");
                states.delete(button);
            }
        }, remaining);
    }

    function initialize() {
        const observer = new MutationObserver(records => {
            for (const record of records) {
                const button = record.target;

                if (!button.matches(
                    '[data-srmdc-theme="rama-vaibhavam"] .srmdc-module-refresh > button'
                )) continue;

                if (record.oldValue === null) {
                    start(button);
                }

                if (!button.disabled) {
                    finish(button);
                }
            }
        });

        observer.observe(document.body, {
            subtree: true,
            attributes: true,
            attributeFilter: ["disabled"],
            attributeOldValue: true
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize, {
            once: true
        });
    } else {
        initialize();
    }
})();



/* SRMDC_DEVOTIONAL_ACTIONS_V1 */
(() => {
  "use strict";
  const scope = '[data-srmdc-theme="rama-vaibhavam"]';
  const buttons = 'button, a[download]';
  const ownTitles = new WeakMap();
  const rules = [
    [/^(?:change password|మార్చు పాస్‌వర్డ్|పాస్‌వర్డ్ మార్చండి)$/iu, "security", "ధర్మ కవచం · Protection"],
    [/^(?:save(?: (?:draft|changes|activity|expense|donation|payment|account|details|record|settings|document|profile|member|receipt))?|submit|saving(?:\.\.\.|…)?|విరాళాన్ని సేవ్ చేయి|సేవ్ చేయి|భద్రపరచండి)$/iu, "save", "శ్రీరామ బాణం · Purposeful action"],
    [/^(?:edit(?: (?:details|donation|payment|account|record|document|activity|expense|member|profile|receipt|history))?|సవరించు|సవరించండి)$/iu, "document", "తాళపత్ర గ్రంథం · Knowledge and records"],
    [/^(?:export(?: (?:csv|excel|pdf|png|image))?|download(?: (?:csv|excel|pdf|png|image(?: \(png\))?|receipt|report|document|template))?|print(?:\s*\/\s*save(?: as)? pdf| (?:pdf|report|receipt|draft voucher))?|ఎగుమతి|డౌన్‌లోడ్|ముద్రించండి)$/iu, "document", "తాళపత్ర గ్రంథం · Knowledge and records"],
    [/^(?:share(?: (?:village portal|pdf|image(?: \(png\))?|report|receipt|on whatsapp|via whatsapp))?|publish(?: (?:profile|document|announcement|update))?|whatsapp ద్వారా వివరాలు పంపండి|పంచుకోండి)$/iu, "share", "శంఖం · Communication"],
    [/^(?:approve(?: (?:request|donation|payment|member|document|receipt|link))?|ఆమోదించండి|ఆమోదించు)$/iu, "approve", "పద్మం · Compassion and approval"],
    [/^(?:record payment|confirm & record payment|new donation|new commitment|కొత్త విరాళం నమోదు|చెల్లింపు నమోదు|విరాళం నమోదు|fund entry)$/iu, "donation", "కలశం · Contributions"],
    [/^(?:enter offline receipt|create next receipt book|preview next book|preview receipt|preview reprint|preview \/ generate|confirm & issue|confirm exported|confirm reprinted|issue receipt|generate receipt|receipt preview)$/iu, "receipt", "స్వర్ణ లేఖాపత్రం · Accountability"]
  ];
  function clear(button) {
    delete button.dataset.srmdcActionIcon;
    const old = ownTitles.get(button);
    if (old !== undefined) {
      if (button.getAttribute("title") === old) button.removeAttribute("title");
      ownTitles.delete(button);
    }
  }
  function classify(label) {
    const text = label.trim().replace(/^[+←→]\s*/u,"").replace(/\s+/gu," ");
    return rules.find(([pattern]) => pattern.test(text));
  }
  function decorate(button) {
    if (!(button instanceof Element) || !button.matches(buttons)) return;
    if (!button.closest(scope) || button.hasAttribute("data-srmdc-icon") ||
        button.matches('[role="tab"], .module-card, .nav-link, .village-admin-tab, [data-open], [data-open-village-tab]')) {
      clear(button); return;
    }
    const label = button.textContent.trim() || button.getAttribute("aria-label") || "";
    const match = classify(label);
    if (!match) { clear(button); return; }
    const [,icon,tooltip] = match;
    button.dataset.srmdcActionIcon = icon;
    const owned = ownTitles.get(button);
    if (owned !== undefined && button.getAttribute("title") !== owned) ownTitles.delete(button);
    if (!button.hasAttribute("title") || ownTitles.has(button)) {
      button.setAttribute("title", tooltip);
      ownTitles.set(button, tooltip);
    }
  }
  function scan(node) {
    if (!(node instanceof Element)) return;
    if (node.matches(buttons)) decorate(node);
    node.querySelectorAll(buttons).forEach(decorate);
  }
  function start() {
    scan(document.body);
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "attributes") { scan(record.target); continue; }
        const parent = record.target instanceof Element ? record.target : record.target.parentElement;
        const control = parent?.closest(buttons);
        if (control) decorate(control);
        if (record.type === "childList") for (const node of record.addedNodes) scan(node);
      }
    }).observe(document.body, {childList:true,subtree:true,characterData:true,attributes:true,
      attributeFilter:["data-srmdc-theme","data-srmdc-icon"]});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();
