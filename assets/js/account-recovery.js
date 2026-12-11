(async () => {
  "use strict";
  const $ = id => document.getElementById(id);
  const status = $("status"), request = $("request"), reset = $("reset"), otp = $("otp");
  const h = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search);
  const access = h.get("access_token"), refresh = h.get("refresh_token");
  history.replaceState(null, "", location.pathname);
  const config = window.SRMDC_SUPABASE_CONFIG;
  if (!window.supabase || !config) { status.textContent = "Login service unavailable. Reload and request a new link."; return; }
  const client = window.supabase.createClient(config.url, config.publishableKey, {auth:{storageKey:"srmdc-recovery-only",persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,flowType:"implicit"}});
  let ready = false, busy = false;
  function message(s) { status.textContent = s; }
  function requestMode(s) { reset.hidden = true; request.hidden = false; otp.hidden = false; message(s); }
  $("show").addEventListener("change", () => { for (const id of ["password","confirm"]) $(id).type = $("show").checked ? "text" : "password"; });
  request.addEventListener("submit", async e => {
    e.preventDefault(); if (busy) return; busy = true;
    const button = request.querySelector("button"); button.disabled = true;
    try {
      const redirectTo = new URL("../village/",location.href).href;
      const {error} = await client.auth.resetPasswordForEmail($("email").value.trim(), {redirectTo});
      $("otpEmail").value = $("email").value.trim(); $("otpType").value = "recovery";
      if (error) { message(error.status === 429 ? "Too many requests. Please wait before trying again." : "Unable to request recovery right now. Try again later."); }
      else message("If this account is eligible, a recovery email will arrive. Check your inbox and spam folder.");
    } catch { message("Email service unavailable. Try again later."); }
    finally { busy = false; setTimeout(() => {button.disabled = false;},60000); }
  });
  otp.addEventListener("submit", async e => {
    e.preventDefault(); if (busy || ready) return;
    busy = true; const button = otp.querySelector("button"); button.disabled = true;
    try {
      const type = $("otpType").value;
      if (!["invite","recovery"].includes(type)) return;
      const {data,error} = await client.auth.verifyOtp({email:$("otpEmail").value.trim(),token:$("otpCode").value.trim(),type});
      if (error || !data.session) { message("Code invalid or expired. Request a fresh email."); return; }
      otp.reset(); ready = true; otp.hidden = true; request.hidden = true; reset.hidden = false;
      message("Email verified. Enter and confirm your new password. Village access still requires approval.");
    } catch { message("Verification unavailable. Try again later."); }
    finally { busy = false; button.disabled = false; }
  });
  reset.addEventListener("submit", async e => {
    e.preventDefault(); if (!ready || busy) return;
    const password = $("password").value;
    if (password.length < 12 || password !== $("confirm").value) { message("Use at least 12 characters and matching passwords."); return; }
    busy = true; const button = reset.querySelector("button"); button.disabled = true;
    try {
      const {error} = await client.auth.updateUser({password});
      if (error) { message("Password not changed. Try a different strong password or request a fresh link if expired."); return; }
      ready = false; reset.reset(); reset.hidden = true;
      try { await client.auth.signOut({scope:"global"}); } catch {}
      message("Password updated. Sign in again with your new password.");
    } catch { message("Unable to update password. Please retry."); }
    finally { busy = false; button.disabled = false; }
  });
  if (h.has("error") || h.has("error_code") || q.has("error") || q.has("error_code")) { requestMode("This link is invalid or expired. Request a fresh recovery email."); return; }
  if (h.get("type") !== "recovery" || !access || !refresh) { requestMode("Enter your registered email to request password recovery."); return; }
  try {
    const {data,error} = await client.auth.setSession({access_token:access,refresh_token:refresh});
    if(error || !data.session) throw Error("Invalid session");
    ready = true; otp.hidden = true; request.hidden = true; reset.hidden = false; message("Enter and confirm your new password.");
  } catch { requestMode("Recovery session expired or invalid. Request a fresh email."); }
})();
