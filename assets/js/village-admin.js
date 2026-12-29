(() => {
  "use strict";

  const state = {
    villages: [],
    currentVillage: null,
    donorRows: [],
    editingCommitmentId: null,
    selectedTaxPayment: null,
    selectedTaxDonor: null
  };

  const money = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });

  function el(id) {
    return document.getElementById(id);
  }

  function getClient() {
    return window.srmdcSupabase || null;
  }
  function setText(id, value) {
    const node = el(id);
    if (node) node.textContent = value ?? "—";
  }

  function showMessage(text) {
    const node = el("villageAdminMessage");
    if (!node) return;

    node.textContent = text || "";
    node.classList.toggle("hidden", !text);
  }

  function selectRegisterView(tab) {
    const tabList = tab?.closest(".village-register-tabs");
    if (!tabList) return;

    tabList.querySelectorAll('[role="tab"]').forEach((button) => {
      const selected = button === tab;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      el(button.getAttribute("aria-controls")).hidden = !selected;
    });
  }

  function openTab(name, expenseActivityId) {
    if (name === "overview" || name === "settings") window.SRMDCOverviewAdmin?.load();
    if (name === "documents" || name === "gallery") window.SRMDCMediaAdmin?.load(state.currentVillage?.id);
    if (name === "donations") window.SRMDCNonMonetary?.load(state.currentVillage?.id);
    if (name === "expenses") window.SRMDCExpensesAdmin?.load(state.currentVillage?.id, expenseActivityId);
    if (name === "activities") window.SRMDCActivitiesAdmin?.load(state.currentVillage?.id);
    document.querySelectorAll(".village-admin-tab").forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.villageTab === name
      );
    });

    document.querySelectorAll(".village-admin-panel").forEach((panel) => {
      panel.classList.toggle(
        "active",
        panel.dataset.villagePanel === name
      );
    });
  }

  async function refreshVillagePanel(name) {
    const id=state.currentVillage?.id;
    if(!id){await loadVillages();return;}
    switch(name){
      case "overview": await Promise.all([loadOverview(),window.SRMDCOverviewAdmin?.load()]); break;
      case "activities": await window.SRMDCActivitiesAdmin?.load(id); break;
      case "donations": await Promise.all([loadDonors(),window.SRMDCNonMonetary?.load(id)]); break;
      case "expenses": await window.SRMDCExpensesAdmin?.load(id); break;
      case "temple": await loadTempleFund(); break;
      case "documents": case "gallery": await window.SRMDCMediaAdmin?.load(id); break;
      case "receipts": await window.SRMDCOfflineReceipts?.refresh(); break;
      case "settings": await Promise.all([loadSettings(),window.SRMDCOverviewAdmin?.load()]); break;
    }
  }

  function installPanelRefresh(){
    document.querySelectorAll("[data-village-panel]").forEach(panel=>{
      const bar=document.createElement("div");bar.className="srmdc-module-refresh";
      const button=document.createElement("button");button.type="button";button.className="secondary-button";button.textContent="↻ Refresh";
      const status=document.createElement("span");status.setAttribute("role","status");
      button.onclick=async()=>{
        if(button.disabled)return;
        if([...panel.querySelectorAll("form input:not([type=hidden]), form textarea, form select")].some(field=>field.getClientRects().length) &&
           !confirm("Refresh this module? Unsaved changes may be lost."))return;
        button.disabled=true;status.textContent="Refreshing…";
        try{await refreshVillagePanel(panel.dataset.villagePanel);status.textContent="";}
        catch{status.textContent="Refresh failed. Try again.";}
        finally{button.disabled=false;}
      };
      bar.append(button,status);panel.prepend(bar);
    });
  }
  document.addEventListener("DOMContentLoaded",installPanelRefresh,{once:true});

  function showDashboard() {
    const villageView = el("villageAdminView");
    const dashboard = el("dashboardView");

    if (villageView) villageView.classList.add("hidden");
    if (dashboard) dashboard.classList.remove("hidden");
  }

  function hideOtherViews() {
    const villageView = el("villageAdminView");
    const dashboard = el("dashboardView");

    if (dashboard) dashboard.classList.add("hidden");

    document.querySelectorAll(".admin-view").forEach((view) => {
      if (view !== villageView) view.classList.add("hidden");
    });
  }

  async function openVillageView() {
    const moduleMessage = el("moduleMessage");

    if (moduleMessage) {
      moduleMessage.classList.add("hidden");
    }
    const view = el("villageAdminView");

    if (!view) {
      console.error("Village Admin view is not installed.");
      return;
    }

    hideOtherViews();
    view.classList.remove("hidden");

    if (!state.villages.length) {
      await loadVillages();
    }
  }


  async function loadVillages() {
    const client = getClient();

    if (!client) {
      showMessage("Supabase client is unavailable. Refresh Admin.");
      return;
    }

    showMessage("Loading village access...");

    const { data, error } = await client
      .from("villages")
      .select(
        "id,slug,name,name_telugu,portal_title,portal_subtitle,is_active"
      )
      .eq("is_active", true)
      .order("name");

    if (error) {
      console.error("Village load failed:", error);
      showMessage("Unable to load villages: " + error.message);
      return;
    }

    state.villages = data || [];

    const selector = el("villageAdminSelector");

    if (!selector) {
      return;
    }

    selector.innerHTML = "";

    if (!state.villages.length) {
      const option = document.createElement("option");

      option.value = "";
      option.textContent = "No villages assigned";

      selector.appendChild(option);

      showMessage(
        "No active village is available for this administrator."
      );

      return;
    }

    state.villages.forEach((village) => {
      const option = document.createElement("option");

      option.value = village.id;
      option.textContent =
        village.portal_title ||
        village.name_telugu ||
        village.name;

      selector.appendChild(option);
    });

    showMessage("");

    await selectVillage(state.villages[0].id);
  }

  async function selectVillage(villageId) {
    const village = state.villages.find(
      (item) => item.id === villageId
    );

    if (!village) {
      return;
    }

    state.currentVillage = village;
    window.SRMDCThemeV2?.setVillage(village.slug);
    if(document.querySelector('[data-village-panel="documents"].active,[data-village-panel="gallery"].active'))window.SRMDCMediaAdmin?.load(village.id);
    window.SRMDCNonMonetary?.load(village.id);
    window.SRMDCActivitiesAdmin?.load(village.id);
    window.SRMDCExpensesAdmin?.load(village.id);

    setText(
      "villageAdminTitle",
      village.portal_title ||
        village.name_telugu ||
        village.name
    );

    setText(
      "villageAdminSubtitle",
      village.portal_subtitle || village.name
    );

    setText(
      "vaVillageName",
      village.name_telugu || village.name
    );

    setText(
      "vaPortalTitle",
      village.portal_title || village.name
    );

    setText(
      "vaVillageStatus",
      village.is_active ? "Active" : "Inactive"
    );

    await Promise.all([
      loadSettings(),
      loadOverview(),
      window.SRMDCOverviewAdmin?.load(),
      loadDonors()
    ]);
  }

  async function loadSettings() {
    const client = getClient();
    const village = state.currentVillage;

    if (!client || !village) {
      return;
    }

    const { data, error } = await client
      .from("village_settings")
      .select("interest_rate_monthly")
      .eq("village_id", village.id)
      .maybeSingle();

    if (error) {
      console.error(
        "Village settings load failed:",
        error
      );

      setText("vaInterestRate", "-");
      return;
    }

    const rate = Number(
      data?.interest_rate_monthly || 0
    );

    setText(
      "vaInterestRate",
      `${rate}% / month`
    );
  }

  async function loadOverview() {
    const client = getClient();
    const village = state.currentVillage;

    if (!client || !village) {
      return;
    }

    const villageId = village.id;

    async function all(table, columns, filter) {
      const rows=[];
      for(let offset=0;;offset+=500){
        let q=client.from(table).select(columns).eq("village_id",villageId);
        if(filter)q=filter(q);
        const {data,error}=await q.order("id").range(offset,offset+499);
        if(error)return {error};
        rows.push(...(data||[]));
        if(!data||data.length<500)return {data:rows};
      }
    }
    const results=await Promise.all([
      all("village_commitments","id,committed_amount",q=>q.eq("is_cancelled",false)),
      all("village_commitment_payments","commitment_id,amount"),
      all("village_expenses","amount_paid,status",q=>q.neq("status","cancelled")),
      all("temple_fund_transactions","transaction_type,amount")
    ]);
    if(state.currentVillage?.id!==villageId)return;
    if(results.some(r=>r.error)){
      for(const id of ["vaCommitted","vaReceived","vaExpenses","vaTempleFund"])setText(id,"Unavailable");
      return;
    }
    const commitments = results[0];
    const payments = results[1];
    const expenseRows = results[2];
    const temple = results[3];

    results.forEach((result) => {
      if (result.error) {
        console.error(
          "Village overview query failed:",
          result.error
        );
      }
    });

    const committed =
      (commitments.data || []).reduce(
        (sum, row) =>
          sum + Number(row.committed_amount || 0),
        0
      );

    const activeCommitmentIds=new Set((commitments.data||[]).map(r=>r.id));
    const received =
      (payments.data || []).filter(row=>activeCommitmentIds.has(row.commitment_id)).reduce(
        (sum, row) =>
          sum + Number(row.amount || 0),
        0
      );

    const expenses =
      (expenseRows.data || []).reduce(
        (sum, row) =>
          sum + Number(row.amount_paid || 0),
        0
      );

    const templeBalance = calculateTempleAvailableCash(temple.data);

    setText(
      "vaCommitted",
      money.format(committed)
    );

    setText(
      "vaReceived",
      money.format(received)
    );

    setText(
      "vaExpenses",
      money.format(expenses)
    );

    setText(
      "vaTempleFund",
      money.format(templeBalance)
    );
  }

  function formatVillageDate(value) {
    if (!value) return "-";

    const parts = String(value).split("-");

    if (parts.length !== 3) {
      return value;
    }

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function donorStatus(commitment, received) {
    if (commitment.is_cancelled) {
      return "Cancelled";
    }

    const committed = Number(
      commitment.committed_amount || 0
    );

    if (received <= 0) {
      return "Pending";
    }

    if (received < committed) {
      return "Part Payment";
    }

    return "Received";
  }

  function donorStatusClass(status) {
    return String(status)
      .toLowerCase()
      .replace(/\s+/g, "-");
  }

  function escapeVillageHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function setDonorStatus(text) {
    const node = el("villageDonorStatus");

    if (node) {
      node.textContent = text || "";
    }
  }

  function getDonorReport(rows) {
    const value = (id) => el(id)?.value || "";
    const search = value("villageDonorSearch").trim().toLowerCase();
    const status = value("villageFilterStatus");
    const from = value("villageFilterFrom");
    const to = value("villageFilterTo");
    const min = value("villageFilterMin");
    const max = value("villageFilterMax");
    const sort = value("villageFilterSort");
    const invalid = (from && to && from > to) ||
      (min !== "" && (!Number.isFinite(Number(min)) || Number(min) < 0)) ||
      (max !== "" && (!Number.isFinite(Number(max)) || Number(max) < 0)) ||
      (min !== "" && max !== "" && Number(min) > Number(max));
    const filtered = invalid ? [] : rows.filter((row) => {
      const nameMatches = !search || [row.donor_name, row.residence].some(
        (item) => String(item || "").toLowerCase().includes(search)
      );
      return nameMatches &&
        (status === "Outstanding" ? !row.is_cancelled && row.pending > 0 : status ? row.calculated_status === status : !row.is_cancelled) &&
        (!from || (row.commitment_date && row.commitment_date >= from)) &&
        (!to || (row.commitment_date && row.commitment_date <= to)) &&
        (min === "" || row.committed >= Number(min)) &&
        (max === "" || row.committed <= Number(max));
    });
    const comparators = {
      "date-desc": (a, b) => String(b.commitment_date || "").localeCompare(String(a.commitment_date || "")),
      "date-asc": (a, b) => String(a.commitment_date || "").localeCompare(String(b.commitment_date || "")),
      "amount-desc": (a, b) => b.committed - a.committed,
      "amount-asc": (a, b) => a.committed - b.committed,
      "name": (a, b) => String(a.donor_name || "").localeCompare(String(b.donor_name || ""), "te")
    };
    if (Object.hasOwn(comparators, sort)) filtered.sort(comparators[sort]);
    return { filtered, invalid, search, status, from, to, min, max, sort };
  }

  function preparePaymentRequest(type, id) {
    const requests = window.SRMDCPaymentRequests;
    const villageId = state.currentVillage?.id;
    if (!requests || !villageId) return;

    const date = requests.today();
    if (type === "donation") {
      if (state.donorReportVillage !== villageId) return;
      const row = getDonorRowById(id);
      if (!row || row.is_cancelled || !(row.pending > 0)) return;
      requests.open({
        type, date, id, name: row.donor_name,
        amounts: [row.committed, row.received, row.pending]
      });
      return;
    }

    if (state.templeReportVillage !== villageId) return;
    const account = findTempleAccount(id);
    if (!account || !account.taken_date || account.taken_date > date || account.isFinalSettled) return;
    const transactions = account.transactions.filter(tx => !tx.transaction_date || tx.transaction_date <= date);
    const [row] = buildTempleAccountRows([account], transactions, date);
    const interestDue = Math.max(0, row.calculatedInterest - row.interestReceived);
    const totalDue = row.principalOutstanding + interestDue;
    if (!(totalDue > 0)) return;
    requests.open({
      type, date, id, name: row.person_name,
      amounts: [row.principalOutstanding, interestDue, totalDue]
    });
  }

  function renderDonors(rows) {
    const body = el("villageDonorTableBody");

    if (!body) {
      return;
    }

    const { filtered, invalid, status } = getDonorReport(rows);
    for (const [id, selected, count] of [
      ["villageDonorActive", status !== "Cancelled", rows.filter(r => !r.is_cancelled).length],
      ["villageDonorRecycle", status === "Cancelled", rows.filter(r => r.is_cancelled).length]
    ]) {
      const button = el(id);
      if (button) {
        button.setAttribute("aria-pressed", String(selected));
        button.textContent = (id === "villageDonorActive" ? "Active" : "Recycle Bin") + " (" + count + ")";
      }
    }
    setText("villageFilterCount", invalid
      ? "Invalid date or amount range."
      : `Showing ${filtered.length} of ${rows.length} records · Table totals exclude cancelled commitments`);
    const activeFiltered = filtered.filter((row) => !row.is_cancelled);
    for (const [id, key] of [
      ["villageDonorTableCommitted", "committed"],
      ["villageDonorTableReceived", "received"],
      ["villageDonorTablePending", "pending"]
    ]) {
      setText(id, money.format(activeFiltered.reduce((sum, row) => sum + row[key], 0)));
    }

    if (!filtered.length) {
      body.innerHTML = `
        <tr>
          <td
            colspan="10"
            class="village-donor-empty"
          >
            ${
              rows.length
                ? "No matching donor commitments."
                : "\u0C35\u0C3F\u0C30\u0C3E\u0C33 \u0C39\u0C3E\u0C2E\u0C40\u0C32\u0C41 \u0C05\u0C02\u0C26\u0C41\u0C2C\u0C3E\u0C1F\u0C41\u0C32\u0C4B \u0C32\u0C47\u0C35\u0C41."
            }
          </td>
        </tr>
      `;

      return;
    }

    body.innerHTML = filtered
      .map((row, index) => {
        const statusClass =
          donorStatusClass(row.calculated_status);

        return `
          <tr>
            <td>${index + 1}</td>

            <td>
              <strong>
                ${escapeVillageHtml(row.donor_name)}
              </strong>
            </td>

            <td>
              ${escapeVillageHtml(row.residence || "-")}
            </td>

            <td>
              ${formatVillageDate(row.commitment_date)}
            </td>

            <td class="amount-column">
              ${money.format(row.committed)}
            </td>

            <td class="amount-column">
              ${money.format(row.received)}
            </td>

            <td class="amount-column">
              ${money.format(row.pending)}
            </td>

            <td>
              <span
                class="village-donor-status-badge ${statusClass}"
              >
                ${escapeVillageHtml(row.calculated_status)}
              </span>
            </td>

            <td>
              ${formatVillageDate(row.last_payment_date)}
            </td>

            <td>
              <div class="village-donor-row-actions">
                <button
                  type="button"
                  class="secondary-button"
                  data-donor-history="${escapeVillageHtml(row.id)}"
                  title="View payment history"
                >
                  History
                </button>

                ${!row.is_cancelled && row.pending > 0 ? `<button type="button" class="secondary-button"
                  data-donor-request="${escapeVillageHtml(row.id)}">Prepare payment request</button>` : ""}
                ${row.is_cancelled ? "" : `<button
                  type="button"
                  class="secondary-button"
                  data-donor-edit="${escapeVillageHtml(row.id)}"
                  title="Edit commitment"
                >
                  Edit
                </button>`}
                <button type="button" class="secondary-button village-donor-recycle-action ${row.is_cancelled ? "restore" : "remove"}"
                  data-donor-recycle="${escapeVillageHtml(row.id)}"
                  ${row.payment_count || row.received > 0 ? 'disabled title="Linked payment: use payment correction"' : ""}>
                  ${row.is_cancelled ? "Restore" : "Delete"}
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  async function changeDonorRecycleStatus(id, button) {
    const village = state.currentVillage;
    const row = state.donorRows.find(item => item.id === id);
    if (!village || state.donorReportVillage !== village.id || !row) return;
    if (row.payment_count || row.received > 0) {
      setDonorStatus("Linked payments must be corrected before this record can be changed.");
      return;
    }
    const cancel = !row.is_cancelled;
    if (!window.confirm((cancel ? "Move to Recycle Bin: " : "Restore: ") + row.donor_name + "?")) return;
    button.disabled = true;
    try {
      const {data, error} = await getClient().from("village_commitments")
        .update({is_cancelled: cancel}).eq("id", id).eq("village_id", village.id)
        .eq("is_cancelled", !cancel).select("id").single();
      if (error || !data) throw new Error(error?.message || "Record not updated.");
      if (state.currentVillage?.id !== village.id) return;
      await loadDonors();
      await loadOverview();
      if (state.donorReportVillage === village.id) setDonorStatus(cancel ? "Moved to Recycle Bin." : "Donor restored.");
    } catch (error) {
      if (state.currentVillage?.id === village.id) setDonorStatus(error.message);
    } finally { button.disabled = false; }
  }

  // PHASE 23B: Filtered donor report export (read-only).
  function donorReportData() {
    const village = state.currentVillage;
    if (!village || state.donorReportVillage !== village.id) {
      throw new Error("Load the current village donor register before exporting.");
    }
    const report = getDonorReport(state.donorRows);
    if (report.status === "Cancelled") throw new Error("Switch to Active records to export a donation report.");
    if (report.invalid || !report.filtered.length) {
      throw new Error("No matching records or invalid filter range.");
    }
    const rows = report.filtered;
    const active = rows.filter(row => !row.is_cancelled);
    const totals = ["committed", "received", "pending"].map(key =>
      active.reduce((sum, row) => sum + row[key], 0));
    const meta = [
      ["SRMDC Trust - Village Donation Report"],
      ["Village", village.name_telugu || village.name || village.slug || ""],
      ["Generated (IST)", new Date().toLocaleString("en-IN", {timeZone:"Asia/Kolkata"})],
      ["Status", report.status || "All", "Search", report.search || "All"],
      ["From", report.from || "Any", "To", report.to || "Any"],
      ["Minimum INR", report.min || "Any", "Maximum INR", report.max || "Any"],
      ["Sort", report.sort || "Original order", "Records", rows.length],
      ["Totals exclude cancelled commitments"]
    ];
    const header = ["No.", "Donor", "Residence", "Commitment date", "Committed (INR)",
      "Received (INR)", "Pending (INR)", "Status", "Received date (last payment)"];
    const data = rows.map((r,i) => [i+1,r.donor_name||"",r.residence||"",
      r.commitment_date||"",r.committed,r.received,r.pending,r.calculated_status,
      r.last_payment_date||""]);
    return { meta, header, data, filters: report, villageName: village.name_telugu || village.name || village.slug || "", total:["Total","","","",...totals,"",""] };
  }

  function donorCsvCell(value) {
    let text = String(value ?? "");
    if (typeof value !== "number" && /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"','""') + '"';
  }

  function donorReportDownload(blob, extension, name = "donation-report") {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "SRMDC-" + name + "-" + new Date().toISOString().slice(0,10) + "." + extension;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function donorReportXlsx(rows) {
    // Minimal standards-based Open XML workbook, ZIP stored entries (no external dependency).
    const enc = new TextEncoder();
    const xml = v => String(v ?? "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
    const sheet = rows.map((row,i) => '<row r="'+(i+1)+'">'+row.map((v,j) => {
      const ref = String.fromCharCode(65+j)+(i+1);
      return typeof v === "number" && Number.isFinite(v)
        ? '<c r="'+ref+'"><v>'+v+'</v></c>'
        : '<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';
    }).join("")+'</row>').join("");
    const ns="http://schemas.openxmlformats.org/";
    const files={
      "[Content_Types].xml":'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      "_rels/.rels":'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+ns+'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      "xl/workbook.xml":'<workbook xmlns="'+ns+'spreadsheetml/2006/main" xmlns:r="'+ns+'officeDocument/2006/relationships"><sheets><sheet name="Donations" sheetId="1" r:id="rId1"/></sheets></workbook>',
      "xl/_rels/workbook.xml.rels":'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+ns+'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      "xl/worksheets/sheet1.xml":'<worksheet xmlns="'+ns+'spreadsheetml/2006/main"><cols><col min="1" max="1" width="10" customWidth="1"/><col min="2" max="3" width="32" customWidth="1"/><col min="4" max="9" width="20" customWidth="1"/></cols><sheetData>'+sheet+'</sheetData></worksheet>'
    };
    const chunks=[], central=[]; let offset=0, size=0;
    const crc32 = bytes => {
      let crc=-1;
      for(const b of bytes){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
      return (crc^-1)>>>0;
    };
    for(const [name,content] of Object.entries(files)){
      const n=enc.encode(name), d=enc.encode(content), crc=crc32(d);
      const h=new Uint8Array(30+n.length), v=new DataView(h.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,crc,true);
      v.setUint32(18,d.length,true);v.setUint32(22,d.length,true);v.setUint16(26,n.length,true);h.set(n,30);
      const c=new Uint8Array(46+n.length), w=new DataView(c.buffer);
      w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);
      w.setUint32(16,crc,true);w.setUint32(20,d.length,true);w.setUint32(24,d.length,true);
      w.setUint16(28,n.length,true);w.setUint32(42,offset,true);c.set(n,46);
      chunks.push(h,d);central.push(c);offset+=h.length+d.length;size+=c.length;
    }
    const end=new Uint8Array(22), v=new DataView(end.buffer);
    v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length,true);v.setUint16(10,central.length,true);
    v.setUint32(12,size,true);v.setUint32(16,offset,true);
    return new Blob([...chunks,...central,end],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  }

  // PHASE 23B.3: Local PDF generation and native file sharing.
  function attachDonorPdfActions(win, orientation) {
    const doc = win.document;
    const print = doc.getElementById("printReport") || doc.getElementById("compactPrint");
    const report = doc.createElement("main");
    report.id = "donorPdfContent";
    while (print.nextSibling) report.appendChild(print.nextSibling);
    doc.body.appendChild(report);
    const header = report.querySelector("header");
    if (header) {
      const copy = doc.createElement("div");
      while (header.firstChild) copy.appendChild(header.firstChild);
      const logo = doc.createElement("img");
      logo.src = new URL("../assets/images/village/sita_rama_family.png", window.location.href).href;
      logo.alt = "శ్రీ సీతారాములు";
      logo.style.cssText = "width:76px;height:76px;object-fit:contain;align-self:center;";
      copy.style.cssText = "min-width:0;grid-column:2;";
      logo.style.gridColumn = "3";
      header.style.cssText = "display:grid;grid-template-columns:80px minmax(0,1fr) 80px;align-items:center;gap:4px;";
      header.append(copy,logo);
    }
    const toolbar = doc.createElement("div");
    toolbar.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px";
    print.before(toolbar);
    toolbar.appendChild(print);
    const makeButton = label => {
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.style.cssText = "padding:8px 12px;border:1px solid #648574;border-radius:6px;background:#fff;color:#173e32;cursor:pointer";
      toolbar.appendChild(button);
      return button;
    };
    const download = makeButton("Download PDF");
    const share = makeButton("Share PDF");
    const downloadImage = makeButton("Download Image (PNG)");
    const shareImage = makeButton("Share Image");
    const controls = [download, share, downloadImage, shareImage];
    const notice = doc.createElement("p");
    notice.setAttribute("role","status");
    toolbar.appendChild(notice);
    const style = doc.createElement("style");
    style.textContent = "@media print { #donorPdfToolbar {display:none!important} }";
    toolbar.id = "donorPdfToolbar";
    doc.head.appendChild(style);
    const filename = "SRMDC-donation-report-" + orientation + "-" + new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()).replaceAll("/","-") + ".pdf";
    const imageName = filename.replace(/\.pdf$/, ".png");
    let file = null, image = null, pending = null, library = null;
    const loadLibrary = () => {
      if (win.html2pdf) return Promise.resolve();
      if (!library) library = new Promise((resolve,reject)=>{
        const script = doc.createElement("script");
        script.src = new URL("../assets/js/vendor/html2pdf.bundle.min.js", window.location.href).href;
        script.onload = resolve;
        script.onerror = () => {library=null;script.remove();reject(new Error("PDF generator unavailable."));};
        doc.head.appendChild(script);
      });
      return library;
    };
    const prepare = (asImage=false) => {
      if(asImage ? image : file) return Promise.resolve(asImage ? image : file);
      if(pending) return Promise.reject(new Error("Another export is in progress."));
      pending = (async()=>{
        notice.textContent = asImage ? "Preparing image..." : "Preparing PDF...";
        controls.forEach(button => button.disabled = true);
        await loadLibrary();
        if(doc.fonts?.ready) await doc.fonts.ready;
        await Promise.all(Array.from(report.querySelectorAll("img"), img => img.decode()));
        // PHASE 23B.4: Keep the capture origin identical in the live and cloned DOM.
        // The previous artificial windowWidth shifted the centered capture element.
        const scale = 2;
        if(report.scrollHeight*scale>14000) throw new Error("Report too long for direct download. Use Print / Save as PDF.");
        const pinCapture = container => {
          Object.assign(container.style, {left:"0px",right:"auto",top:"0px",
            margin:"0",transform:"none",boxSizing:"border-box"});
          Object.assign(container.parentElement.style, {left:"0px",top:"0px",
            right:"auto",bottom:"auto",width:"100%",height:"100%",margin:"0",transform:"none"});
        };
        const worker = win.html2pdf().set({
          margin:9, filename,
          image:{type:"jpeg",quality:0.96},
          html2canvas:{scale,scrollX:0,scrollY:0,backgroundColor:"#ffffff",
            onclone: cloned => {
              const capture = cloned.querySelector(".html2pdf__container");
              if(capture) pinCapture(capture);
            }},
          jsPDF:{unit:"mm",format:"a4",orientation},
          pagebreak:asImage ? {mode:[]} : {mode:["css"],avoid:["tr","header"]}
        }).from(report).toContainer();
        const container = await worker.get("container");
        pinCapture(container);
        try {
          const bounds = container.getBoundingClientRect();
          if(bounds.width <= 0 || bounds.height <= 0 ||
             container.scrollWidth > bounds.width+2 ||
             bounds.height*scale > 14000) {
            throw new Error("Report does not fit the PDF capture area.");
          }
          const canvas = await worker.toCanvas().get("canvas");
          if(!canvas || canvas.width < Math.floor(bounds.width*scale)-2 ||
             canvas.height < Math.floor(bounds.height*scale)-2) {
            throw new Error("Incomplete PDF capture.");
          }
          if(asImage) {
            const png = await new Promise((resolve,reject) =>
              canvas.toBlob(b => b && b.size > 100 ? resolve(b) : reject(new Error("PNG generation failed.")), "image/png"));
            image = new win.File([png],imageName,{type:"image/png"});
            return image;
          }
          const blob = await worker.toPdf().outputPdf("blob");
          if(!blob || blob.size<100) throw new Error("PDF generation failed.");
          file = new win.File([blob],filename,{type:"application/pdf"});
          return file;
        } finally {
          if(container.parentElement?.classList.contains("html2pdf__overlay")) {
            container.parentElement.remove();
          }
        }
      })().finally(()=>{pending=null;controls.forEach(button => button.disabled=false);});
      return pending;
    };
    const save = (result, name=filename) => {
      const url = win.URL.createObjectURL(result);
      const a = doc.createElement("a");a.href=url;a.download=name;
      doc.body.appendChild(a);a.click();a.remove();
      win.setTimeout(()=>win.URL.revokeObjectURL(url),60000);
    };
    downloadImage.addEventListener("click",async()=>{
      try {
        save(await prepare(true),imageName);
        notice.textContent="Image downloaded. Attach it in WhatsApp if needed.";
      } catch(e) { notice.textContent=(e?.message || "Image unavailable.")+" Use Download PDF for longer reports."; }
    });
    shareImage.addEventListener("click",async()=>{
      try {
        if(!image) {
          await prepare(true);
          notice.textContent="Image ready. Tap Share Image again to choose an app.";
          return;
        }
        const payload={files:[image],title:doc.title};
        if(typeof win.navigator.share==="function" && typeof win.navigator.canShare==="function" && win.navigator.canShare(payload)){
          await win.navigator.share(payload);
          notice.textContent="Image share dialog completed.";
        } else {
          save(image,imageName);
          notice.textContent="Direct sharing is not supported here. Attach the downloaded PNG in WhatsApp.";
        }
      } catch(e) {
        notice.textContent=e?.name==="AbortError"?"Sharing cancelled.":"Image sharing unavailable. Use Download Image (PNG) or Download PDF.";
      }
    });
    const error = e => { notice.textContent = (e?.message || "PDF unavailable.") + " You can still use Print / Save as PDF."; };
    download.addEventListener("click",async()=>{
      try {save(await prepare());notice.textContent="PDF downloaded. Attach it in WhatsApp if needed.";}
      catch(e){error(e);}
    });
    share.addEventListener("click",async()=>{
      try {
        if(!file){
          await prepare();
          notice.textContent="PDF ready. Tap Share PDF again to choose an app.";
          return;
        }
        const payload={files:[file],title:doc.title};
        if(typeof win.navigator.share==="function" && typeof win.navigator.canShare==="function" && win.navigator.canShare(payload)){
          await win.navigator.share(payload);
          notice.textContent="Share dialog completed.";
        } else {
          save(file);
          notice.textContent="Direct sharing is not supported here. Attach the downloaded PDF in WhatsApp.";
        }
      }catch(e){if(e?.name==="AbortError") notice.textContent="Sharing cancelled.";else error(e);}
    });
  }

  function nonMonetaryReportHtml(rows, afterCash=false) {
    const esc=escapeVillageHtml;
    const types={land:"భూమి",materials:"నిర్మాణ సామగ్రి",gold_silver:"బంగారం, వెండి",idols:"విగ్రహాలు",equipment:"పరికరాలు",food:"అన్నదానం",labour:"శ్రమదానం",services:"సేవలు",other:"ఇతర"};
    const fmt=n=>new Intl.NumberFormat("en-IN",{maximumFractionDigits:3}).format(n);
    const status=r=>Number(r.received_quantity)===Number(r.quantity)?"పూర్తిగా అందినవి":Number(r.received_quantity)>0?"పాక్షికంగా అందినవి":"హామీ";
    const section=(title,records)=>records.length? '<section class="vn-report"><h3>'+title+'</h3><table><thead><tr><th>దాత పేరు</th><th>విరాళం వివరాలు</th><th>హామీ</th><th>అందినవి</th><th>అందిన తేదీ</th><th>స్థితి</th></tr></thead><tbody>'+records.map(r=>'<tr>'+[r.donor_name,(r.category==="land"?"":(types[r.category]||"ఇతర")+" — ")+r.description,fmt(r.quantity)+" "+r.unit,fmt(r.received_quantity)+" "+r.unit,Number(r.received_quantity)>0&&r.received_date?formatVillageDate(r.received_date):"—",status(r)].map(v=>'<td>'+esc(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></section>':"";
    if(!rows.length)return "";
    if(afterCash)return section("ఇతర విరాళాలు",rows.filter(r=>r.category!=="land"));
    return '<style>.vn-report{margin:8px 0;color:#204b3b}.vn-report h3,.vn-cash-heading{margin:6px 0;padding:5px 8px;background:#f4eedc;color:#24543d;font-size:14px;border:1px solid #d9c9a3}.vn-report table{table-layout:fixed;font-size:11px}.vn-report th,.vn-report td{padding:4px;overflow-wrap:anywhere;white-space:normal;text-align:left;width:auto}.vn-report th:nth-child(1){width:22%}.vn-report th:nth-child(2){width:30%}.vn-report th:nth-child(3),.vn-report th:nth-child(4),.vn-report th:nth-child(5),.vn-report th:nth-child(6){width:12%}.vn-report h3{break-after:avoid}</style>'+section("భూమి విరాళాలు",rows.filter(r=>r.category==="land"))+'<h3 class="vn-cash-heading">నగదు విరాళాలు</h3>';
  }

  function printDonorReport(report) {
    const win = window.open("", "_blank");
    if (!win) throw new Error("Allow pop-ups to print or save PDF.");
    win.opener = null;
    const esc = escapeVillageHtml;
    const f = report.filters;
    const titles = {
      Pending: "ఇంకా అందవలసిన గ్రామ విరాళాల జాబితా",
      "Part Payment": "పాక్షికంగా అందిన గ్రామ విరాళాల జాబితా",
      Received: "పూర్తిగా అందిన గ్రామ విరాళాల జాబితా",
      Cancelled: "రద్దు చేసిన గ్రామ విరాళాల జాబితా"
    };
    const statuses = { Pending:"అందవలసినవి", "Part Payment":"పాక్షికంగా అందినవి",
      Received:"పూర్తిగా అందినవి", Cancelled:"రద్దు" };
    const title = titles[f.status] || "గ్రామ విరాళాల హామీల జాబితా";
    const fmt = n => new Intl.NumberFormat("en-IN", {maximumFractionDigits:2}).format(n);
    const date = new Intl.DateTimeFormat("en-IN", {timeZone:"Asia/Kolkata", day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:true}).format(new Date())+" IST";
    const filters = [];
    if (f.search) filters.push("వెతుకులాట: " + f.search);
    if (f.from) filters.push("తేదీ నుండి: " + formatVillageDate(f.from));
    if (f.to) filters.push("తేదీ వరకు: " + formatVillageDate(f.to));
    if (f.min !== "") filters.push("కనిష్ఠ హామీ: ₹" + fmt(Number(f.min)));
    if (f.max !== "") filters.push("గరిష్ఠ హామీ: ₹" + fmt(Number(f.max)));
    const header = ["క్ర.సం.","దాత పేరు","నివాసం","హామీ తేదీ","హామీ మొత్తం (₹)","అందిన మొత్తం (₹)","అందవలసిన మొత్తం (₹)","స్థితి","అందిన తేదీ (చివరి)"];
    const display = row => row.map((v,i) => [4,5,6].includes(i) ? fmt(v) :
      [3,8].includes(i) ? (v ? formatVillageDate(v) : "—") :
      i===7 ? (statuses[v] || v) : v);
    const cells = (row, tag) => row.map((v,i) => "<"+tag+([4,5,6].includes(i)?' class="amount"':"")+">"+esc(v)+"</"+tag+">").join("");
    const total = ["మొత్తం","","","",...report.total.slice(4,7).map(fmt),"",""];
    win.document.write(`<!doctype html><html lang="te"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
      @page{size:A4 landscape;margin:10mm}body{font:12px "Noto Sans Telugu","Nirmala UI",Arial,sans-serif;color:#172f40;margin:12px}
      header{text-align:center;border-bottom:2px solid #9d442c;padding:8px 0 12px;margin-bottom:12px}h1{font-size:22px;color:#912b20;margin:4px}h2{font-size:19px;margin:8px}p{margin:4px}
      .summary{display:flex;justify-content:center;gap:18px;flex-wrap:wrap;margin:10px 0;font-weight:700}.amount{text-align:right;white-space:nowrap}
      table{border-collapse:collapse;width:100%}td,th{padding:5px;border:1px solid #bbb;overflow-wrap:anywhere}th{background:#f3eee3}tr{break-inside:avoid}thead{display:table-header-group}tfoot{display:table-row-group}button{padding:6px 12px}@media print{button{display:none}body{margin:0}}
      </style></head><body><button id="printReport">Print / Save as PDF</button><header>
      <h1>శ్రీ రామ మందిర దేవస్థాన చారిటబుల్ ట్రస్ట్</h1>
      <p>గ్రామం: ${esc(report.villageName)}</p><h2>${esc(title)}</h2>
      <p>నివేదిక తేదీ: ${esc(date)} | దాతల సంఖ్య: ${report.data.length}</p>
      <div class="summary"><span>మొత్తం హామీ: ₹${fmt(report.total[4])}</span><span>అందినవి: ₹${fmt(report.total[5])}</span><span>అందవలసినవి: ₹${fmt(report.total[6])}</span></div>
      ${filters.length ? '<p>'+filters.map(esc).join(" | ")+'</p>' : ""}
      </header>${nonMonetaryReportHtml(report.nonMonetary||[])}<table><thead><tr>${cells(header,"th")}</tr></thead><tbody>${report.data.map(r=>'<tr>'+cells(display(r),"td")+'</tr>').join("")}</tbody><tfoot><tr>${cells(total,"th")}</tr></tfoot></table>${nonMonetaryReportHtml(report.nonMonetary||[],true)}<p>గమనిక: రద్దు చేసిన హామీలు మొత్తాల్లో చేర్చబడవు.</p></body></html>`);
    win.document.close();
    win.document.getElementById("printReport").addEventListener("click",()=>win.print());
    attachDonorPdfActions(win, "landscape");
  }

  // PHASE 23B.2: Compact Telugu report for sharing as PDF.
  function printCompactDonorReport(report) {
    const esc = escapeVillageHtml;
    const f = report.filters;
    const titles = {
      Pending: "ఇంకా అందవలసిన గ్రామ విరాళాల జాబితా",
      "Part Payment": "పాక్షికంగా అందిన గ్రామ విరాళాల జాబితా",
      Received: "పూర్తిగా అందిన గ్రామ విరాళాల జాబితా",
      Cancelled: "రద్దు చేసిన గ్రామ విరాళాల జాబితా"
    };
    const statuses = {Pending:"అందవలసినవి", "Part Payment":"పాక్షికంగా అందినవి", Received:"పూర్తిగా అందినవి", Cancelled:"రద్దు"};
    const title = titles[f.status] || "గ్రామ విరాళాల హామీల జాబితా";
    const fmt = n => new Intl.NumberFormat("en-IN", {maximumFractionDigits:2}).format(n);
    const date = new Intl.DateTimeFormat("en-IN", {timeZone:"Asia/Kolkata",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:true}).format(new Date())+" IST";
    const singleAmount = f.status === "Pending" || f.status === "Received";
    const amountIndex = f.status === "Received" ? 5 : 6;
    const details = [];
    if(f.search) details.push("వెతుకులాట: "+f.search);
    if(f.from) details.push("నుండి: "+formatVillageDate(f.from));
    if(f.to) details.push("వరకు: "+formatVillageDate(f.to));
    if(f.min !== "") details.push("కనిష్ఠ హామీ: ₹"+fmt(Number(f.min)));
    if(f.max !== "") details.push("గరిష్ఠ హామీ: ₹"+fmt(Number(f.max)));
    const amountHeader = amountIndex===5 ? "అందిన మొత్తం" : "అందవలసిన మొత్తం";
    const headers = singleAmount ? ["క్ర.సం.","దాత పేరు","నివాసం",amountHeader+" (₹)","అందిన తేదీ"] :
      ["క్ర.సం.","దాత పేరు","హామీ (₹)","అందినవి (₹)","బాకీ (₹)","స్థితి","అందిన తేదీ"];
    const receivedDate = r => r[8]?formatVillageDate(r[8]):"—";
    const rowCells = r => (singleAmount ? [r[0],r[1],r[2],fmt(r[amountIndex]),receivedDate(r)] :
      [r[0],r[1],fmt(r[4]),fmt(r[5]),fmt(r[6]),statuses[r[7]]||r[7],receivedDate(r)]);
    const cells = (values,tag) => values.map((v,i)=>'<'+tag+((singleAmount?i===3:[2,3,4].includes(i))?' class="amount"':'')+'>'+esc(v)+'</'+tag+'>').join("");
    const totals = singleAmount ? ["","మొత్తం","",fmt(report.total[amountIndex]),""] :
      ["","మొత్తం",...report.total.slice(4,7).map(fmt),"",""];
    const win = window.open("", "_blank");
    if(!win) throw new Error("Allow pop-ups to print or save PDF.");
    win.opener = null;
    win.document.write(`<!doctype html><html lang="te"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
      @page{size:A4 portrait;margin:9mm}*{box-sizing:border-box}body{font:13px/1.35 "Noto Sans Telugu","Nirmala UI",Arial,sans-serif;color:#183d31;margin:0 auto;padding:12px;max-width:760px}header{text-align:center;border-bottom:2px solid #a66737;margin-bottom:8px;padding:5px 0 8px}h1{font-size:19px;color:#933624;margin:3px 0}h2{font-size:18px;margin:5px 0}p{margin:3px 0}.total{font-size:19px;font-weight:bold;color:#933624}.amount{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}table{width:100%;border-collapse:collapse}th,td{border:1px solid #c9c4b8;padding:3px 5px;overflow-wrap:anywhere}th{background:#f3eee3}td:first-child,th:first-child{text-align:center;width:6%}tr{break-inside:avoid}thead{display:table-header-group}tfoot{display:table-row-group}button{padding:7px 12px;margin-bottom:8px}.note{font-size:10px;color:#655b4b}@media print{button{display:none}body{padding:0;max-width:none}header{break-inside:avoid}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
      </style></head><body><button id="compactPrint">Print / Save as PDF</button><header><p>॥ శ్రీ రామ జయం ॥</p><h1>శ్రీ రామ మందిర దేవస్థాన చారిటబుల్ ట్రస్ట్</h1><p>గ్రామం: ${esc(report.villageName)}</p><h2>${esc(title)}</h2><p>తేదీ: ${esc(date)} | నమోదులు: ${report.data.length}</p>
      <p class="total">${singleAmount?esc(amountHeader)+": ₹"+fmt(report.total[amountIndex]):"అందవలసిన మొత్తం: ₹"+fmt(report.total[6])}</p>${details.length?"<p>"+details.map(esc).join(" | ")+"</p>":""}</header>
      ${nonMonetaryReportHtml(report.nonMonetary||[])}<table><thead><tr>${cells(headers,"th")}</tr></thead><tbody>${report.data.map(r=>"<tr>"+cells(rowCells(r),"td")+"</tr>").join("")}</tbody><tfoot><tr>${cells(totals,"th")}</tr></tfoot></table>${nonMonetaryReportHtml(report.nonMonetary||[],true)}<p class="note">గమనిక: రద్దు చేసిన హామీలు మొత్తాల్లో చేర్చబడవు.</p></body></html>`);
    win.document.close();
    win.document.getElementById("compactPrint").addEventListener("click",()=>win.print());
    attachDonorPdfActions(win, "portrait");
  }

  function bindDonorReportExport() {
    const button = el("villageDonorExportButton");
    if (!button || button.dataset.reportBound) return;
    button.dataset.reportBound = "true";
    const menu = document.createElement("div");
    menu.hidden = true;
    menu.style.cssText = "display:none;gap:8px;flex-wrap:wrap;width:100%;";
    button.setAttribute("aria-expanded","false");
    for (const [label,format] of [["Excel (.xlsx)","xlsx"],["CSV (.csv)","csv"],["Print / Save as PDF","print"],["WhatsApp Compact PDF","compact"]]) {
      const item=document.createElement("button");
      item.type="button";item.className="secondary-button";item.textContent=label;
      item.addEventListener("click",()=>{
        try {
          const report=donorReportData();
          const rows=[...report.meta,report.header,...report.data,report.total];
          if(format==="csv") donorReportDownload(new Blob(["\uFEFF"+rows.map(r=>r.map(donorCsvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}),"csv");
          else if(format==="xlsx") donorReportDownload(donorReportXlsx(rows),"xlsx");
          else {
            if(!window.SRMDCNonMonetary)throw Error("Non-monetary report module unavailable. Refresh the admin page.");
            report.nonMonetary=window.SRMDCNonMonetary.reportRows(state.currentVillage.id);
            if(format==="compact") printCompactDonorReport(report);
            else printDonorReport(report);
          }
        } catch(error) { alert(error.message); }
      });
      menu.appendChild(item);
    }
    button.parentNode.appendChild(menu);
    button.addEventListener("click",()=>{
      menu.hidden=!menu.hidden;menu.style.display=menu.hidden?"none":"flex";
      button.setAttribute("aria-expanded",String(!menu.hidden));
    });
  }

  async function loadDonors() {
    const client = getClient();
    const village = state.currentVillage;

    if (!client || !village) {
      return;
    }

    state.donorReportVillage = null;
    window.SRMDCDonorReports?.refresh();
    setDonorStatus("Loading donor commitments...");

    async function allRows(query) {
      const all=[];
      for(let offset=0;;offset+=500){
        const {data,error}=await query().order("id",{ascending:true}).range(offset,offset+499);
        if(error)return {error};
        all.push(...(data||[]));
        if(!data||data.length<500)return {data:all};
      }
    }
    const results = await Promise.all([
      allRows(()=>client.from("village_commitments")
        .select("id,village_id,activity_id,donor_name,residence,commitment_date,committed_amount,expected_payment_date,notes,is_cancelled")
        .eq("village_id",village.id).order("commitment_date",{ascending:true,nullsFirst:false}).order("created_at",{ascending:true})),
      allRows(()=>client.from("village_commitment_payments")
        .select("id,village_id,commitment_id,payment_date,amount,payment_mode,reference_number,receipt_number,notes")
        .eq("village_id",village.id).order("payment_date",{ascending:true})),
      allRows(()=>client.from("offline_receipt_donation_links")
        .select("id,donation_payment_id,offline_receipt_number")
        .eq("village_id",village.id).eq("is_active",true))
    ]);
    if(state.currentVillage?.id!==village.id)return;

    const commitmentResult = results[0];
    const paymentResult = results[1];

    if (commitmentResult.error) {
      console.error(
        "Unable to load village commitments:",
        commitmentResult.error
      );

      setDonorStatus(
        `Unable to load commitments: ${commitmentResult.error.message}`
      );

      return;
    }

    if (paymentResult.error) {
      console.error(
        "Unable to load commitment payments:",
        paymentResult.error
      );

      setDonorStatus(
        `Unable to load payments: ${paymentResult.error.message}`
      );

      return;
    }

    const paymentsByCommitment = new Map();

    (paymentResult.data || []).forEach((payment) => {
      const existing =
        paymentsByCommitment.get(
          payment.commitment_id
        ) || [];

      existing.push(payment);

      paymentsByCommitment.set(
        payment.commitment_id,
        existing
      );
    });

    const rows = (commitmentResult.data || [])
      .map((commitment) => {
        const payments =
          paymentsByCommitment.get(
            commitment.id
          ) || [];

        const received = payments.reduce(
          (sum, payment) =>
            sum + Number(payment.amount || 0),
          0
        );

        const committed = Number(
          commitment.committed_amount || 0
        );

        const pending = Math.max(
          committed - received,
          0
        );

        const lastPayment =
          payments.length
            ? payments[payments.length - 1]
            : null;

        return {
          ...commitment,
          committed,
          received,
          payment_count: payments.length,
          pending,
          calculated_status:
            donorStatus(commitment, received),
          last_payment_date:
            lastPayment?.payment_date || null
        };
      });

    if (state.currentVillage?.id !== village.id) return;
    state.donorRows = rows;
    const paperLinks = results[2];
    const paperByPayment = new Map((paperLinks.data || []).map(link => [link.donation_payment_id, link.offline_receipt_number]));
    state.donorPayments = (paymentResult.data || []).map(payment => {
      const paperNumber = paperByPayment.get(payment.id);
      const originalPaperNumber = payment.receipt_number?.startsWith("SRMDC-OR-") ? payment.receipt_number : null;
      return {...payment, paper_receipt_number: paperNumber || originalPaperNumber,
        receipt_source: paperNumber || originalPaperNumber ? "Offline paper" :
          paperLinks.error || !payment.receipt_number ? "Unclassified" : "Digital"};
    });
    state.donorReportVillage = village.id;
    window.SRMDCDonorReports?.refresh();

    const activeRows = rows.filter(
      (row) => !row.is_cancelled
    );

    const committedTotal =
      activeRows.reduce(
        (sum, row) =>
          sum + row.committed,
        0
      );

    const receivedTotal =
      activeRows.reduce(
        (sum, row) =>
          sum + row.received,
        0
      );

    const pendingTotal =
      activeRows.reduce(
        (sum, row) =>
          sum + row.pending,
        0
      );

    const partPayments =
      activeRows.filter(
        (row) =>
          row.received > 0 &&
          row.received < row.committed
      ).length;

    setText(
      "villageDonorCommitted",
      money.format(committedTotal)
    );

    setText(
      "villageDonorReceived",
      money.format(receivedTotal)
    );

    setText(
      "villageDonorPending",
      money.format(pendingTotal)
    );

    setText(
      "villageDonorPartPayments",
      String(partPayments)
    );

    setText(
      "villageDonorTableCommitted",
      money.format(committedTotal)
    );

    setText(
      "villageDonorTableReceived",
      money.format(receivedTotal)
    );

    setText(
      "villageDonorTablePending",
      money.format(pendingTotal)
    );

    renderDonors(rows);

    setDonorStatus(
      rows.length
        ? `${rows.length} \u0C35\u0C3F\u0C30\u0C3E\u0C33 \u0C39\u0C3E\u0C2E\u0C40 \u0C35\u0C3F\u0C35\u0C30\u0C3E\u0C32\u0C41 \u0C32\u0C4B\u0C21\u0C4D \u0C05\u0C2F\u0C4D\u0C2F\u0C3E\u0C2F\u0C3F.`
        : "\u0C07\u0C02\u0C15\u0C3E \u0C35\u0C3F\u0C30\u0C3E\u0C33 \u0C39\u0C3E\u0C2E\u0C40\u0C32\u0C41 \u0C28\u0C2E\u0C4B\u0C26\u0C41 \u0C15\u0C3E\u0C32\u0C47\u0C26\u0C41."
    );
  }
  // PHASE 1D-1C1B - DONATION SAVE
  function setDonationSaveState(isSaving) {
    const button = el("villageDonationSaveButton");

    if (!button) {
      return;
    }

    button.disabled = Boolean(isSaving);

    button.textContent = isSaving
      ? "\u0C38\u0C47\u0C35\u0C4D \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C02..."
      : "\u0C35\u0C3F\u0C30\u0C3E\u0C33\u0C3E\u0C28\u0C4D\u0C28\u0C3F \u0C38\u0C47\u0C35\u0C4D \u0C1A\u0C47\u0C2F\u0C3F";
  }

  function resetDonationForm() {
    state.editingCommitmentId = null;

    const form = el("villageDonationForm");

    if (form) {
      form.reset();
    }

    const amount = el("villageDonationCommittedAmount");

    if (amount) {
      amount.value = "10000";
    }

    const receivedPreview =
      el("villageDonationReceivedPreview");

    if (receivedPreview) {
      receivedPreview.textContent =
        money.format(0);
    }

    const saveButton =
      el("villageDonationSaveButton");

    if (saveButton) {
      saveButton.textContent =
        "\u0C35\u0C3F\u0C30\u0C3E\u0C33\u0C3E\u0C28\u0C4D\u0C28\u0C3F \u0C38\u0C47\u0C35\u0C4D \u0C1A\u0C47\u0C2F\u0C3F";
    }
  }

  function validateDonationCommitment() {
    const donorName =
      (el("villageDonationDonorName")?.value || "")
        .trim();

    const commitmentDate =
      el("villageDonationCommitmentDate")?.value || "";

    const committedAmount =
      Number(
        el("villageDonationCommittedAmount")?.value || 0
      );

    if (!donorName) {
      return {
        valid: false,
        message:
          "\u0C26\u0C3E\u0C24 \u0C2A\u0C47\u0C30\u0C41 \u0C24\u0C2A\u0C4D\u0C2A\u0C28\u0C3F\u0C38\u0C30\u0C3F\u0C17\u0C3E \u0C28\u0C2E\u0C4B\u0C26\u0C41 \u0C1A\u0C47\u0C2F\u0C02\u0C21\u0C3F."
      };
    }

    if (!commitmentDate) {
      return {
        valid: false,
        message:
          "\u0C35\u0C3F\u0C30\u0C3E\u0C33 \u0C39\u0C3E\u0C2E\u0C40 \u0C24\u0C47\u0C26\u0C40\u0C28\u0C3F \u0C0E\u0C02\u0C1A\u0C41\u0C15\u0C4B\u0C02\u0C21\u0C3F."
      };
    }

    if (
      !Number.isFinite(committedAmount) ||
      committedAmount <= 0
    ) {
      return {
        valid: false,
        message:
          "\u0C39\u0C3E\u0C2E\u0C40 \u0C2E\u0C4A\u0C24\u0C4D\u0C24\u0C02 \u0C38\u0C41\u0C28\u0C4D\u0C28\u0C3E \u0C15\u0C02\u0C1F\u0C47 \u0C0E\u0C15\u0C4D\u0C15\u0C41\u0C35\u0C17\u0C3E \u0C09\u0C02\u0C21\u0C3E\u0C32\u0C3F."
      };
    }

    return {
      valid: true,
      donorName,
      commitmentDate,
      committedAmount
    };
  }

  function getDonorRowById(commitmentId) {
    return (state.donorRows || []).find(
      (row) =>
        String(row.id) ===
        String(commitmentId)
    ) || null;
  }

  function openDonationEdit(commitmentId) {
    const row =
      getDonorRowById(commitmentId);

    if (!row) {
      setDonorStatus(
        "Unable to find the selected donor commitment."
      );
      return;
    }

    state.editingCommitmentId = row.id;

    const panel =
      el("villageDonationFormPanel");

    if (panel) {
      panel.classList.remove("hidden");
    }

    const donorName =
      el("villageDonationDonorName");

    const residence =
      el("villageDonationResidence");

    const commitmentDate =
      el("villageDonationCommitmentDate");

    const committedAmount =
      el("villageDonationCommittedAmount");

    const expectedDate =
      el("villageDonationExpectedDate");

    const notes =
      el("villageDonationNotes");

    const receivedPreview =
      el("villageDonationReceivedPreview");

    if (donorName) {
      donorName.value =
        row.donor_name || "";
    }

    if (residence) {
      residence.value =
        row.residence || "";
    }

    if (commitmentDate) {
      commitmentDate.value =
        row.commitment_date || "";
    }

    if (committedAmount) {
      committedAmount.value =
        String(row.committed || 0);
    }

    if (expectedDate) {
      expectedDate.value =
        row.expected_payment_date || "";
    }

    if (notes) {
      notes.value =
        row.notes || "";
    }

    if (receivedPreview) {
      receivedPreview.textContent =
        money.format(row.received || 0);
    }

    const saveButton =
      el("villageDonationSaveButton");

    if (saveButton) {
      saveButton.textContent =
        "\u0C2E\u0C3E\u0C30\u0C4D\u0C2A\u0C41\u0C32\u0C28\u0C41 \u0C38\u0C47\u0C35\u0C4D \u0C1A\u0C47\u0C2F\u0C3F";
    }

    setDonorStatus(
      "Editing existing donor commitment."
    );

    panel?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  function closeDonorHistory() {
    const panel =
      el("villageDonorHistoryPanel");

    if (panel) {
      panel.classList.add("hidden");
    }
  }

  function receiptVerificationUrl(receipt) {
    const query = new URLSearchParams({
      receipt: receipt.receipt_number,
      id: receipt.verification_token
    });
    return "/?" + query.toString() + "#verify";
  }

  function renderPaymentReceipt(payment, commitment, register, receipts) {
    const entry = register?.payments?.[payment.id];
    if (!entry) return "";
    for (const receipt of entry.official) receipts.set(receipt.receipt_number, receipt);
    const links = [
      ...entry.official.map(receipt => `
        <button type="button" class="secondary-button"
          data-view-official-receipt="${escapeVillageHtml(receipt.receipt_number)}">
          View Receipt · ${escapeVillageHtml(receipt.receipt_number)}
        </button>
        ${receipt.can_edit_purpose ? `
          <details>
            <summary>Edit Receipt Purpose</summary>
            <form data-edit-receipt-purpose="${escapeVillageHtml(receipt.receipt_number)}">
              <label>Purpose
                <input name="purpose" maxlength="250" value="${escapeVillageHtml(receipt.donation_purpose || "")}">
              </label>
              <button type="submit" class="secondary-button">Save Purpose</button>
              <p role="status"></p>
            </form>
          </details>` : ""}`),
      ...entry.paper.map(receipt => `
        <button type="button" class="secondary-button"
          data-view-paper-receipt="${escapeVillageHtml(receipt.receipt_number)}">
          View Receipt · ${escapeVillageHtml(receipt.receipt_number)}
        </button>`)
    ];
    if (links.length) return links.join("");
    if (entry.linked || payment.receipt_number?.startsWith("SRMDC-OR-")) return "Review receipt link";
    const cashReference = payment.payment_mode?.trim().toLowerCase() === "cash"
      && !payment.reference_number?.trim()
      && /^MB-VD-[0-9]{4}-[0-9]{4,}$/.test(payment.receipt_number)
        ? payment.receipt_number : "";
    if (commitment.is_cancelled || Number(commitment.pending) !== 0 ||
        !(cashReference || payment.reference_number?.trim()) || !register.funds.length) return "";

    return `
      <details>
        <summary>Verify &amp; Issue Receipt</summary>
        <form data-issue-village-receipt="${escapeVillageHtml(payment.id)}"
          data-amount="${Number(payment.amount)}" data-date="${escapeVillageHtml(payment.payment_date)}">
          <label>Trust fund
            <select name="fund" required>
              <option value="">Select fund</option>
              ${register.funds.map(fund => `<option>${escapeVillageHtml(fund)}</option>`).join("")}
            </select>
          </label>
          <label>${cashReference ? "Village cash payment reference" : "Verified payment reference"}
            <input name="reference" required autocomplete="off"${cashReference
              ? ` value="${escapeVillageHtml(cashReference)}" readonly` : ""}>
          </label>
          <label>Purpose
            <input name="purpose" maxlength="250">
          </label>
          <label><input type="checkbox" required> I verified the amount, date and reference against the Trust's payment record.</label>
          <button type="submit" class="secondary-button">Issue Official Receipt</button>
          <p role="status"></p>
        </form>
      </details>`;
  }

  async function openDonorHistory(commitmentId) {
    const row =
      getDonorRowById(commitmentId);

    const client =
      getClient();

    if (!row || !client) {
      setDonorStatus(
        "Unable to load donor history."
      );
      return;
    }

    const panel =
      el("villageDonorHistoryPanel");

    if (panel) {
      panel.classList.remove("hidden");
    }

    setText(
      "villageDonorHistoryName",
      row.donor_name || "Payment History"
    );

    setText(
      "villageDonorHistoryResidence",
      row.residence || ""
    );

    setText(
      "villageDonorHistoryCommitted",
      money.format(row.committed || 0)
    );

    setText(
      "villageDonorHistoryReceived",
      money.format(row.received || 0)
    );

    setText(
      "villageDonorHistoryPending",
      money.format(row.pending || 0)
    );

    const body =
      el("villageDonorHistoryBody");

    if (body) {
      body.innerHTML = `
        <tr>
          <td colspan="7">
            Loading payment history...
          </td>
        </tr>
      `;
    }

    const { data, error } =
      await client
        .from("village_commitment_payments")
        .select(
          "id,payment_date,amount,payment_mode,reference_number,receipt_number,notes"
        )
        .eq(
          "commitment_id",
          row.id
        )
        .order(
          "payment_date",
          { ascending: true }
        )
        .order(
          "created_at",
          { ascending: true }
        );

    if (error) {
      console.error(
        "Unable to load donor payment history:",
        error
      );

      if (body) {
        body.innerHTML = `
          <tr>
            <td colspan="7">
              Unable to load payment history.
            </td>
          </tr>
        `;
      }

      return;
    }

    const payments =
      data || [];

    const { data: receiptRegister } = await client.rpc("village_payment_receipts", {
      p_commitment: commitmentId
    });
    if (state.currentVillage?.id !== row.village_id && row.village_id) return;
    const officialReceipts = new Map();
    const village = state.currentVillage;
    const paperIds = [...new Set(Object.values(receiptRegister?.payments || {})
      .flatMap(entry => entry.paper.map(receipt => receipt.verification_token)))];
    const paperReceipts = new Map();
    if (paperIds.length) {
      const { data: paperRows } = await client.from("offline_receipts")
        .select("receipt_number,verification_id,receipt_date,amount,honorific,donor_name,fund_type,purpose,payment_mode,amount_in_words,reference_number,remarks,received_by_name,authorized_signatory_name,serial_number")
        .eq("village_id", village.id)
        .eq("status", "issued")
        .in("verification_id", paperIds);
      if (state.currentVillage?.id !== village.id) return;
      for (const receipt of paperRows || []) paperReceipts.set(receipt.receipt_number, receipt);
    }


    if (!payments.length) {
      if (body) {
        body.innerHTML = `
          <tr>
            <td colspan="7">
              No payments recorded yet.
            </td>
          </tr>
        `;
      }

      return;
    }

    if (body) {
      body.innerHTML =
        payments
          .map(
            (payment, index) => `
              <tr>
                <td>${index + 1}</td>
                <td>
                  ${formatVillageDate(
                    payment.payment_date
                  )}
                </td>
                <td class="amount-column village-positive-amount">
                  ${money.format(
                    Number(payment.amount || 0)
                  )}
                </td>
                <td>
                  ${escapeVillageHtml(
                    payment.payment_mode || "-"
                  )}
                </td>
                <td>
                  ${escapeVillageHtml(
                    payment.reference_number || "-"
                  )}
                </td>
                <td>
                  ${escapeVillageHtml(
                    payment.receipt_number || "-"
                  )}
                  ${renderPaymentReceipt(payment, row, receiptRegister, officialReceipts)}
                </td>
                <td>
                  <div class="village-tax-history-action">
                    <span class="village-tax-status-badge">
                      Not Prepared
                    </span>
                    <button
                      type="button"
                      class="secondary-button village-tax-prepare-button"
                      data-tax-payment-id="${escapeVillageHtml(payment.id)}"
                      data-tax-commitment-id="${escapeVillageHtml(row.id)}"
                    >
                      Prepare Tax Details
                    </button>
                  </div>
                </td>
                <td>
                  ${escapeVillageHtml(
                    payment.notes || "-"
                  )}
                </td>
              </tr>
            `
          )
          .join("");

      body.querySelectorAll("[data-view-official-receipt]").forEach(button => {
        button.onclick = () => {
          const receipt = officialReceipts.get(button.dataset.viewOfficialReceipt);
          if (!receipt || !window.SRMDC_RECEIPTS) return;
          window.SRMDC_RECEIPTS.openExisting(
            receipt, new URL(receiptVerificationUrl(receipt), location.origin).href, receipt
          );
        };
      });
      body.querySelectorAll("[data-view-paper-receipt]").forEach(button => {
        button.onclick = () => {
          const receipt = paperReceipts.get(button.dataset.viewPaperReceipt);
          if (!receipt || !window.SRMDC_RECEIPTS) {
            window.alert("Unable to load this issued paper receipt. Reopen Donor History and try again.");
            return;
          }
          const result = {
            receipt_number: receipt.receipt_number,
            verification_token: receipt.verification_id,
            receipt_date: receipt.receipt_date,
            receipt_status: "issued",
            amount: Number(receipt.amount)
          };
          const serial = Number(receipt.serial_number);
          const physicalBook = village.slug === "bodabanda" && receipt.receipt_number.startsWith("SRMDC-OR-2026-27-")
            && Number.isInteger(serial) && serial >= 1 && serial <= 1000 ? Math.ceil(serial / 100) : null;
          window.SRMDC_RECEIPTS.openExisting(
            result,
            new URL(receiptVerificationUrl(result), location.origin).href,
            {
              donor_name: [receipt.honorific, receipt.donor_name].filter(Boolean).join(" "),
              fund_name: receipt.fund_type,
              donation_purpose: receipt.purpose,
              payment_mode: receipt.payment_mode,
              declared_amount: receipt.amount,
              amount_in_words: receipt.amount_in_words,
              reference_number: receipt.reference_number,
              remarks: receipt.remarks,
              received_by_name: receipt.received_by_name,
              authorized_signatory_name: receipt.authorized_signatory_name,
              offline_receipt: true,
              offline_physical_book_number: physicalBook,
              offline_serial_number: receipt.serial_number
            }
          );
        };
      });
      body.querySelectorAll("[data-edit-receipt-purpose]").forEach(form => {
        form.onsubmit = async event => {
          event.preventDefault();
          const receipt = officialReceipts.get(form.dataset.editReceiptPurpose);
          const button = form.querySelector("button");
          const status = form.querySelector("[role=status]");
          if (!receipt || button.disabled) return;
          button.disabled = true;
          status.textContent = "Saving purpose…";
          try {
            const { error } = await client.rpc("update_village_receipt_purpose", {
              p_receipt_number: receipt.receipt_number,
              p_expected_purpose: receipt.donation_purpose,
              p_purpose: new FormData(form).get("purpose")
            });
            if (error) throw error;
            status.textContent = "Purpose saved.";
            if (form.isConnected) await openDonorHistory(commitmentId);
          } catch (error) {
            status.textContent = error.message || "Unable to save purpose.";
          } finally {
            button.disabled = false;
          }
        };
      });
      body.querySelectorAll("[data-issue-village-receipt]").forEach(form => {
        form.onsubmit = async event => {
          event.preventDefault();
          const button = form.querySelector("button");
          const status = form.querySelector("[role=status]");
          if (button.disabled) return;
          button.disabled = true;
          status.textContent = "Issuing receipt…";
          try {
            const fields = new FormData(form);
            const { error } = await client.rpc("issue_village_receipt_with_purpose", {
              p_payment: form.dataset.issueVillageReceipt,
              p_fund: fields.get("fund"),
              p_reference: fields.get("reference"),
              p_amount: Number(form.dataset.amount),
              p_date: form.dataset.date,
              p_purpose: fields.get("purpose")
            });
            if (error) throw error;
            status.textContent = "Receipt issued.";
            if (form.isConnected) await openDonorHistory(commitmentId);
          } catch (error) {
            status.textContent = error.message || "Unable to issue receipt.";
          } finally {
            button.disabled = false;
          }
        };
      });
    }

    panel?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  // ---------------------------------------------------------
  // PHASE 22D.2A - TAX REPORTING UI FOUNDATION
  // UI only. No Phase 22 database mutation occurs here.
  // ---------------------------------------------------------

  function setTaxReportingMessage(text) {
    const node = el("villageTaxReportingMessage");

    if (node) {
      node.textContent = text || "";
    }
  }

  function updateTaxConditionalFields() {
    const donationType =
      el("villageTaxDonationType")?.value || "";

    const corpusFields =
      el("villageTaxCorpusFields");

    const otherField =
      el("villageTaxOtherDescriptionField");

    corpusFields?.classList.toggle(
      "hidden",
      donationType !== "CORPUS"
    );

    otherField?.classList.toggle(
      "hidden",
      donationType !== "OTHER"
    );
  }

  function closeTaxReportingPanel() {
    const panel =
      el("villageTaxReportingPanel");

    if (panel) {
      panel.classList.add("hidden");
    }

    state.selectedTaxPayment = null;
    state.selectedTaxDonor = null;
  }

  function resetTaxReportingForm() {
    const form =
      el("villageTaxReportingForm");

    form?.reset();

    const currentYear =
      new Date().getFullYear();

    const taxYear =
      el("villageTaxYear");

    if (taxYear) {
      taxYear.value =
        `${currentYear}-${String(
          (currentYear + 1) % 100
        ).padStart(2, "0")}`;
    }

    updateTaxConditionalFields();

    setTaxReportingMessage(
      "Review the details, then select Prepare Tax Details. Preparation does not validate, batch, export, or file Form 113."
    );
  }

    function validateTaxReportingPreparation() {
    const payment =
      state.selectedTaxPayment;

    if (!payment?.id) {
      return {
        ok: false,
        message:
          "Select a recorded payment before preparing tax details."
      };
    }

    const taxYear =
      el("villageTaxYear")?.value.trim() || "";

    const identificationType =
      el("villageTaxIdentificationType")
        ?.value || "";

    const identificationNumber =
      el("villageTaxIdentificationNumber")
        ?.value.trim() || "";

    const donationType =
      el("villageTaxDonationType")
        ?.value || "";

    const otherDescription =
      el("villageTaxOtherDescription")
        ?.value.trim() || "";

    const corpusConfirmed =
      Boolean(
        el("villageTaxCorpusConfirmed")
          ?.checked
      );

    const corpusDirection =
      el("villageTaxCorpusDirection")
        ?.value.trim() || "";

    const corpusReference =
      el("villageTaxCorpusReference")
        ?.value.trim() || "";

    if (
      !/^[0-9]{4}-[0-9]{2}$/.test(
        taxYear
      )
    ) {
      return {
        ok: false,
        message:
          "Enter Tax Year in YYYY-YY format, for example 2026-27."
      };
    }

    if (
      identificationType !== "PAN" &&
      identificationType !== "OTHER"
    ) {
      return {
        ok: false,
        message:
          "Select Identification Type."
      };
    }

    if (!identificationNumber) {
      return {
        ok: false,
        message:
          "Enter the donor identification number."
      };
    }

    const allowedDonationTypes = [
      "VOLUNTARY_OTHER_THAN_CORPUS",
      "CORPUS",
      "SPECIFIC_GRANT",
      "CSR",
      "OTHER"
    ];

    if (
      !allowedDonationTypes.includes(
        donationType
      )
    ) {
      return {
        ok: false,
        message:
          "Select Donation Type."
      };
    }

    if (
      donationType === "OTHER" &&
      !otherDescription
    ) {
      return {
        ok: false,
        message:
          "Describe the donation type when Other is selected."
      };
    }

    if (
      donationType === "CORPUS" &&
      !corpusConfirmed
    ) {
      return {
        ok: false,
        message:
          "Confirm the donor's specific corpus direction."
      };
    }

    if (
      donationType === "CORPUS" &&
      !corpusDirection
    ) {
      return {
        ok: false,
        message:
          "Enter the donor's corpus direction."
      };
    }

    return {
      ok: true,

      payload: {
        p_donation_payment_id:
          payment.id,

        p_tax_year:
          taxYear,

        p_donation_type:
          donationType,

        p_identification_type:
          identificationType,

        p_identification_number:
          identificationNumber,

        p_corpus_direction_confirmed:
          donationType === "CORPUS"
            ? corpusConfirmed
            : false,

        p_corpus_direction_text:
          donationType === "CORPUS"
            ? corpusDirection || null
            : null,

        p_corpus_supporting_reference:
          donationType === "CORPUS"
            ? corpusReference || null
            : null,

        p_other_description:
          donationType === "OTHER"
            ? otherDescription
            : null
      }
    };
  }

  async function prepareTaxReportingDetails() {
    const client = getClient();

    if (!client) {
      setTaxReportingMessage(
        "Supabase client is unavailable."
      );
      return;
    }

    const validation =
      validateTaxReportingPreparation();

    if (!validation.ok) {
      setTaxReportingMessage(
        validation.message
      );
      return;
    }

    const prepareButton =
      el("villageTaxReportingPrepare");

    if (prepareButton) {
      prepareButton.disabled = true;
      prepareButton.textContent =
        "Preparing...";
    }

    setTaxReportingMessage(
      "Preparing tax-reporting details..."
    );

    try {
      const {
        data: taxReportingId,
        error
      } =
        await client.rpc(
          "prepare_donation_tax_reporting",
          validation.payload
        );

      if (error) {
        console.error(
          "Prepare tax reporting RPC failed:",
          error
        );

        setTaxReportingMessage(
          `Prepare failed: ${error.message}`
        );

        return;
      }

      if (!taxReportingId) {
        setTaxReportingMessage(
          "Prepare completed without a tax-reporting ID. No further action was taken."
        );
        return;
      }

      setTaxReportingMessage(
        `Tax details prepared successfully. Reporting ID: ${taxReportingId}. Validation and Form 113 filing have not been performed.`
      );

      await loadDonors();
    } catch (error) {
      console.error(
        "Unexpected tax reporting prepare error:",
        error
      );

      setTaxReportingMessage(
        `Prepare failed: ${
          error?.message ||
          "Unexpected error."
        }`
      );
    } finally {
      if (prepareButton) {
        prepareButton.disabled = false;
        prepareButton.textContent =
          "Prepare Tax Details";
      }
    }
  }
async function openTaxReportingPanel(
    paymentId,
    commitmentId
  ) {
    const client = getClient();

    const donor =
      getDonorRowById(commitmentId);

    if (!client || !donor || !paymentId) {
      setDonorStatus(
        "Unable to open tax reporting details."
      );
      return;
    }

    const { data, error } =
      await client
        .from("village_commitment_payments")
        .select(
          "id,village_id,commitment_id,payment_date,amount,payment_mode,reference_number,receipt_number,notes"
        )
        .eq("id", paymentId)
        .eq("commitment_id", commitmentId)
        .eq(
          "village_id",
          state.currentVillage?.id
        )
        .maybeSingle();

    if (error || !data) {
      console.error(
        "Unable to load payment for tax reporting:",
        error
      );

      setDonorStatus(
        "Unable to load payment for tax reporting."
      );
      return;
    }

    state.selectedTaxPayment = data;
    state.selectedTaxDonor = donor;

    resetTaxReportingForm();

    setText(
      "villageTaxDonorName",
      donor.donor_name || "-"
    );

    setText(
      "villageTaxPaymentDate",
      formatVillageDate(data.payment_date)
    );

    setText(
      "villageTaxPaymentAmount",
      money.format(Number(data.amount || 0))
    );

    setText(
      "villageTaxReceiptNumber",
      data.receipt_number || "-"
    );

    setText(
      "villageTaxPaymentMode",
      data.payment_mode || "-"
    );

    setText(
      "villageTaxPaymentReference",
      data.reference_number || "-"
    );

    const panel =
      el("villageTaxReportingPanel");

    panel?.classList.remove("hidden");

    panel?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }
  async function saveDonationCommitment() {
    const client = getClient();
    const village = state.currentVillage;

    if (!client) {
      setDonorStatus(
        "\u0C21\u0C47\u0C1F\u0C3E\u0C2C\u0C47\u0C38\u0C4D \u0C15\u0C28\u0C46\u0C15\u0C4D\u0C37\u0C28\u0C4D \u0C05\u0C02\u0C26\u0C41\u0C2C\u0C3E\u0C1F\u0C41\u0C32\u0C4B \u0C32\u0C47\u0C26\u0C41."
      );

      return;
    }

    if (!village?.id) {
      setDonorStatus(
        "\u0C17\u0C4D\u0C30\u0C3E\u0C2E\u0C3E\u0C28\u0C4D\u0C28\u0C3F \u0C0E\u0C02\u0C1A\u0C41\u0C15\u0C4B\u0C02\u0C21\u0C3F."
      );

      return;
    }

    const validation =
      validateDonationCommitment();

    if (!validation.valid) {
      setDonorStatus(validation.message);
      return;
    }

    const residence =
      (el("villageDonationResidence")?.value || "")
        .trim();

    const expectedDate =
      el("villageDonationExpectedDate")?.value || "";

    const notes =
      (el("villageDonationNotes")?.value || "")
        .trim();

    const editingRow =
      state.editingCommitmentId
        ? getDonorRowById(
            state.editingCommitmentId
          )
        : null;

    if (
      editingRow &&
      validation.committedAmount <
        Number(editingRow.received || 0)
    ) {
      setDonorStatus(
        "Committed amount cannot be less than the amount already received (" +
          money.format(
            editingRow.received || 0
          ) +
          ")."
      );

      return;
    }
    const payload = {
      village_id: village.id,
      donor_name: validation.donorName,
      residence: residence || null,
      commitment_date:
        validation.commitmentDate,
      committed_amount:
        validation.committedAmount,
      expected_payment_date:
        expectedDate || null,
      notes: notes || null,
      is_cancelled: false
    };

    setDonationSaveState(true);

    setDonorStatus(
      "\u0C35\u0C3F\u0C30\u0C3E\u0C33 \u0C39\u0C3E\u0C2E\u0C40\u0C28\u0C3F \u0C38\u0C47\u0C35\u0C4D \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C02..."
    );

    try {
      let saveQuery =
        client
          .from("village_commitments");

      const { error } =
        state.editingCommitmentId
          ? await saveQuery
              .update(payload)
              .eq(
                "id",
                state.editingCommitmentId
              )
              .eq(
                "village_id",
                village.id
              )
          : await saveQuery
              .insert(payload);

      if (error) {
        console.error(
          "Unable to save village commitment:",
          error
        );

        setDonorStatus(
          "\u0C35\u0C3F\u0C30\u0C3E\u0C33 \u0C39\u0C3E\u0C2E\u0C40\u0C28\u0C3F \u0C38\u0C47\u0C35\u0C4D \u0C1A\u0C47\u0C2F\u0C32\u0C47\u0C15\u0C2A\u0C4B\u0C2F\u0C3E\u0C02: " +
            error.message
        );

        return;
      }

      const wasEditing =
        Boolean(state.editingCommitmentId);

      resetDonationForm();

      const panel =
        el("villageDonationFormPanel");

      if (panel) {
        panel.classList.add("hidden");
      }

      await loadDonors();

      setDonorStatus(
        wasEditing
          ? "\u0C35\u0C3F\u0C30\u0C3E\u0C33\u0C3E\u0C32\u0C41 \u0C35\u0C3F\u0C1C\u0C2F\u0C35\u0C02\u0C24\u0C02\u0C17\u0C3E \u0C2E\u0C3E\u0C30\u0C4D\u0C1A\u0C2C\u0C21\u0C4D\u0C21\u0C3E\u0C2F\u0C3F."
          : "\u0C35\u0C3F\u0C30\u0C3E\u0C33 \u0C39\u0C3E\u0C2E\u0C40 \u0C35\u0C3F\u0C1C\u0C2F\u0C35\u0C02\u0C24\u0C02\u0C17\u0C3E \u0C28\u0C2E\u0C4B\u0C26\u0C48\u0C02\u0C26\u0C3F."
      );
    } catch (error) {
      console.error(
        "Unexpected village commitment save error:",
        error
      );

      setDonorStatus(
        "\u0C35\u0C3F\u0C30\u0C3E\u0C33 \u0C39\u0C3E\u0C2E\u0C40\u0C28\u0C3F \u0C38\u0C47\u0C35\u0C4D \u0C1A\u0C47\u0C38\u0C47\u0C1F\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C32\u0C4B\u0C2A\u0C02 \u0C35\u0C1A\u0C4D\u0C1A\u0C3F\u0C02\u0C26\u0C3F."
      );
    } finally {
      setDonationSaveState(false);
    }
  }
  function setPaymentMessage(message) {
    const node = el("villagePaymentFormMessage");

    if (node) {
      node.textContent = message || "";
    }
  }

  function getActivePayableCommitments() {
    return (state.donorRows || []).filter(
      (row) =>
        !row.is_cancelled &&
        Number(row.pending || 0) > 0
    );
  }

  function populatePaymentCommitments() {
    const select = el("villagePaymentCommitment");

    if (!select) {
      return;
    }

    const rows = getActivePayableCommitments();

    select.innerHTML =
      '<option value="">Select donor commitment</option>' +
      rows
        .map(
          (row) =>
            `<option
              value="${escapeVillageHtml(row.id)}"
              data-committed="${Number(row.committed || 0)}"
              data-received="${Number(row.received || 0)}"
              data-pending="${Number(row.pending || 0)}"
            >${escapeVillageHtml(
              row.donor_name
            )} - ${escapeVillageHtml(
              money.format(row.pending)
            )} pending</option>`
        )
        .join("");
  }

  function getSelectedPaymentCommitment() {
    const id =
      el("villagePaymentCommitment")?.value || "";

    return (state.donorRows || []).find(
      (row) => String(row.id || "") === String(id)
    ) || null;
  }

  function updatePaymentSummary() {
    const select =
      el("villagePaymentCommitment");

    const option =
      select?.selectedOptions?.[0] || null;

    const hasSelection =
      Boolean(select?.value);

    const committed =
      hasSelection
        ? Number(option?.dataset?.committed || 0)
        : 0;

    const received =
      hasSelection
        ? Number(option?.dataset?.received || 0)
        : 0;

    const pending =
      hasSelection
        ? Number(option?.dataset?.pending || 0)
        : 0;

    const committedField =
      el("villagePaymentCommitted");

    const receivedField =
      el("villagePaymentAlreadyReceived");

    const pendingField =
      el("villagePaymentPending");

    if (committedField) {
      committedField.value =
        money.format(committed);
    }

    if (receivedField) {
      receivedField.value =
        money.format(received);
    }

    if (pendingField) {
      pendingField.value =
        money.format(pending);
    }

    const amount =
      el("villagePaymentAmount");

    if (amount) {
      amount.value = "";

      if (hasSelection) {
        amount.max =
          String(pending);
      } else {
        amount.removeAttribute("max");
      }
    }
  }

  function resetPaymentForm() {
    const form = el("villagePaymentForm");

    if (form) {
      form.reset();
    }

    setPaymentMessage("");

    populatePaymentCommitments();
    updatePaymentSummary();
  }

  function closePaymentForm() {
    el("villagePaymentFormPanel")
      ?.classList.add("hidden");

    resetPaymentForm();
  }

  function resetAutomaticReceiptField() {
    const receiptField =
      el("villagePaymentReceipt");

    if (receiptField) {
      receiptField.value =
        "Auto-generated on save";
    }
  }
  function openPaymentForm() {
    resetAutomaticReceiptField();
    const panel = el("villagePaymentFormPanel");

    if (!panel) {
      return;
    }

    const rows = getActivePayableCommitments();

    if (!rows.length) {
      setDonorStatus(
        "No donor commitments with a pending amount are available. Add a commitment first."
      );

      panel.classList.add("hidden");
      return;
    }

    el("villageDonationFormPanel")
      ?.classList.add("hidden");

    resetPaymentForm();

    panel.classList.remove("hidden");

    el("villagePaymentCommitment")?.focus();
  }

  function setPaymentSaveState(isSaving) {
    const button = el("villagePaymentSaveButton");

    if (!button) {
      return;
    }

    button.disabled = Boolean(isSaving);
    button.textContent =
      isSaving
        ? "Saving..."
        : "Save Payment";
  }

  function validatePaymentEntry() {
    const row = getSelectedPaymentCommitment();

    if (!row) {
      return {
        valid: false,
        message: "Select a donor commitment."
      };
    }

    const paymentDate =
      el("villagePaymentDate")?.value || "";

    if (!paymentDate) {
      return {
        valid: false,
        message: "Select the payment date."
      };
    }

    const amount = Number(
      el("villagePaymentAmount")?.value || 0
    );

    if (!Number.isFinite(amount) || amount <= 0) {
      return {
        valid: false,
        message: "Enter a payment amount greater than zero."
      };
    }

    const pending = Number(row.pending || 0);

    if (amount > pending) {
      return {
        valid: false,
        message:
          `Payment cannot exceed the pending amount ${money.format(
            pending
          )}.`
      };
    }

    return {
      valid: true,
      row,
      paymentDate,
      amount
    };
  }

  async function saveVillagePayment() {
    const client = getClient();
    const village = state.currentVillage;

    if (!client) {
      setPaymentMessage(
        "Database connection is not available."
      );
      return;
    }

    if (!village?.id) {
      setPaymentMessage(
        "Select a village first."
      );
      return;
    }

    const validation = validatePaymentEntry();

    if (!validation.valid) {
      setPaymentMessage(validation.message);
      return;
    }

    const mode =
      el("villagePaymentMode")?.value.trim() || "";

    const reference =
      el("villagePaymentReference")?.value.trim() || "";


    const notes =
      el("villagePaymentNotes")?.value.trim() || "";

    const payload = {
      village_id: village.id,
      commitment_id: validation.row.id,
      payment_date: validation.paymentDate,
      amount: validation.amount,
      payment_mode: mode || null,
      reference_number: reference || null,
      notes: notes || null
    };

    setPaymentSaveState(true);
    setPaymentMessage("Saving payment...");

    try {
      const receiptField =
        el("villagePaymentReceipt");

      if (receiptField) {
        receiptField.value =
          "Generating receipt...";
      }

      const {
        data: receiptNumber,
        error: receiptError
      } =
        await client.rpc(
          "next_village_donation_receipt",
          {
            p_village_id: village.id,
            p_payment_date:
              validation.paymentDate
          }
        );

      if (receiptError) {
        console.error(
          "Unable to generate village donation receipt:",
          receiptError
        );

        if (receiptField) {
          receiptField.value =
            "Auto-generated on save";
        }

        setPaymentMessage(
          `Unable to generate receipt: ${receiptError.message}`
        );

        return;
      }

      if (
        !receiptNumber ||
        !/^MB-VD-\d{4}-\d{4,}$/.test(
          String(receiptNumber)
        )
      ) {
        console.error(
          "Invalid village donation receipt number:",
          receiptNumber
        );

        if (receiptField) {
          receiptField.value =
            "Auto-generated on save";
        }

        setPaymentMessage(
          "Unable to generate a valid receipt number."
        );

        return;
      }

      payload.receipt_number =
        String(receiptNumber);

      if (receiptField) {
        receiptField.value =
          payload.receipt_number;
      }

      const { error } =
        await client
          .from("village_commitment_payments")
          .insert(payload);

      if (error) {
        console.error(
          "Unable to save village payment:",
          error
        );

        setPaymentMessage(
          `Unable to save payment: ${error.message}`
        );

        return;
      }

      closePaymentForm();

      await loadDonors();

      setDonorStatus(
        `Payment of ${money.format(
          validation.amount
        )} recorded for ${validation.row.donor_name}. Receipt: ${payload.receipt_number}.`
      );
    } catch (error) {
      console.error(
        "Unexpected payment save error:",
        error
      );

      setPaymentMessage(
        "Unexpected error while saving payment."
      );
    } finally {
      setPaymentSaveState(false);
    }
  }
  function bindVillagePortalShare() {
    const trigger = el("villageSharePortal");
    if (!trigger) return;

    const dialog = el("villagePortalShareDialog");
    const message = el("villagePortalShareMessage");
    const status = el("villagePortalShareStatus");
    const copy = el("villagePortalShareCopy");
    const share = el("villagePortalShareSend");

    const updateActions = () => {
      copy.disabled = share.disabled = !message.value.trim();
    };

    trigger.addEventListener("click", () => {
      const village = state.currentVillage;
      const name = village?.portal_title || village?.name_telugu || village?.name || "మన బోడబండ";
      message.value = [
        `🙏 *${name} గ్రామ పోర్టల్‌కు స్వాగతం!*`,
        "",
        "గ్రామ కార్యక్రమాలు, శ్రీ రామ మందిర నిర్మాణానికి సంబంధించిన విరాళాలు, ఆలయ నిధి సమాచారం, పత్రాలు మరియు ఫోటోలు ఒకేచోట చూడవచ్చు.",
        "",
        "🔗 గ్రామ పోర్టల్",
        "https://srmdctrust.org/village/",
        "",
        "ఇప్పటికే ప్రవేశ అనుమతి ఉన్నవారు మీ ఇమెయిల్‌తో లాగిన్ అవ్వండి. కొత్తగా చేరాలనుకునేవారు మీ పేరు, ఇమెయిల్ చిరునామాను ట్రస్ట్ అడ్మిన్‌కు వ్యక్తిగత సందేశంగా పంపండి. వివరాలు పరిశీలించిన తర్వాత మీ ఇమెయిల్‌కు ఆహ్వానం పంపుతాము.",
        "",
        "శ్రీ రామ మందిర దేవస్థాన చారిటబుల్ ట్రస్ట్, బోడబండ"
      ].join("\n");
      status.textContent = "";
      updateActions();
      dialog.showModal();
    });
    message.addEventListener("input", () => {
      status.textContent = "";
      updateActions();
    });

    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(message.value.trim());
        status.textContent = "Message copied.";
      } catch {
        message.focus();
        message.select();
        status.textContent = "Press Ctrl+C or use your device’s Copy command.";
      }
    });
    share.addEventListener("click", async () => {
      const text = message.value.trim();
      if (!text) return;
      if (navigator.share) {
        try {
          await navigator.share({ text });
        } catch (error) {
          if (error.name !== "AbortError") status.textContent = "Sharing unavailable. Use Copy message and paste it in WhatsApp.";
        }
        return;
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    });
  }

  function bindVillageAdminEvents() {
    bindVillagePortalShare();
    document.querySelectorAll(".village-register-tabs").forEach((tabList) => {
      tabList.addEventListener("click", (event) => {
        selectRegisterView(event.target.closest('[role="tab"]'));
      });
      tabList.addEventListener("keydown", (event) => {
        const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
        const index = tabs.indexOf(event.target);
        const nextIndex = {
          ArrowLeft: (index - 1 + tabs.length) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1
        }[event.key];
        if (index < 0 || !Number.isInteger(nextIndex)) return;
        event.preventDefault();
        selectRegisterView(tabs[nextIndex]);
        tabs[nextIndex].focus();
      });
    });

    const selector = el("villageAdminSelector");

    if (selector) {
      selector.addEventListener("change", async (event) => {
        await selectVillage(event.target.value);
      });
    }

    const backButton = el("villageAdminBack");

    if (backButton) {
      backButton.addEventListener("click", () => {
        showDashboard();
      });
    }

    document
      .querySelectorAll(".village-admin-tab")
      .forEach((button) => {
        button.addEventListener("click", async () => {
          const tabName = button.dataset.villageTab;

          openTab(tabName);

          if (tabName === "temple") {
            await loadTempleFund();
          }
          if (tabName === "donations") {
            await loadDonors();
          }
        });
      });
  }


  function parseVillageCommitmentCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;

    const normalizedText = String(text || "")
      .replace(/^\uFEFF/, "");

    for (let index = 0; index < normalizedText.length; index += 1) {
      const char = normalizedText[index];
      const next = normalizedText[index + 1];

      if (char === '"') {
        if (quoted && next === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = !quoted;
        }

        continue;
      }

      if (char === "," && !quoted) {
        row.push(field);
        field = "";
        continue;
      }

      if (
        (char === "\n" || char === "\r") &&
        !quoted
      ) {
        if (
          char === "\r" &&
          next === "\n"
        ) {
          index += 1;
        }

        row.push(field);

        if (
          row.some((value) =>
            String(value || "").trim()
          )
        ) {
          rows.push(row);
        }

        row = [];
        field = "";
        continue;
      }

      field += char;
    }

    row.push(field);

    if (
      row.some((value) =>
        String(value || "").trim()
      )
    ) {
      rows.push(row);
    }

    return rows;
  }

  function normalizeVillageCsvHeader(value) {
    const header = String(value || "").trim();
    // Telugu templates include the existing import key in parentheses.
    return (header.match(/\(([a-z_]+)\)$/)?.[1] || header)
      .toLowerCase()
      .replace(/\s+/g, "_");
  }

  function normalizeVillageDuplicateValue(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function parseVillageImportDate(value) {
    const raw = String(value ?? "").trim();
    const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const local = raw.match(/^(\d{1,2})([-/])(\d{1,2})\2(\d{4})$/);
    if (!iso && !local) return null;
    const [, year, month, day] = iso || [null, local[4], local[3], local[1]];
    if (year === "0000") return null;
    const date = year + "-" + month.padStart(2, "0") + "-" + day.padStart(2, "0");
    const parsed = new Date(date + "T00:00:00Z");
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : null;
  }

  function formatVillageImportAmount(value) {
    return new Intl.NumberFormat(
      "en-IN",
      {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
      }
    ).format(Number(value || 0));
  }

  function buildVillageImportKey(
    donorName,
    committedAmount
  ) {
    return [
      normalizeVillageDuplicateValue(donorName),
      Number(committedAmount || 0).toFixed(2)
    ].join("|");
  }

  function validateVillageCommitmentCsv(text) {
    const csvRows =
      parseVillageCommitmentCsv(text);

    if (csvRows.length < 2) {
      return {
        valid: false,
        message:
          "CSV must contain a header row and at least one commitment."
      };
    }

    const headers =
      csvRows[0].map(
        normalizeVillageCsvHeader
      );

    const requiredHeaders = [
      "donor_name",
      "committed_amount"
    ];

    const missingHeaders =
      requiredHeaders.filter(
        (header) =>
          !headers.includes(header)
      );

    if (missingHeaders.length) {
      return {
        valid: false,
        message:
          `Missing required CSV columns: ${missingHeaders.join(", ")}`
      };
    }

    const indexOf = (header) =>
      headers.indexOf(header);

    const donorIndex =
      indexOf("donor_name");

    const residenceIndex =
      indexOf("residence");

    const commitmentDateIndex =
      indexOf("commitment_date");

    const amountIndex =
      indexOf("committed_amount");

    const expectedDateIndex =
      indexOf("expected_payment_date");

    const notesIndex =
      indexOf("notes");

    const importedRows = [];
    const errors = [];
    const seenKeys = new Set();

    csvRows
      .slice(1)
      .forEach((columns, rowOffset) => {
        const rowNumber = rowOffset + 2;

        const valueAt = (index) => {
          if (index < 0) {
            return "";
          }

          return String(
            columns[index] || ""
          ).trim();
        };

        const donorName =
          valueAt(donorIndex);

        const residence =
          valueAt(residenceIndex);

        const commitmentDateRaw =
          valueAt(commitmentDateIndex);

        const amountRaw =
          valueAt(amountIndex)
            .replace(/[â‚¹,\s]/g, "");

        const expectedDateRaw =
          valueAt(expectedDateIndex);

        const notes =
          valueAt(notesIndex);

        if (!donorName) {
          errors.push(
            `Row ${rowNumber}: donor_name is required.`
          );
          return;
        }

        const committedAmount =
          Number(amountRaw);

        if (
          !Number.isFinite(committedAmount) ||
          committedAmount <= 0
        ) {
          errors.push(
            `Row ${rowNumber}: committed_amount must be greater than zero.`
          );
          return;
        }

        let commitmentDate = null;

        if (commitmentDateRaw) {
          commitmentDate =
            parseVillageImportDate(
              commitmentDateRaw
            );

          if (!commitmentDate) {
            errors.push(
              `Row ${rowNumber}: invalid commitment_date. Use DD-MM-YYYY, DD/MM/YYYY or YYYY-MM-DD.`
            );
            return;
          }
        }

        let expectedPaymentDate = null;

        if (expectedDateRaw) {
          expectedPaymentDate =
            parseVillageImportDate(
              expectedDateRaw
            );

          if (!expectedPaymentDate) {
            errors.push(
              `Row ${rowNumber}: invalid expected_payment_date. Use DD-MM-YYYY, DD/MM/YYYY or YYYY-MM-DD.`
            );
            return;
          }
        }

        const duplicateKey =
          buildVillageImportKey(
            donorName,
            committedAmount
          );

        if (seenKeys.has(duplicateKey)) {
          errors.push(
            `Row ${rowNumber}: duplicate donor and amount inside CSV (${donorName}).`
          );
          return;
        }

        seenKeys.add(duplicateKey);

        importedRows.push({
          donor_name: donorName,
          residence:
            residence || null,
          commitment_date:
            commitmentDate,
          committed_amount:
            committedAmount,
          expected_payment_date:
            expectedPaymentDate,
          notes:
            notes || null
        });
      });

    if (errors.length) {
      return {
        valid: false,
        message:
          errors.slice(0, 10).join("\n") +
          (
            errors.length > 10
              ? `\n...and ${errors.length - 10} more error(s).`
              : ""
          )
      };
    }

    return {
      valid: true,
      rows: importedRows
    };
  }

  const offlinePaymentColumns = [
    ["హామీ ఐడీ", "commitment_id"], ["దాత పేరు", "donor_name"], ["నివాసం", "residence"],
    ["అందిన తేదీ", "payment_date"], ["అందిన మొత్తం (రూ.)", "amount"],
    ["చెల్లింపు విధానం", "payment_mode"], ["లావాదేవీ సంఖ్య", "reference_number"],
    ["వివరాలు", "notes"]
  ];
  let paymentImportBusy = false;

  function exportOfflinePayments(received) {
    if (!state.currentVillage || state.donorReportVillage !== state.currentVillage.id) {
      alert("గ్రామ విరాళాల వివరాలు లోడ్ అయ్యే వరకు వేచి ఉండండి.");
      return;
    }
    const donors = new Map(state.donorRows.map(row => [row.id, row]));
    const headers = offlinePaymentColumns.map(([label, key]) => label + " (" + key + ")");
    const rows = received ? state.donorPayments.map(payment => {
      const donor = donors.get(payment.commitment_id);
      const date = String(payment.payment_date || "").split("-").reverse().join("-");
      return [payment.commitment_id, donor?.donor_name, donor?.residence, date, Number(payment.amount),
        payment.payment_mode, payment.reference_number, payment.notes, payment.receipt_number,
        payment.receipt_source, payment.paper_receipt_number];
    }) : state.donorRows.filter(row => !row.is_cancelled && row.pending > 0)
      .map(row => [row.id, row.donor_name, row.residence, "", "", "", "", "", row.pending]);
    headers.push(received ? "రసీదు సంఖ్య (receipt_number)" : "అందవలసిన మొత్తం (pending_amount)");
    if (received) headers.push("రసీదు మూలం (receipt_source)", "కాగితపు రసీదు సంఖ్య (paper_receipt_number)");
    const csv = [headers, ...rows].map(row => row.map(donorCsvCell).join(",")).join("\r\n");
    donorReportDownload(new Blob(["\uFEFF", csv], {type: "text/csv;charset=utf-8"}), "csv",
      received ? "received-payments" : "offline-payment-entry");
  }

  function readOfflinePayments(csv, donors, modes) {
    const [header = [], ...records] = parseVillageCommitmentCsv(csv);
    const columns = header.map(normalizeVillageCsvHeader);
    for (const key of ["commitment_id", "payment_date", "amount"]) {
      if (columns.filter(column => column === key).length !== 1) throw Error("Missing or repeated column: " + key);
    }
    if (columns.includes("receipt_number")) throw Error("Use the offline entry export. The received-payments export is for reconciliation.");
    const byId = new Map(donors.filter(row => !row.is_cancelled).map(row => [row.id, row]));
    const balances = new Map();
    const rows = [];
    records.forEach((record, index) => {
      const read = key => String(record[columns.indexOf(key)] ?? "").trim();
      const rawDate = read("payment_date"), rawAmount = read("amount");
      if (!rawDate && !rawAmount && !["payment_mode", "reference_number", "notes"].some(read)) return;
      const commitmentId = read("commitment_id").toLowerCase();
      const donor = byId.get(commitmentId);
      const date = parseVillageImportDate(rawDate);
      const amount = Number(rawAmount);
      const mode = read("payment_mode"), reference = read("reference_number"), notes = read("notes");
      if (!donor || !date || !/^\d{1,12}(?:\.\d{1,2})?$/.test(rawAmount) || amount <= 0 ||
          (mode && !modes.includes(mode)) || reference.length > 150 || notes.length > 4000) {
        throw Error("CSV row " + (index + 2) + ": check the commitment ID, DD-MM-YYYY date, amount and payment mode.");
      }
      const cents = Math.round(amount * 100);
      const available = balances.get(commitmentId) ?? Math.round(donor.pending * 100);
      if (cents > available) throw Error("CSV row " + (index + 2) + ": payment exceeds the pending balance for " + donor.donor_name);
      balances.set(commitmentId, available - cents);
      rows.push({commitment_id: commitmentId, payment_date: date, amount, payment_mode: mode,
        reference_number: reference, notes});
    });
    if (!rows.length || rows.length > 100) throw Error("Enter 1–100 payments per import.");
    return rows;
  }

  async function importOfflinePayments(file) {
    const village = state.currentVillage;
    if (!file || paymentImportBusy || !village || state.donorReportVillage !== village.id) return;
    paymentImportBusy = true;
    try {
      if (file.size > 1024 * 1024) throw Error("Use a CSV file up to 1 MB.");
      const modes = Array.from(el("villagePaymentMode").options, option => option.value);
      const rows = readOfflinePayments(await file.text(), state.donorRows, modes);
      if (state.currentVillage?.id !== village.id || state.donorReportVillage !== village.id) return;
      const donors = new Map(state.donorRows.map(row => [row.id, row.donor_name]));
      const preview = rows.slice(0, 10).map(row => donors.get(row.commitment_id) + " | " +
        row.payment_date.split("-").reverse().join("-") + " | " + money.format(row.amount));
      const total = rows.reduce((sum, row) => sum + row.amount, 0);
      if (!confirm(village.name_telugu + "\n" + rows.length + " చెల్లింపులు • " + money.format(total) +
        "\n\n" + preview.join("\n") + (rows.length > 10 ? "\n…" : "") + "\n\nచెల్లింపులను నమోదు చేయాలా?")) return;
      const {data, error} = await getClient().rpc("import_village_offline_payments", {p_village_id: village.id, p_rows: rows});
      if (error) throw Error(error.message);
      if (state.currentVillage?.id === village.id) await loadDonors();
      alert(data + " చెల్లింపులు నమోదయ్యాయి.");
    } catch (error) {
      alert(error.message);
    } finally {
      paymentImportBusy = false;
    }
  }

  el("exportReceivedPaymentsCsv").onclick = () => exportOfflinePayments(true);
  el("exportOfflinePaymentEntryCsv").onclick = () => exportOfflinePayments(false);
  el("importOfflinePaymentsCsv").onclick = () => el("offlinePaymentCsvFile").click();
  el("offlinePaymentCsvFile").onchange = event => {
    const file = event.target.files[0];
    event.target.value = "";
    void importOfflinePayments(file);
  };

  async function importVillageCommitmentCsv(file) {
    const client = getClient();
    const village = state.currentVillage;

    if (!client) {
      alert(
        "Database connection is not available."
      );
      return;
    }

    if (!village?.id) {
      alert(
        "Select a village before importing commitments."
      );
      return;
    }

    if (!file) {
      return;
    }

    if (
      !String(file.name || "")
        .toLowerCase()
        .endsWith(".csv")
    ) {
      alert(
        "Please select a CSV file."
      );
      return;
    }

    let text = "";

    try {
      text = await file.text();
    } catch (error) {
      console.error(
        "Unable to read CSV:",
        error
      );

      alert(
        "Unable to read the selected CSV file."
      );

      return;
    }

    const validation =
      validateVillageCommitmentCsv(text);

    if (!validation.valid) {
      alert(
        `CSV validation failed:\n\n${validation.message}`
      );
      return;
    }

    const rows = validation.rows;

    if (!rows.length) {
      alert(
        "No valid commitments were found in the CSV."
      );
      return;
    }

    const existingResult =
      await client
        .from("village_commitments")
        .select(
          "id,donor_name,committed_amount"
        )
        .eq(
          "village_id",
          village.id
        );

    if (existingResult.error) {
      console.error(
        "Unable to check existing commitments:",
        existingResult.error
      );

      alert(
        `Unable to check existing commitments: ${existingResult.error.message}`
      );

      return;
    }

    const existingKeys =
      new Set(
        (existingResult.data || [])
          .map((row) =>
            buildVillageImportKey(
              row.donor_name,
              row.committed_amount
            )
          )
      );

    const duplicates =
      rows.filter((row) =>
        existingKeys.has(
          buildVillageImportKey(
            row.donor_name,
            row.committed_amount
          )
        )
      );

    if (duplicates.length) {
      const names =
        duplicates
          .slice(0, 10)
          .map(
            (row) =>
              `- ${row.donor_name} (${formatVillageImportAmount(row.committed_amount)})`
          )
          .join("\n");

      alert(
        `Import stopped.\n\n${duplicates.length} matching commitment(s) already exist in this village:\n\n${names}\n\nNo rows were imported.`
      );

      return;
    }

    const total =
      rows.reduce(
        (sum, row) =>
          sum +
          Number(
            row.committed_amount || 0
          ),
        0
      );

    const previewLines =
      rows.map(
        (row, index) =>
          `${index + 1}. ${row.donor_name} - ${formatVillageImportAmount(row.committed_amount)}`
      );

    const preview =
      [
        "VILLAGE DONATION CSV PREVIEW",
        "",
        `Village: ${village.name_telugu || village.name || village.slug || ""}`,
        `Commitments: ${rows.length}`,
        `Total Committed: ${formatVillageImportAmount(total)}`,
        "Received: â‚¹0.00 will be created by this import",
        "",
        "IMPORTANT:",
        "This imports commitments only.",
        "No payment rows and no interest are created.",
        "",
        ...previewLines,
        "",
        "Press OK to CONFIRM IMPORT.",
        "Press Cancel to make no database changes."
      ].join("\n");

    const confirmed =
      window.confirm(preview);

    if (!confirmed) {
      setDonorStatus(
        "CSV import cancelled. No commitments were added."
      );
      return;
    }

    const payload =
      rows.map((row) => ({
        village_id: village.id,
        activity_id: null,
        donor_name: row.donor_name,
        residence: row.residence,
        commitment_date:
          row.commitment_date,
        committed_amount:
          row.committed_amount,
        expected_payment_date:
          row.expected_payment_date,
        notes: row.notes,
        is_cancelled: false
      }));

    const insertResult =
      await client
        .from("village_commitments")
        .insert(payload)
        .select("id");

    if (insertResult.error) {
      console.error(
        "Village commitment CSV import failed:",
        insertResult.error
      );

      alert(
        `Import failed: ${insertResult.error.message}`
      );

      return;
    }

    await loadDonors();

    setDonorStatus(
      `${rows.length} commitments imported successfully. Total committed: ${formatVillageImportAmount(total)}. No payments were created.`
    );

    alert(
      `${rows.length} commitments imported successfully.\n\nTotal committed: ${formatVillageImportAmount(total)}\nPayments created: 0`
    );
  }

  function openVillageCommitmentCsvPicker() {
    const input =
      document.createElement("input");

    input.type = "file";
    input.accept =
      ".csv,text/csv";
    input.style.display = "none";

    input.addEventListener(
      "change",
      async () => {
        const file =
          input.files?.[0] || null;

        try {
          await importVillageCommitmentCsv(
            file
          );
        } finally {
          input.remove();
        }
      }
    );

    document.body.appendChild(input);
    input.click();
  }
  /* =========================================================
     PHASE 1E-1 TEMPLE FUND REGISTER + EXPORT
     Read-only register foundation.
     No accrued-interest calculation in this phase.
     ========================================================= */

  function setTempleStatus(message, isError = false) {
    const node = el("villageTempleStatus");

    if (!node) return;

    node.textContent = message || "";
    node.classList.toggle(
      "village-admin-status-error",
      Boolean(isError)
    );
  }

  function templeNumber(value) {
    const number = Number(value || 0);

    return Number.isFinite(number)
      ? number
      : 0;
  }

  function templeStatusLabel(value) {
    const status =
      String(value || "active")
        .trim()
        .toLowerCase();

    const labels = {
      active: "Active",
      part_paid: "Part Paid",
      closed: "Closed",
      transferred: "Transferred",
      cancelled: "Cancelled"
    };

    return labels[status] || status || "-";
  }

  function calculateTempleAvailableCash(transactions) {
    let balance = 0;

    (transactions || []).forEach((row) => {
      const amount =
        templeNumber(row.amount);

      if (
        [
          "opening_balance",
          "deposit",
          "principal_repayment",
          "interest_received",
          "final_settlement"
        ].includes(row.transaction_type)
      ) {
        balance += amount;
      }

      if (
        [
          "principal_given",
          "expense"
        ].includes(row.transaction_type)
      ) {
        balance -= amount;
      }

      /*
       * Adjustment is intentionally excluded here.
       * Phase 1E settlement will define whether a specific
       * adjustment changes cash or only the account balance.
       */
    });

    return balance;
  }

  function buildTempleAccountRows(
    accounts,
    transactions,
    today = templeTodayDate()
  ) {
    const txByAccount = new Map();

    (transactions || []).forEach((tx) => {
      if (!tx.account_id) return;

      if (!txByAccount.has(tx.account_id)) {
        txByAccount.set(
          tx.account_id,
          []
        );
      }

      txByAccount
        .get(tx.account_id)
        .push(tx);
    });

    return (accounts || []).map((account) => {
      const accountTransactions =
        txByAccount.get(account.id) || [];

      const principalRepaid =
        accountTransactions
          .filter(
            (tx) =>
              tx.transaction_type ===
              "principal_repayment"
          )
          .reduce(
            (sum, tx) =>
              sum + templeNumber(tx.amount),
            0
          );

      const interestReceived =
        accountTransactions
          .filter(
            (tx) =>
              tx.transaction_type ===
              "interest_received"
          )
          .reduce(
            (sum, tx) =>
              sum + templeNumber(tx.amount),
            0
          );

      const principal =
        templeNumber(
          account.principal_amount
        );

      const principalOutstanding =
        Math.max(
          0,
          principal - principalRepaid
        );

      const finalSettlementReceived =
        accountTransactions
          .filter(
            (tx) =>
              tx.transaction_type ===
              "final_settlement"
          )
          .reduce(
            (sum, tx) =>
              sum + templeNumber(tx.amount),
            0
          );

      const isFinalSettled =
        Boolean(account.settled_at) ||
        account.status === "closed";

      const calculationDate =
        isFinalSettled
          ? account.interest_calculated_upto
          : today;

      const calculatedInterest =
        isFinalSettled &&
        account.calculated_due_at_settlement !== null &&
        account.calculated_due_at_settlement !== undefined
          ? Math.max(
              0,
              templeNumber(
                account.calculated_due_at_settlement
              ) - principalOutstanding
            )
          : calculateTempleAccountInterest(
              account,
              accountTransactions,
              calculationDate
            );

      const liveTotalDue =
        isFinalSettled
          ? 0
          : principalOutstanding +
            calculatedInterest;

      const totalPaid =
        principalRepaid +
        interestReceived +
        finalSettlementReceived;

      const statusLabel =
        isFinalSettled
          ? "Final Settled"
          : (
              principalRepaid > 0 ||
              interestReceived > 0
                ? "Partially Paid"
                : "Pending"
            );

      return {
        ...account,
        principal,
        principalRepaid,
        interestReceived,
        finalSettlementReceived,
        totalPaid,
        principalOutstanding,
        calculatedInterest,
        liveTotalDue,
        isFinalSettled,
        statusLabel,
        transactions:
          accountTransactions
      };
    });
  }

  function renderTempleAccounts(rows) {
    const body =
      el("villageTempleTableBody");

    if (!body) return;

    if (!rows.length) {
      body.innerHTML = `
        <tr>
          <td
            colspan="12"
            class="village-admin-empty-cell"
          >
            No Temple Fund accounts yet.
          </td>
        </tr>
      `;

      return;
    }

    body.innerHTML =
      rows
        .map((row, index) => `
          <tr>
            <td>${index + 1}</td>

            <td class="village-temple-person">
              <span class="village-temple-person-name">
                ${escapeVillageHtml(
                  row.person_name || "-"
                )}
              </span>
              ${
                row.relation_details
                  ? `<span class="village-temple-person-relation">${escapeVillageHtml(
                      row.relation_details
                    )}</span>`
                  : ""
              }
            </td>

            <td>
              ${escapeVillageHtml(
                row.residence || "-"
              )}
            </td>

            <td>
              ${
                row.taken_date
                  ? formatVillageDate(row.taken_date)
                  : '<span class="village-temple-date-pending">Date Pending</span>'
              }
            </td>

            <td class="village-temple-money">
              ${money.format(
                row.principal
              )}
            </td>

            <td>
              ${templeNumber(
                row.monthly_interest_rate
              ).toFixed(2)}%
            </td>

            <td class="village-temple-money village-temple-interest-live">
              ${
                row.isFinalSettled
                  ? "-"
                  : money.format(
                      row.calculatedInterest
                    )
              }
            </td>

            <td class="village-temple-money village-temple-positive">
              ${money.format(
                row.totalPaid
              )}
            </td>

            <td class="village-temple-money village-temple-positive">
              ${money.format(
                row.principalRepaid
              )}
            </td>

            <td class="village-temple-money village-temple-outstanding">
              ${money.format(
                row.liveTotalDue
              )}
            </td>

            <td>
              <span class="village-temple-status village-temple-status-${escapeVillageHtml(
                row.status || "active"
              )}">
                ${escapeVillageHtml(
                  row.statusLabel
                )}
              </span>
            </td>

            <td>
              <div class="village-temple-row-actions">
                ${!row.isFinalSettled && row.taken_date &&
                  (row.principalOutstanding > 0 || row.calculatedInterest > row.interestReceived) ? `<button type="button"
                  class="village-admin-small-button" data-temple-request="${escapeVillageHtml(row.id)}">Prepare payment request</button>` : ""}

                <button
                  type="button"
                  class="village-admin-small-button"
                  data-temple-edit="${escapeVillageHtml(
                    row.id
                  )}"
                >
                  Edit
                </button>

                <button
                  type="button"
                  class="village-admin-small-button"
                  data-temple-delete="${escapeVillageHtml(
                    row.id
                  )}"
                  title="Delete this Temple Fund account"
                >
                  Delete
                </button>

                <button
                  type="button"
                  class="village-admin-small-button"
                  data-temple-history="${escapeVillageHtml(
                    row.id
                  )}"
                  title="View payment history"
                >
                  History
                </button>
              </div>
            </td>
          </tr>
        `)
        .join("");
  }

  function updateTempleSummary(
    rows,
    transactions
  ) {
    const principalGiven =
      rows.reduce(
        (sum, row) =>
          sum + row.principal,
        0
      );

    const principalRepaid =
      rows.reduce(
        (sum, row) =>
          sum + row.principalRepaid,
        0
      );

    const interestReceived =
      rows.reduce(
        (sum, row) =>
          sum + row.interestReceived,
        0
      );

    const outstanding =
      rows.reduce(
        (sum, row) =>
          sum + row.liveTotalDue,
        0
      );

    const available =
      calculateTempleAvailableCash(
        transactions
      );

    setText(
      "villageTempleAvailable",
      money.format(available)
    );

    setText(
      "villageTemplePrincipalGiven",
      money.format(principalGiven)
    );

    setText(
      "villageTemplePrincipalRepaid",
      money.format(principalRepaid)
    );

    setText(
      "villageTempleInterestReceived",
      money.format(interestReceived)
    );

    setText(
      "villageTemplePrincipalOutstanding",
      money.format(outstanding)
    );

    setText(
      "villageTempleTablePrincipal",
      money.format(principalGiven)
    );

    setText(
      "villageTempleTableRepaid",
      money.format(principalRepaid)
    );

    setText(
      "villageTempleTableOutstanding",
      money.format(outstanding)
    );
  }

  async function loadTempleFund() {
    const client = getClient();
    const village =
      state.currentVillage;

    if (!client || !village?.id) {
      return;
    }

    state.templeReportVillage = null;
    window.SRMDCTempleReports?.refresh();
    setTempleStatus(
      "Loading Temple Fund..."
    );

    async function allRows(query) {
      const all=[];
      for(let offset=0;;offset+=500){
        const {data,error}=await query().order("id",{ascending:true}).range(offset,offset+499);
        if(error)return {error};
        all.push(...(data||[]));if(!data||data.length<500)return {data:all};
      }
    }
    const [
      accountsResult,
      transactionsResult
    ] =
      await Promise.all([
        allRows(()=>client
          .from("temple_fund_accounts")
          .select(
            "id,village_id,person_name,relation_details,residence,taken_date,principal_amount,monthly_interest_rate,status,interest_calculated_upto,settled_at,calculated_due_at_settlement,final_settlement_amount,settlement_notes,notes,created_at,updated_at"
          )
          .eq(
            "village_id",
            village.id
          )
          .order(
            "taken_date",
            { ascending: true }
          )
          .order(
            "created_at",
            { ascending: true }
          )),

        allRows(()=>client
          .from("temple_fund_transactions")
          .select(
            "id,village_id,account_id,transaction_date,transaction_type,amount,paid_to_or_from,payment_mode,reference_number,document_url,notes,created_at,updated_at"
          )
          .eq(
            "village_id",
            village.id
          )
          .order(
            "transaction_date",
            { ascending: true }
          )
          .order(
            "created_at",
            { ascending: true }
          ))
      ]);
    if(state.currentVillage?.id!==village.id)return;

    if (accountsResult.error) {
      console.error(
        "Temple Fund accounts load failed:",
        accountsResult.error
      );

      setTempleStatus(
        `Unable to load Temple Fund accounts: ${accountsResult.error.message}`,
        true
      );

      return;
    }

    if (transactionsResult.error) {
      console.error(
        "Temple Fund transactions load failed:",
        transactionsResult.error
      );

      setTempleStatus(
        `Unable to load Temple Fund transactions: ${transactionsResult.error.message}`,
        true
      );

      return;
    }

    const rows =
      buildTempleAccountRows(
        accountsResult.data || [],
        transactionsResult.data || []
      );

    state.templeAccounts =
      rows;

    state.templeTransactions =
      transactionsResult.data || [];
    state.templeReportVillage = village.id;
    window.SRMDCTempleReports?.refresh();

    renderTempleAccounts(rows);

    updateTempleSummary(
      rows,
      state.templeTransactions
    );

    setTempleStatus(
      rows.length
        ? `${rows.length} Temple Fund account(s) loaded.`
        : "No Temple Fund accounts yet."
    );
  }

  function templeCsvValue(value) {
    const text =
      String(
        value ?? ""
      );

    if (
      /[",\r\n]/.test(text)
    ) {
      return `"${text.replace(
        /"/g,
        '""'
      )}"`;
    }

    return text;
  }

  function exportTempleFundCsv() {
    const village =
      state.currentVillage;

    if (!village?.id) {
      alert(
        "Please select a village first."
      );

      return;
    }

    const rows =
      state.templeAccounts || [];

    const headers = [
      "person_name",
      "relation_details",
      "residence",
      "taken_date",
      "principal_amount",
      "monthly_interest_rate",
      "principal_repaid",
      "principal_outstanding",
      "interest_received",
      "status",
      "notes"
    ];

    const lines = [
      headers.join(",")
    ];

    rows.forEach((row) => {
      lines.push(
        [
          row.person_name || "",
          row.relation_details || "",
          row.residence || "",
          row.taken_date || "",
          row.principal.toFixed(2),
          templeNumber(
            row.monthly_interest_rate
          ).toFixed(4),
          row.principalRepaid.toFixed(2),
          row.principalOutstanding.toFixed(2),
          row.interestReceived.toFixed(2),
          row.status || "",
          row.notes || ""
        ]
          .map(templeCsvValue)
          .join(",")
      );
    });

    /*
     * UTF-8 BOM helps Microsoft Excel recognise
     * Telugu and other Unicode text correctly.
     */
    const csv =
      "\uFEFF" +
      lines.join("\r\n") +
      "\r\n";

    const blob =
      new Blob(
        [csv],
        {
          type:
            "text/csv;charset=utf-8"
        }
      );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    const safeSlug =
      String(
        village.slug ||
        village.name ||
        "village"
      )
        .toLowerCase()
        .replace(
          /[^a-z0-9_-]+/g,
          "_"
        );

    const today =
      new Date()
        .toISOString()
        .slice(0, 10);

    link.href = url;

    link.download =
      `${safeSlug}_temple_fund_${today}.csv`;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(
      () => {
        URL.revokeObjectURL(url);
      },
      1000
    );

    setTempleStatus(
      rows.length
        ? `Exported ${rows.length} Temple Fund account(s).`
        : "Temple Fund CSV exported with headers. No accounts exist yet."
    );
  }

  /* =========================================================
     PHASE 1E-2 TEMPLE ACCOUNT NEW EDIT IMPORT
     ========================================================= */

  function templeAccountModal() {
    return el("villageTempleAccountModal");
  }

  function closeTempleAccountForm() {
    const modal = templeAccountModal();

    if (modal) {
      modal.hidden = true;
    }

    const form = el("villageTempleAccountForm");

    if (form) {
      form.reset();
    }

    const idInput = el("villageTempleAccountId");

    if (idInput) {
      idInput.value = "";
    }

    const rate = el("villageTempleInterestRate");

    if (rate) {
      rate.value = "1.5";
    }

    setText(
      "villageTempleAccountFormStatus",
      ""
    );
  }

  function setTempleAccountFormStatus(
    message,
    isError = false
  ) {
    const node =
      el("villageTempleAccountFormStatus");

    if (!node) return;

    node.textContent = message || "";

    node.classList.toggle(
      "village-admin-status-error",
      Boolean(isError)
    );
  }

  function templeHistoryTypeLabel(type) {
    const labels = {
      principal_given: "Principal Given",
      principal_repayment: "Principal Repayment",
      interest_received: "Interest Received",
      final_settlement: "Final Settlement",
      opening_balance: "Opening Balance",
      deposit: "Deposit",
      expense: "Expense",
      adjustment: "Adjustment"
    };

    return labels[type] || type || "-";
  }

  function closeTemplePaymentHistory() {
    const modal =
      document.getElementById("villageTempleHistoryModal");

    if (modal) {
      modal.remove();
    }
  }

  function closeTempleHistoryEdit() {
    const modal =
      document.getElementById(
        "villageTempleHistoryEditModal"
      );

    if (modal) {
      modal.remove();
    }
  }

  function templeHistoryInputDate(value) {
    if (!value) return "";

    return String(value)
      .slice(0, 10);
  }

  function openTempleHistoryEdit(
    account,
    transaction
  ) {
    closeTempleHistoryEdit();

    const client = getClient();

    if (!account || !transaction) {
      return;
    }

    if (!client) {
      alert(
        "Database connection is not available. Refresh Admin."
      );
      return;
    }

    /*
     * Principal Given is generated from the account itself.
     * Correct it through the existing Account Edit form so
     * account principal and ledger principal stay together.
     */
    if (
      transaction.transaction_type ===
      "principal_given"
    ) {
      closeTemplePaymentHistory();
      openTempleAccountForm(account);
      return;
    }

    /*
     * Phase 1E-3C.2 intentionally supports Final Settlement.
     * Partial-payment pairs are handled in the next phase.
     */
    if (
      transaction.transaction_type !==
      "final_settlement"
    ) {
      alert(
        "Editing this payment type will be enabled in the next payment-history phase."
      );
      return;
    }

    const modal =
      document.createElement("div");

    modal.id =
      "villageTempleHistoryEditModal";

    modal.className =
      "village-temple-modal";

    const paymentDate =
      templeHistoryInputDate(
        transaction.transaction_date ||
          account.settled_at
      );

    const cutoffDate =
      templeHistoryInputDate(
        account.interest_calculated_upto
      );

    const calculatedDue =
      numberValue(
        account.calculated_due_at_settlement
      );

    const settlementAmount =
      numberValue(
        transaction.amount ??
          account.final_settlement_amount
      );

    modal.innerHTML = `
      <div
        class="village-temple-modal-backdrop"
        data-temple-history-edit-close
      ></div>

      <section
        class="village-temple-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="villageTempleHistoryEditTitle"
      >
        <div class="village-temple-modal-header">
          <div>
            <p class="village-admin-eyebrow">
              Temple Fund
            </p>

            <h3 id="villageTempleHistoryEditTitle">
              Edit Final Settlement
            </h3>

            <p class="village-admin-note">
              ${escapeVillageHtml(
                account.person_name || "-"
              )}
            </p>
          </div>

          <button
            type="button"
            class="village-admin-small-button"
            data-temple-history-edit-close
          >
            Close
          </button>
        </div>

        <p class="village-admin-note">
          This corrects the existing Final Settlement.
          It does not create another payment.
        </p>

        <form
          id="villageTempleHistoryEditForm"
          class="village-admin-form"
        >
          <div class="village-temple-form-grid">

            <label class="village-temple-field">
              <span>Payment Date *</span>

              <input
                id="villageTempleHistoryEditPaymentDate"
                type="date"
                value="${escapeVillageHtml(
                  paymentDate
                )}"
                required
              />
            </label>

            <label class="village-temple-field">
              <span>
                Interest Calculated Up To *
              </span>

              <input
                id="villageTempleHistoryEditCutoffDate"
                type="date"
                value="${escapeVillageHtml(
                  cutoffDate
                )}"
                required
              />
            </label>

            <label class="village-temple-field">
              <span>
                Calculated Due at Cutoff *
              </span>

              <input
                id="villageTempleHistoryEditCalculatedDue"
                type="number"
                min="0"
                step="0.01"
                value="${escapeVillageHtml(
                  calculatedDue
                )}"
                readonly
                aria-readonly="true"
              />
            </label>

            <label class="village-temple-field">
              <span>
                Final Settlement Amount *
              </span>

              <input
                id="villageTempleHistoryEditAmount"
                type="number"
                min="0.01"
                step="0.01"
                value="${escapeVillageHtml(
                  settlementAmount
                )}"
                required
              />
            </label>

            <label class="village-temple-field">
              <span>Payment Mode</span>

              <input
                id="villageTempleHistoryEditMode"
                type="text"
                value="${escapeVillageHtml(
                  transaction.payment_mode || ""
                )}"
              />
            </label>

            <label class="village-temple-field">
              <span>Reference</span>

              <input
                id="villageTempleHistoryEditReference"
                type="text"
                value="${escapeVillageHtml(
                  transaction.reference_number || ""
                )}"
              />
            </label>

            <label
              class="village-temple-field village-temple-field-wide"
            >
              <span>Settlement Notes</span>

              <textarea
                id="villageTempleHistoryEditNotes"
                rows="5"
              >${escapeVillageHtml(
                transaction.notes ||
                  account.settlement_notes ||
                  ""
              )}</textarea>
            </label>

          </div>

          <div class="village-admin-form-actions">
            <button
              type="button"
              class="village-admin-secondary-button"
              data-temple-history-edit-close
            >
              Cancel
            </button>

            <button
              id="villageTempleHistoryEditSave"
              type="submit"
              class="village-admin-primary-button"
            >
              Save Correction
            </button>
          </div>
        </form>
      </section>
    `;

    document.body.appendChild(modal);

    function recalculateTempleHistorySettlementDue() {
      const cutoffInput =
        modal.querySelector(
          "#villageTempleHistoryEditCutoffDate"
        );

      const dueInput =
        modal.querySelector(
          "#villageTempleHistoryEditCalculatedDue"
        );

      if (!cutoffInput || !dueInput) {
        return NaN;
      }

      const cutoff =
        String(cutoffInput.value || "").trim();

      if (!cutoff) {
        dueInput.value = "";
        return NaN;
      }

      /*
       * Exclude Final Settlement cash from the interest engine.
       * Principal repayments remain included so historical
       * interest uses the correct balance for each period.
       */
      const accountTransactions =
        (state.templeTransactions || []).filter(
          (tx) =>
            tx.account_id === account.id &&
            tx.transaction_type !==
              "final_settlement"
        );

      const principalRepaid =
        accountTransactions
          .filter(
            (tx) =>
              tx.transaction_type ===
              "principal_repayment"
          )
          .reduce(
            (sum, tx) =>
              sum + numberValue(tx.amount),
            0
          );

      const principalOutstanding =
        Math.max(
          numberValue(account.principal_amount) -
            principalRepaid,
          0
        );

      const calculatedInterest =
        calculateTempleAccountInterest(
          account,
          accountTransactions,
          cutoff
        );

      const calculatedDue =
        principalOutstanding +
        calculatedInterest;

      dueInput.value =
        calculatedDue.toFixed(2);

      return calculatedDue;
    }

    const historyCutoffInput =
      modal.querySelector(
        "#villageTempleHistoryEditCutoffDate"
      );

    if (historyCutoffInput) {
      historyCutoffInput.addEventListener(
        "change",
        recalculateTempleHistorySettlementDue
      );

      historyCutoffInput.addEventListener(
        "input",
        recalculateTempleHistorySettlementDue
      );
    }

    modal
      .querySelectorAll(
        "[data-temple-history-edit-close]"
      )
      .forEach((node) => {
        node.addEventListener(
          "click",
          closeTempleHistoryEdit
        );
      });

    const form =
      modal.querySelector(
        "#villageTempleHistoryEditForm"
      );

    form?.addEventListener(
      "submit",
      async (event) => {
        event.preventDefault();

        const paymentDateValue =
          modal.querySelector(
            "#villageTempleHistoryEditPaymentDate"
          )?.value || "";

        const cutoffDateValue =
          modal.querySelector(
            "#villageTempleHistoryEditCutoffDate"
          )?.value || "";

        const calculatedDueValue =
          recalculateTempleHistorySettlementDue();

        const settlementAmountValue =
          Number(
            modal.querySelector(
              "#villageTempleHistoryEditAmount"
            )?.value || 0
          );

        const paymentModeValue =
          (
            modal.querySelector(
              "#villageTempleHistoryEditMode"
            )?.value || ""
          ).trim();

        const referenceValue =
          (
            modal.querySelector(
              "#villageTempleHistoryEditReference"
            )?.value || ""
          ).trim();

        const notesValue =
          (
            modal.querySelector(
              "#villageTempleHistoryEditNotes"
            )?.value || ""
          ).trim();

        if (
          !paymentDateValue ||
          !cutoffDateValue
        ) {
          alert(
            "Payment Date and Interest Calculated Up To Date are required."
          );
          return;
        }

        if (
          calculatedDueValue < 0 ||
          !Number.isFinite(
            calculatedDueValue
          )
        ) {
          alert(
            "Calculated Due at Cutoff is invalid."
          );
          return;
        }

        if (
          settlementAmountValue <= 0 ||
          !Number.isFinite(
            settlementAmountValue
          )
        ) {
          alert(
            "Final Settlement Amount must be greater than zero."
          );
          return;
        }

        if (
          account.taken_date &&
          cutoffDateValue <
            account.taken_date
        ) {
          alert(
            "Interest Calculated Up To Date cannot be earlier than Taken Date."
          );
          return;
        }

        if (
          cutoffDateValue >
          paymentDateValue
        ) {
          alert(
            "Interest Calculated Up To Date cannot be later than Payment Date."
          );
          return;
        }

        const confirmed =
          window.confirm(
            `Correct this existing Final Settlement?

Person: ${account.person_name || "-"}
Payment Date: ${formatVillageDate(
              paymentDateValue
            )}
Interest Calculated Up To: ${formatVillageDate(
              cutoffDateValue
            )}
Calculated Due at Cutoff: ${money.format(
              calculatedDueValue
            )}
Final Settlement Amount: ${money.format(
              settlementAmountValue
            )}

This updates the existing transaction.
No new payment will be created.`
          );

        if (!confirmed) {
          return;
        }

        const saveButton =
          modal.querySelector(
            "#villageTempleHistoryEditSave"
          );

        if (saveButton) {
          saveButton.disabled = true;
          saveButton.textContent =
            "Saving...";
        }

        try {
          const { data, error } =
            await client.rpc(
              "update_temple_final_settlement",
              {
                p_village_id:
                  state.currentVillage.id,

                p_account_id:
                  account.id,

                p_transaction_id:
                  transaction.id,

                p_payment_date:
                  paymentDateValue,

                p_interest_calculated_upto:
                  cutoffDateValue,

                p_calculated_due_at_settlement:
                  calculatedDueValue,

                p_final_settlement_amount:
                  settlementAmountValue,

                p_payment_mode:
                  paymentModeValue || null,

                p_reference_number:
                  referenceValue || null,

                p_notes:
                  notesValue || null
              }
            );

          if (error) {
            throw error;
          }

          closeTempleHistoryEdit();
          closeTemplePaymentHistory();

          await loadTempleFund();

          setTempleStatus(
            `Final Settlement corrected successfully for ${
              account.person_name || "Temple Fund account"
            }.`
          );

          alert(
            `Final Settlement corrected successfully.

No new payment was created.

Final Settlement Amount: ${money.format(
              numberValue(
                data?.final_settlement_amount ??
                  settlementAmountValue
              )
            )}`
          );
        }
        catch (error) {
          console.error(
            "Temple Final Settlement correction failed:",
            error
          );

          alert(
            `Unable to save Final Settlement correction: ${
              error?.message || error
            }`
          );

          if (saveButton) {
            saveButton.disabled = false;
            saveButton.textContent =
              "Save Correction";
          }
        }
      }
    );
  }
  async function reverseTempleFinalSettlement(
    account,
    transaction
  ) {
    const client = getClient();
    const village = state.currentVillage;

    if (!client || !village || !account || !transaction) {
      alert(
        "Unable to identify the Temple Fund Final Settlement."
      );
      return;
    }

    if (
      transaction.transaction_type !==
      "final_settlement"
    ) {
      alert(
        "Only a Final Settlement can be reversed from Payment History."
      );
      return;
    }

    const personName =
      account.person_name || "Temple Fund account";

    const settlementDate =
      formatVillageDate(
        transaction.transaction_date
      );

    const settlementAmount =
      money.format(
        numberValue(transaction.amount)
      );

    const reason = window.prompt(
      `Reverse Final Settlement?

Person: ${personName}
Settlement Date: ${settlementDate}
Settlement Amount: ${settlementAmount}

This will remove only the Final Settlement transaction and reopen the account.

Original Principal Given and genuine earlier partial payments will remain unchanged.

Enter the reason for reversal:`
    );

    if (reason === null) {
      return;
    }

    const cleanReason =
      String(reason || "").trim();

    if (!cleanReason) {
      alert(
        "A reversal reason is required. Nothing was changed."
      );
      return;
    }

    const confirmed = window.confirm(
      `FINAL CHECK

Reverse the Final Settlement for:
${personName}

Amount: ${settlementAmount}
Date: ${settlementDate}

Reason:
${cleanReason}

After reversal, the account will reopen and interest will resume according to the genuine account history.

Continue?`
    );

    if (!confirmed) {
      return;
    }

    setTempleStatus(
      `Reversing Final Settlement for "${personName}"...`
    );

    try {
      const { data, error } =
        await client.rpc(
          "reverse_temple_final_settlement",
          {
            p_village_id: village.id,
            p_account_id: account.id,
            p_transaction_id: transaction.id,
            p_reason: cleanReason
          }
        );

      if (error) {
        throw error;
      }

      closeTemplePaymentHistory();

      setTempleStatus(
        `Final Settlement reversed for "${personName}". Reloading Temple Fund...`
      );

      await loadTempleFund();

      const reopenedStatus =
        data?.new_status === "part_paid"
          ? "Partially Paid"
          : "Pending";

      setTempleStatus(
        `Final Settlement reversed successfully for "${personName}". Account reopened as ${reopenedStatus}.`
      );

      alert(
        `Final Settlement reversed successfully.

Person: ${personName}
Reopened Status: ${reopenedStatus}

The original Principal Given and genuine earlier payment history were preserved.`
      );
    } catch (error) {
      console.error(
        "Unable to reverse Temple Fund Final Settlement:",
        error
      );

      setTempleStatus(
        error?.message ||
          "Unable to reverse Final Settlement.",
        true
      );

      alert(
        `Reverse failed.

${
          error?.message ||
          "Unable to reverse Final Settlement."
        }

No further action was taken.`
      );
    }
  }
  function openTemplePaymentHistory(accountId) {
    closeTemplePaymentHistory();

    const account =
      findTempleAccount(accountId);

    if (!account) {
      setTempleStatus(
        "Unable to identify the Temple Fund account.",
        true
      );
      return;
    }

    const transactions =
      (state.templeTransactions || [])
        .filter(
          (tx) =>
            tx.account_id === account.id
        )
        .sort((a, b) => {
          const dateCompare =
            String(b.transaction_date || "")
              .localeCompare(
                String(a.transaction_date || "")
              );

          if (dateCompare !== 0) {
            return dateCompare;
          }

          return String(b.created_at || "")
            .localeCompare(
              String(a.created_at || "")
            );
        });

    const modal =
      document.createElement("div");

    modal.id =
      "villageTempleHistoryModal";

    modal.className =
      "village-temple-modal";

    const rowsHtml =
      transactions.length
        ? transactions
            .map(
              (tx) => `
                <tr>
                  <td>
                    ${escapeVillageHtml(
                      formatVillageDate(
                        tx.transaction_date
                      )
                    )}
                  </td>

                  <td>
                    ${escapeVillageHtml(
                      templeHistoryTypeLabel(
                        tx.transaction_type
                      )
                    )}
                  </td>

                  <td class="amount-cell">
                    ${escapeVillageHtml(
                      money.format(
                        tx.amount
                      )
                    )}
                  </td>

                  <td>
                    ${escapeVillageHtml(
                      tx.payment_mode || "-"
                    )}
                  </td>

                  <td>
                    ${escapeVillageHtml(
                      tx.notes || "-"
                    )}
                  </td>

                  <td>
                    <button
                      type="button"
                      class="village-admin-small-button"
                      data-temple-history-view="${escapeVillageHtml(
                        tx.id
                      )}"
                    >
                      View Details
                    </button>

                    <button
                      type="button"
                      class="village-admin-small-button"
                      data-temple-history-edit="${escapeVillageHtml(
                        tx.id
                      )}"
                    >
                      Edit
                    </button>

                    ${
                      tx.transaction_type === "final_settlement"
                        ? `
                    <button
                      type="button"
                      class="village-admin-small-button"
                      data-temple-history-reverse="${escapeVillageHtml(
                        tx.id
                      )}"
                      title="Reverse this Final Settlement and reopen the account"
                    >
                      Reverse
                    </button>
                    `
                        : ""
                    }
                  </td>
                </tr>
              `
            )
            .join("")
        : `
            <tr>
              <td colspan="6" class="empty-state">
                No payment history found for this account.
              </td>
            </tr>
          `;

    modal.innerHTML = `
      <div
        class="village-temple-modal-backdrop"
        data-temple-history-close
      ></div>

      <section
        class="village-temple-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="villageTempleHistoryTitle"
      >
        <div class="village-temple-modal-header">
          <div>
            <p class="village-admin-eyebrow">
              Temple Fund
            </p>

            <h3 id="villageTempleHistoryTitle">
              Payment History
            </h3>

            <p class="village-admin-note">
              ${escapeVillageHtml(
                account.person_name || "Temple Fund Account"
              )}
            </p>
          </div>

          <button
            type="button"
            class="village-admin-small-button"
            data-temple-history-close
          >
            Close
          </button>
        </div>

        <div class="table-scroll">
          <table class="village-admin-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Mode</th>
                <th>Notes</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>

        <div
          id="villageTempleHistoryDetails"
          class="village-admin-note"
          hidden
        ></div>
      </section>
    `;

    document.body.appendChild(modal);

    modal
      .querySelectorAll(
        "[data-temple-history-close]"
      )
      .forEach((node) => {
        node.addEventListener(
          "click",
          closeTemplePaymentHistory
        );
      });

    modal.addEventListener(
      "click",
      async (event) => {
        const historyReverseButton =
          event.target.closest(
            "[data-temple-history-reverse]"
          );

        if (historyReverseButton) {
          const reverseTransaction =
            transactions.find(
              (tx) =>
                tx.id ===
                historyReverseButton.dataset.templeHistoryReverse
            );

          if (!reverseTransaction) {
            alert(
              "Unable to identify the Final Settlement transaction."
            );
            return;
          }

          if (
            reverseTransaction.transaction_type !==
            "final_settlement"
          ) {
            alert(
              "Only a Final Settlement can be reversed."
            );
            return;
          }

          await reverseTempleFinalSettlement(
            account,
            reverseTransaction
          );

          return;
        }
        const historyEditButton =
          event.target.closest(
            "[data-temple-history-edit]"
          );

        if (historyEditButton) {
          const editTransaction =
            transactions.find(
              (tx) =>
                tx.id ===
                historyEditButton.dataset.templeHistoryEdit
            );

          if (editTransaction) {
            openTempleHistoryEdit(
              account,
              editTransaction
            );
          }

          return;
        }

        const button =
          event.target.closest(
            "[data-temple-history-view]"
          );

        if (!button) {
          return;
        }

        const transaction =
          transactions.find(
            (tx) =>
              tx.id ===
              button.dataset.templeHistoryView
          );

        if (!transaction) {
          return;
        }

        const details =
          modal.querySelector(
            "#villageTempleHistoryDetails"
          );

        if (!details) {
          return;
        }

        const recorded =
          transaction.created_at
            ? new Date(
                transaction.created_at
              ).toLocaleString("en-IN")
            : "-";

        details.hidden = false;

        details.innerHTML = `
          <div class="village-admin-card">
            <strong>Transaction Details</strong>

            <p>
              <strong>Date:</strong>
              ${escapeVillageHtml(
                formatVillageDate(
                  transaction.transaction_date
                )
              )}
            </p>

            <p>
              <strong>Type:</strong>
              ${escapeVillageHtml(
                templeHistoryTypeLabel(
                  transaction.transaction_type
                )
              )}
            </p>

            <p>
              <strong>Amount:</strong>
              ${escapeVillageHtml(
                money.format(
                  transaction.amount
                )
              )}
            </p>

            <p>
              <strong>Payment Mode:</strong>
              ${escapeVillageHtml(
                transaction.payment_mode || "-"
              )}
            </p>

            <p>
              <strong>Reference:</strong>
              ${escapeVillageHtml(
                transaction.reference_number || "-"
              )}
            </p>

            <p>
              <strong>Notes:</strong>
              ${escapeVillageHtml(
                transaction.notes || "-"
              )}
            </p>

            <p>
              <strong>Recorded:</strong>
              ${escapeVillageHtml(recorded)}
            </p>
          </div>
        `;
      }
    );
  }
  async function deleteTempleAccount(accountId) {
    const client = getClient();
    const village = state.currentVillage;
    const account = findTempleAccount(accountId);

    if (!client || !village || !account) {
      setTempleStatus(
        "Unable to identify the Temple Fund account.",
        true
      );
      return;
    }

    const personName =
      account.person_name ||
      "this Temple Fund account";

    const confirmed = window.confirm(
      `Delete Temple Fund account "${personName}"?

This action is intended only for an incorrect/test account.

The server will refuse deletion when protected financial history exists.`
    );

    if (!confirmed) {
      return;
    }

    setTempleStatus(
      `Deleting Temple Fund account "${personName}"...`
    );

    const { error } = await client.rpc(
      "delete_temple_fund_account",
      {
        p_account_id: account.id
      }
    );

    if (error) {
      console.error(
        "Unable to delete Temple Fund account:",
        error
      );

      setTempleStatus(
        error.message ||
          "Unable to delete Temple Fund account.",
        true
      );

      return;
    }

    setTempleStatus(
      `Temple Fund account "${personName}" deleted successfully.`
    );

    await loadTempleFund();
  }
  function numberValue(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  /*
   * PHASE 1E-3B.4 TEMPLE FUND INTEREST ENGINE
   *
   * Simple interest only.
   * Monthly rate is applied over:
   *   completed months
   *   + proportional remaining days in the current monthly period.
   *
   * Final Settled accounts use the saved cutoff date.
   * Active accounts use today.
   */
  function templeDateOnly(value) {
    if (!value) return null;

    const parts =
      String(value)
        .slice(0, 10)
        .split("-")
        .map(Number);

    if (
      parts.length !== 3 ||
      !parts[0] ||
      !parts[1] ||
      !parts[2]
    ) {
      return null;
    }

    return new Date(
      parts[0],
      parts[1] - 1,
      parts[2],
      12,
      0,
      0,
      0
    );
  }

  function templeTodayDate() {
    const now = new Date();

    return new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      12,
      0,
      0,
      0
    );
  }

  function templeAddMonthsClamped(date, months) {
    const sourceDay = date.getDate();

    const target =
      new Date(
        date.getFullYear(),
        date.getMonth() + months,
        1,
        12,
        0,
        0,
        0
      );

    const lastDay =
      new Date(
        target.getFullYear(),
        target.getMonth() + 1,
        0,
        12,
        0,
        0,
        0
      ).getDate();

    target.setDate(
      Math.min(sourceDay, lastDay)
    );

    return target;
  }

  function templeDaysBetween(start, end) {
    const msPerDay =
      24 * 60 * 60 * 1000;

    const startUtc =
      Date.UTC(
        start.getFullYear(),
        start.getMonth(),
        start.getDate()
      );

    const endUtc =
      Date.UTC(
        end.getFullYear(),
        end.getMonth(),
        end.getDate()
      );

    return Math.max(
      0,
      (endUtc - startUtc) / msPerDay
    );
  }

  function templeElapsedMonths(startValue, endValue) {
    const start =
      templeDateOnly(startValue);

    const end =
      endValue instanceof Date
        ? endValue
        : templeDateOnly(endValue);

    if (
      !start ||
      !end ||
      end <= start
    ) {
      return 0;
    }

    let fullMonths =
      (end.getFullYear() - start.getFullYear()) * 12 +
      (end.getMonth() - start.getMonth());

    let anchor =
      templeAddMonthsClamped(
        start,
        fullMonths
      );

    if (anchor > end) {
      fullMonths -= 1;

      anchor =
        templeAddMonthsClamped(
          start,
          fullMonths
        );
    }

    fullMonths =
      Math.max(fullMonths, 0);

    const nextAnchor =
      templeAddMonthsClamped(
        start,
        fullMonths + 1
      );

    const periodDays =
      templeDaysBetween(
        anchor,
        nextAnchor
      );

    const remainingDays =
      templeDaysBetween(
        anchor,
        end
      );

    const fraction =
      periodDays > 0
        ? Math.min(
            remainingDays / periodDays,
            1
          )
        : 0;

    return fullMonths + fraction;
  }

  function calculateTempleInterest(
    principal,
    monthlyRate,
    takenDate,
    calculationDate
  ) {
    const amount =
      numberValue(principal);

    const rate =
      numberValue(monthlyRate);

    if (
      amount <= 0 ||
      rate < 0 ||
      !takenDate ||
      !calculationDate
    ) {
      return 0;
    }

    const months =
      templeElapsedMonths(
        takenDate,
        calculationDate
      );

    return Math.max(
      0,
      amount *
        (rate / 100) *
        months
    );
  }

  function templeAccountStatusLabel(account) {
    if (
      account?.settled_at ||
      account?.status === "closed"
    ) {
      return "Final Settled";
    }

    const hasPayments =
      (account?.principalRepaid || 0) > 0 ||
      (account?.interestReceived || 0) > 0;

    return hasPayments
      ? "Partially Paid"
      : "Pending";
  }
  function getTemplePrincipalRepaid(accountId) {
    return state.templeTransactions
      .filter(
        (transaction) =>
          transaction.account_id === accountId &&
          transaction.transaction_type ===
            "principal_repayment"
      )
      .reduce(
        (sum, transaction) =>
          sum + numberValue(transaction.amount),
        0
      );
  }


  /*
   * Calculates interest in principal segments.
   *
   * Rule:
   * - simple interest only
   * - no compounding
   * - before a principal repayment, interest uses the old balance
   * - from the repayment date onward, interest uses the reduced balance
   * - interest_received does not reduce principal
   */
  function calculateTempleAccountInterest(
    account,
    transactions,
    calculationDate
  ) {
    if (
      !account ||
      !account.taken_date ||
      !calculationDate
    ) {
      return 0;
    }

    const rate =
      numberValue(
        account.monthly_interest_rate
      );

    if (rate < 0) {
      return 0;
    }

    let principal =
      Math.max(
        numberValue(
          account.principal_amount
        ),
        0
      );

    if (principal <= 0) {
      return 0;
    }

    const endDate =
      calculationDate instanceof Date
        ? [
            calculationDate.getFullYear(),
            String(
              calculationDate.getMonth() + 1
            ).padStart(2, "0"),
            String(
              calculationDate.getDate()
            ).padStart(2, "0")
          ].join("-")
        : String(calculationDate)
            .slice(0, 10);

    if (endDate < account.taken_date) {
      return 0;
    }

    const repayments =
      (transactions || [])
        .filter(
          (tx) =>
            tx.transaction_type ===
              "principal_repayment" &&
            tx.transaction_date &&
            tx.transaction_date >=
              account.taken_date &&
            tx.transaction_date <=
              endDate
        )
        .slice()
        .sort(
          (a, b) =>
            String(
              a.transaction_date
            ).localeCompare(
              String(
                b.transaction_date
              )
            )
        );

    let segmentStart =
      account.taken_date;

    let totalInterest = 0;

    repayments.forEach((tx) => {
      const repaymentDate =
        String(tx.transaction_date);

      if (
        principal > 0 &&
        repaymentDate > segmentStart
      ) {
        totalInterest +=
          calculateTempleInterest(
            principal,
            rate,
            segmentStart,
            repaymentDate
          );
      }

      principal =
        Math.max(
          principal -
            numberValue(tx.amount),
          0
        );

      segmentStart =
        repaymentDate;
    });

    if (
      principal > 0 &&
      endDate > segmentStart
    ) {
      totalInterest +=
        calculateTempleInterest(
          principal,
          rate,
          segmentStart,
          endDate
        );
    }

    return Math.max(
      totalInterest,
      0
    );
  }
  function refreshTemplePaymentSummary() {
    const paymentType =
      el("villageTemplePaymentType")?.value ||
      "partial";

    const isFinal =
      paymentType === "final";

    const cutoffField =
      el("villageTempleInterestCalculatedUptoField");

    const cutoffInput =
      el("villageTempleInterestCalculatedUpto");

    const partialFields =
      document.querySelectorAll(
        "[data-temple-partial-field]"
      );

    const finalFields =
      document.querySelectorAll(
        "[data-temple-final-field]"
      );

    partialFields.forEach((node) => {
      node.hidden = isFinal;
    });

    finalFields.forEach((node) => {
      node.hidden = !isFinal;
    });

    if (cutoffField) {
      cutoffField.hidden = !isFinal;
    }

    if (cutoffInput) {
      cutoffInput.required = isFinal;

      if (!isFinal) {
        cutoffInput.value = "";
      }
    }

    const accountId =
      el("villageTemplePaymentAccount")?.value || "";

    const account =
      findTempleAccount(accountId);

    const originalPrincipal =
      account
        ? numberValue(account.principal_amount)
        : 0;

    const alreadyRepaid =
      account
        ? getTemplePrincipalRepaid(account.id)
        : 0;

    const outstanding =
      Math.max(
        originalPrincipal - alreadyRepaid,
        0
      );

    if (el("villageTemplePaymentOriginalPrincipal")) {
      el("villageTemplePaymentOriginalPrincipal").value =
        money.format(originalPrincipal);
    }

    if (el("villageTemplePaymentAlreadyRepaid")) {
      el("villageTemplePaymentAlreadyRepaid").value =
        money.format(alreadyRepaid);
    }

    if (el("villageTemplePaymentOutstanding")) {
      el("villageTemplePaymentOutstanding").value =
        money.format(outstanding);
    }

    if (isFinal) {
      const cutoff =
        cutoffInput?.value || "";

      const interest =
        cutoff && account
          ? calculateTempleAccountInterest(
              account,
              state.templeTransactions.filter(
                (tx) =>
                  tx.account_id === account.id
              ),
              cutoff
            )
          : 0;

      const calculatedDue =
        outstanding + interest;

      if (el("villageTempleCalculatedInterest")) {
        el("villageTempleCalculatedInterest").value =
          money.format(interest);
      }

      if (el("villageTempleCalculatedDue")) {
        el("villageTempleCalculatedDue").value =
          money.format(calculatedDue);
      }

      const settlementAmount =
        numberValue(
          el("villageTempleFinalSettlementAmount")
            ?.value
        );

      if (el("villageTemplePaymentTotal")) {
        el("villageTemplePaymentTotal").value =
          money.format(settlementAmount);
      }

      const warning =
        el("villageTemplePaymentWarning");

      if (warning) {
        warning.hidden = false;
        warning.textContent =
          "Calculated Due is preserved as the historical cutoff snapshot. Final Settlement Amount is the genuine cash actually received. No waiver or adjustment transaction will be created.";
      }

      return;
    }

    const principalPaid =
      numberValue(
        el("villageTemplePrincipalPaid")?.value
      );

    const interestPaid =
      numberValue(
        el("villageTempleInterestPaid")?.value
      );

    if (el("villageTemplePaymentTotal")) {
      el("villageTemplePaymentTotal").value =
        money.format(
          principalPaid + interestPaid
        );
    }

    const warning =
      el("villageTemplePaymentWarning");

    if (warning) {
      warning.hidden = true;
      warning.textContent = "";
    }
  }
  function templePaymentModal() {
    return el("villageTemplePaymentModal");
  }
  function openTemplePaymentForm() {
    const modal =
      templePaymentModal();

    const form =
      el("villageTemplePaymentForm");

    if (!modal || !form) return;

    const accountSelect =
      el("villageTemplePaymentAccount");

    if (accountSelect) {
      const options =
        [...state.templeAccounts]
          .filter(
            (account) =>
              !account.isFinalSettled
          )
          .sort((a, b) =>
            String(a.person_name || "")
              .localeCompare(
                String(b.person_name || "")
              )
          )
          .map((account) => {
            const principal =
              numberValue(
                account.principal_amount
              );

            const repaid =
              getTemplePrincipalRepaid(
                account.id
              );

            const outstanding =
              Math.max(
                principal - repaid,
                0
              );

            return `
              <option
                value="${escapeVillageHtml(account.id)}"
              >
                ${escapeVillageHtml(
                  account.person_name || "Unnamed"
                )} - ${escapeVillageHtml(
                  money.format(outstanding)
                )} outstanding
              </option>
            `;
          })
          .join("");

      accountSelect.innerHTML =
        `<option value="">Select account</option>${options}`;
    }

    form.reset();

    if (el("villageTemplePrincipalPaid")) {
      el("villageTemplePrincipalPaid").value =
        "0";
    }

    if (el("villageTempleInterestPaid")) {
      el("villageTempleInterestPaid").value =
        "0";
    }

    if (el("villageTemplePaymentType")) {
      el("villageTemplePaymentType").value =
        "partial";
    }

    if (el("villageTemplePaymentWarning")) {
      el("villageTemplePaymentWarning").hidden =
        true;
    }

    refreshTemplePaymentSummary();

    form.hidden = false;
    modal.hidden = false;
  }

  function closeTemplePaymentForm() {
    const modal =
      templePaymentModal();

    const form =
      el("villageTemplePaymentForm");

    if (modal) {
      modal.hidden = true;
    }

    if (form) {
      form.reset();
      form.hidden = false;
      form.style.removeProperty("display");
    }

    const preview =
      el("villageTemplePaymentPreview");

    if (preview) {
      preview.hidden = true;
      preview.style.display = "none";
    }

    templePaymentPreviewConfirmed = false;

    const warning =
      el("villageTemplePaymentWarning");

    if (warning) {
      warning.hidden = true;
      warning.textContent = "";
    }
  }

  let templePaymentPreviewConfirmed = false;

  function hideTemplePaymentPreview() {
    const preview =
      el("villageTemplePaymentPreview");

    const form =
      el("villageTemplePaymentForm");

    if (preview) {
      preview.hidden = true;
      preview.style.display = "none";
    }

    if (form) {
      form.hidden = false;
      form.style.removeProperty("display");
    }

    templePaymentPreviewConfirmed = false;
  }

  function templePreviewRow(label, value, strong = false) {
    return `
      <div class="temple-payment-review-row">
        <span class="temple-payment-review-label">
          ${escapeVillageHtml(label)}
        </span>
        <strong class="${
          strong
            ? "temple-payment-review-value temple-payment-review-value-strong"
            : "temple-payment-review-value"
        }">
          ${escapeVillageHtml(value)}
        </strong>
      </div>
    `;
  }

  function showTemplePaymentPreview(details) {
    const preview =
      el("villageTemplePaymentPreview");

    const body =
      el("villageTemplePaymentPreviewBody");

    const title =
      el("villageTemplePaymentPreviewTitle");

    const confirmButton =
      el("villageTemplePaymentPreviewConfirm");

    const form =
      el("villageTemplePaymentForm");

    if (
      !preview ||
      !body ||
      !title ||
      !confirmButton ||
      !form
    ) {
      alert(
        "Payment preview is not available. Nothing was recorded."
      );
      return false;
    }

    if (form.contains(preview)) {
      form.insertAdjacentElement(
        "afterend",
        preview
      );
    }

    const rows = [];

    rows.push(
      templePreviewRow(
        "Person",
        details.person || "-"
      )
    );

    rows.push(
      templePreviewRow(
        "Payment Type",
        details.isFinal
          ? "Final Settlement"
          : "Partial Payment"
      )
    );

    rows.push(
      templePreviewRow(
        "Payment Date",
        formatVillageDate(details.paymentDate)
      )
    );

    if (details.isFinal) {
      rows.push(
        templePreviewRow(
          "Interest Calculated Up To",
          formatVillageDate(
            details.interestCalculatedUpto
          )
        )
      );

      rows.push(
        templePreviewRow(
          "Original Principal",
          money.format(details.originalPrincipal)
        )
      );

      rows.push(
        templePreviewRow(
          "Calculated Due at Cutoff",
          money.format(
            details.calculatedDueAtSettlement
          ),
          true
        )
      );

      rows.push(
        templePreviewRow(
          "Final Settlement Amount Received",
          money.format(
            details.finalSettlementAmount
          ),
          true
        )
      );

      const difference =
        details.calculatedDueAtSettlement -
        details.finalSettlementAmount;

      rows.push(
        templePreviewRow(
          "Difference - Informational Only",
          money.format(difference)
        )
      );

      rows.push(
        templePreviewRow(
          "Resulting Status",
          "Final Settled"
        )
      );

      rows.push(
        templePreviewRow(
          "Resulting Outstanding",
          money.format(0),
          true
        )
      );
    }
    else {
      rows.push(
        templePreviewRow(
          "Principal Paid",
          money.format(details.principalPaid)
        )
      );

      rows.push(
        templePreviewRow(
          "Interest Paid",
          money.format(details.interestPaid)
        )
      );

      rows.push(
        templePreviewRow(
          "Total Cash Received",
          money.format(details.totalReceived),
          true
        )
      );

      rows.push(
        templePreviewRow(
          "Resulting Status",
          "Partially Paid"
        )
      );
    }

    rows.push(
      templePreviewRow(
        "Payment Mode",
        details.paymentMode || "-"
      )
    );

    rows.push(
      templePreviewRow(
        "Reference",
        details.reference || "-"
      )
    );

    rows.push(
      templePreviewRow(
        details.isFinal
          ? "Settlement Notes"
          : "Notes",
        details.notes || "-"
      )
    );

    body.innerHTML = rows.join("");

    title.textContent =
      details.isFinal
        ? "Temple Fund Final Settlement - Final Review"
        : "Temple Fund Payment - Final Review";

    confirmButton.textContent =
      details.isFinal
        ? "Confirm & Record Final Settlement"
        : "Confirm & Record Payment";

    form.hidden = true;
    form.style.display = "none";

    preview.hidden = false;
    preview.removeAttribute("hidden");
    preview.style.display = "block";
    preview.classList.add(
      "temple-payment-review"
    );

    return true;
  }
  async function saveTemplePayment(event) {
    event.preventDefault();

    const client = getClient();
    const village = state.currentVillage;

    if (!client || !village) {
      setTempleStatus(
        "Temple Fund is not ready.",
        true
      );
      return;
    }

    const accountId =
      el("villageTemplePaymentAccount")
        ?.value || "";

    const account =
      findTempleAccount(accountId);

    if (!account) {
      alert("Select a Temple Fund account.");
      return;
    }

    if (account.isFinalSettled) {
      alert(
        "This Temple Fund account is already Final Settled."
      );
      return;
    }

    const paymentDate =
      el("villageTemplePaymentDate")
        ?.value || "";

    if (!paymentDate) {
      alert("Payment Date is required.");
      return;
    }

    if (
      account.taken_date &&
      paymentDate < account.taken_date
    ) {
      alert(
        "Payment Date cannot be earlier than Taken Date."
      );
      return;
    }

    const paymentType =
      el("villageTemplePaymentType")
        ?.value || "partial";

    const isFinal =
      paymentType === "final";

    const alreadyRepaid =
      getTemplePrincipalRepaid(
        account.id
      );

    const outstanding =
      Math.max(
        numberValue(
          account.principal_amount
        ) - alreadyRepaid,
        0
      );

    let principalPaid = 0;
    let interestPaid = 0;

    let interestCalculatedUpto = null;
    let calculatedDueAtSettlement = null;
    let finalSettlementAmount = null;

    if (!isFinal) {
      principalPaid =
        numberValue(
          el("villageTemplePrincipalPaid")
            ?.value
        );

      interestPaid =
        numberValue(
          el("villageTempleInterestPaid")
            ?.value
        );

      if (
        principalPaid < 0 ||
        interestPaid < 0
      ) {
        alert(
          "Principal Paid and Interest Paid cannot be negative."
        );
        return;
      }

      if (
        principalPaid <= 0 &&
        interestPaid <= 0
      ) {
        alert(
          "Enter Principal Paid, Interest Paid, or both."
        );
        return;
      }

      if (
        principalPaid >
        outstanding + 0.005
      ) {
        alert(
          `Principal Paid cannot exceed Principal Outstanding (${money.format(outstanding)}).`
        );
        return;
      }
    } else {
      interestCalculatedUpto =
        el("villageTempleInterestCalculatedUpto")
          ?.value || "";

      if (!interestCalculatedUpto) {
        alert(
          "Interest Calculated Up To Date is required for Final Settlement."
        );
        return;
      }

      if (
        account.taken_date &&
        interestCalculatedUpto <
          account.taken_date
      ) {
        alert(
          "Interest Calculated Up To Date cannot be earlier than Taken Date."
        );
        return;
      }

      if (
        interestCalculatedUpto >
        paymentDate
      ) {
        alert(
          "Interest Calculated Up To Date cannot be later than Payment Date."
        );
        return;
      }

      const calculatedInterest =
        calculateTempleAccountInterest(
          account,
          state.templeTransactions.filter(
            (tx) =>
              tx.account_id === account.id
          ),
          interestCalculatedUpto
        );

      calculatedDueAtSettlement =
        outstanding +
        calculatedInterest;

      finalSettlementAmount =
        numberValue(
          el("villageTempleFinalSettlementAmount")
            ?.value
        );

      if (finalSettlementAmount <= 0) {
        alert(
          "Final Settlement Amount must be greater than zero."
        );
        return;
      }
    }

    const totalReceived =
      isFinal
        ? finalSettlementAmount
        : principalPaid + interestPaid;

    const confirmation =
      isFinal
        ? `Record FINAL Temple Fund settlement?

Person: ${account.person_name || "-"}
Payment Date: ${formatVillageDate(paymentDate)}
Interest Calculated Up To: ${formatVillageDate(interestCalculatedUpto)}
Principal Outstanding: ${money.format(outstanding)}
Calculated Interest: ${money.format(calculatedDueAtSettlement - outstanding)}
Calculated Due at Cutoff: ${money.format(calculatedDueAtSettlement)}
Final Settlement Amount Received: ${money.format(finalSettlementAmount)}

The account will become Final Settled.
No waiver or adjustment transaction will be created.
The original principal will not be changed.`
        : `Record Temple Fund partial payment?

Person: ${account.person_name || "-"}
Payment Date: ${formatVillageDate(paymentDate)}
Principal Paid: ${money.format(principalPaid)}
Interest Paid: ${money.format(interestPaid)}
Total Cash Received: ${money.format(totalReceived)}

The original principal will not be changed.`;

    if (!templePaymentPreviewConfirmed) {
      const previewShown =
        showTemplePaymentPreview({
          person:
            account.person_name || "-",
          isFinal,
          paymentDate,
          originalPrincipal:
            numberValue(
              account.principal_amount
            ),
          principalPaid,
          interestPaid,
          totalReceived,
          interestCalculatedUpto,
          calculatedDueAtSettlement,
          finalSettlementAmount,
          paymentMode:
            el("villageTemplePaymentMode")
              ?.value || null,
          reference:
            el("villageTemplePaymentReference")
              ?.value.trim() || null,
          notes:
            el("villageTemplePaymentNotes")
              ?.value.trim() || null
        });

      if (!previewShown) {
        return;
      }

      return;
    }

    templePaymentPreviewConfirmed = false;

    const saveButton =
      el("villageTemplePaymentSave");

    if (saveButton) {
      saveButton.disabled = true;
      saveButton.textContent =
        "Saving...";
    }

    setTempleStatus(
      `Recording ${
        isFinal
          ? "final settlement"
          : "payment"
      } for ${
        account.person_name ||
        "Temple Fund account"
      }...`
    );

    const notes =
      el("villageTemplePaymentNotes")
        ?.value.trim() || null;

    const { data, error } =
      await client.rpc(
        "record_temple_fund_payment",
        {
          p_village_id:
            village.id,

          p_account_id:
            account.id,

          p_payment_date:
            paymentDate,

          p_principal_paid:
            isFinal
              ? 0
              : principalPaid,

          p_interest_paid:
            isFinal
              ? 0
              : interestPaid,

          p_payment_type:
            paymentType,

          p_interest_calculated_upto:
            isFinal
              ? interestCalculatedUpto
              : null,

          p_calculated_due_at_settlement:
            isFinal
              ? calculatedDueAtSettlement
              : null,

          p_final_settlement_amount:
            isFinal
              ? finalSettlementAmount
              : null,

          p_payment_mode:
            el("villageTemplePaymentMode")
              ?.value || null,

          p_reference_number:
            el("villageTemplePaymentReference")
              ?.value.trim() || null,

          p_notes:
            notes
        }
      );

    if (saveButton) {
      saveButton.disabled = false;
      saveButton.textContent =
        "Save Payment";
    }

    if (error) {
      console.error(
        "Unable to record Temple Fund payment:",
        error
      );

      setTempleStatus(
        error.message ||
          "Unable to record Temple Fund payment.",
        true
      );

      return;
    }

    closeTemplePaymentForm();

    await loadTempleFund();

    setTempleStatus(
      `${
        isFinal
          ? "Final settlement"
          : "Payment"
      } recorded successfully. Total cash received: ${money.format(
        numberValue(
          data?.total_received ??
            totalReceived
        )
      )}.`
    );
  }
  function openTempleAccountForm(account = null) {
    const modal = templeAccountModal();

    if (!modal) return;

    const form = el("villageTempleAccountForm");

    if (form) {
      form.reset();
    }

    setText(
      "villageTempleAccountTitle",
      account
        ? "Edit Temple Fund Account"
        : "New Temple Fund Account"
    );

    const values = {
      villageTempleAccountId:
        account?.id || "",

      villageTemplePersonName:
        account?.person_name || "",

      villageTemplePrincipalAmount:
        account?.principal_amount ?? "",

      villageTempleTakenDate:
        account?.taken_date || "",

      villageTempleRelationDetails:
        account?.relation_details || "",

      villageTempleResidence:
        account?.residence || "",

      villageTempleInterestRate:
        account?.monthly_interest_rate ?? 1.5,

      villageTempleNotes:
        account?.notes || ""
    };

    Object.entries(values).forEach(
      ([id, value]) => {
        const node = el(id);

        if (node) {
          node.value = value;
        }
      }
    );

    setTempleAccountFormStatus("");

    modal.hidden = false;

    setTimeout(() => {
      el("villageTemplePersonName")?.focus();
    }, 0);
  }

  function findTempleAccount(accountId) {
    return (
      state.templeAccounts || []
    ).find(
      (row) => row.id === accountId
    ) || null;
  }

  async function saveTempleAccount() {
    const client = getClient();
    const village = state.currentVillage;

    if (!client || !village?.id) {
      setTempleAccountFormStatus(
        "Database connection or village is unavailable.",
        true
      );
      return;
    }

    const accountId =
      el("villageTempleAccountId")?.value?.trim() || "";

    const personName =
      el("villageTemplePersonName")?.value?.trim() || "";

    const principal =
      Number(
        el("villageTemplePrincipalAmount")?.value || 0
      );

    const takenDate =
      el("villageTempleTakenDate")?.value || null;

    const rateValue =
      el("villageTempleInterestRate")?.value;

    const rate =
      rateValue === "" ||
      rateValue === null ||
      rateValue === undefined
        ? 1.5
        : Number(rateValue);

    if (!personName) {
      setTempleAccountFormStatus(
        "Person Name is required.",
        true
      );
      return;
    }

    if (
      !Number.isFinite(principal) ||
      principal <= 0
    ) {
      setTempleAccountFormStatus(
        "Principal Amount must be greater than zero.",
        true
      );
      return;
    }

    if (
      !Number.isFinite(rate) ||
      rate < 0
    ) {
      setTempleAccountFormStatus(
        "Monthly Interest Rate is invalid.",
        true
      );
      return;
    }

    /*
     * Editing the original principal after repayments exist
     * requires financial reconciliation. Keep that protected.
     */
    if (accountId) {
      const existing =
        findTempleAccount(accountId);

      if (!existing) {
        setTempleAccountFormStatus(
          "Temple Fund account could not be found.",
          true
        );
        return;
      }

      if (
        existing.principalRepaid > 0 &&
        principal !== existing.principal
      ) {
        setTempleAccountFormStatus(
          "Principal cannot be changed after repayments exist. Use the financial settlement workflow instead.",
          true
        );
        return;
      }
    }

    const payload = {
      village_id: village.id,
      person_name: personName,
      relation_details:
        el("villageTempleRelationDetails")?.value?.trim() || null,
      residence:
        el("villageTempleResidence")?.value?.trim() || null,
      taken_date: takenDate,
      principal_amount: principal,
      monthly_interest_rate: rate,
      notes:
        el("villageTempleNotes")?.value?.trim() || null
    };

    setTempleAccountFormStatus(
      accountId
        ? "Updating account..."
        : "Saving account..."
    );

    let result;

    if (accountId) {
      result =
        await client
          .from("temple_fund_accounts")
          .update(payload)
          .eq("id", accountId)
          .eq("village_id", village.id)
          .select(
            "id,village_id,person_name,relation_details,residence,taken_date,principal_amount,monthly_interest_rate,status,interest_calculated_upto,settled_at,calculated_due_at_settlement,final_settlement_amount,settlement_notes,notes,created_at,updated_at"
          )
          .single();
    } else {
      result =
        await client.rpc(
          "create_temple_fund_account",
          {
            p_village_id: village.id,
            p_person_name: payload.person_name,
            p_principal_amount: payload.principal_amount,
            p_taken_date: payload.taken_date,
            p_relation_details: payload.relation_details,
            p_residence: payload.residence,
            p_monthly_interest_rate:
              payload.monthly_interest_rate,
            p_notes: payload.notes
          }
        );
    }

    if (result.error) {
      console.error(
        "Temple Fund account save failed:",
        result.error
      );

      setTempleAccountFormStatus(
        `Save failed: ${result.error.message}`,
        true
      );
      return;
    }

    /*
     * Phase 1E-2 intentionally does NOT create principal_given
     * transactions automatically.
     *
     * Reason:
     * Historical accounts may have no genuine taken_date.
     * We will reconcile account principal with ledger cash
     * movements in the next financial-entry phase without
     * inventing transaction dates.
     */

    closeTempleAccountForm();

    await loadTempleFund();

    setTempleStatus(
      accountId
        ? "Temple Fund account updated successfully."
        : (
            takenDate
              ? "Temple Fund account saved. Financial ledger entry will be reconciled in the Fund Entry phase."
              : "Temple Fund account saved with Date Pending."
          )
    );
  }

  function templeImportNormalizeHeader(value) {
    const header = String(value || "").trim();
    // Telugu templates include the existing import key in parentheses.
    return (header.match(/\(([a-z_]+)\)$/)?.[1] || header)
      .toLowerCase()
      .replace(/\s+/g, "_");
  }

  function templeImportParseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;

    const source =
      String(text || "")
        .replace(/^\uFEFF/, "");

    for (
      let index = 0;
      index < source.length;
      index += 1
    ) {
      const char = source[index];
      const next = source[index + 1];

      if (quoted) {
        if (
          char === '"' &&
          next === '"'
        ) {
          field += '"';
          index += 1;
          continue;
        }

        if (char === '"') {
          quoted = false;
          continue;
        }

        field += char;
        continue;
      }

      if (char === '"') {
        quoted = true;
        continue;
      }

      if (char === ",") {
        row.push(field);
        field = "";
        continue;
      }

      if (
        char === "\r" ||
        char === "\n"
      ) {
        if (
          char === "\r" &&
          next === "\n"
        ) {
          index += 1;
        }

        row.push(field);
        field = "";

        if (
          row.some(
            (value) =>
              String(value || "").trim() !== ""
          )
        ) {
          rows.push(row);
        }

        row = [];
        continue;
      }

      field += char;
    }

    row.push(field);

    if (
      row.some(
        (value) =>
          String(value || "").trim() !== ""
      )
    ) {
      rows.push(row);
    }

    return rows;
  }

  function templeImportParseDate(value) {
    const text =
      String(value || "").trim();

    if (!text) return null;

    if (
      /^\d{4}-\d{2}-\d{2}$/.test(text)
    ) {
      return text;
    }

    const match =
      text.match(
        /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/
      );

    if (!match) {
      return "__INVALID__";
    }

    const day =
      Number(match[1]);

    const month =
      Number(match[2]);

    const year =
      Number(match[3]);

    const date =
      new Date(
        Date.UTC(
          year,
          month - 1,
          day
        )
      );

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return "__INVALID__";
    }

    return [
      String(year).padStart(4, "0"),
      String(month).padStart(2, "0"),
      String(day).padStart(2, "0")
    ].join("-");
  }

  function templeImportParseAmount(value) {
    const cleaned =
      String(value ?? "")
        .replace(/[â‚¹,\s]/g, "")
        .trim();

    if (!cleaned) {
      return null;
    }

    const number =
      Number(cleaned);

    return Number.isFinite(number)
      ? number
      : null;
  }

  function templeImportDuplicateKey(
    name,
    principal,
    takenDate
  ) {
    return [
      String(name || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " "),
      Number(principal || 0).toFixed(2),
      takenDate || ""
    ].join("|");
  }

  async function importTempleFundCsv(file) {
    const client = getClient();
    const village = state.currentVillage;

    if (!client || !village?.id) {
      alert(
        "Database connection or village is unavailable."
      );
      return;
    }

    if (!file) return;

    if (
      !String(file.name || "")
        .toLowerCase()
        .endsWith(".csv")
    ) {
      alert("Please select a CSV file.");
      return;
    }

    let text;

    try {
      text = await file.text();
    } catch (error) {
      console.error(
        "Temple Fund CSV read failed:",
        error
      );

      alert(
        "Unable to read the selected CSV file."
      );
      return;
    }

    const csvRows =
      templeImportParseCsv(text);

    if (csvRows.length < 2) {
      alert(
        "CSV must contain a header row and at least one account."
      );
      return;
    }

    const headers =
      csvRows[0].map(
        templeImportNormalizeHeader
      );

    const required = [
      "person_name",
      "principal_amount"
    ];

    const missing =
      required.filter(
        (name) =>
          !headers.includes(name)
      );

    if (missing.length) {
      alert(
        `Missing required CSV columns: ${missing.join(", ")}`
      );
      return;
    }

    const column = (name) =>
      headers.indexOf(name);

    const allowedStatuses =
      new Set([
        "active",
        "part_paid",
        "closed",
        "transferred",
        "cancelled"
      ]);

    const rows = [];
    const errors = [];
    const seen = new Set();

    csvRows
      .slice(1)
      .forEach(
        (columns, offset) => {
          const rowNumber =
            offset + 2;

          const value = (name) => {
            const index = column(name);

            if (index < 0) return "";

            return String(
              columns[index] ?? ""
            ).trim();
          };

          const personName =
            value("person_name");

          const principal =
            templeImportParseAmount(
              value("principal_amount")
            );

          const takenDate =
            templeImportParseDate(
              value("taken_date")
            );

          const rateRaw =
            value("monthly_interest_rate");

          const rate =
            rateRaw
              ? templeImportParseAmount(rateRaw)
              : 1.5;

          const statusRaw =
            value("status")
              .toLowerCase();

          const status =
            statusRaw || "active";

          if (!personName) {
            errors.push(
              `Row ${rowNumber}: person_name is required.`
            );
            return;
          }

          if (
            principal === null ||
            principal <= 0
          ) {
            errors.push(
              `Row ${rowNumber}: principal_amount must be greater than zero.`
            );
            return;
          }

          if (
            takenDate === "__INVALID__"
          ) {
            errors.push(
              `Row ${rowNumber}: invalid taken_date. Use DD/MM/YYYY or YYYY-MM-DD, or leave it blank.`
            );
            return;
          }

          if (
            rate === null ||
            rate < 0
          ) {
            errors.push(
              `Row ${rowNumber}: invalid monthly_interest_rate.`
            );
            return;
          }

          if (
            !allowedStatuses.has(status)
          ) {
            errors.push(
              `Row ${rowNumber}: invalid status "${status}".`
            );
            return;
          }

          const key =
            templeImportDuplicateKey(
              personName,
              principal,
              takenDate
            );

          if (seen.has(key)) {
            errors.push(
              `Row ${rowNumber}: duplicate account inside CSV (${personName}).`
            );
            return;
          }

          seen.add(key);

          rows.push({
            village_id: village.id,
            person_name: personName,
            relation_details:
              value("relation_details") || null,
            residence:
              value("residence") || null,
            taken_date: takenDate,
            principal_amount: principal,
            monthly_interest_rate: rate,
            status,
            notes:
              value("notes") || null
          });
        }
      );

    if (errors.length) {
      alert(
        "Temple Fund CSV validation failed:\n\n" +
        errors.slice(0, 20).join("\n") +
        (
          errors.length > 20
            ? `\n\n...and ${errors.length - 20} more error(s).`
            : ""
        )
      );
      return;
    }

    if (!rows.length) {
      alert(
        "No valid Temple Fund accounts were found."
      );
      return;
    }

    const existingResult =
      await client
        .from("temple_fund_accounts")
        .select(
          "person_name,principal_amount,taken_date"
        )
        .eq(
          "village_id",
          village.id
        );

    if (existingResult.error) {
      alert(
        `Unable to check existing Temple Fund accounts: ${existingResult.error.message}`
      );
      return;
    }

    const existingKeys =
      new Set(
        (existingResult.data || [])
          .map(
            (row) =>
              templeImportDuplicateKey(
                row.person_name,
                row.principal_amount,
                row.taken_date
              )
          )
      );

    const duplicates =
      rows.filter(
        (row) =>
          existingKeys.has(
            templeImportDuplicateKey(
              row.person_name,
              row.principal_amount,
              row.taken_date
            )
          )
      );

    if (duplicates.length) {
      alert(
        "Import stopped because matching Temple Fund account(s) already exist:\n\n" +
        duplicates
          .slice(0, 15)
          .map(
            (row) =>
              `${row.person_name} - ${money.format(row.principal_amount)}`
          )
          .join("\n")
      );

      return;
    }

    const total =
      rows.reduce(
        (sum, row) =>
          sum +
          Number(row.principal_amount || 0),
        0
      );

    const missingDates =
      rows.filter(
        (row) => !row.taken_date
      ).length;

    const preview =
      [
        "TEMPLE FUND CSV PREVIEW",
        "",
        `Village: ${village.name_telugu || village.name || village.slug || ""}`,
        `Accounts: ${rows.length}`,
        `Principal total: ${money.format(total)}`,
        `Date Pending: ${missingDates}`,
        "",
        "IMPORTANT:",
        "Rows with a Taken Date create one principal-given ledger transaction.",
        "Rows with Date Pending create the account only; no fake transaction date is created.",
        "It does NOT create repayments.",
        "It does NOT create interest-received transactions.",
        "It does NOT calculate accrued interest.",
        "",
        "Continue with import?"
      ].join("\n");

    if (!window.confirm(preview)) {
      setTempleStatus(
        "Temple Fund import cancelled. No records were added."
      );
      return;
    }

    const importedAccountIds = [];

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];

      const rpcResult =
        await client.rpc(
          "create_temple_fund_account",
          {
            p_village_id: village.id,
            p_person_name: row.person_name,
            p_principal_amount:
              row.principal_amount,
            p_taken_date:
              row.taken_date || null,
            p_relation_details:
              row.relation_details || null,
            p_residence:
              row.residence || null,
            p_monthly_interest_rate:
              row.monthly_interest_rate,
            p_notes:
              row.notes || null
          }
        );

      if (rpcResult.error) {
        console.error(
          "Temple Fund CSV import failed:",
          rpcResult.error
        );

        alert(
          `Temple Fund import stopped at row ${index + 2}: ${rpcResult.error.message}

${importedAccountIds.length} account(s) were already imported before the error.

Do not run the CSV again without checking the Temple Fund register first.`
        );

        await loadTempleFund();
        return;
      }

      importedAccountIds.push(
        rpcResult.data
      );
    }

    const insertResult = {
      error: null,
      data: importedAccountIds
    };

    if (insertResult.error) {
      console.error(
        "Temple Fund CSV import failed:",
        insertResult.error
      );

      alert(
        `Temple Fund import failed: ${insertResult.error.message}`
      );
      return;
    }

    await loadTempleFund();

    setTempleStatus(
      `${rows.length} Temple Fund account(s) imported successfully. ${missingDates} account(s) have Date Pending.`
    );

    alert(
      `${rows.length} Temple Fund account(s) imported successfully.

Principal total: ${money.format(total)}
Date Pending: ${missingDates}
Principal-given transactions created: ${rows.length - missingDates}
Repayment transactions created: 0
Interest-received transactions created: 0`
    );
  }

  function openTempleFundCsvPicker() {
    const input =
      document.createElement("input");

    input.type = "file";
    input.accept = ".csv,text/csv";
    input.style.display = "none";

    input.addEventListener(
      "change",
      async () => {
        const file =
          input.files?.[0] || null;

        try {
          await importTempleFundCsv(file);
        } finally {
          input.remove();
        }
      },
      { once: true }
    );

    document.body.appendChild(input);
    input.click();
  }

  function initializeVillageAdmin() {
    const templeExportButton =
      el("villageTempleExportButton");

    if (templeExportButton) {
      templeExportButton.addEventListener(
        "click",
        () => {
          exportTempleFundCsv();
        }
      );
    }

    const templeNewAccountButton =
      el("villageTempleNewAccountButton");

    if (templeNewAccountButton) {
      templeNewAccountButton.addEventListener(
        "click",
        () => {
          openTempleAccountForm();
        }
      );
    }

    const templeImportButton =
      el("villageTempleImportButton");

    if (templeImportButton) {
      templeImportButton.addEventListener(
        "click",
        () => {
          openTempleFundCsvPicker();
        }
      );
    }

    const templeAccountForm =
      el("villageTempleAccountForm");

    if (templeAccountForm) {
      templeAccountForm.addEventListener(
        "submit",
        async (event) => {
          event.preventDefault();
          await saveTempleAccount();
        }
      );
    }

    document
      .querySelectorAll(
        "[data-temple-account-close]"
      )
      .forEach((button) => {
        button.addEventListener(
          "click",
          () => {
            closeTempleAccountForm();
          }
        );
      });

    const templeTableBody =
      el("villageTempleTableBody");

    if (templeTableBody) {
      templeTableBody.addEventListener(
        "click",
        async (event) => {
          const request = event.target.closest("[data-temple-request]");
          if (request) {
            preparePaymentRequest("temple", request.dataset.templeRequest);
            return;
          }
          const deleteButton =
            event.target.closest(
              "[data-temple-delete]"
            );

          if (deleteButton) {
            await deleteTempleAccount(
              deleteButton.dataset.templeDelete
            );
            return;
          }

          const historyButton =
            event.target.closest(
              "[data-temple-history]"
            );

          if (historyButton) {
            openTemplePaymentHistory(
              historyButton.dataset.templeHistory
            );
            return;
          }

          const editButton =
            event.target.closest(
              "[data-temple-edit]"
            );

          if (!editButton) return;

          const account =
            findTempleAccount(
              editButton.dataset.templeEdit
            );

          if (account) {
            openTempleAccountForm(account);
          }
        }
      );
    }
    const templePaymentButton =
      el("villageTempleRecordPaymentButton");

    if (templePaymentButton) {
      templePaymentButton.addEventListener(
        "click",
        () => {
          openTemplePaymentForm();
        }
      );
    }

    document
      .querySelectorAll("[data-temple-payment-close]")
      .forEach((node) => {
        node.addEventListener(
          "click",
          closeTemplePaymentForm
        );
      });
      const templeFinalSettlementAmountInput =
    el("villageTempleFinalSettlementAmount");

  if (templeFinalSettlementAmountInput) {
    templeFinalSettlementAmountInput.addEventListener(
      "input",
      refreshTemplePaymentSummary
    );

    templeFinalSettlementAmountInput.addEventListener(
      "change",
      refreshTemplePaymentSummary
    );
  }
el("villageTemplePaymentForm")?.addEventListener(
      "submit",
      saveTemplePayment
    );

    el("villageTemplePaymentPreviewEdit")?.addEventListener(
      "click",
      () => {
        hideTemplePaymentPreview();
        refreshTemplePaymentSummary();
      }
    );

    el("villageTemplePaymentPreviewConfirm")?.addEventListener(
      "click",
      () => {
        const form =
          el("villageTemplePaymentForm");

        if (!form) {
          return;
        }

        templePaymentPreviewConfirmed = true;

        if (typeof form.requestSubmit === "function") {
          form.requestSubmit();
        }
        else {
          form.dispatchEvent(
            new Event(
              "submit",
              {
                bubbles: true,
                cancelable: true
              }
            )
          );
        }
      }
    );

    el("villageTemplePaymentCancel")?.addEventListener(
      "click",
      () => {
        closeTemplePaymentForm();
      }
    );

    el("villageTemplePaymentAccount")?.addEventListener(
      "change",
      refreshTemplePaymentSummary
    );

    el("villageTemplePrincipalPaid")?.addEventListener(
      "input",
      refreshTemplePaymentSummary
    );

    el("villageTempleInterestPaid")?.addEventListener(
      "input",
      refreshTemplePaymentSummary
    );

    el("villageTemplePaymentType")?.addEventListener(
      "change",
      refreshTemplePaymentSummary
    );
    const templeFundEntryButton =
      el("villageTempleFundEntryButton");

    if (templeFundEntryButton) {
      templeFundEntryButton.addEventListener(
        "click",
        () => {
          setTempleStatus(
            "Fund Entry will be enabled after the Temple Fund account foundation is verified."
          );
        }
      );
    }
    bindVillageAdminEvents();

    const donorImportButton =
      el("villageDonorImportButton");

    if (donorImportButton) {
      donorImportButton.addEventListener(
        "click",
        () => {
          openVillageCommitmentCsvPicker();
        }
      );
    }

    const donationForm =
      el("villageDonationForm");

    if (donationForm) {
      donationForm.addEventListener(
        "submit",
        async (event) => {
          event.preventDefault();
          await saveDonationCommitment();
        }
      );
    }

    const paymentButton =
      el("villageRecordPaymentButton");

    if (paymentButton) {
      paymentButton.addEventListener(
        "click",
        () => {
          openPaymentForm();
        }
      );
    }

    const paymentForm =
      el("villagePaymentForm");

    if (paymentForm) {
      paymentForm.addEventListener(
        "submit",
        async (event) => {
          event.preventDefault();
          await saveVillagePayment();
        }
      );
    }

    const paymentCommitment =
      el("villagePaymentCommitment");

    if (paymentCommitment) {
      paymentCommitment.addEventListener(
        "change",
        () => {
          updatePaymentSummary();
        }
      );
    }

    [
      "villagePaymentFormClose",
      "villagePaymentCancelButton"
    ].forEach((id) => {
      const button = el(id);

      if (button) {
        button.addEventListener(
          "click",
          () => {
            closePaymentForm();
          }
        );
      }
    });
    const donorTableBody =
      el("villageDonorTableBody");

    if (donorTableBody) {
      donorTableBody.addEventListener(
        "click",
        async (event) => {
          const request = event.target.closest("[data-donor-request]");
          if (request) {
            preparePaymentRequest("donation", request.dataset.donorRequest);
            return;
          }
          const recycleButton = event.target.closest("[data-donor-recycle]");
          if (recycleButton) {
            await changeDonorRecycleStatus(recycleButton.dataset.donorRecycle, recycleButton);
            return;
          }
          const historyButton =
            event.target.closest(
              "[data-donor-history]"
            );

          if (historyButton) {
            await openDonorHistory(
              historyButton.dataset.donorHistory
            );
            return;
          }

          const editButton =
            event.target.closest(
              "[data-donor-edit]"
            );

          if (editButton) {
            openDonationEdit(
              editButton.dataset.donorEdit
            );
          }
        }
      );
    }

    const donorHistoryBody =
      el("villageDonorHistoryBody");

    if (donorHistoryBody) {
      donorHistoryBody.addEventListener(
        "click",
        async (event) => {
          const taxButton =
            event.target.closest(
              "[data-tax-payment-id]"
            );

          if (!taxButton) {
            return;
          }

          await openTaxReportingPanel(
            taxButton.dataset.taxPaymentId,
            taxButton.dataset.taxCommitmentId
          );
        }
      );
    }

        const taxPrepareButton =
      el("villageTaxReportingPrepare");

    if (taxPrepareButton) {
      taxPrepareButton.addEventListener(
        "click",
        prepareTaxReportingDetails
      );
    }
const taxDonationType =
      el("villageTaxDonationType");

    if (taxDonationType) {
      taxDonationType.addEventListener(
        "change",
        updateTaxConditionalFields
      );
    }

    [
      "villageTaxReportingClose",
      "villageTaxReportingCancel"
    ].forEach((id) => {
      const button = el(id);

      if (button) {
        button.addEventListener(
          "click",
          closeTaxReportingPanel
        );
      }
    });
    const historyClose =
      el("villageDonorHistoryClose");

    if (historyClose) {
      historyClose.addEventListener(
        "click",
        () => {
          closeDonorHistory();
        }
      );
    }
    bindDonorReportExport();
    const donorSearch = el("villageDonorSearch");

    if (donorSearch) {
      donorSearch.addEventListener("input", () => {
        renderDonors(state.donorRows || []);
      });
    }
    for (const [id, status] of [["villageDonorActive", ""], ["villageDonorRecycle", "Cancelled"]]) {
      el(id)?.addEventListener("click", () => {
        el("villageFilterStatus").value = status;
        renderDonors(state.donorRows || []);
      });
    }
    const donorFilterIds = ["villageFilterStatus", "villageFilterFrom",
      "villageFilterTo", "villageFilterMin", "villageFilterMax", "villageFilterSort"];
    for (const id of donorFilterIds) {
      el(id)?.addEventListener("input", () => renderDonors(state.donorRows || []));
    }
    el("villageFilterReset")?.addEventListener("click", () => {
      for (const id of ["villageDonorSearch", ...donorFilterIds]) {
        const control = el(id);
        if (control) control.value = "";
      }
      renderDonors(state.donorRows || []);
    });
    const villageCard = el("villageManagementCard");

    if (villageCard) {
      villageCard.addEventListener("click", async (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        await openVillageView();
      });
    }

    document
      .querySelectorAll("[data-open-village-tab]")
      .forEach((button) => {
        button.addEventListener("click", () => {
          openTab(button.dataset.openVillageTab);
        });
      });

    window.SRMDCVillageAdmin = {
      open: openVillageView,
      refresh: async () => {
        state.villages = [];
        state.currentVillage = null;
        await loadVillages();
      },
      getCurrentVillage: () => state.currentVillage,
      async openOverviewSource(route,scope={}){
        const vid=state.currentVillage?.id;if(!vid)return;
        const routes={pledges:"donations",outstanding:"donations",payments:"donations",expenses:"expenses",paid:"expenses",unpaid:"expenses",ledger:"temple",activities:"activities",documents:"documents",events:"gallery",media:"gallery"};
        const tab=routes[route];if(!tab)return;
        openTab(tab,tab==="expenses"?"":undefined);
        const jump=id=>{if(state.currentVillage?.id!==vid)return;const node=el(id);if(!node)return;const details=node.closest("details");if(details)details.open=true;node.scrollIntoView({block:"start",behavior:"smooth"});};
        if(tab==="donations"){
          await loadDonors();if(state.currentVillage?.id!==vid)return;
          if (route === "payments") {
            selectRegisterView(el("villagePaymentsTab"));
            window.SRMDCDonorReports?.openPayments(scope);
            jump("vrDonorPayments");
            return;
          }
          selectRegisterView(el("villageCommitmentsTab"));
          el("villageFilterReset")?.click();el("villageFilterStatus").value=route==="outstanding"?"Outstanding":"";
          el("villageFilterFrom").value=scope.from||"";el("villageFilterTo").value=scope.to||"";
          renderDonors(state.donorRows||[]);const filters=el("villageFilterStatus").closest("details");if(filters)filters.open=true;jump("villageFilterCount");
        }else if(tab==="expenses"){
          selectRegisterView(el("veRegisterTab"));
          window.SRMDCExpensesAdmin?.openSource({...scope,status:route==="unpaid"?"unpaid":route==="paid"?"has_payment":""});jump("veRows");
        }else if(tab==="temple"){
          await loadTempleFund();if(state.currentVillage?.id!==vid)return;
          selectRegisterView(el("villageTempleLedgerTab"));
          window.SRMDCTempleReports?.openLedger();
          jump("vrTempleTransactions");
        }else if(tab==="activities"){
          el("vaActivityLive")?.click();el("vaActivitySearch").value="";el("vaActivityFilter").value="active";el("vaActivityFilter").dispatchEvent(new Event("change"));jump("vaActivityRows");
        }else jump(route==="documents"?"vmDocuments":route==="events"?"vmEvents":"vmMedia");
      },
      async openAlertRecord(type,id){
        const vid=state.currentVillage?.id;
        if(!vid)return false;
        const routes={
          village_activities:["activities",()=>window.SRMDCActivitiesAdmin?.openRecord(id)],
          village_expenses:["expenses",()=>window.SRMDCExpensesAdmin?.openRecord(id)],
          village_non_monetary_donations:["donations",()=>window.SRMDCNonMonetary?.openRecord(id)],
          village_gallery_media:["gallery",()=>window.SRMDCMediaAdmin?.openRecord("media",id)],
          village_documents:["documents",()=>window.SRMDCMediaAdmin?.openRecord("documents",id)]
        };
        if(type==="village_commitments"||type==="village_commitment_payments"){
          let target=id;
          if(type==="village_commitment_payments"){
            const {data,error}=await getClient().from(type).select("commitment_id").eq("id",id).eq("village_id",vid).maybeSingle();
            if(error||!data)return false;target=data.commitment_id;
          }
          if(state.currentVillage?.id!==vid)return false;
          openTab("donations");
          selectRegisterView(el("villageCommitmentsTab"));
          await loadDonors();
          if(state.currentVillage?.id!==vid||!getDonorRowById(target))return false;
          if(type==="village_commitment_payments")await openDonorHistory(target);else openDonationEdit(target);
          return true;
        }
        const route=routes[type];if(!route)return false;
        openTab(route[0]);
        if (route[0] === "donations") selectRegisterView(el("villageNonMonetaryTab"));
        if (route[0] === "expenses") selectRegisterView(el("veRegisterTab"));
        // openTab starts the module load; wait for its current record, not an arbitrary row.
        for(let i=0;i<60;i++){
          if(state.currentVillage?.id!==vid)return false;
          if(route[1]())return true;
          await new Promise(resolve=>setTimeout(resolve,100));
        }
        return false;
      },
      templeReportSource: () => state.currentVillage && state.templeReportVillage === state.currentVillage.id ? {rows:state.templeAccounts||[],transactions:state.templeTransactions||[],available:calculateTempleAvailableCash(state.templeTransactions)} : null,
      donorReportSource: () => state.currentVillage && state.donorReportVillage === state.currentVillage.id ? {rows:state.donorRows,payments:state.donorPayments||[]} : null,
      refreshOverview: loadOverview,
      openExpenseActivity: (id) => {
        openTab("expenses", id);
        selectRegisterView(el("veRegisterTab"));
      }
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeVillageAdmin,
      { once: true }
    );
  } else {
    initializeVillageAdmin();
  }

  function installTempleTopScrollbars() {
    document
      .querySelectorAll(".temple-table-scroll")
      .forEach((bottom) => {
        if (bottom.dataset.topScrollInstalled === "1") {
          return;
        }

        bottom.dataset.topScrollInstalled = "1";

        const top = document.createElement("div");
        top.className = "temple-table-top-scroll";

        const spacer = document.createElement("div");
        spacer.className = "temple-table-top-scroll-spacer";

        top.appendChild(spacer);
        bottom.parentNode.insertBefore(top, bottom);

        const syncWidth = () => {
          const table = bottom.querySelector("table");

          spacer.style.width =
            `${Math.max(
              table?.scrollWidth || 0,
              bottom.scrollWidth || 0
            )}px`;
        };

        let syncing = false;

        top.addEventListener("scroll", () => {
          if (syncing) return;

          syncing = true;
          bottom.scrollLeft = top.scrollLeft;
          syncing = false;
        });

        bottom.addEventListener("scroll", () => {
          if (syncing) return;

          syncing = true;
          top.scrollLeft = bottom.scrollLeft;
          syncing = false;
        });

        syncWidth();

        window.addEventListener(
          "resize",
          syncWidth
        );

        requestAnimationFrame(syncWidth);
      });
  }

  installTempleTopScrollbars();

  function setupTempleHorizontalScrollSync(
    topSelector,
    bottomSelector,
    spacerSelector
  ) {
    const top =
      document.querySelector(topSelector);

    const bottom =
      document.querySelector(bottomSelector);

    const spacer =
      document.querySelector(spacerSelector);

    if (!top || !bottom || !spacer) {
      return;
    }

    const updateWidth = () => {
      spacer.style.width =
        `${bottom.scrollWidth}px`;
    };

    let syncing = false;

    top.addEventListener("scroll", () => {
      if (syncing) return;

      syncing = true;
      bottom.scrollLeft = top.scrollLeft;
      syncing = false;
    });

    bottom.addEventListener("scroll", () => {
      if (syncing) return;

      syncing = true;
      top.scrollLeft = bottom.scrollLeft;
      syncing = false;
    });

    updateWidth();
    requestAnimationFrame(updateWidth);
    if (typeof ResizeObserver === "function") new ResizeObserver(updateWidth).observe(bottom);

    window.addEventListener(
      "resize",
      updateWidth
    );
  }

  setupTempleHorizontalScrollSync(
    ".village-temple-top-scroll",
    ".village-temple-table-scroll",
    ".village-temple-top-scroll-spacer"
  );
})();
