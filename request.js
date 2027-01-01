/* Request-ticket page: live estimate calculator + ticket form.
   Edit CONTACT_EMAIL (and optional FORM_ENDPOINT) first — keep in sync with main.js.
   Then edit RATES. Those numbers are PLACEHOLDER EXAMPLES, not real prices. */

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

/* ===== PLACEHOLDER EXAMPLE RATES =====
   These figures are made-up so the calculator has something to show.
   Replace every number with what you actually charge before people use this page. */
const RATES = {
  hourly: {
    "web-dev": 40,           // Web / app development, per hour
    "scripting": 50,         // Scripting / automation, per hour
    "remote-support": 35,    // Remote tech support, per hour
    "hardware-repair": 45,   // Hardware repair, per hour
    "refurbishment": 40      // Refurbishment, per hour
  },
  // Used when the visitor leaves "estimated hours" blank
  defaultHours: {
    small: 4,
    medium: 12,
    large: 30
  },
  // Extra per device, only for hardware repair and refurbishment
  perDevice: {
    "hardware-repair": 35,
    "refurbishment": 45
  },
  urgency: {
    standard: 1,
    rush: 1.5
  },
  location: {
    remote: 1,
    onsite: 1.15             // on-site / drop-off premium
  },
  minimum: 100,              // every job has a $100 minimum; parts are quoted separately
  lowFactor: 0.8,            // low end of the displayed range
  highFactor: 1.25           // high end of the displayed range
};

const serviceLabels = {
  "web-dev": "Web / app development",
  "scripting": "Scripting / automation",
  "remote-support": "Remote tech support",
  "hardware-repair": "Hardware repair",
  "refurbishment": "Refurbishment"
};

function money(n) {
  return "$" + Math.round(n).toLocaleString("en-US");
}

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

/* Midpoint = (hours * hourly rate [+ per-device add-on]) * urgency * location.
   Parts are NOT included (prices vary too much) and are quoted separately.
   Range = midpoint * 0.8 to midpoint * 1.25, with nothing below the $100 job minimum. */
function calculateEstimate() {
  const service = document.getElementById("service").value;
  const complexity = document.getElementById("complexity").value;
  const hoursInput = document.getElementById("hours").value;
  const devices = Math.max(1, Number(document.getElementById("devices").value) || 1);
  const urgency = document.getElementById("urgency").value;
  const location = document.getElementById("location").value;
  const parts = document.getElementById("parts").checked;

  const hours = hoursInput === ""
    ? RATES.defaultHours[complexity]
    : Math.max(1, Number(hoursInput) || 1);

  const hourly = RATES.hourly[service];
  const labor = hours * hourly;
  const isHardware = service === "hardware-repair" || service === "refurbishment";
  const deviceAdd = isHardware ? devices * (RATES.perDevice[service] || 0) : 0;
  const urgencyMul = RATES.urgency[urgency];
  const locationMul = RATES.location[location];
  const mid = Math.max(RATES.minimum, (labor + deviceAdd) * urgencyMul * locationMul);
  const low = Math.max(RATES.minimum, mid * RATES.lowFactor);
  const high = Math.max(RATES.minimum, mid * RATES.highFactor);

  return {
    service,
    complexity,
    hours,
    hoursWereDefault: hoursInput === "",
    devices,
    isHardware,
    urgency,
    location,
    parts,
    hourly,
    labor,
    deviceAdd,
    urgencyMul,
    locationMul,
    mid,
    low,
    high,
    rangeText: money(low) + " – " + money(high)
  };
}

function renderEstimate() {
  const est = calculateEstimate();
  document.getElementById("estimate-range-text").textContent = est.rangeText;

  const lines = [
    serviceLabels[est.service] + " at " + money(est.hourly) + "/hr",
    est.hours + " hour" + (est.hours === 1 ? "" : "s")
      + (est.hoursWereDefault ? " (default for " + est.complexity + " jobs)" : ""),
    "Labor: " + money(est.labor)
  ];
  if (est.isHardware) {
    lines.push(est.devices + " device" + (est.devices === 1 ? "" : "s")
      + " add-on: " + money(est.deviceAdd));
  }
  lines.push("Urgency (" + est.urgency + "): ×" + est.urgencyMul);
  lines.push("Location (" + (est.location === "onsite" ? "on-site / drop-off" : "remote") + "): ×" + est.locationMul);
  if (est.parts) {
    lines.push("Parts: quoted separately once we know what is needed");
  }
  lines.push("Midpoint: " + money(est.mid) + " (range is 80%–125%)");
  lines.push("All jobs have a " + money(RATES.minimum) + " minimum");

  const list = document.getElementById("estimate-breakdown");
  list.innerHTML = "";
  lines.forEach(function (line) {
    const li = document.createElement("li");
    li.textContent = line;
    list.appendChild(li);
  });
  return est;
}

