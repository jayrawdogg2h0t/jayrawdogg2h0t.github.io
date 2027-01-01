/* Home-page script: join / collaborate widget.
   Edit the two settings below first. Keep them in sync with request.js. */

const CONTACT_EMAIL = "jayrawdogg2@gmail.com"; // <-- put your real email here (used for the mailto fallback)

/* Where the forms are sent. Use the URL of YOUR Cloudflare Worker (see dss-inbox/README.md),
   ending in /submit. Leave "" to skip the server and use the email fallback only.
   While it still contains YOUR-SUBDOMAIN the page ignores it and uses the email fallback. */
const FORM_ENDPOINT = "https://dss-inbox.jayrawdogg2.workers.dev/submit";
const ENDPOINT_READY = FORM_ENDPOINT !== "" && !FORM_ENDPOINT.includes("YOUR-SUBDOMAIN");

/* Give up on the inbox server after 12 seconds so a hung connection falls back to email
   instead of leaving the visitor waiting forever. */
const SEND_TIMEOUT_MS = 12000;
async function postJson(url, payload) {
  const ctrl = new AbortController();
  const timer = setTimeout(function () { ctrl.abort(); }, SEND_TIMEOUT_MS);
  try {
    return await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

const joinDialog = document.getElementById("join-dialog");
const joinForm = document.getElementById("join-form");
const joinStatus = document.getElementById("join-status");
const openJoin = document.getElementById("open-join");
const closeJoin = document.getElementById("close-join");

function setStatus(el, message, kind) {
  el.className = "form-status " + (kind || "");
  el.innerHTML = message;
}

/* Ticket IDs look like DSS-20261206-A3K9 */
function makeTicketId() {
  const d = new Date();
  const ymd = d.getFullYear()
    + String(d.getMonth() + 1).padStart(2, "0")
    + String(d.getDate()).padStart(2, "0");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let tail = "";
  for (let i = 0; i < 4; i += 1) {
    tail += chars[Math.floor(Math.random() * chars.length)];
  }
  return "DSS-" + ymd + "-" + tail;
}

function openMailto(subject, body) {
  const url = "mailto:" + CONTACT_EMAIL
    + "?subject=" + encodeURIComponent(subject)
    + "&body=" + encodeURIComponent(body);
  return url;
}

/* Try the server first. If there is no endpoint yet, or the POST fails,
   fall back to a prefilled email so the visitor's message is never lost. */
async function sendForm(payload, subject, body) {
  if (ENDPOINT_READY) {
    try {
      const res = await postJson(FORM_ENDPOINT, payload);
      if (!res.ok) throw new Error("The form service returned " + res.status);
      return { mode: "endpoint" };
    } catch (err) {
      return { mode: "mailto", url: openMailto(subject, body), failed: true };
    }
  }
  return { mode: "mailto", url: openMailto(subject, body) };
}

/* Optional: keep your email out of the page source so scrapers can't just read it.
   In index.html, write:  <a data-email-user="you" data-email-domain="example.com"></a>
   and this fills in the text and the mailto link when the page loads. */
document.querySelectorAll("[data-email-user]").forEach(function (el) {
  const addr = el.dataset.emailUser + "@" + el.dataset.emailDomain;
  el.textContent = addr;
  el.href = "mailto:" + addr;
});

if (openJoin && joinDialog) {
  openJoin.addEventListener("click", function () {
    joinStatus.textContent = "";
    joinStatus.className = "form-status";
    joinDialog.showModal();
    document.getElementById("join-name").focus();
  });
}

if (closeJoin && joinDialog) {
  closeJoin.addEventListener("click", function () {
    joinDialog.close();
  });
}

if (joinForm) {
  joinForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    const name = joinForm.name.value.trim();
    const contact = joinForm.contact.value.trim();
    const skills = joinForm.skills.value.trim();
    const links = joinForm.links.value.trim();
    const message = joinForm.message.value.trim();
    const trap = joinForm.company_url.value; // honeypot: real people leave it empty

    if (!name || !contact || !skills || !message) {
      setStatus(joinStatus, "Fill in the required fields before sending.", "error");
      return;
    }

    const ticket = makeTicketId();
    const payload = {
      type: "join",
      ticket,
      name,
      contact,
      skills,
      links,
      message,
      company_url: trap
    };
    const subject = "DSS join request " + ticket;
    const body = [
      "Dirty$outh$yndicate — join / collaborate request",
      "Ticket: " + ticket,
      "",
      "Name: " + name,
      "Contact: " + contact,
      "Skills: " + skills,
      "Links: " + (links || "(none)"),
      "",
      "Message:",
      message
    ].join("\n");

    if (trap) { // a bot filled the hidden field: look successful, send nothing
      setStatus(joinStatus, "Sent. Your ticket number is <strong>" + ticket + "</strong>.", "ok");
      return;
    }

    try {
      const result = await sendForm(payload, subject, body);
      if (result.mode === "mailto") {
        setStatus(
          joinStatus,
          (result.failed ? "We could not reach the inbox server. " : "")
            + "Ticket <strong>" + ticket + "</strong> is ready. "
            + '<a id="join-mailto" href="' + result.url + '">Open your email app to send it</a>. '
            + "If nothing opens, copy that link or set CONTACT_EMAIL in main.js.",
          "ok"
        );
      } else {
        setStatus(joinStatus, "Sent. Your ticket number is <strong>" + ticket + "</strong>.", "ok");
        joinForm.reset();
      }
    } catch (err) {
      setStatus(joinStatus, "Could not send the form. Try again, or email " + CONTACT_EMAIL + " and mention this: " + ticket, "error");
    }
  });
}
