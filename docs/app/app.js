// Zestseva — app core: API, session, layout, navigation, helpers. © 2026 Abhiram Upadrashta · Mr Zestaro & Co · MIT
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ST = { token: localStorage.zsTok || "", me: null, spaces: [], sid: +localStorage.zsSid || 0, space: null, unread: 0, cache: {} };
const CITIES = [["Hyderabad", 17.385, 78.4867], ["Vijayawada", 16.5062, 80.648], ["Visakhapatnam", 17.6868, 83.2185], ["Tirupati", 13.6288, 79.4192], ["Warangal", 17.9689, 79.5941], ["Rajahmundry", 17.0005, 81.804], ["Guntur", 16.3067, 80.4365], ["Nellore", 14.4426, 79.9865], ["Kurnool", 15.8281, 78.0373], ["Bengaluru", 12.9716, 77.5946], ["Chennai", 13.0827, 80.2707], ["Mumbai", 19.076, 72.8777], ["Pune", 18.5204, 73.8567], ["Delhi", 28.6139, 77.209], ["Varanasi", 25.3176, 82.9739], ["Kolkata", 22.5726, 88.3639], ["Kochi", 9.9312, 76.2673], ["Ahmedabad", 23.0225, 72.5714], ["Bhubaneswar", 20.2961, 85.8245], ["Ujjain", 23.1765, 75.7885]];
const KINDS = ["Vivaham (Marriage)", "Nischitartham (Engagement)", "Upanayanam", "Seemantham", "Namakaranam", "Annaprasana", "Aksharabhyasam", "Gruhapravesham", "Shraddham / Taddinam", "Masikam", "Abdikam", "Satyanarayana Vratam", "Homam", "Pooja", "Abhishekam", "Kalyanam (Temple)", "Annadanam", "Vedic class", "Shashtipurthi", "Other"];
const ROLE_LABEL = { super_admin: "Super admin", admin: "Admin", user: "User", space_admin: "Space admin", manager: "Manager", priest: "Priest / Bhokta", member: "Member" };

