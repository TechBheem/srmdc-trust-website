(() => {
  const trigger=document.querySelector('[data-module="Users & Roles"]');
  const client=()=>window.srmdcSupabase;
  if(!trigger)return;
  const dialog=document.createElement('dialog');
  dialog.style.cssText='width:min(700px,92vw);max-height:85vh;overflow:auto;border:1px solid #c7b887;border-radius:16px;padding:24px;background:#fffcf5;color:#234436';
  dialog.innerHTML='<h2>Village members</h2><p>Activate or disable existing verified accounts. Trust super administrators only.</p><form><label for="memberEmail">Registered email</label><input id="memberEmail" type="email" maxlength="254" required><button class="primary-button" type="submit">Activate membership</button></form><p role="status" aria-live="polite"></p><div class="member-list"></div><button type="button" class="secondary-button" data-close>Close</button>';
  document.body.append(dialog);
  const status=dialog.querySelector('[role=status]'),list=dialog.querySelector('.member-list'),form=dialog.querySelector('form'),email=dialog.querySelector('input');
  let village=null,busy=false,generation=0;
  async function load(){
    const token=++generation;list.replaceChildren();form.hidden=true;village=null;
    const c=client();if(!c){status.textContent='Login service unavailable.';return;}
    try{
      const {data,error}=await c.from('villages').select('id').eq('slug','bodabanda').eq('is_active',true).single();
      if(error)throw error;
      const result=await c.rpc('phase28c_members',{p_village:data.id});
      if(result.error)throw result.error;
      if(token!==generation||!dialog.open)return;village=data.id;form.hidden=false;status.textContent='';
      for(const member of result.data||[]){
        const row=document.createElement('p'),label=document.createElement('span'),button=document.createElement('button');
        label.textContent=member.email+' — '+(member.is_active?'Active':'Disabled')+' ';
        button.type='button';button.className='secondary-button';button.textContent=member.is_active?'Disable':'Reactivate';
        button.onclick=()=>change(member.email,!member.is_active);row.append(label,button);list.append(row);
      }
      if(!list.children.length)list.textContent='No memberships found.';
    }catch{if(token===generation)status.textContent='Membership management unavailable or not authorized.';}
  }
  async function change(address,active){
    if(busy||!village||!dialog.open)return;
    if(!confirm((active?'Activate':'Disable')+' village access for '+address+'?'))return;
    busy=true;status.textContent='Saving…';
    try{const {error}=await client().rpc('phase28c_membership_set',{p_village:village,p_email:address,p_active:active});if(error)throw error;email.value='';await load();}
    catch{status.textContent='Change failed. Verify that the account exists, is email-confirmed, and is not an administrator.';}
    finally{busy=false;}
  }
  form.onsubmit=e=>{e.preventDefault();change(email.value.trim(),true);};
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{generation++;village=null;list.replaceChildren();form.reset();});
  trigger.addEventListener('click',()=>{if(!dialog.open){dialog.showModal();load();}});
  client()?.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'&&dialog.open)dialog.close();});
})();
