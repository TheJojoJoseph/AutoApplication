import { getDatabase, saveDatabase, Application } from './schema.js';
import { randomUUID } from 'crypto';

export async function hasApplied(jobUrl: string): Promise<boolean> {
  const db = await getDatabase();
  const result = db.exec('SELECT COUNT(*) as count FROM applications WHERE job_url = ?', [jobUrl]);

  if (result.length === 0 || result[0].values.length === 0) {
    return false;
  }

  const count = result[0].values[0][0] as number;
  return count > 0;
}

export async function createApplication(data: Omit<Application, 'id' | 'created_at' | 'status'>): Promise<string> {
  const db = await getDatabase();
  const id = randomUUID();

  db.run(
    `INSERT INTO applications (
      id, job_title, company, job_url, method, 
      email_subject, email_body, personal_message
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.job_title,
      data.company,
      data.job_url,
      data.method,
      data.email_subject || null,
      data.email_body || null,
      data.personal_message || null
    ]
  );

  saveDatabase();
  return id;
}

export async function updateApplicationStatus(
  id: string,
  status: Application['status'],
  error?: string
): Promise<void> {
  const db = await getDatabase();

  db.run(
    `UPDATE applications 
    SET status = ?, sent_at = CURRENT_TIMESTAMP, error = ?
    WHERE id = ?`,
    [status, error || null, id]
  );

  saveDatabase();
}

export async function getAllApplications(): Promise<Application[]> {
  const db = await getDatabase();
  const result = db.exec('SELECT * FROM applications ORDER BY created_at DESC');

  if (result.length === 0) {
    return [];
  }

  const columns = result[0].columns;
  const values = result[0].values;

  return values.map(row => {
    const obj: any = {};
    columns.forEach((col, idx) => {
      obj[col] = row[idx];
    });
    return obj as Application;
  });
}

export async function getApplicationStats(): Promise<{ status: string; count: number }[]> {
  const db = await getDatabase();
  const result = db.exec(`
    SELECT 
      status,
      COUNT(*) as count
    FROM applications
    GROUP BY status
  `);

  if (result.length === 0) {
    return [];
  }

  const values = result[0].values;
  return values.map(row => ({
    status: row[0] as string,
    count: row[1] as number
  }));
}

export async function getRecentApplications(limit: number = 10): Promise<Application[]> {
  const db = await getDatabase();
  const result = db.exec('SELECT * FROM applications ORDER BY created_at DESC LIMIT ?', [limit]);

  if (result.length === 0) {
    return [];
  }

  const columns = result[0].columns;
  const values = result[0].values;

  return values.map(row => {
    const obj: any = {};
    columns.forEach((col, idx) => {
      obj[col] = row[idx];
    });
    return obj as Application;
  });
}
