(() => {
  const trigger=document.querySelector('[data-module="Users & Roles"]');
  const client=()=>window.srmdcSupabase;
  if(!trigger)return;
  const dialog=document.createElement('dialog');
  dialog.className = 'srmdc-access-dialog';
  dialog.setAttribute('aria-labelledby', 'srmdc-access-title');
  dialog.innerHTML = `
    <style>
      .srmdc-access-dialog{box-sizing:border-box;width:min(900px,94vw);max-height:85vh;overflow:auto;
        border:1px solid #c7b887;border-radius:16px;padding:0;background:#fffcf5;color:#234436;
        box-shadow:0 20px 55px rgb(20 48 37 / 20%)}
      .srmdc-access-dialog::backdrop{background:rgb(19 33 26 / 42%)}
      .srmdc-access-dialog [hidden]{display:none!important}
      .srmdc-access-dialog header{position:sticky;top:0;z-index:1;background:#184b37;color:#fff;
        display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0;padding:16px clamp(12px,3vw,26px)}
      .srmdc-access-dialog h2,.srmdc-access-dialog h3{margin:0;color:inherit}
      .srmdc-access-dialog header p{margin:4px 0 0;color:#f4da9e;font-size:.875rem}
      .srmdc-access-body{padding:clamp(12px,3vw,26px)}
      .srmdc-access-dialog form{margin:0;padding:14px;border:1px solid #ded5bd;border-radius:12px;background:#fff}
      .srmdc-access-dialog label{display:block;font-weight:700;margin:0 0 5px}
      .srmdc-access-dialog input{box-sizing:border-box;width:100%;margin:0}
      .srmdc-access-actions,.srmdc-access-nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
      .srmdc-access-dialog button{width:auto;margin:0;min-height:40px;padding:8px 12px;white-space:normal}
      .srmdc-access-nav{margin:20px 0 14px;border-bottom:1px solid #ded5bd;padding-bottom:10px}
      .srmdc-access-nav [aria-pressed=true]{background:#184b37;color:white}
      .srmdc-access-scroll{overflow-x:auto;border:1px solid #ded5bd;border-radius:10px;margin-top:10px}
      .srmdc-access-dialog table{width:100%;min-width:420px;margin:0;border-collapse:collapse;background:white}
      .srmdc-access-dialog th,.srmdc-access-dialog td{padding:11px;text-align:left;vertical-align:middle;
        border-bottom:1px solid #ebe6d9;overflow-wrap:anywhere}
      .srmdc-access-dialog th{background:#eef4ee;color:#234436}
      .srmdc-access-dialog tr:last-child td{border-bottom:0}
      .srmdc-access-pill{display:inline-block;padding:3px 8px;border-radius:8px;background:#eaf4eb;
        color:#204c37;font-size:.85rem;font-weight:650}
      .srmdc-access-pill[data-tone=muted]{color:#654b27;background:#f8ecd6}
      .srmdc-access-dialog select,
      .srmdc-access-dialog textarea {
        box-sizing: border-box;
        max-width: 100%;
        margin: 0;
        border: 1px solid #d1c9b8;
        border-radius: 8px;
        background: #fff;
        color: #234436;
        font: inherit;
      }
      .srmdc-access-dialog select {
        min-height: 40px;
        padding: 7px 12px;
      }
      .srmdc-access-dialog textarea {
        width: 100%;
        padding: 10px 12px;
        resize: vertical;
      }
      .srmdc-access-dialog :is(button, input, select, textarea, [tabindex]):focus-visible {
        outline: 2px solid #23734f;
        outline-offset: 2px;
      }
      .srmdc-access-dialog button:disabled {
        opacity: .5;
        cursor: default;
      }
      .srmdc-review-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: end;
        gap: 8px;
        padding: 12px;
        border: 1px solid #ded5bd;
        border-radius: 10px;
        background: #f5f2e8;
      }
      .srmdc-review-toolbar select { width: min(245px, 100%); }
      .srmdc-access-dialog td .srmdc-access-actions { margin: 0; }
      .srmdc-access-dialog .srmdc-review-remove {
        border-color: #d8b5ad;
        background: #fff6f2;
        color: #7a2e24;
      }
      .srmdc-access-dialog .srmdc-review-restore {
        border-color: #b5d3bf;
        background: #eef7ef;
        color: #215637;
      }
      @media (max-width: 540px) {
        .srmdc-access-dialog { max-height: 90dvh; }
        .srmdc-review-toolbar > div { flex: 1 1 175px; }
        .srmdc-review-toolbar select { width: 100%; }
        .srmdc-access-dialog th, .srmdc-access-dialog td { padding: 8px; }
      }
      .srmdc-access-dialog [role=status]:empty{display:none}
    </style>
    <header>
      <div><h2 id="srmdc-access-title">Users &amp; Roles</h2><p>Trust super administrators only</p></div>
      <div><button type="button" class="secondary-button" data-refresh>↻ Refresh</button> <button type="button" class="secondary-button" data-close>Close</button></div>
    </header>
    <div class="srmdc-access-body">
      <form hidden>
        <label for="memberEmail">Email address</label>
        <input id="memberEmail" type="email" maxlength="254" required>
        <div class="srmdc-access-actions">
          <button class="primary-button" type="submit">Activate verified account</button>
          <button type="button" class="secondary-button" data-invite>Invite new account</button>
        </div>
      </form>
      <p role="status" aria-live="polite"></p>
      <nav class="srmdc-access-nav" aria-label="Users and roles views">
        <button type="button" class="secondary-button" data-view="members" aria-pressed="true" aria-controls="srmdc-members">Members</button>
        <button type="button" class="secondary-button" data-view="invites" aria-pressed="false" aria-controls="srmdc-invites">Recent invitations</button>
        <button type="button" class="secondary-button" data-view="pending" aria-pressed="false" aria-controls="srmdc-pending">Pending email verification</button>
        <button type="button" class="secondary-button" data-view="bulk" aria-pressed="false" aria-controls="srmdc-bulk">Bulk membership</button>
      </nav>
      <section id="srmdc-members">
        <label for="memberSearch">Search members</label>
        <input id="memberSearch" type="search" placeholder="Filter by email">
        <div class="srmdc-access-scroll" tabindex="0" role="region" aria-label="Village members table">
          <table aria-label="Village members"><thead><tr><th scope="col">Email</th><th scope="col">Membership</th><th scope="col">Action</th></tr></thead>
          <tbody class="member-list"></tbody></table>
        </div>
        <p data-member-empty role="status"></p>
      </section>
      <section id="srmdc-invites" hidden>
        <div class="srmdc-access-scroll" tabindex="0" role="region" aria-label="Recent invitations table">
          <table aria-label="Recent invitations"><thead><tr><th scope="col">Email</th><th scope="col">Delivery</th><th scope="col">Verification</th></tr></thead>
          <tbody class="invite-list"></tbody></table>
        </div>
        <p data-invite-empty role="status"></p>
      </section>
      <section id="srmdc-pending" hidden>
        <p>After the user confirms their email, use Activate verified account to grant village access.</p>
        <div class="srmdc-review-toolbar">
          <div>
            <label for="signupReviewView">Show signups</label>
            <select id="signupReviewView">
              <option value="pending">Pending review</option>
              <option value="removed">Removed from review</option>
            </select>
          </div>
          <button type="button" class="secondary-button" data-refresh-pending>Refresh</button>
        </div>
        <div class="srmdc-access-scroll" tabindex="0" role="region" aria-label="Pending verification table">
          <table aria-label="Latest pending website signups"><thead><tr><th scope="col">Email</th><th scope="col">Signed up</th><th scope="col">Action</th></tr></thead>
          <tbody class="pending-list"></tbody></table>
        </div>
        <p data-pending-status role="status"></p>
      </section>
      <section id="srmdc-bulk" hidden>
        <label for="bulkMembershipAction">Membership action</label>
        <select id="bulkMembershipAction"><option value="activate">Activate village access</option><option value="remove">Remove village access</option></select>
        <p><label for="bulkMembershipFile">Import CSV with one Email column</label>
        <input id="bulkMembershipFile" type="file" accept=".csv,text/csv"></p>
        <label for="bulkMembershipEmails">Email addresses or user IDs (one per line)</label>
        <p>User IDs from the report can be used for removal, including members without an email address.</p>
        <textarea id="bulkMembershipEmails" rows="5"></textarea>
        <div class="srmdc-access-actions">
          <button type="button" class="secondary-button" data-bulk-preview>Preview</button>
          <button type="button" class="secondary-button" data-bulk-apply disabled>Apply to ready accounts</button>
          <button type="button" class="secondary-button" data-bulk-results disabled>Download results</button>
          <button type="button" class="secondary-button" data-members-export>Export Users &amp; Roles CSV</button>
        </div>
        <p data-bulk-status role="status"></p>
        <div class="srmdc-access-scroll" tabindex="0" role="region" aria-label="Bulk membership results">
          <table><thead><tr><th scope="col">Email or user ID</th><th scope="col">Result</th></tr></thead><tbody data-bulk-rows></tbody></table>
        </div>
      </section>
    </div>`;
  document.body.append(dialog);
  const status=dialog.querySelector('[role=status]'),list=dialog.querySelector('.member-list'),form=dialog.querySelector('form'),email=dialog.querySelector('input');
  let village=null,busy=false,generation=0;
  const invites=dialog.querySelector('.invite-list'),inviteButton=dialog.querySelector('[data-invite]'),search=dialog.querySelector('#memberSearch');
  inviteButton.disabled=true;
  const memberEmpty = dialog.querySelector('[data-member-empty]');
  const inviteEmpty = dialog.querySelector('[data-invite-empty]');
  const pending = dialog.querySelector('.pending-list');
  const pendingStatus = dialog.querySelector('[data-pending-status]');
  let pendingGeneration = 0;
  let pendingActionInProgress = false;
  const signupReviewView = dialog.querySelector('#signupReviewView');
  const signupDate = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium', timeZone: 'Asia/Kolkata'
  });

  async function loadPending() {
    if (pendingActionInProgress) return;
    const token = ++pendingGeneration;
    pending.replaceChildren();
    const removed = signupReviewView.value === 'removed';
    pendingStatus.textContent = 'Loading signups…';
    try {
      const { data, error } = await client().rpc(removed ? 'phase28c_removed_signups' : 'phase28c_pending_signups');
      if (token !== pendingGeneration || !dialog.open) return;
      if (error) throw error;
      for (const account of data || []) {
        const row = pending.insertRow();
        row.insertCell().textContent = account.email;
        row.insertCell().textContent = signupDate.format(new Date(account.created_at));
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'secondary-button';
        if (removed) {
          button.classList.add('srmdc-review-restore');
          button.textContent = 'Restore to review';
          button.setAttribute('aria-label', 'Restore ' + account.email + ' to review');
          button.onclick = () => changeSignupReview(account, true);
          row.insertCell().append(button);
          continue;
        }
        button.disabled = Date.parse(account.retry_at) > Date.now();
        button.textContent = button.disabled ? 'Retry after cooldown' : 'Resend confirmation';
        button.setAttribute('aria-label', button.textContent + ' for ' + account.email);
        button.onclick = () => resendConfirmation(account, button);
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'secondary-button srmdc-review-remove';
        remove.textContent = 'Remove from review';
        remove.setAttribute('aria-label', 'Remove ' + account.email + ' from review');
        remove.onclick = () => changeSignupReview(account, false);
        const actions = document.createElement('div');
        actions.className = 'srmdc-access-actions';
        actions.append(button, remove);
        row.insertCell().append(actions);
      }
      pendingStatus.textContent = pending.rows.length ? '' : removed ? 'No removed signups awaiting verification.' : 'No pending website signups.';
    } catch {
      if (token === pendingGeneration && dialog.open) pendingStatus.textContent = 'Signup review list unavailable or access denied.';
    }
  }

  async function changeSignupReview(account, restore) {
    if (pendingActionInProgress || !dialog.open) return;
    const prompt = restore
      ? 'Restore ' + account.email + ' to village review?'
      : 'Remove ' + account.email + ' from village review? Their website account will still be available.';
    if (!confirm(prompt)) return;
    const token = pendingGeneration;
    pendingActionInProgress = true;
    signupReviewView.disabled = true;
    pendingStatus.textContent = restore ? 'Restoring signup to review…' : 'Removing signup from review…';
    try {
      const rpc = restore ? 'phase28c_restore_signup_to_review' : 'phase28c_remove_signup_from_review';
      const { error } = await client().rpc(rpc, { p_target: account.user_id });
      if (error) throw error;
    } catch {
      if (token === pendingGeneration && dialog.open) {
        pendingStatus.textContent = 'The change could not be confirmed. Refresh and try again.';
      }
      return;
    } finally {
      pendingActionInProgress = false;
      signupReviewView.disabled = false;
    }
    if (token === pendingGeneration && dialog.open) await loadPending();
  }

  async function resendConfirmation(account, button) {
    if (pendingActionInProgress || !dialog.open || !confirm('Resend signup confirmation to ' + account.email + '?')) return;
    const token = pendingGeneration;
    pendingActionInProgress = true;
    button.disabled = true;
    signupReviewView.disabled = true;
    pendingStatus.textContent = 'Requesting confirmation email…';
    try {
      const { error } = await client().functions.invoke('village-invite', {
        body: { action: 'resend_signup', userId: account.user_id }
      });
      if (error) throw error;
      if (token !== pendingGeneration || !dialog.open) return;
      button.textContent = 'Retry after cooldown';
      button.setAttribute('aria-label', button.textContent + ' for ' + account.email);
      pendingStatus.textContent = 'Confirmation email requested. The user must complete verification from their inbox.';
    } catch {
      if (token === pendingGeneration && dialog.open) {
        pendingStatus.textContent = 'Resend could not be confirmed. Refresh to check eligibility and wait before retrying.';
      }
    } finally {
      pendingActionInProgress = false;
      signupReviewView.disabled = false;
    }
  }

  signupReviewView.onchange = loadPending;
  dialog.querySelector('[data-refresh-pending]').onclick = loadPending;
  const bulkAction = dialog.querySelector('#bulkMembershipAction');
  const bulkFile = dialog.querySelector('#bulkMembershipFile');
  const bulkEmails = dialog.querySelector('#bulkMembershipEmails');
  const bulkStatus = dialog.querySelector('[data-bulk-status]');
  const bulkPreview = dialog.querySelector('[data-bulk-preview]');
  const bulkApply = dialog.querySelector('[data-bulk-apply]');
  const bulkResults = dialog.querySelector('[data-bulk-results]');
  const bulkRows = dialog.querySelector('[data-bulk-rows]');
  let reviewed = null;
  let reportRows = [];
  let bulkRevision = 0;
  let bulkBusy = false;

  function setBulkRows(rows) {
    reportRows = rows;
    bulkRows.replaceChildren();
    for (const item of rows) {
      const row = bulkRows.insertRow();
      row.insertCell().textContent = item.email;
      row.insertCell().textContent = item.status;
    }
    bulkResults.disabled = !rows.length;
  }

  function resetBulk() {
    bulkRevision++;
    reviewed = null;
    bulkApply.disabled = true;
    setBulkRows([]);
    bulkStatus.textContent = '';
  }
  bulkAction.onchange = bulkEmails.oninput = resetBulk;
  bulkFile.onchange = async () => {
    const file = bulkFile.files[0];
    bulkFile.value = '';
    if (!file) return;
    resetBulk();
    const revision = bulkRevision;
    try {
      if (file.size > 32768) throw new Error();
      const lines = (await file.text()).trim().split(/\r?\n/).filter(line => line.trim());
      const cells = lines.map(line => line.trim().replace(/^"([^"]*)"$/, '$1'));
      if (cells.shift()?.toLowerCase() !== 'email' || cells.some(cell => /[",;]/.test(cell))) throw new Error();
      if (revision !== bulkRevision || !dialog.open) return;
      bulkEmails.value = cells.join('\n');
      bulkStatus.textContent = 'CSV loaded. Preview the changes before applying them.';
    } catch {
      if (revision === bulkRevision && dialog.open) bulkStatus.textContent = 'Use a CSV of up to 32 KB with one Email column.';
    }
  };

  async function runBulk(apply) {
    if (bulkBusy || busy || !village || !dialog.open) return;
    const active = bulkAction.value === 'activate';
    const addresses = apply
      ? reviewed?.ready
      : [...new Set(bulkEmails.value.split(/\r?\n/).map(value => value.trim().toLowerCase()).filter(Boolean))];
    if (!addresses?.length || addresses.length > 50 || addresses.some(address => address.length > 254)) {
      bulkStatus.textContent = 'Provide 1 to 50 entries, one per line. Activation requires email addresses.';
      return;
    }
    if (apply && !confirm((active ? 'Activate' : 'Remove') + ' village access for ' + addresses.length + ' reviewed accounts?')) return;
    const revision = bulkRevision;
    const previousRows = reportRows;
    reviewed = null;
    bulkBusy = true;
    bulkAction.disabled = bulkFile.disabled = bulkEmails.disabled = true;
    bulkPreview.disabled = bulkApply.disabled = true;
    bulkStatus.textContent = apply ? 'Applying changes…' : 'Checking accounts…';
    try {
      const { data, error } = await client().rpc('phase28c_bulk_membership', {
        p_village: village, p_emails: addresses, p_active: active, p_apply: apply
      });
      if (revision !== bulkRevision || !dialog.open) return;
      if (error) throw error;
      const rows = data || [];
      if (apply) {
        const results = new Map(rows.map(row => [row.email, row]));
        setBulkRows(previousRows.map(row => results.get(row.email) || row));
        bulkStatus.textContent = rows.filter(row => row.status === 'Activated' || row.status === 'Access removed').length + ' memberships updated.';
        await load();
      } else {
        setBulkRows(rows);
        reviewed = { ready: rows.filter(row => row.status === 'Ready').map(row => row.email) };
        bulkApply.disabled = reviewed.ready.length === 0;
        bulkStatus.textContent = reviewed.ready.length + ' accounts ready.';
      }
    } catch {
      if (revision === bulkRevision && dialog.open) bulkStatus.textContent = 'The request could not be confirmed. Preview again to check current membership.';
    } finally {
      bulkBusy = false;
      bulkAction.disabled = bulkFile.disabled = bulkEmails.disabled = false;
      bulkPreview.disabled = false;
    }
  }
  bulkPreview.onclick = () => runBulk(false);
  bulkApply.onclick = () => runBulk(true);

  function downloadCSV(filename, rows) {
    const csv = rows.map(row => row.map(value => {
      let field = String(value ?? '');
      if (/^[\s\u0000-\u001f]*[=+@-]|^[\t\r\n]/.test(field)) field = "'" + field;
      return '"' + field.replaceAll('"', '""') + '"';
    }).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  bulkResults.onclick = () => downloadCSV('SRMDC-bulk-membership-results.csv', [
    ['Email or user ID', 'Result'], ...reportRows.map(row => [row.email, row.status])
  ]);
  const exportButton = dialog.querySelector('[data-members-export]');
  exportButton.onclick = async () => {
    if (!village || !dialog.open) return;
    exportButton.disabled = true;
    const token = generation;
    try {
      const c = client();
      const [members, invitations, signups] = await Promise.all([
        c.rpc('phase28c_members_v2', { p_village: village }),
        c.rpc('phase28c_invites'),
        c.rpc('phase28c_pending_signups')
      ]);
      if (token !== generation || !dialog.open) return;
      if (members.error || invitations.error || signups.error) throw new Error();
      downloadCSV('SRMDC-Users-and-Roles.csv', [
        ['Email', 'Record type', 'Status', 'Created at', 'User ID'],
        ...(members.data || []).map(row => [row.email, 'Village membership', row.protected ? 'Protected administrator' : row.is_active ? 'Active' : 'Disabled', row.created_at, row.user_id]),
        ...(invitations.data || []).map(row => [row.email, 'Invitation', row.status + (row.verified ? ' / Verified' : ' / Awaiting verification'), row.created_at]),
        ...(signups.data || []).map(row => [row.email, 'Website signup', 'Awaiting verification', row.created_at, row.user_id])
      ]);
    } catch {
      if (token === generation && dialog.open) bulkStatus.textContent = 'Users & Roles report unavailable.';
    } finally {
      exportButton.disabled = false;
    }
  };

  const views = dialog.querySelectorAll('[data-view]');
  for (const button of views) {
    button.onclick = () => {
      for (const view of views) {
        const selected = view === button;
        view.setAttribute('aria-pressed', String(selected));
        dialog.querySelector('#' + view.getAttribute('aria-controls')).hidden = !selected;
      }
      if (button.dataset.view === 'pending') loadPending();
    };
  }
  function filterMembers() {
    const query = search.value.trim().toLowerCase();
    let visible = 0;
    for (const row of list.rows) {
      row.hidden = !row.cells[0].textContent.toLowerCase().includes(query);
      if (!row.hidden) visible++;
    }
    memberEmpty.textContent = visible ? '' : query ? 'No matching members.' : 'No memberships found.';
  }
  search.oninput = filterMembers;
  function pill(label, muted = false) {
    const badge = document.createElement('span');
    badge.className = 'srmdc-access-pill';
    if (muted) badge.dataset.tone = 'muted';
    badge.textContent = label;
    return badge;
  }
  async function load(){
    const token=++generation;list.replaceChildren();form.hidden=true;inviteButton.disabled=true;invites.replaceChildren();village=null;
    memberEmpty.textContent = inviteEmpty.textContent = "Loading…";
    const c=client();if(!c){status.textContent='Login service unavailable.';return;}
    try{
      const {data,error}=await c.from('villages').select('id').eq('slug','bodabanda').eq('is_active',true).single();
      if(error)throw error;
      const result=await c.rpc('phase28c_members_v2',{p_village:data.id});
      if(result.error)throw result.error;
      if(token!==generation||!dialog.open)return;village=data.id;form.hidden=false;inviteButton.disabled=false;status.textContent='';
      for (const member of result.data || []) {
        const row = list.insertRow();
        row.insertCell().textContent = member.email;
        row.insertCell().append(pill(member.is_active ? 'Active' : 'Disabled', !member.is_active));
        const action = row.insertCell();
        if (member.protected) {
          action.append(pill('Protected administrator'));
        } else {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'secondary-button';
          button.textContent = member.is_active ? 'Disable' : 'Reactivate';
          button.setAttribute('aria-label', button.textContent + ' membership for ' + member.email);
          button.onclick = () => change(member.email, !member.is_active);
          action.append(button);
        }
      }
      filterMembers();
      const history = await c.rpc('phase28c_invites');
      if (token !== generation || !dialog.open) return;
      if (history.error) {
        inviteEmpty.textContent = 'Invitation history unavailable.';
        return;
      }
      const deliveryLabels = {sent: 'Sent', requested: 'Requested', failed: 'Failed'};
      for (const item of history.data || []) {
        const row = invites.insertRow();
        row.insertCell().textContent = item.email;
        row.insertCell().append(pill(deliveryLabels[item.status] || 'Unknown', item.status !== 'sent'));
        row.insertCell().append(pill(item.verified ? 'Email verified' : 'Awaiting verification', !item.verified));
      }
      inviteEmpty.textContent = invites.rows.length ? '' : 'No invitations yet.';
    } catch {
      if (token !== generation || !dialog.open) return;
      if (!village) {
        memberEmpty.textContent = 'Membership management unavailable or not authorized.';
      }
      inviteEmpty.textContent = 'Invitation history unavailable.';
    }
  }
  async function change(address,active){
    if(busy||bulkBusy||!village||!dialog.open)return;
    if(!confirm((active?'Activate':'Disable')+' village access for '+address+'?'))return;
    busy=true;status.textContent='Saving…';
    try{const {error}=await client().rpc('phase28c_membership_set',{p_village:village,p_email:address,p_active:active});if(error)throw error;email.value='';await load();}
    catch{status.textContent='Change failed. Verify that the account exists, is email-confirmed, and is not an administrator.';}
    finally{busy=false;}
  }
  inviteButton.onclick=async()=>{
    if(busy||bulkBusy||!village||!dialog.open)return;
    if(!email.reportValidity())return;
    const address=email.value.trim();if(!confirm('Send an account invitation to '+address+'? Membership will remain unapproved.'))return;
    busy=true;inviteButton.disabled=true;status.textContent='Sending invitation…';
    try{const {error}=await client().functions.invoke('village-invite',{body:{email:address}});if(error)throw error;email.value='';await load();if(dialog.open)views[1].click();status.textContent='Invitation sent. Activate membership only after email verification.';}catch{status.textContent='Invitation not confirmed. Review invitation history before retrying.';}finally{busy=false;inviteButton.disabled=!village;}
  };
  form.onsubmit=e=>{e.preventDefault();change(email.value.trim(),true);};
  const refresh=dialog.querySelector('[data-refresh]');
  refresh.onclick=async()=>{
    if(busy||bulkBusy||refresh.disabled)return;
    refresh.disabled=true;
    try {
      const selected=dialog.querySelector('[data-view][aria-pressed="true"]');
      if(selected?.dataset.view==="pending") await loadPending();
      else await load();
    }
    finally { refresh.disabled=false; }
  };
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{resetBulk();bulkEmails.value='';bulkAction.value='activate';generation++;pendingGeneration++;signupReviewView.value='pending';pending.replaceChildren();pendingStatus.textContent='';village=null;list.replaceChildren();form.reset();search.value='';views[0].click();});
  trigger.addEventListener('click',()=>{if(!dialog.open){dialog.showModal();load();}});
  client()?.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'&&dialog.open)dialog.close();});
})();
