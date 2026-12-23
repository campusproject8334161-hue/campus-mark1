// Creates an admin, or resets the password of an existing one:  node create-admin.js
import readline from 'node:readline/promises';
import { Writable } from 'node:stream';
import { col, add, audit, hashPassword, close } from './admin-db.js';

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
const existing = await col('admins').findOne({ username });
if (existing) {
  await col('admins').updateOne({ _id: existing._id }, { $set: { salt, hash, failures: 0, locked_until: 0 } });
  await col('sessions').deleteMany({ admin_id: existing._id });
} else await add('admins', { username, salt, hash, failures: 0, locked_until: 0 });
await audit(username, 'password set from server console');
await close();
console.log(`\nAdmin "${username}" is ready.`);
