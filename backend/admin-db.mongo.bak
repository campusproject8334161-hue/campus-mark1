// MongoDB Atlas storage for the admin area. Connection settings come from backend/.env.
import { MongoClient, GridFSBucket } from 'mongodb';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing from backend/.env');
const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
export const db = client.db(process.env.MONGODB_DB || 'campus');
export const bucket = new GridFSBucket(db, { bucketName: 'uploads' });
export const col = name => db.collection(name);
export const close = () => client.close();
export const all = (name, filter = {}, sort = {}, limit = 0) => col(name).find(filter, { projection: { _id: 0 } }).sort(sort).limit(limit).toArray();

// Inserts with the next numeric id; retries if another request took it first.
export async function add(name, doc) {
  for (;;) {
    const last = await col(name).find().sort({ _id: -1 }).limit(1).next();
    const id = (Number(last?._id) || 0) + 1;
    try { await col(name).insertOne({ _id: id, id, ...doc }); return id; }
    catch (e) { if (e.code !== 11000) throw e; }
  }
}

export const audit = (who, action, detail = '') => add('audit', { at: new Date().toISOString(), who, action, detail });
export const hashPassword = (password, salt = randomBytes(16).toString('hex')) => ({ salt, hash: scryptSync(password, salt, 64).toString('hex') });
export const checkPassword = (password, row) => timingSafeEqual(Buffer.from(hashPassword(password, row.salt).hash, 'hex'), Buffer.from(row.hash, 'hex'));
