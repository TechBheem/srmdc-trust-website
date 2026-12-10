(() => {
  const hash = new URLSearchParams(location.hash.slice(1));
  const query = new URLSearchParams(location.search);
  if (hash.get("type") === "recovery" || hash.has("error") || hash.has("error_code") || query.has("error") || query.has("error_code")) {
    window.srmdcRecoveryRedirect = true;
    location.replace(new URL("../account-recovery/" + location.search + location.hash, location.href).href);
  }
})();
