(() => {
  "use strict";

  // Set this to your deployed dss-tunnel-broker Worker URL once live,
  // e.g. "https://dss-tunnel-broker.<your-subdomain>.workers.dev/v1/directory"
  // Leave blank to read the static ./tunnels.json file committed in this repo.
  const BROKER_DIRECTORY_URL = "";
  const STATIC_FALLBACK_URL = "./tunnels.json";
  const FETCH_TIMEOUT_MS = 10000;

  const listEl = document.getElementById("tunnel-list");
  const metaEl = document.getElementById("dir-meta");
  const bannerEl = document.getElementById("redirect-banner");
  const statusEl = document.getElementById("redirect-status");
  const goBtn = document.getElementById("redirect-go");
  const cancelBtn = document.getElementById("redirect-cancel");

  let redirectTimer = null;

  function getRequestedName() {
    const hash = (window.location.hash || "").replace(/^#\/?/, "").trim().toLowerCase();
    if (hash) return hash;
    const params = new URLSearchParams(window.location.search);
    return (params.get("u") || params.get("node") || "").trim().toLowerCase();
  }

  function isSafeHttpsUrl(raw) {
    try {
      const u = new URL(raw);
      return u.protocol === "https:" && u.hostname.includes(".");
    } catch {
      return false;
    }
  }

  async function fetchJsonWithTimeout(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadDirectory() {
    if (BROKER_DIRECTORY_URL) {
      try {
        return await fetchJsonWithTimeout(BROKER_DIRECTORY_URL);
      } catch {
        // Fall through to static fallback
      }
    }
    return await fetchJsonWithTimeout(STATIC_FALLBACK_URL);
  }

  function renderTunnels(data) {
    const tunnels = Array.isArray(data.tunnels) ? data.tunnels : [];
    const domainNote = data.domain ? ("Hosted domain: " + data.domain + " • ") : "";
    metaEl.textContent = domainNote + tunnels.length + " public tunnel(s) listed"
      + (data.updated_at ? (" • Updated " + data.updated_at) : "");

    listEl.textContent = "";
    if (tunnels.length === 0) {
      const empty = document.createElement("article");
      empty.className = "sticker tilt-left";
      const h = document.createElement("h3");
      h.textContent = "No public tunnels listed yet";
      const p = document.createElement("p");
      p.textContent = "Users who opt into public listing in DSS Node v1.2.0 appear here once your Cloudflare domain & broker Worker are configured.";
      empty.appendChild(h);
      empty.appendChild(p);
      listEl.appendChild(empty);
      return;
    }

    tunnels.forEach((t, idx) => {
      if (!t || !isSafeHttpsUrl(t.url)) return;
      const card = document.createElement("article");
      card.className = "sticker " + (idx % 2 === 0 ? "tilt-left" : "tilt-right");

      const h = document.createElement("h3");
      h.textContent = String(t.name || t.hostname || "node");

      const hostP = document.createElement("p");
      hostP.textContent = String(t.hostname || t.url);

      const linkP = document.createElement("p");
      const a = document.createElement("a");
      a.className = "btn btn-pink";
      a.href = t.url;
      a.rel = "noopener noreferrer";
      a.textContent = "Open Tunnel ↗";
      linkP.appendChild(a);

      card.appendChild(h);
      card.appendChild(hostP);
      card.appendChild(linkP);
      listEl.appendChild(card);
    });
  }

  function handleRedirectIfRequested(data) {
    const requested = getRequestedName();
    if (!requested) return;

    const tunnels = Array.isArray(data.tunnels) ? data.tunnels : [];
    const match = tunnels.find((t) => t && String(t.name || "").toLowerCase() === requested);

    bannerEl.hidden = false;
    if (!match || !isSafeHttpsUrl(match.url)) {
      statusEl.textContent = "No public tunnel named \"" + requested + "\" is currently listed.";
      goBtn.hidden = true;
      return;
    }

    goBtn.hidden = false;
    goBtn.href = match.url;
    statusEl.textContent = "Redirecting to " + match.hostname + " in 2 seconds...";
    redirectTimer = setTimeout(() => {
      window.location.assign(match.url);
    }, 2000);

    cancelBtn.addEventListener("click", () => {
      if (redirectTimer) clearTimeout(redirectTimer);
      statusEl.textContent = "Redirect cancelled. Target: " + match.hostname;
    });
  }

  loadDirectory()
    .then((data) => {
      renderTunnels(data);
      handleRedirectIfRequested(data);
    })
    .catch((err) => {
      metaEl.textContent = "Could not load tunnel directory (" + err.message + ").";
    });
})();