function setStatus(message, kind) {
  const el = document.getElementById("ticket-status");
  el.className = "form-status " + (kind || "");
  el.innerHTML = message;
}

function validateTicket(form) {
  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const phone = form.phone.value.trim();
  const preferred = form.preferred.value;
  const project = form.project.value.trim();
  const trouble = form.trouble.value.trim();

  if (!name) return "Please add your name.";
  if (!preferred) return "Please choose a preferred contact method.";
  if (!email && !phone) return "Please leave an email or a phone number.";
  if (preferred === "email" && !email) return "You picked email — please add an email address.";
  if (preferred === "phone" && !phone) return "You picked phone — please add a phone number.";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "That email address does not look right.";
  if (!project) return "Please describe the job or project.";
  if (!trouble) return "Please tell us what trouble you are having.";
  return "";
}

["service", "complexity", "hours", "devices", "urgency", "location", "parts"].forEach(function (id) {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("input", renderEstimate);
    el.addEventListener("change", renderEstimate);
  }
});

renderEstimate();

const ticketForm = document.getElementById("ticket-form");
if (ticketForm) {
  ticketForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    const error = validateTicket(ticketForm);
    if (error) {
      setStatus(error, "error");
      return;
    }

    const est = calculateEstimate();
    const ticket = makeTicketId();
    const payload = {
      type: "ticket",
      ticket,
      name: ticketForm.name.value.trim(),
      city: ticketForm.city.value.trim(),
      email: ticketForm.email.value.trim(),
      phone: ticketForm.phone.value.trim(),
      preferred: ticketForm.preferred.value,
      project: ticketForm.project.value.trim(),
      trouble: ticketForm.trouble.value.trim(),
      company_url: ticketForm.company_url.value, // honeypot: real people leave it empty
      estimate: {
        range: est.rangeText,
        midpoint: Math.round(est.mid),
        service: serviceLabels[est.service],
        complexity: est.complexity,
        hours: est.hours,
        devices: est.isHardware ? est.devices : null,
        urgency: est.urgency,
        location: est.location,
        parts: est.parts
      }
    };

    const subject = "DSS request ticket " + ticket;
    const body = [
      "Dirty$outh$yndicate — request ticket",
      "Ticket: " + ticket,
      "",
      "Name: " + payload.name,
      "City / region: " + (payload.city || "(not given)"),
      "Email: " + (payload.email || "(not given)"),
      "Phone: " + (payload.phone || "(not given)"),
      "Preferred contact: " + payload.preferred,
      "",
      "Job / project:",
      payload.project,
      "",
      "Trouble:",
      payload.trouble,
      "",
      "Estimate (EXAMPLE RATES — not a quote): " + est.rangeText,
      "Service: " + serviceLabels[est.service],
      "Size: " + est.complexity,
      "Hours: " + est.hours,
      est.isHardware ? "Devices: " + est.devices : "Devices: n/a",
      "Urgency: " + est.urgency,
      "Location: " + est.location,
      "Parts needed: " + (est.parts ? "yes" : "no")
    ].join("\n");

    const mailtoUrl = "mailto:" + CONTACT_EMAIL
      + "?subject=" + encodeURIComponent(subject)
      + "&body=" + encodeURIComponent(body);

    // Show the email fallback: used when there is no endpoint yet, or when sending fails.
    function showMailto(failed) {
      setStatus(
        (failed ? "We could not reach the inbox server. " : "")
          + "Ticket <strong>" + ticket + "</strong> is ready, including the estimate "
          + est.rangeText + ". "
          + '<a id="ticket-mailto" href="' + mailtoUrl + '">Open your email app to send it</a>. '
          + "If nothing opens, set CONTACT_EMAIL in request.js first.",
        "ok"
      );
    }

    // A bot filled the hidden field: look successful, send nothing.
    if (payload.company_url) {
      setStatus("Sent. Your ticket number is <strong>" + ticket + "</strong>. Keep it for your records.", "ok");
      return;
    }

    if (!ENDPOINT_READY) {
      showMailto(false);
      return;
    }

    try {
      const res = await postJson(FORM_ENDPOINT, payload);
      if (!res.ok) throw new Error("The form service returned " + res.status);
      setStatus("Sent. Your ticket number is <strong>" + ticket + "</strong>. Keep it for your records.", "ok");
      ticketForm.reset();
      renderEstimate();
    } catch (err) {
      showMailto(true);
    }
  });
}

/* Expose the calculator so a test (or the console) can check the math. */
window.DSS_calculateEstimate = calculateEstimate;
window.DSS_RATES = RATES;
