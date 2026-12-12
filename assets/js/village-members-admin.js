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
        border:1px solid #c7b887;border-radius:16px;padding:0;background:#fffcf5;color:#234436}
      .srmdc-access-dialog [hidden]{display:none!important}
      .srmdc-access-dialog header{position:sticky;top:0;z-index:1;background:#184b37;color:#fff;
        display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px clamp(12px,3vw,26px)}
      .srmdc-access-dialog h2,.srmdc-access-dialog h3{margin:0;color:inherit}
      .srmdc-access-dialog header p{margin:4px 0 0;color:#f4da9e;font-size:.875rem}
      .srmdc-access-body{padding:clamp(12px,3vw,26px)}
      .srmdc-access-dialog form{padding:14px;border:1px solid #ded5bd;border-radius:12px;background:#fff}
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
      .srmdc-access-dialog [role=status]:empty{display:none}
    </style>
    <header>
      <div><h2 id="srmdc-access-title">Users &amp; Roles</h2><p>Trust super administrators only</p></div>
      <button type="button" class="secondary-button" data-close>Close</button>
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
    </div>`;
  document.body.append(dialog);
  const status=dialog.querySelector('[role=status]'),list=dialog.querySelector('.member-list'),form=dialog.querySelector('form'),email=dialog.querySelector('input');
  let village=null,busy=false,generation=0;
  const invites=dialog.querySelector('.invite-list'),inviteButton=dialog.querySelector('[data-invite]'),search=dialog.querySelector('#memberSearch');
  inviteButton.disabled=true;
  const memberEmpty = dialog.querySelector('[data-member-empty]');
  const inviteEmpty = dialog.querySelector('[data-invite-empty]');
  const views = dialog.querySelectorAll('[data-view]');
  for (const button of views) {
    button.onclick = () => {
      for (const view of views) {
        const selected = view === button;
        view.setAttribute('aria-pressed', String(selected));
        dialog.querySelector('#' + view.getAttribute('aria-controls')).hidden = !selected;
      }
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
    if(busy||!village||!dialog.open)return;
    if(!confirm((active?'Activate':'Disable')+' village access for '+address+'?'))return;
    busy=true;status.textContent='Saving…';
    try{const {error}=await client().rpc('phase28c_membership_set',{p_village:village,p_email:address,p_active:active});if(error)throw error;email.value='';await load();}
    catch{status.textContent='Change failed. Verify that the account exists, is email-confirmed, and is not an administrator.';}
    finally{busy=false;}
  }
  inviteButton.onclick=async()=>{
    if(busy||!village||!dialog.open)return;
    if(!email.reportValidity())return;
    const address=email.value.trim();if(!confirm('Send an account invitation to '+address+'? Membership will remain unapproved.'))return;
    busy=true;inviteButton.disabled=true;status.textContent='Sending invitation…';
    try{const {error}=await client().functions.invoke('village-invite',{body:{email:address}});if(error)throw error;email.value='';await load();if(dialog.open)views[1].click();status.textContent='Invitation sent. Activate membership only after email verification.';}catch{status.textContent='Invitation not confirmed. Review invitation history before retrying.';}finally{busy=false;inviteButton.disabled=!village;}
  };
  form.onsubmit=e=>{e.preventDefault();change(email.value.trim(),true);};
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{generation++;village=null;list.replaceChildren();form.reset();search.value='';views[0].click();});
  trigger.addEventListener('click',()=>{if(!dialog.open){dialog.showModal();load();}});
  client()?.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'&&dialog.open)dialog.close();});
})();
