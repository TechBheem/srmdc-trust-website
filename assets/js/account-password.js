(() => {
  "use strict";
  window.srmdcPasswordControls = (client, loginForm, passwordField, logoutButton) => {
    const show = document.createElement("button"); show.type="button"; show.textContent="Show password"; show.style.margin="8px 0";
    passwordField.after(show);
    show.onclick=()=>{ const visible=passwordField.type==="password"; passwordField.type=visible?"text":"password"; show.textContent=visible?"Hide password":"Show password"; };
    const forgot=document.createElement("a"); forgot.href="../account-recovery/"; forgot.textContent="Forgot password? / పాస్‌వర్డ్ మర్చిపోయారా?"; forgot.style.display="block";
    loginForm.after(forgot);
    const change=document.createElement("button"); change.type="button"; change.textContent="Change password"; change.className=logoutButton.className; logoutButton.before(change);
    if(logoutButton.id==="villageLogout"){const bar=document.createElement("aside");bar.className="village-account-actions";logoutButton.before(bar);bar.append(change,logoutButton);}
    change.onclick=()=>{
      const dialog=document.createElement("dialog"); dialog.style.cssText="max-width:420px;width:90%;padding:20px;border-radius:12px";
      dialog.innerHTML='<form><h2>Change password</h2><label>Current password<input type="password" name="current" autocomplete="current-password" required></label><label>New password<input type="password" name="next" minlength="12" autocomplete="new-password" required></label><label>Confirm new password<input type="password" name="confirm" minlength="12" autocomplete="new-password" required></label><p role="status"></p><button type="submit">Update password</button><button type="button" data-close>Cancel</button></form>';
      document.body.append(dialog); const form=dialog.querySelector("form"), status=form.querySelector("p"), submit=form.querySelector("[type=submit]");
      dialog.querySelector("[data-close]").onclick=()=>dialog.close(); dialog.addEventListener("close",()=>{form.reset();dialog.remove();});
      form.onsubmit=async e=>{e.preventDefault(); if(submit.disabled)return; const current=form.elements.current.value,next=form.elements.next.value;
        if(next.length<12||next!==form.elements.confirm.value||next===current){status.textContent="Choose a different password of at least 12 characters and confirm it.";return;}
        submit.disabled=true;
        try {
          const {error}=await client.auth.updateUser({password:next,current_password:current});
          if(error){status.textContent="Password change failed. Check your current password or use recovery.";return;}
          form.reset(); status.textContent="Password updated. Please sign in again.";
          try{await client.auth.signOut({scope:"global"});}finally{location.reload();}
        }catch{status.textContent="Unable to update password. Try again.";}finally{submit.disabled=false;}
      }; dialog.showModal();
    };
  };
})();
