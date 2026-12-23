// Copies all local data into MongoDB Atlas. Safe to run again (upserts). Local files are only read.
//   cd backend && npm install && npm run migrate
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MongoClient, GridFSBucket } from 'mongodb';

const here = p => fileURLToPath(new URL(p, import.meta.url));
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing from backend/.env');
const client = new MongoClient(process.env.MONGODB_URI);

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || 'campus');
  const put = (name, doc) => db.collection(name).replaceOne({ _id: doc._id }, doc, { upsert: true });

  // 1. Admin database: notices, events, photos, faculty, settings, timetables, admins, audit log.
  const sql = new DatabaseSync(process.env.ADMIN_DB || here('./admin.db'), { readOnly: true });
  const tables = sql.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name<>'sessions'").all();
  for (const { name } of tables) {
    const rows = sql.prepare(`SELECT * FROM "${name}"`).all();
    for (const row of rows) await put(name, { _id: row.id ?? row.key, ...row });
    console.log(`${name}: ${rows.length} local, ${await db.collection(name).countDocuments()} in Atlas`);
  }

  // 2. Uploaded images and PDFs (stored in GridFS under the same file name).
  const bucket = new GridFSBucket(db, { bucketName: 'uploads' });
  const dir = here('./uploads/');
  const files = existsSync(dir) ? readdirSync(dir) : [];
  for (const file of files) {
    if (await bucket.find({ filename: file }).hasNext()) continue;
    await new Promise((done, fail) => bucket.openUploadStream(file).on('finish', done).on('error', fail).end(readFileSync(dir + file)));
  }
  console.log(`uploads: ${files.length} local, ${await db.collection('uploads.files').countDocuments()} in Atlas`);

  // 3. Built-in website and academic data in src/data: the source text always, plus exported values when Node can load them.
  const root = here('../src/data/');
  const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.js') ? [join(d, e.name)] : []);
  for (const path of walk(root)) {
    const _id = relative(root, path).replaceAll('\\', '/');
    const doc = { _id, source: readFileSync(path, 'utf8') };
    try { doc.data = JSON.parse(JSON.stringify({ ...await import(pathToFileURL(path)) })); }
    catch (e) { console.warn(`  ${_id}: saved as source text only (${e.code || e.message})`); }
    await put('site_data', doc);
  }
  console.log(`site_data: ${await db.collection('site_data').countDocuments()} files in Atlas`);
  console.log('Migration finished.');
} finally {
  await client.close();
}
