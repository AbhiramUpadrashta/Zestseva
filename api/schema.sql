-- Zestseva database (Cloudflare D1 / SQLite). © 2026 Abhiram Upadrashta · Mr Zestaro & Co
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pass_hash TEXT NOT NULL, salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user', status TEXT NOT NULL DEFAULT 'active', lang TEXT DEFAULT 'en', city TEXT, gotra TEXT, veda TEXT, skills TEXT, photo TEXT, recovery_hash TEXT, created_at INTEGER);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS spaces (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, kind TEXT DEFAULT 'satram', about TEXT, address TEXT, city TEXT, phone TEXT,
  lat REAL DEFAULT 17.385, lon REAL DEFAULT 78.4867, tz REAL DEFAULT 5.5, calendar TEXT DEFAULT 'amanta', owner_id INTEGER, settings TEXT DEFAULT '{}', created_at INTEGER);
CREATE TABLE IF NOT EXISTS members (space_id INTEGER NOT NULL, user_id INTEGER NOT NULL, role TEXT NOT NULL DEFAULT 'member', status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER, PRIMARY KEY (space_id, user_id));
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, space_id INTEGER NOT NULL, title TEXT NOT NULL, kind TEXT, date TEXT NOT NULL, start_time TEXT, end_time TEXT,
  venue TEXT, address TEXT, map_url TEXT, conductor_id INTEGER, conductor_name TEXT, host_name TEXT, host_phone TEXT, people_needed INTEGER DEFAULT 0, per_person REAL DEFAULT 0, total_fee REAL DEFAULT 0,
  notes TEXT, status TEXT DEFAULT 'planned', created_by INTEGER, created_at INTEGER);
CREATE TABLE IF NOT EXISTS event_people (event_id INTEGER NOT NULL, user_id INTEGER NOT NULL, role TEXT DEFAULT 'bhokta', status TEXT DEFAULT 'invited', amount REAL DEFAULT 0, responded_at INTEGER, PRIMARY KEY (event_id, user_id));
CREATE TABLE IF NOT EXISTS customers (id INTEGER PRIMARY KEY AUTOINCREMENT, space_id INTEGER NOT NULL, name TEXT NOT NULL, phone TEXT, gotra TEXT, address TEXT, notes TEXT, created_at INTEGER);
CREATE TABLE IF NOT EXISTS departed (id INTEGER PRIMARY KEY AUTOINCREMENT, space_id INTEGER NOT NULL, customer_id INTEGER, name TEXT NOT NULL, relation TEXT, death_date TEXT, tithi INTEGER, month INTEGER, notes TEXT, created_at INTEGER);
CREATE TABLE IF NOT EXISTS bookings (id INTEGER PRIMARY KEY AUTOINCREMENT, space_id INTEGER NOT NULL, customer_id INTEGER, departed_id INTEGER, date TEXT NOT NULL, slot_id INTEGER, kind TEXT, amount REAL DEFAULT 0, paid REAL DEFAULT 0, status TEXT DEFAULT 'booked', notes TEXT, created_at INTEGER);
CREATE TABLE IF NOT EXISTS slots (id INTEGER PRIMARY KEY AUTOINCREMENT, space_id INTEGER NOT NULL, name TEXT NOT NULL, start_time TEXT, end_time TEXT, capacity INTEGER DEFAULT 4);
CREATE TABLE IF NOT EXISTS expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, space_id INTEGER NOT NULL, date TEXT NOT NULL, category TEXT, amount REAL NOT NULL, note TEXT, created_by INTEGER, created_at INTEGER);
CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, title TEXT, body TEXT, link TEXT, read INTEGER DEFAULT 0, created_at INTEGER);
CREATE TABLE IF NOT EXISTS otps (phone TEXT PRIMARY KEY, code_hash TEXT, expires INTEGER, tries INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS reset_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT, status TEXT DEFAULT 'open', created_at INTEGER);
CREATE INDEX IF NOT EXISTS ix_members_user ON members(user_id);
CREATE INDEX IF NOT EXISTS ix_events_space ON events(space_id, date);
CREATE INDEX IF NOT EXISTS ix_notif_user ON notifications(user_id, read);
CREATE INDEX IF NOT EXISTS ix_book_space ON bookings(space_id, date);
