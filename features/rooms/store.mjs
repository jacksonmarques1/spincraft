import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { makeRoomStore } from './room-store.mjs';

let db;
export function database() {
  if (db) return db;
  const file = process.env.SPINCRAFT_DB || join(process.cwd(), 'data', 'spincraft.sqlite');
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)');
  const directory = join(process.cwd(), 'migrations');
  for (const name of readdirSync(directory).filter((entry) => entry.endsWith('.sql')).sort()) {
    if (db.prepare('SELECT 1 FROM schema_migrations WHERE name=?').get(name)) continue;
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(readFileSync(join(directory, name), 'utf8'));
      db.prepare('INSERT INTO schema_migrations(name,applied_at) VALUES(?,?)').run(name, Date.now());
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  return db;
}

export function resetDatabaseForTests() { if (db) db.close(); db = undefined; }

function transaction(work) {
  const conn = database();
  conn.exec('BEGIN IMMEDIATE');
  try { const result = work(conn); conn.exec('COMMIT'); return result; }
  catch (error) { conn.exec('ROLLBACK'); throw error; }
}

export const { createRoom, joinRoom, roomState, act, revealExpiredRounds, report } = makeRoomStore(database, transaction);
