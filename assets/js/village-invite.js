(async()=>{
 const h=new URLSearchParams(location.hash.slice(1)),status=document.getElementById('status'),form=document.getElementById('accept');
 history.replaceState(null,'',location.pathname);
 const config=window.SRMDC_SUPABASE_CONFIG;
 if(!config||!window.supabase||h.get('type')!=='invite'||!h.get('access_token')||!h.get('refresh_token')){status.textContent='Invitation invalid or expired. Contact the Trust administrator.';return;}
 const c=window.supabase.createClient(config.url,config.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 try{const {error}=await c.auth.setSession({access_token:h.get('access_token'),refresh_token:h.get('refresh_token')});if(error)throw error;const {data,error:e}=await c.auth.getUser();if(e||!data.user)throw Error();form.hidden=false;status.textContent='Choose your own password. Village access requires separate administrator approval.';}catch{status.textContent='Invitation invalid or expired. Contact the Trust administrator.';return;}
 form.onsubmit=async e=>{e.preventDefault();const a=document.getElementById('pw').value,b=document.getElementById('confirm').value,button=form.querySelector('button');if(a.length<12||a!==b){status.textContent='Passwords must match and contain at least 12 characters.';return;}button.disabled=true;try{const {error}=await c.auth.updateUser({password:a});if(error)throw error;form.reset();form.hidden=true;await c.auth.signOut({scope:'local'});status.textContent='Password set. Contact the Trust administrator for membership approval.';}catch{status.textContent='Unable to set password. Contact the Trust administrator.';}finally{button.disabled=false;}};
})();
