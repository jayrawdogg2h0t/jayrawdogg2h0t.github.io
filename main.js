/* Home-page script: join / collaborate widget.
   Edit the two settings below first. Keep them in sync with request.js. */

const CONTACT_EMAIL = "you@example.com"; // <-- put your real email here
const FORM_ENDPOINT = ""; // optional Formspree URL, e.g. "https://formspree.io/f/xxxxxxxx"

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

async function sendForm(payload, subject, body) {
  if (FORM_ENDPOINT) {
    const res = await fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("The form service returned " + res.status);
    return { mode: "endpoint" };
  }
  return { mode: "mailto", url: openMailto(subject, body) };
}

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
      message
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

    try {
      const result = await sendForm(payload, subject, body);
      if (result.mode === "mailto") {
        setStatus(
          joinStatus,
          "Ticket <strong>" + ticket + "</strong> is ready. "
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
