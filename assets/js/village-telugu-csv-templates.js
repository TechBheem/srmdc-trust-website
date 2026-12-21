(() => {
  "use strict";

  const templates = {
    overview: [
      ["village-summary", "గ్రామ సమాచారం", ["తేదీ", "శీర్షిక", "గ్రామస్తులకు సమాచారం"],
        [["21-12-2026", "నమూనా సమావేశం", "కార్యక్రమ వివరాలు త్వరలో తెలియజేస్తాం."],
         ["22-12-2026", "నమూనా సేవా కార్యక్రమం", "పాల్గొనదలచినవారు నిర్వాహకులను సంప్రదించండి."]]]
    ],
    activities: [
      ["activities", "కార్యక్రమాలు", ["కార్యక్రమం పేరు", "ప్రారంభ తేదీ", "ముగింపు తేదీ", "అంచనా బడ్జెట్ (రూ.)", "పురోగతి (%)", "వివరణ"],
        [["నమూనా శుభ్రత కార్యక్రమం", "22-12-2026", "22-12-2026", 1500, 0, "గ్రామ పరిసరాల శుభ్రత"],
         ["నమూనా ఆలయ సేవ", "23-12-2026", "24-12-2026", 2500, 0, "ఆలయ పరిసరాల నిర్వహణ"]]]
    ],
    donations: [
      ["commitments", "విరాళ హామీలు", ["దాత పేరు (donor_name)", "నివాసం (residence)", "హామీ తేదీ (commitment_date)", "హామీ మొత్తం (committed_amount)", "అందవలసిన తేదీ (expected_payment_date)", "వివరాలు (notes)"],
        [["నమూనా దాత 1", "నమూనా గ్రామం", "21-12-2026", 1000, "31-12-2026", "నమూనా హామీ"],
         ["నమూనా దాత 2", "నమూనా గ్రామం", "22-12-2026", 2500, "", ""]], true],
      ["payments", "అందిన నగదు విరాళాలు", ["హామీ ఐడీ (commitment_id)", "దాత పేరు (donor_name)", "నివాసం (residence)", "అందిన తేదీ (payment_date)", "అందిన మొత్తం (రూ.) (amount)", "చెల్లింపు విధానం (payment_mode)", "లావాదేవీ సంఖ్య (reference_number)", "వివరాలు (notes)"],
        [["00000000-0000-4000-8000-000000000001", "నమూనా దాత 1", "నమూనా గ్రామం", "21-12-2026", 1000, "Cash", "SAMPLE-1", "నమూనా చెల్లింపు"],
         ["00000000-0000-4000-8000-000000000002", "నమూనా దాత 2", "నమూనా గ్రామం", "22-12-2026", 500, "UPI", "SAMPLE-2", ""]]],
      ["non-monetary", "వస్తు విరాళాలు", ["దాత పేరు", "రకం", "వివరణ", "హామీ పరిమాణం", "అందిన పరిమాణం", "కొలత", "విరాళ తేదీ"],
        [["నమూనా దాత 1", "సామగ్రి", "సిమెంట్", 10, 5, "బస్తాలు", "21-12-2026"],
         ["నమూనా దాత 2", "సామగ్రి", "ఇటుకలు", 100, 100, "ఇటుకలు", "22-12-2026"]]]
    ],
    expenses: [
      ["expenses", "ఖర్చులు", ["కార్యక్రమం", "ఖర్చు తేదీ", "వివరణ", "వర్గం", "ఖర్చు (రూ.)", "చెల్లించిన మొత్తం (రూ.)"],
        [["నమూనా ఆలయ సేవ", "21-12-2026", "సిమెంట్ కొనుగోలు", "సామగ్రి", 1200, 1200],
         ["నమూనా ఆలయ సేవ", "22-12-2026", "సామగ్రి రవాణా", "రవాణా", 500, 300]]]
    ],
    temple: [
      ["temple-fund", "ఆలయ నిధి ఖాతాలు", ["పేరు (person_name)", "తీసుకున్న తేదీ (taken_date)", "అసలు మొత్తం (principal_amount)", "నెలవారీ వడ్డీ శాతం (monthly_interest_rate)"],
        [["నమూనా ఖాతా 1", "21-12-2026", 5000, 1.5], ["నమూనా ఖాతా 2", "22-12-2026", 8000, 1.5]], true]
    ],
    documents: [
      ["documents", "పత్రాలు", ["శీర్షిక", "పత్రం రకం", "పత్రం తేదీ", "కార్యక్రమం", "వివరణ"],
        [["నమూనా సమావేశ వివరాలు", "నివేదిక", "21-12-2026", "గ్రామ సమావేశం", "సమావేశ సారాంశం"],
         ["నమూనా కార్యక్రమ వివరాలు", "ప్రకటన", "22-12-2026", "ఆలయ సేవ", "కార్యక్రమ వివరాలు"]]]
    ],
    gallery: [
      ["gallery-events", "గ్యాలరీ కార్యక్రమాలు", ["కార్యక్రమ శీర్షిక", "తేదీ", "వివరణ"],
        [["నమూనా ఆలయ ఉత్సవం", "21-12-2026", "ఉత్సవ చిత్రాలు"], ["నమూనా గ్రామ సమావేశం", "22-12-2026", "సమావేశ చిత్రాలు"]]],
      ["gallery-media", "ఫొటోలు, వీడియోలు", ["గ్యాలరీ కార్యక్రమం", "శీర్షిక", "చిత్రం లేదా వీడియో వివరణ"],
        [["నమూనా ఆలయ ఉత్సవం", "ప్రవేశ ద్వారం", "ఆలయ ప్రవేశ ద్వారం అలంకరణ"],
         ["నమూనా గ్రామ సమావేశం", "సమావేశ వేదిక", "సమావేశానికి సిద్ధం చేసిన వేదిక"]]]
    ],
    receipts: [
      ["receipt-summary", "రసీదు సారాంశం", ["తేదీ", "అంశం", "జారీ చేసిన రసీదుల సంఖ్య"],
        [["21-12-2026", "నమూనా రోజు 1", 3], ["22-12-2026", "నమూనా రోజు 2", 5]]]
    ],
    settings: [
      ["portal-details", "గ్రామ పోర్టల్ వివరాలు", ["గ్రామం పేరు", "పోర్టల్‌లో చూపించే శీర్షిక"],
        [["నమూనా గ్రామం 1", "మన గ్రామం 1"], ["నమూనా గ్రామం 2", "మన గ్రామం 2"]]]
    ]
  };

  function downloadTemplate(filename, columns, rows) {
    const csv = [columns, ...rows].map(row => row.map(value =>
      '"' + String(value).replaceAll('"', '""') + '"'
    ).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "SRMDC-" + filename + "-te-template.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  for (const panel of document.querySelectorAll("[data-village-panel]")) {
    const items = templates[panel.dataset.villagePanel];
    if (!Array.isArray(items)) continue;
    const group = document.createElement("div");
    group.className = "va-activity-card";
    group.lang = "te";
    const title = document.createElement("h4");
    title.textContent = "తెలుగు CSV నమూనాలు";
    const actions = document.createElement("div");
    actions.className = "village-admin-actions";
    for (const [filename, label, columns, rows, importable] of items) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label + " — " + (importable ? "దిగుమతి నమూనా" : "సిద్ధం చేసుకునే నమూనా") + " ⬇";
      button.onclick = () => downloadTemplate(filename, columns, rows);
      actions.append(button);
    }
    const help = document.createElement("p");
    help.className = "village-admin-note";
    help.textContent = "తేదీలను DD-MM-YYYY రూపంలో నమోదు చేయండి. నమూనా వరుసలను మీ వివరాలతో మార్చండి. పంచుకునే ముందు వివరాలను పరిశీలించండి.";
    group.append(title, actions, help);
    const toolbar = panel.firstElementChild;
    if (toolbar?.classList.contains("village-admin-toolbar")) toolbar.after(group);
    else panel.prepend(group);
  }
})();
