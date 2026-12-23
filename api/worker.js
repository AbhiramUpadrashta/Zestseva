// Zestseva API — Cloudflare Worker + D1. Accounts, roles (RBAC), spaces, events, people, bookings, notifications.
// © 2026 Abhiram Upadrashta · Mr Zestaro & Co · MIT
const now = () => Date.now();
const J = (data, status = 200, h = {}) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", ...h } });
const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function hashPw(pw, salt) { const k = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]); return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 20000 }, k, 256)); }
const sha = async t => hex(await crypto.subtle.digest("SHA-256", enc.encode(t)));
const cleanPhone = p => String(p || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").slice(-10);
const SPACE_ROLES = ["space_admin", "manager", "priest", "member"];
const FIELDS = {
  events: ["title", "kind", "date", "start_time", "end_time", "venue", "address", "map_url", "conductor_id", "conductor_name", "host_name", "host_phone", "people_needed", "per_person", "total_fee", "notes", "status"],
  customers: ["name", "phone", "gotra", "address", "notes"], departed: ["customer_id", "name", "relation", "death_date", "tithi", "month", "notes"],
  bookings: ["customer_id", "departed_id", "date", "slot_id", "kind", "amount", "paid", "status", "notes"], slots: ["name", "start_time", "end_time", "capacity"], expenses: ["date", "category", "amount", "note"],
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get("Origin") || "", allowed = (env.APP_ORIGINS || "").split(",");
    const cors = { "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0], "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS", "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Setup-Token", "Vary": "Origin" };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    try { const r = await route(req, env, url); for (const [k, v] of Object.entries(cors)) r.headers.set(k, v); return r; }
    catch (e) { const r = J({ error: e.status ? e.message : "Server error: " + e.message }, e.status || 500); for (const [k, v] of Object.entries(cors)) r.headers.set(k, v); return r; }
  },
};
const fail = (status, message) => { const e = new Error(message); e.status = status; throw e; };
const body = async req => { try { return await req.json(); } catch { return {}; } };
async function notify(env, userIds, title, text, link = "") { const t = now(); for (const u of [...new Set(userIds)].filter(Boolean)) await env.DB.prepare("INSERT INTO notifications (user_id,title,body,link,created_at) VALUES (?,?,?,?,?)").bind(u, title, text, link, t).run(); }
const pub = u => u && ({ id: u.id, phone: u.phone, name: u.name, role: u.role, status: u.status, lang: u.lang, city: u.city, gotra: u.gotra, veda: u.veda, skills: u.skills, photo: u.photo, created_at: u.created_at });

async function auth(req, env) {
  const tok = (req.headers.get("Authorization") || "").replace(/^Bearer /, ""); if (!tok) fail(401, "Please sign in");
  const s = await env.DB.prepare("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?").bind(await sha(tok), now()).first();
  if (!s) fail(401, "Your session expired — please sign in again"); if (s.status === "blocked") fail(403, "This account is blocked"); return s;
}
async function access(env, user, spaceId) {
  const sp = await env.DB.prepare("SELECT * FROM spaces WHERE id=?").bind(spaceId).first(); if (!sp) fail(404, "Space not found");
  const m = await env.DB.prepare("SELECT * FROM members WHERE space_id=? AND user_id=?").bind(spaceId, user.id).first();
  const sup = user.role === "super_admin", owner = sp.owner_id === user.id, ok = m && m.status === "approved";
  return { sp, m, read: sup || owner || ok, write: sup || owner || (ok && ["space_admin", "manager"].includes(m.role)), admin: sup || owner || (ok && m.role === "space_admin"), role: sup ? "super_admin" : owner ? "space_admin" : ok ? m.role : null };
}
const newCode = () => { const a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", b = crypto.getRandomValues(new Uint8Array(8)); return [...b].map(x => a[x % a.length]).join("").replace(/(.{4})/, "$1-"); };
const normCode = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
async function setRecovery(env, uid, phone) { const c = newCode(); await env.DB.prepare("UPDATE users SET recovery_hash=? WHERE id=?").bind(await sha(phone + ":" + normCode(c)), uid).run(); return c; }
async function newSession(env, uid) { const t = rand(24); await env.DB.prepare("INSERT INTO sessions (token,user_id,expires) VALUES (?,?,?)").bind(await sha(t), uid, now() + 30 * 864e5).run(); return t; }
async function sendSms(env, phone, text) {
  if (env.FAST2SMS_KEY) { const r = await fetch("https://www.fast2sms.com/dev/bulkV2", { method: "POST", headers: { authorization: env.FAST2SMS_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ route: "q", message: text, numbers: phone }) }); return r.ok; }
  return false;
}

async function route(req, env, url) {
  const p = url.pathname.replace(/\/+$/, ""), M = req.method, DB = env.DB, seg = p.split("/").filter(Boolean); // ["api", ...]
  if (p === "" || p === "/api") return J({ ok: true, app: "Zestseva API", by: "Mr Zestaro & Co" });

  // ---- one-time setup of the super admin (protected by a secret token)
  if (p === "/api/setup" && M === "POST") {
    if (!env.SETUP_TOKEN || req.headers.get("X-Setup-Token") !== env.SETUP_TOKEN) fail(403, "Not allowed");
    const b = await body(req), phone = cleanPhone(b.phone); if (phone.length !== 10 || !b.password) fail(400, "phone and password needed");
    const salt = rand(12), h = await hashPw(b.password, salt), ex = await DB.prepare("SELECT id FROM users WHERE phone=?").bind(phone).first();
    if (ex) await DB.prepare("UPDATE users SET name=?, pass_hash=?, salt=?, role='super_admin', status='active' WHERE id=?").bind(b.name || "Admin", h, salt, ex.id).run();
    else await DB.prepare("INSERT INTO users (phone,name,pass_hash,salt,role,status,created_at) VALUES (?,?,?,?, 'super_admin','active',?)").bind(phone, b.name || "Admin", h, salt, now()).run();
    const u = await DB.prepare("SELECT id FROM users WHERE phone=?").bind(phone).first();
    return J({ ok: true, recovery_code: await setRecovery(env, u.id, phone) });
  }

  // ---- accounts
  if (p === "/api/auth/register" && M === "POST") {
    const b = await body(req), phone = cleanPhone(b.phone); if (phone.length !== 10) fail(400, "Enter a valid 10-digit mobile number"); if (!b.name?.trim()) fail(400, "Enter your name"); if (String(b.password || "").length < 6) fail(400, "Password must be at least 6 characters");
    if (await DB.prepare("SELECT id FROM users WHERE phone=?").bind(phone).first()) fail(409, "This number is already registered — sign in instead");
    const salt = rand(12), r = await DB.prepare("INSERT INTO users (phone,name,pass_hash,salt,role,status,lang,city,created_at) VALUES (?,?,?,?, 'user','active',?,?,?)").bind(phone, b.name.trim().slice(0, 80), await hashPw(b.password, salt), salt, b.lang || "en", b.city || "", now()).run();
    const id = r.meta.last_row_id, admins = await DB.prepare("SELECT id FROM users WHERE role='super_admin'").all();
    await notify(env, admins.results.map(x => x.id), "New user registered", `${b.name} (${phone}) joined Zestseva`, "#/users");
    return J({ token: await newSession(env, id), recovery_code: await setRecovery(env, id, phone), user: pub(await DB.prepare("SELECT * FROM users WHERE id=?").bind(id).first()) });
  }
  if (p === "/api/auth/login" && M === "POST") {
    const b = await body(req), u = await DB.prepare("SELECT * FROM users WHERE phone=?").bind(cleanPhone(b.phone)).first();
    if (!u || (await hashPw(String(b.password || ""), u.salt)) !== u.pass_hash) fail(401, "Wrong mobile number or password"); if (u.status === "blocked") fail(403, "This account is blocked — contact your admin");
    return J({ token: await newSession(env, u.id), user: pub(u) });
  }
  // Free password reset: mobile number + personal recovery code (no SMS needed)
  if (p === "/api/auth/recover" && M === "POST") {
    const b = await body(req), phone = cleanPhone(b.phone), u = await DB.prepare("SELECT * FROM users WHERE phone=?").bind(phone).first();
    const o = await DB.prepare("SELECT * FROM otps WHERE phone=?").bind("r" + phone).first(); if (o && o.tries >= 6 && o.expires > now()) fail(429, "Too many tries — wait 30 minutes or ask your admin");
    if (!u || !u.recovery_hash || (await sha(phone + ":" + normCode(b.code))) !== u.recovery_hash) { await DB.prepare("INSERT INTO otps (phone,code_hash,expires,tries) VALUES (?,'',?,1) ON CONFLICT(phone) DO UPDATE SET tries=CASE WHEN expires<?3 THEN 1 ELSE tries+1 END, expires=?2").bind("r" + phone, now() + 30 * 60000, now()).run(); fail(400, "Mobile number or recovery code is wrong"); }
    if (String(b.password || "").length < 6) fail(400, "Password must be at least 6 characters");
    const salt = rand(12); await DB.prepare("UPDATE users SET pass_hash=?, salt=? WHERE id=?").bind(await hashPw(b.password, salt), salt, u.id).run(); await DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(u.id).run();
    return J({ ok: true, recovery_code: await setRecovery(env, u.id, phone), token: await newSession(env, u.id), user: pub(u) });
  }
  if (p === "/api/auth/otp" && M === "POST") {
    const b = await body(req), phone = cleanPhone(b.phone), u = await DB.prepare("SELECT id FROM users WHERE phone=?").bind(phone).first();
    if (!u) return J({ ok: true, sms: !!env.FAST2SMS_KEY });
    if (!env.FAST2SMS_KEY) { await DB.prepare("INSERT INTO reset_requests (phone,created_at) VALUES (?,?)").bind(phone, now()).run(); const ad = await DB.prepare("SELECT id FROM users WHERE role='super_admin'").all(); await notify(env, ad.results.map(x => x.id), "Password reset requested", "Mobile " + phone + " asked to reset their password", "#/users"); return J({ ok: true, sms: false }); }
    const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    await DB.prepare("INSERT OR REPLACE INTO otps (phone,code_hash,expires,tries) VALUES (?,?,?,0)").bind(phone, await sha(phone + code), now() + 10 * 60000).run();
    await sendSms(env, phone, `Your Zestseva verification code is ${code}. It expires in 10 minutes.`); return J({ ok: true, sms: true });
  }
  if (p === "/api/auth/reset" && M === "POST") {
    const b = await body(req), phone = cleanPhone(b.phone), o = await DB.prepare("SELECT * FROM otps WHERE phone=?").bind(phone).first();
    if (!o || o.expires < now() || o.tries >= 5) fail(400, "Code expired — request a new one");
    if ((await sha(phone + String(b.code || "").trim())) !== o.code_hash) { await DB.prepare("UPDATE otps SET tries=tries+1 WHERE phone=?").bind(phone).run(); fail(400, "Wrong code"); }
    if (String(b.password || "").length < 6) fail(400, "Password must be at least 6 characters");
    const salt = rand(12); await DB.prepare("UPDATE users SET pass_hash=?, salt=? WHERE phone=?").bind(await hashPw(b.password, salt), salt, phone).run(); await DB.prepare("DELETE FROM otps WHERE phone=?").bind(phone).run();
    return J({ ok: true });
  }

  const me = await auth(req, env), SUP = me.role === "super_admin";
  if (p === "/api/auth/logout" && M === "POST") { await DB.prepare("DELETE FROM sessions WHERE token=?").bind(await sha((req.headers.get("Authorization") || "").slice(7))).run(); return J({ ok: true }); }
  if (p === "/api/me") {
    if (M === "PUT") { const b = await body(req); const f = ["name", "lang", "city", "gotra", "veda", "skills", "photo"].filter(k => k in b); if (f.length) await DB.prepare(`UPDATE users SET ${f.map(k => k + "=?").join(",")} WHERE id=?`).bind(...f.map(k => String(b[k] ?? "").slice(0, k === "photo" ? 200000 : 500)), me.id).run();
      if (b.new_password) { if ((await hashPw(String(b.old_password || ""), me.salt)) !== me.pass_hash) fail(400, "Current password is wrong"); if (String(b.new_password).length < 6) fail(400, "Password must be at least 6 characters"); const s = rand(12); await DB.prepare("UPDATE users SET pass_hash=?, salt=? WHERE id=?").bind(await hashPw(b.new_password, s), s, me.id).run(); } }
    const u = await DB.prepare("SELECT * FROM users WHERE id=?").bind(me.id).first();
    const sp = SUP ? await DB.prepare("SELECT s.*, 'super_admin' AS my_role, 'approved' AS my_status FROM spaces s ORDER BY name").all()
      : await DB.prepare("SELECT s.*, CASE WHEN s.owner_id=?1 THEN 'space_admin' ELSE m.role END AS my_role, CASE WHEN s.owner_id=?1 THEN 'approved' ELSE m.status END AS my_status FROM spaces s LEFT JOIN members m ON m.space_id=s.id AND m.user_id=?1 WHERE s.owner_id=?1 OR m.user_id=?1 ORDER BY s.name").bind(me.id).all();
    const unread = await DB.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id=? AND read=0").bind(me.id).first();
    return J({ user: pub(u), spaces: sp.results, unread: unread.n });
  }
  if (p === "/api/me/recovery" && M === "POST") return J({ recovery_code: await setRecovery(env, me.id, me.phone) });
  if (seg[1] === "my" && seg[2] === "events" && seg[3] && !seg[4]) { const eid = +seg[3], mine = await DB.prepare("SELECT * FROM event_people WHERE event_id=? AND user_id=?").bind(eid, me.id).first();
    const e = await DB.prepare("SELECT e.*, s.name AS space_name, s.address AS space_address, s.phone AS space_phone, s.calendar, s.lat, s.lon, s.tz FROM events e JOIN spaces s ON s.id=e.space_id WHERE e.id=?").bind(eid).first(); if (!e) fail(404, "Event not found");
    if (!mine && !SUP) { const A = await access(env, me, e.space_id); if (!A.read) fail(403, "You are not part of this event"); }
    const ppl = await DB.prepare("SELECT ep.role, ep.status, u.name, u.city FROM event_people ep JOIN users u ON u.id=ep.user_id WHERE ep.event_id=?").bind(eid).all();
    const cond = e.conductor_id ? await DB.prepare("SELECT name, phone FROM users WHERE id=?").bind(e.conductor_id).first() : null;
    return J({ event: e, mine, people: ppl.results, conductor: cond }); }
  if (p === "/api/notifications") { if (M === "PUT") await DB.prepare("UPDATE notifications SET read=1 WHERE user_id=?").bind(me.id).run(); return J((await DB.prepare("SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 60").bind(me.id).all()).results); }
  if (p === "/api/my/events") return J((await DB.prepare("SELECT e.*, s.name AS space_name, ep.status AS my_status, ep.role AS my_role, ep.amount AS my_amount FROM event_people ep JOIN events e ON e.id=ep.event_id JOIN spaces s ON s.id=e.space_id WHERE ep.user_id=? ORDER BY e.date DESC LIMIT 300").bind(me.id).all()).results);
  if (seg[1] === "my" && seg[2] === "events" && seg[4] === "respond" && M === "POST") {
    const b = await body(req), st = b.status === "accepted" ? "accepted" : "declined", eid = +seg[3];
    const r = await DB.prepare("UPDATE event_people SET status=?, responded_at=? WHERE event_id=? AND user_id=?").bind(st, now(), eid, me.id).run(); if (!r.meta.changes) fail(404, "Invitation not found");
    const e = await DB.prepare("SELECT * FROM events WHERE id=?").bind(eid).first(), ad = await DB.prepare("SELECT user_id FROM members WHERE space_id=? AND status='approved' AND role IN ('space_admin','manager')").bind(e.space_id).all(), sp = await DB.prepare("SELECT owner_id FROM spaces WHERE id=?").bind(e.space_id).first();
    await notify(env, [...ad.results.map(x => x.user_id), sp.owner_id, e.created_by], `${me.name} ${st} — ${e.title}`, `${e.date} ${e.start_time || ""}`, `#/s/${e.space_id}/events/${eid}`);
    return J({ ok: true });
  }
  // People directory (for inviting): super/admins see everyone with skills; members only themselves
  if (p === "/api/people") { if (!SUP && me.role !== "admin") { const own = await DB.prepare("SELECT COUNT(*) n FROM members WHERE user_id=? AND role IN ('space_admin','manager') AND status='approved'").bind(me.id).first(); const ow = await DB.prepare("SELECT COUNT(*) n FROM spaces WHERE owner_id=?").bind(me.id).first(); if (!own.n && !ow.n) fail(403, "Not allowed"); }
    return J((await DB.prepare("SELECT id,name,phone,city,gotra,veda,skills,photo,role,status FROM users WHERE status!='blocked' ORDER BY name LIMIT 2000").all()).results); }

  // ---- super admin: users & roles
  if (seg[1] === "users") { if (!SUP) fail(403, "Only the super admin can manage users");
    if (!seg[2]) return J({ users: (await DB.prepare("SELECT id,phone,name,role,status,city,created_at FROM users ORDER BY created_at DESC").all()).results, resets: (await DB.prepare("SELECT * FROM reset_requests WHERE status='open' ORDER BY id DESC").all()).results });
    if (M === "PUT") { const b = await body(req), id = +seg[2]; if (id === me.id && b.role && b.role !== "super_admin") fail(400, "You can't remove your own super admin role");
      if (b.role && ["super_admin", "admin", "user"].includes(b.role)) await DB.prepare("UPDATE users SET role=? WHERE id=?").bind(b.role, id).run();
      if (b.status && ["active", "blocked"].includes(b.status)) await DB.prepare("UPDATE users SET status=? WHERE id=?").bind(b.status, id).run();
      if (b.password) { if (String(b.password).length < 6) fail(400, "At least 6 characters"); const s = rand(12); await DB.prepare("UPDATE users SET pass_hash=?, salt=? WHERE id=?").bind(await hashPw(b.password, s), s, id).run(); const u = await DB.prepare("SELECT phone FROM users WHERE id=?").bind(id).first(); await DB.prepare("UPDATE reset_requests SET status='done' WHERE phone=?").bind(u.phone).run(); }
      if (b.role) await notify(env, [id], "Your role changed", "You are now: " + b.role.replace("_", " "), "#/profile"); return J({ ok: true }); }
  }

  // ---- spaces
  if (p === "/api/spaces" && M === "POST") { if (!SUP && me.role !== "admin") fail(403, "Ask the super admin for the Admin role to create spaces");
    const b = await body(req); if (!b.name?.trim()) fail(400, "Give the space a name");
    const r = await DB.prepare("INSERT INTO spaces (name,kind,about,address,city,phone,lat,lon,tz,calendar,owner_id,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").bind(b.name.trim(), b.kind || "satram", b.about || "", b.address || "", b.city || "", b.phone || "", +b.lat || 17.385, +b.lon || 78.4867, +b.tz || 5.5, b.calendar || "amanta", me.id, now()).run();
    const id = r.meta.last_row_id; await DB.prepare("INSERT OR REPLACE INTO members (space_id,user_id,role,status,created_at) VALUES (?,?, 'space_admin','approved',?)").bind(id, me.id, now()).run();
    for (const [n, a, z] of [["Morning", "07:00", "09:00"], ["Mid-day", "11:00", "13:00"]]) await DB.prepare("INSERT INTO slots (space_id,name,start_time,end_time,capacity) VALUES (?,?,?,?,4)").bind(id, n, a, z).run();
    return J({ id }); }
  if (p === "/api/directory") return J((await DB.prepare("SELECT id,name,kind,city,about FROM spaces ORDER BY name").all()).results);
  if (seg[1] === "spaces" && seg[2]) {
    const sid = +seg[2], A = await access(env, me, sid), res = seg[3];
    if (res === "join" && M === "POST") { if (A.m) return J({ status: A.m.status }); await DB.prepare("INSERT INTO members (space_id,user_id,role,status,created_at) VALUES (?,?, 'member','pending',?)").bind(sid, me.id, now()).run();
      const ad = await DB.prepare("SELECT user_id FROM members WHERE space_id=? AND role='space_admin' AND status='approved'").bind(sid).all(); await notify(env, [...ad.results.map(x => x.user_id), A.sp.owner_id], "Request to join " + A.sp.name, `${me.name} (${me.phone}) wants to join`, `#/s/${sid}/members`); return J({ status: "pending" }); }
    if (!A.read) fail(403, "You don't have access to this space yet — wait for approval");
    if (!res) { if (M === "PUT") { if (!A.admin) fail(403, "Only space admins can change settings"); const b = await body(req), f = ["name", "kind", "about", "address", "city", "phone", "lat", "lon", "tz", "calendar", "settings"].filter(k => k in b);
        await DB.prepare(`UPDATE spaces SET ${f.map(k => k + "=?").join(",")} WHERE id=?`).bind(...f.map(k => k === "settings" ? JSON.stringify(b[k]) : b[k]), sid).run(); }
      if (M === "DELETE") { if (!SUP && A.sp.owner_id !== me.id) fail(403, "Only the owner or super admin can delete a space"); for (const t of ["members", "events", "customers", "departed", "bookings", "slots", "expenses"]) await DB.prepare(`DELETE FROM ${t} WHERE space_id=?`).bind(sid).run(); await DB.prepare("DELETE FROM spaces WHERE id=?").bind(sid).run(); return J({ ok: true }); }
      return J({ ...(await DB.prepare("SELECT * FROM spaces WHERE id=?").bind(sid).first()), my_role: A.role, can: { write: A.write, admin: A.admin } }); }
    if (res === "members") {
      if (M === "PUT" && seg[4]) { if (!A.admin) fail(403, "Only space admins can approve members"); const b = await body(req), uid = +seg[4];
        if (b.role && !SPACE_ROLES.includes(b.role)) fail(400, "Unknown role"); if (b.role === "space_admin" && !SUP && A.sp.owner_id !== me.id) fail(403, "Only the owner or super admin can make space admins");
        await DB.prepare("INSERT INTO members (space_id,user_id,role,status,created_at) VALUES (?,?,?,?,?) ON CONFLICT(space_id,user_id) DO UPDATE SET role=COALESCE(?,role), status=COALESCE(?,status)").bind(sid, uid, b.role || "member", b.status || "approved", now(), b.role || null, b.status || null).run();
        if (b.status) await notify(env, [uid], b.status === "approved" ? "Welcome to " + A.sp.name + " 🎉" : "Request to join " + A.sp.name, b.status === "approved" ? "Your request was approved" : "Your request was " + b.status, `#/s/${sid}`); return J({ ok: true }); }
      if (M === "DELETE" && seg[4]) { if (!A.admin) fail(403, "Not allowed"); await DB.prepare("DELETE FROM members WHERE space_id=? AND user_id=?").bind(sid, +seg[4]).run(); return J({ ok: true }); }
      return J((await DB.prepare("SELECT m.*, u.name, u.phone, u.city, u.skills, u.veda, u.photo FROM members m JOIN users u ON u.id=m.user_id WHERE m.space_id=? ORDER BY m.status DESC, u.name").bind(sid).all()).results);
    }
    if (res === "events" && seg[5] === "people") { const eid = +seg[4], e = await DB.prepare("SELECT * FROM events WHERE id=? AND space_id=?").bind(eid, sid).first(); if (!e) fail(404, "Event not found");
      if (M === "GET") return J((await DB.prepare("SELECT ep.*, u.name, u.phone, u.city, u.photo FROM event_people ep JOIN users u ON u.id=ep.user_id WHERE ep.event_id=?").bind(eid).all()).results);
      if (!A.write) fail(403, "Only admins and managers can invite people");
      if (M === "POST") { const b = await body(req), ids = (b.user_ids || []).map(Number).filter(Boolean);
        for (const uid of ids) await DB.prepare("INSERT OR IGNORE INTO event_people (event_id,user_id,role,status,amount) VALUES (?,?,?, 'invited', ?)").bind(eid, uid, b.role || "bhokta", +b.amount || +e.per_person || 0).run();
        await notify(env, ids, `Invitation: ${e.title}`, `${A.sp.name} · ${e.date} ${e.start_time || ""} · ${e.venue || ""}${(+b.amount || e.per_person) ? " · ₹" + (+b.amount || e.per_person) : ""}`, `#/invites/${eid}`); return J({ ok: true }); }
      if (M === "DELETE" && seg[6]) { await DB.prepare("DELETE FROM event_people WHERE event_id=? AND user_id=?").bind(eid, +seg[6]).run(); return J({ ok: true }); }
    }
    if (FIELDS[res]) { const F = FIELDS[res], rid = seg[4] ? +seg[4] : null;
      if (M === "GET") { if (rid) return J(await DB.prepare(`SELECT * FROM ${res} WHERE id=? AND space_id=?`).bind(rid, sid).first()); return J((await DB.prepare(`SELECT * FROM ${res} WHERE space_id=? ORDER BY ${res === "slots" ? "start_time" : res === "customers" || res === "departed" ? "name" : "date DESC"} LIMIT 5000`).bind(sid).all()).results); }
      if (!A.write) fail(403, "Your role can view but not change this");
      if (M === "DELETE" && rid) { await DB.prepare(`DELETE FROM ${res} WHERE id=? AND space_id=?`).bind(rid, sid).run(); if (res === "events") await DB.prepare("DELETE FROM event_people WHERE event_id=?").bind(rid).run(); return J({ ok: true }); }
      const b = await body(req), f = F.filter(k => k in b), vals = f.map(k => b[k] === "" ? null : b[k]);
      if (M === "POST") { const extra = ["events", "expenses"].includes(res) ? ["created_by"] : []; const r = await DB.prepare(`INSERT INTO ${res} (space_id,${[...f, ...extra, ...(res !== "slots" ? ["created_at"] : [])].join(",")}) VALUES (?,${[...f, ...extra, ...(res !== "slots" ? ["c"] : [])].map(() => "?").join(",")})`).bind(sid, ...vals, ...extra.map(() => me.id), ...(res !== "slots" ? [now()] : [])).run(); return J({ id: r.meta.last_row_id }); }
      if (M === "PUT" && rid) { await DB.prepare(`UPDATE ${res} SET ${f.map(k => k + "=?").join(",")} WHERE id=? AND space_id=?`).bind(...vals, rid, sid).run();
        if (res === "events") { const ppl = await DB.prepare("SELECT user_id FROM event_people WHERE event_id=?").bind(rid).all(), e = await DB.prepare("SELECT * FROM events WHERE id=?").bind(rid).first(); await notify(env, ppl.results.map(x => x.user_id), (e.status === "cancelled" ? "Cancelled: " : "Updated: ") + e.title, `${e.date} ${e.start_time || ""} · ${e.venue || ""}`, `#/invites/${rid}`); }
        return J({ ok: true }); }
    }
  }
  fail(404, "Not found");
}
