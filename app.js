"use strict";
const API = window.API_BASE_URL.replace(/\/$/, "");
const $ = (id) => document.getElementById(id);
let authMode = "login"; // or "signup"

const token = () => localStorage.getItem("token");
const user = () => JSON.parse(localStorage.getItem("user") || "null");

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token()) headers.Authorization = "Bearer " + token();
  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Something went wrong. Please try again.");
  return data;
}

function show(view) {
  for (const v of ["home", "auth", "slots", "bookings"]) {
    $("view-" + v).hidden = v !== view;
  }
  renderNav();
}

function renderNav() {
  const u = user();
  $("nav").innerHTML = u
    ? `<span>Signed in as ${u.email}</span>
       <a href="#" data-go="slots">Book a class</a>
       <a href="#" data-go="bookings">My bookings</a>
       <a href="#" id="sign-out">Sign out</a>`
    : `<a href="#" data-go="auth">Sign in / Create account</a>`;
  document.querySelectorAll("[data-go]").forEach((a) =>
    a.addEventListener("click", (e) => { e.preventDefault(); go(a.dataset.go); }));
  const out = $("sign-out");
  if (out) out.addEventListener("click", (e) => {
    e.preventDefault();
    localStorage.removeItem("token"); localStorage.removeItem("user");
    show("home");
  });
}

function go(view) {
  if ((view === "slots" || view === "bookings") && !token()) view = "auth";
  show(view);
  if (view === "slots") loadSlots();
  if (view === "bookings") loadBookings();
}

$("cta-book").addEventListener("click", () => go("slots"));

$("auth-toggle").addEventListener("click", (e) => {
  e.preventDefault();
  authMode = authMode === "login" ? "signup" : "login";
  $("auth-title").textContent = authMode === "login" ? "Sign in" : "Create account";
  $("auth-submit").textContent = authMode === "login" ? "Sign in" : "Create account";
  $("name-field").hidden = authMode === "login";
  $("auth-toggle").textContent =
    authMode === "login" ? "New here? Create an account" : "Already have an account? Sign in";
});

$("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("auth-error").textContent = "";
  try {
    const data = await api("/api/auth/" + authMode, {
      method: "POST",
      body: JSON.stringify({
        email: $("auth-email").value,
        password: $("auth-password").value,
        name: $("auth-name").value,
      }),
    });
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    go("slots");
  } catch (err) {
    $("auth-error").textContent = err.message;
  }
});

async function loadSlots() {
  $("slot-error").textContent = "";
  $("slot-list").innerHTML = "<p>Loading available times…</p>";
  try {
    const slots = await api("/api/slots");
    const byDay = {};
    for (const s of slots) {
      const day = s.label.split(" | ")[0];
      (byDay[day] = byDay[day] || []).push(s);
    }
    $("slot-list").innerHTML = Object.entries(byDay).map(([day, daySlots]) => `
      <div class="slot-day">${day}</div>
      <div class="slot-grid">${daySlots.map((s) => `
        <button data-slot="${s.datetime}" ${s.taken ? "disabled" : ""}>
          ${s.label.split(" | ")[1]}${s.taken ? " (taken)" : ""}
        </button>`).join("")}
      </div>`).join("") || "<p>No slots available right now.</p>";
    document.querySelectorAll("[data-slot]").forEach((btn) =>
      btn.addEventListener("click", () => book(btn.dataset.slot, btn)));
  } catch (err) {
    $("slot-list").innerHTML = "";
    $("slot-error").textContent = err.message;
  }
}

async function book(slot, btn) {
  btn.disabled = true;
  btn.textContent = "Redirecting to payment…";
  try {
    const data = await api("/api/book", { method: "POST", body: JSON.stringify({ slot }) });
    window.location.href = data.checkout_url; // Stripe Checkout
  } catch (err) {
    $("slot-error").textContent = err.message;
    btn.disabled = false;
    loadSlots();
  }
}

async function loadBookings() {
  $("booking-list").innerHTML = "<p>Loading…</p>";
  try {
    const bookings = await api("/api/my-bookings");
    $("booking-list").innerHTML = bookings.length
      ? bookings.map((b) => `
        <div class="booking">
          <strong>${new Date(b.slot_start).toLocaleString()}</strong><br>
          55-minute one-to-one class · €${b.amount_eur} ·
          <span class="status-${b.status}">${b.status}</span>
        </div>`).join("")
      : "<p>No bookings yet.</p>";
  } catch (err) {
    $("booking-list").innerHTML = `<p class="error">${err.message}</p>`;
  }
}

// Return from Stripe Checkout
const params = new URLSearchParams(location.search);
if (params.get("booking") === "success") {
  $("notice").textContent = "Payment received — your class is booked. See My bookings.";
  $("notice").hidden = false;
} else if (params.get("booking") === "cancelled") {
  $("notice").textContent = "Payment cancelled — no charge was made. Pick another time whenever you're ready.";
  $("notice").hidden = false;
}
show("home");
