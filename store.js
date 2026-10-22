import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function normalizeUid(value) {
  if (typeof value !== 'string') throw new Error('UID harus berupa teks heksadesimal.');
  const uid = value.replaceAll(':','').replaceAll(' ','').toUpperCase();
  if (!/^(?:[0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$/.test(uid)) throw new Error('UID harus 4, 7, atau 10 byte heksadesimal.');
  return uid;
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password,salt,64).toString('hex')}`;
}

export function verifyPassword(password, hash) {
  const [salt,key] = hash.split(':');
  const actual = scryptSync(password,salt,64);
  const expected = Buffer.from(key,'hex');
  return actual.length === expected.length && timingSafeEqual(actual,expected);
}

export function openStore(path) {
  const db = typeof path === 'string' ? new DatabaseSync(path) : path;
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,username TEXT NOT NULL UNIQUE,name TEXT NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('admin','user')));
    CREATE TABLE IF NOT EXISTS cards(uid TEXT PRIMARY KEY,name TEXT);
    CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY,uid TEXT,name TEXT,allowed INTEGER,at TEXT);
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);`);
  const migrations = {
    cards: {active:'INTEGER NOT NULL DEFAULT 1',user_id:'INTEGER REFERENCES users(id)',created_at:'TEXT'},
    history: {source:"TEXT DEFAULT 'simulation'",event_id:'TEXT',reason:"TEXT DEFAULT ''",user_id:'INTEGER REFERENCES users(id)'}
  };
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const [table,columns] of Object.entries(migrations)) {
      const names = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(row=>row.name));
      for (const [name,type] of Object.entries(columns)) if(!names.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
    }
    // Legacy cards have no registration date; keep it unknown rather than invent one.
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS history_event ON history(event_id); CREATE INDEX IF NOT EXISTS history_at ON history(at); COMMIT;');
  } catch(error) { db.exec('ROLLBACK'); throw error; }
  return {
    db,
    decision(uid) {
      const card=db.prepare('SELECT * FROM cards WHERE uid=?').get(uid);
      return {uid,name:card?.name || 'Tidak dikenal',allowed:card?.active===1,reason:!card?'unknown':card.active?'accepted':'blocked'};
    },
    log(uid,allowed,source,eventId=null,reason='') {
      const card=db.prepare('SELECT name,user_id FROM cards WHERE uid=?').get(uid);
      db.prepare("INSERT OR IGNORE INTO history(uid,name,allowed,at,source,event_id,reason,user_id) VALUES(?,?,?,strftime('%Y-%m-%d %H:%M:%S','now','+7 hours'),?,?,?,?)")
        .run(uid,card?.name || 'Tidak dikenal',Number(allowed),source,eventId,reason,card?.user_id ?? null);
    },
    addCard(uid,name,userId=null) {
      db.prepare("INSERT INTO cards(uid,name,active,user_id,created_at) VALUES(?,?,1,?,strftime('%Y-%m-%d %H:%M:%S','now','+7 hours'))").run(normalizeUid(uid),name,userId);
    },
    settings() {
      return Object.fromEntries(db.prepare('SELECT * FROM settings').all().map(row=>[row.key,JSON.parse(row.value)]));
    }
  };
}
