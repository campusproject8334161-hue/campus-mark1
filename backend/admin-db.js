// SQLite storage for the admin area (built into Node 22.13+, nothing to install). All SQL lives here and in admin-routes.js.
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const db = new DatabaseSync(process.env.ADMIN_DB || fileURLToPath(new URL('./admin.db', import.meta.url)));
db.exec(`
CREATE TABLE IF NOT EXISTS admins(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, failures INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, admin_id INTEGER NOT NULL, seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS notices(id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', archived INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, at TEXT NOT NULL, who TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '');
`);

export const audit = (who, action, detail = '') => db.prepare('INSERT INTO audit(at,who,action,detail) VALUES(?,?,?,?)').run(new Date().toISOString(), who, action, detail);
export const hashPassword = (password, salt = randomBytes(16).toString('hex')) => ({ salt, hash: scryptSync(password, salt, 64).toString('hex') });
export const checkPassword = (password, row) => timingSafeEqual(Buffer.from(hashPassword(password, row.salt).hash, 'hex'), Buffer.from(row.hash, 'hex'));