async function api(path, opt = {}) {
  if (!window.ZS_API) throw new Error("The server isn't connected yet — run the setup script.");
  const r = await fetch(ZS_API + path, { method: opt.method || (opt.body ? "POST" : "GET"), headers: { "Content-Type": "application/json", ...(ST.token ? { Authorization: "Bearer " + ST.token } : {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined });
  let j = {}; try { j = await r.json(); } catch {}
  if (r.status === 401 && ST.token && !path.startsWith("/api/auth")) { logout(true); throw new Error(j.error || "Please sign in"); }
  if (!r.ok) throw new Error(j.error || "Something went wrong (" + r.status + ")"); return j;
}
function toast(msg, bad) { const d = document.createElement("div"); d.className = "toast" + (bad ? " bad" : ""); d.innerHTML = esc(msg); $("#toasts").appendChild(d); setTimeout(() => d.remove(), 3800); }
const run = fn => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message, true); } };
function modal(title, html, { wide } = {}) { closeModal(); const m = document.createElement("div"); m.className = "mback"; m.innerHTML = `<div class="modal ${wide ? "wide" : ""}"><div class="mh"><h3>${esc(title)}</h3><button class="x" data-close>✕</button></div><div class="mb">${html}</div></div>`; document.body.appendChild(m); m.onclick = e => { if (e.target === m || e.target.closest("[data-close]")) closeModal(); }; return m; }
const closeModal = () => $$(".mback").forEach(m => m.remove());
// fields: [key, label, type, options/extra]
function fields(list, v = {}) { return list.map(([k, l, ty = "text", o]) => { const val = v[k] ?? "";
  if (ty === "select") return `<label class="f"><span>${t(l)}</span><select name="${k}">${o.map(x => { const [ov, ol] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(ov)}" ${String(val) === String(ov) ? "selected" : ""}>${esc(ol)}</option>`; }).join("")}</select></label>`;
  if (ty === "textarea") return `<label class="f full"><span>${t(l)}</span><textarea name="${k}" rows="3">${esc(val)}</textarea></label>`;
  return `<label class="f"><span>${t(l)}</span><input name="${k}" type="${ty}" value="${esc(val)}" ${o || ""}></label>`; }).join(""); }
const readForm = el => Object.fromEntries([...el.querySelectorAll("[name]")].map(i => [i.name, i.type === "number" ? (i.value === "" ? "" : +i.value) : i.value.trim()]));
function formModal(title, list, v, onSave, extra = "") { const m = modal(title, `<form class="grid2">${fields(list, v)}${extra}<div class="full row end"><button type="button" class="btn ghost" data-close>${t("Cancel")}</button><button class="btn">${t("Save")}</button></div></form>`, { wide: list.length > 6 });
  $("form", m).onsubmit = run(async e => { e.preventDefault(); await onSave(readForm(e.target)); closeModal(); }); return m; }
const place = () => ST.space ? { lat: +ST.space.lat, lon: +ST.space.lon, tz: +ST.space.tz } : { lat: 17.385, lon: 78.4867, tz: 5.5 };
const calSys = () => ST.space?.calendar || localStorage.zsCal || "amanta";
const fmtT = (ms, tz = place().tz) => { const d = new Date(ms + tz * 36e5); let h = d.getUTCHours(), m = d.getUTCMinutes(); const ap = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return `${h}:${String(m).padStart(2, "0")} ${ap}`; };
const fmtTD = (ms, ref, tz = place().tz) => { const a = new Date(ms + tz * 36e5), b = new Date(Date.UTC(ref.y, ref.m, ref.d)); const dd = Math.round((Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate()) - b) / 864e5); return fmtT(ms, tz) + (dd ? ` (${a.getUTCDate()} ${a.toLocaleString("en", { month: "short", timeZone: "UTC" })})` : ""); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseD = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
const niceD = s => parseD(s).toLocaleDateString(LANG === "te" ? "te-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const money = n => "₹" + (+n || 0).toLocaleString("en-IN");
const nm = (arr, i) => (LANG === "te" ? PJ.N[arr + "Te"] || PJ.N[arr] : PJ.N[arr])[i];
const pday = d => PJ.day(d.getFullYear(), d.getMonth(), d.getDate(), place(), calSys());
const tithiLabel = p => `${t(p.paksha ? "Krishna" : "Shukla")} ${nm("tithi", p.tithi)}`;
const can = () => ({ read: !!ST.space, write: !!ST.space?.can?.write, admin: !!ST.space?.can?.admin, sup: ST.me?.role === "super_admin", create: ["super_admin", "admin"].includes(ST.me?.role) });
async function load(res, force) { const k = ST.sid + ":" + res; if (!force && ST.cache[k]) return ST.cache[k]; return ST.cache[k] = await api(`/api/spaces/${ST.sid}/${res}`); }
const bust = res => delete ST.cache[ST.sid + ":" + res];

// ---- session
async function refreshMe() { const j = await api("/api/me"); ST.me = j.user; ST.spaces = j.spaces; ST.unread = j.unread; if (j.user.lang && !localStorage.zsLang) { LANG = j.user.lang; }
  const ok = ST.spaces.filter(s => s.my_status === "approved"); if (!ok.find(s => s.id === ST.sid)) ST.sid = ok[0]?.id || 0; localStorage.zsSid = ST.sid; ST.space = ST.sid ? await api("/api/spaces/" + ST.sid) : null; }
function setSession(j) { ST.token = j.token; localStorage.zsTok = j.token; }
function logout(silent) { if (!silent) api("/api/auth/logout", { method: "POST" }).catch(() => {}); ST.token = ""; ST.me = null; localStorage.removeItem("zsTok"); location.hash = "#/login"; render(); }
async function switchSpace(id) { ST.sid = +id; localStorage.zsSid = id; ST.cache = {}; ST.space = await api("/api/spaces/" + id); render(); }

// ---- layout
function nav() { const c = can(), L = [];
  L.push(["", [["home", "Dashboard", "🏠"], ["panchang", "Panchangam", "🪔"], ["calendar", "Calendar", "📅"], ["muhurtham", "Muhurthams", "💍"], ["invites", "My invitations", "📨"]]]);
  if (c.read) L.push([ST.space.name, [["events", "Events", "🎉"], ["bookings", "Bookings", "📒"], ["customers", "Customers", "👪"], ["tithis", "Upcoming tithis", "🌙"], ...(c.write ? [["expenses", "Expenses", "💸"], ["reports", "Reports", "📊"]] : []), ["tv", "TV display", "📺"]]]);
  if (c.admin) L.push(["Setup", [["members", "Members & approvals", "🧑‍🤝‍🧑"], ["slots", "Slots", "⏰"], ["space", "Space settings", "⚙️"]]]);
  L.push(["Account", [["spaces", "My spaces", "🛕"], ...(c.sup ? [["users", "Users & roles", "🛡️"]] : []), ["notifications", "Notifications", "🔔"], ["profile", "Profile", "👤"]]]);
  return L; }
function shell(html) {
  const cur = location.hash.split("/")[1] || "home", c = can(), apr = ST.spaces.filter(s => s.my_status === "approved");
  return `<aside class="side"><a class="brand" href="#/home"><img src="../img/logo.svg" alt=""><span><b>Zestseva</b><small>${esc(ST.space?.name || "Seva & rituals")}</small></span></a>
    <nav>${nav().map(([g, items]) => `${g ? `<div class="grp">${esc(t(g))}</div>` : ""}${items.map(([k, l, i]) => `<a href="#/${k}" class="${cur === k ? "on" : ""}"><span>${i}</span>${t(l)}${k === "notifications" && ST.unread ? `<em>${ST.unread}</em>` : ""}</a>`).join("")}`).join("")}</nav>
    <a class="pby" href="https://zestaro.foo.ng/" target="_blank" rel="noopener"><img src="../img/zestaro-logo.svg" alt="">Powered by <b>Mr Zestaro &amp; Co</b></a></aside>
   <div class="main"><header class="top"><div><div class="date">● ${new Date().toLocaleDateString(LANG === "te" ? "te-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div><h1 id="ptitle"></h1></div>
    <div class="row">${apr.length ? `<label class="space"><span>🛕</span><select id="spSel">${apr.map(s => `<option value="${s.id}" ${s.id === ST.sid ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>` : ""}
    <button class="chip" id="langBtn">${LANG === "te" ? "English" : "తెలుగు"}</button><a class="bell" href="#/notifications">🔔${ST.unread ? `<i>${ST.unread}</i>` : ""}</a>
    <a class="me" href="#/profile"><span class="av">${ST.me.photo ? `<img src="${esc(ST.me.photo)}">` : esc(ST.me.name[0])}</span><span><b>${esc(ST.me.name)}</b><small>${esc(ROLE_LABEL[ST.space?.my_role] || ROLE_LABEL[ST.me.role])}</small></span></a></div></header>
    <main id="page">${html}</main></div>
   <nav class="tabbar">${[["home", "🏠", "Dashboard"], ["calendar", "📅", "Calendar"], ["invites", "📨", "My invitations"], ...(c.read ? [["events", "🎉", "Events"]] : [["panchang", "🪔", "Panchangam"]]), ["more", "☰", "More"]].map(([k, i, l]) => `<a href="#/${k}" class="${cur === k ? "on" : ""}"><span>${i}</span>${k === "invites" ? (LANG === "te" ? "ఆహ్వానాలు" : "Invites") : t(l).split(" ")[0]}</a>`).join("")}</nav>`;
}
function wire() {
  $("#spSel") && ($("#spSel").onchange = run(e => switchSpace(e.target.value)));
  $("#langBtn") && ($("#langBtn").onclick = () => { LANG = LANG === "te" ? "en" : "te"; localStorage.zsLang = LANG; api("/api/me", { method: "PUT", body: { lang: LANG } }).catch(() => {}); render(); });
}
const ROUTES = {};
const page = (name, fn) => ROUTES[name] = fn;
let RV = 0;
async function render() {
  const rv = ++RV, [, r = "home", ...args] = location.hash.split("/");
  if (!ST.token) { if (!["login", "register", "forgot"].includes(r)) { location.hash = "#/login"; return; } document.body.className = "auth"; $("#app").innerHTML = ROUTES[r](); ROUTES[r + "_wire"]?.(); return; }
  if (!ST.me) { try { await refreshMe(); if (rv !== RV) return; } catch (e) { $("#app").innerHTML = `<div class="center"><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Retry</button></div>`; return; } }
  if (["login", "register", "forgot"].includes(r)) { location.hash = "#/home"; return; }
  document.body.className = r === "tv" ? "tvmode" : "";
  const fn = ROUTES[r] || ROUTES.home; $("#app").innerHTML = r === "tv" ? `<main id="page"></main>` : shell(`<div class="loading">…</div>`); wire();
  try { const out = await fn(...args); if (rv !== RV) return; if (typeof out === "string") $("#page").innerHTML = out; } catch (e) { $("#page").innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
  $("#ptitle") && ($("#ptitle").textContent = document.title = (ROUTES[r]?.title ? t(ROUTES[r].title) : "Zestseva"));
  scrollTo(0, 0);
}
addEventListener("hashchange", render);
// notifications polling (+ Android system notifications through the app bridge)
let lastUnread = -1;
setInterval(async () => { if (!ST.token || document.hidden && !window.ZestsevaAndroid) return; try { const j = await api("/api/me"); if (lastUnread >= 0 && j.unread > lastUnread) { const n = (await api("/api/notifications"))[0]; if (n) { toast("🔔 " + n.title); window.ZestsevaAndroid?.notify?.(n.title, n.body || ""); if (document.hidden && "Notification" in window && Notification.permission === "granted") new Notification(n.title, { body: n.body, icon: "../img/icon-192.png" }); } }
  lastUnread = j.unread; ST.unread = j.unread; const b = $(".bell"); if (b) b.innerHTML = "🔔" + (j.unread ? `<i>${j.unread}</i>` : ""); } catch {} }, 45000);
