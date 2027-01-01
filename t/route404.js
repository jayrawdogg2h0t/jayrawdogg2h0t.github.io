(() => {
  "use strict";
  const m = window.location.pathname.match(/^\/t\/([a-z0-9][a-z0-9-]{1,30}[a-z0-9])\/?$/i);
  if (m) {
    const msg = document.getElementById("msg");
    if (msg) msg.textContent = "Routing to tunnel directory for " + m[1] + "...";
    window.location.replace("/t/#" + encodeURIComponent(m[1].toLowerCase()));
  }
})();
