// Creates an admin, or resets the password of an existing one:  node create-admin.js
import readline from 'node:readline/promises';
import { Writable } from 'node:stream';
import { db, audit, hashPassword } from './admin-db.js';

let hide = false;
// Everything readline echoes goes through this stream, so it can be muted while the password is typed.
const output = new Writable({ write(chunk, _enc, done) { if (!hide) process.stdout.write(chunk); done(); } });
const rl = readline.createInterface({ input: process.stdin, output, terminal: true });

const username = (await rl.question('Admin username: ')).trim();
process.stdout.write('Password (10+ characters, hidden): ');
hide = true;
const password = await rl.question('');
hide = false;
rl.close();

if (!username || password.length < 10) { console.error('\nNeed a username and at least 10 characters.'); process.exit(1); }
const { salt, hash } = hashPassword(password);
db.prepare('INSERT INTO admins(username,salt,hash) VALUES(?,?,?) ON CONFLICT(username) DO UPDATE SET salt=excluded.salt, hash=excluded.hash, failures=0, locked_until=0').run(username, salt, hash);
db.prepare('DELETE FROM sessions WHERE admin_id=(SELECT id FROM admins WHERE username=?)').run(username);
audit(username, 'password set from server console');
console.log(`\nAdmin "${username}" is ready.`);
