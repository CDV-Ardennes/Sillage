/** The local database (ADR 0020). Its tables are drawn in `.docs/mpd-mobile.mermaid`. */
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

const DATABASE_NAME = 'sillage.db';

/**
 * Step N takes the database from the version N to N + 1 (`PRAGMA user_version`).
 * Never change a published step: add one.
 */
const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE speed_session (
    id TEXT NOT NULL PRIMARY KEY,
    profile_id TEXT,
    boat_type TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    ended_at INTEGER NOT NULL,
    best_100m REAL,
    best_500m REAL,
    best_1000m REAL,
    best_1nm REAL
  );
  CREATE INDEX idx_speed_session_profile ON speed_session (profile_id, started_at);
  CREATE TABLE fix (
    session_id TEXT NOT NULL REFERENCES speed_session (id) ON DELETE CASCADE,
    timestamp INTEGER NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    speed REAL NOT NULL,
    accuracy REAL NOT NULL,
    PRIMARY KEY (session_id, timestamp)
  ) WITHOUT ROWID;
  `,
  // Null: the API doesn't have the session yet (ADR 0021).
  'ALTER TABLE speed_session ADD COLUMN uploaded_at INTEGER',
  // 0: the sailor took the session out of the rankings (ADR 0023).
  'ALTER TABLE speed_session ADD COLUMN ranked INTEGER NOT NULL DEFAULT 1',
  // The imports (ADR 0027). SQLite can't make a column nullable: the table of the points is built again.
  `
  ALTER TABLE speed_session ADD COLUMN source TEXT NOT NULL DEFAULT 'phone';
  CREATE TABLE new_fix (
    session_id TEXT NOT NULL REFERENCES speed_session (id) ON DELETE CASCADE,
    timestamp INTEGER NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    speed REAL NOT NULL,
    accuracy REAL,
    PRIMARY KEY (session_id, timestamp)
  ) WITHOUT ROWID;
  INSERT INTO new_fix SELECT session_id, timestamp, latitude, longitude, speed, accuracy FROM fix;
  DROP TABLE fix;
  ALTER TABLE new_fix RENAME TO fix;
  `,
  // Model of the watch, for the sessions of Garmin (ADR 0028).
  'ALTER TABLE speed_session ADD COLUMN device TEXT',
  // The deletions that the API doesn't know yet (ADR 0031).
  `
  CREATE TABLE deleted_session (
    id TEXT NOT NULL PRIMARY KEY,
    profile_id TEXT NOT NULL
  );
  `,
];

let database: SQLiteDatabase | null = null;

function migrate(db: SQLiteDatabase): void {
  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  MIGRATIONS.slice(version).forEach((step, index) => {
    db.withTransactionSync(() => {
      db.execSync(step);
      db.execSync(`PRAGMA user_version = ${version + index + 1}`);
    });
  });
}

/** Opens the database on the first call. Throws when it can't be opened: the next call tries again. */
export function getDatabase(): SQLiteDatabase {
  if (database === null) {
    const db = openDatabaseSync(DATABASE_NAME);
    try {
      db.execSync('PRAGMA journal_mode = WAL');
      // Off by default in SQLite, for each connection.
      db.execSync('PRAGMA foreign_keys = ON');
      migrate(db);
    } catch (error) {
      db.closeSync();
      throw error;
    }
    database = db;
  }

  return database;
}
