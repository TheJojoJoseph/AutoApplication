import initSqlJs, { Database } from 'sql.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '../..');
const dataDir = join(projectRoot, 'data');

if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}

const dbPath = join(dataDir, 'applications.db');
let db: Database | null = null;

export async function getDatabase(): Promise<Database> {
  if (db) return db;

  const SQL = await initSqlJs();

  if (existsSync(dbPath)) {
    const buffer = readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  return db;
}

export function saveDatabase() {
  if (db) {
    const data = db.export();
    writeFileSync(dbPath, data);
  }
}

export async function initDatabase() {
  const database = await getDatabase();

  database.run(`
    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      job_title TEXT NOT NULL,
      company TEXT NOT NULL,
      job_url TEXT NOT NULL,
      method TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      email_subject TEXT,
      email_body TEXT,
      personal_message TEXT,
      sent_at DATETIME,
      error TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  database.run(`CREATE INDEX IF NOT EXISTS idx_job_url ON applications(job_url);`);
  database.run(`CREATE INDEX IF NOT EXISTS idx_status ON applications(status);`);
  database.run(`CREATE INDEX IF NOT EXISTS idx_created_at ON applications(created_at);`);

  saveDatabase();
}

export interface Application {
  id: string;
  job_title: string;
  company: string;
  job_url: string;
  method: 'email' | 'form' | 'linkedin_easy_apply';
  status: 'pending' | 'sent' | 'failed' | 'replied';
  email_subject?: string;
  email_body?: string;
  personal_message?: string;
  sent_at?: string;
  error?: string;
  created_at: string;
}
