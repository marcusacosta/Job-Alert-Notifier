import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database setup
const dbPath = process.env.DATABASE_URL?.replace('sqlite:', '') || path.join(__dirname, '../../data.db');
const db = new sqlite3.Database(dbPath);

// Promisify database methods
const dbRun = promisify(db.run.bind(db));
const dbGet = promisify(db.get.bind(db));
const dbAll = promisify(db.all.bind(db));

// Initialize database schema
export async function initDatabase() {
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      phone TEXT NOT NULL,
      category TEXT NOT NULL,
      cities TEXT NOT NULL, -- JSON array of cities
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `;
  
  await dbRun(createTableSQL);
  console.log('[storage] Database initialized');
}

// Save a new subscription
export async function saveSubscription(sub) {
  const citiesJson = JSON.stringify(sub.cities);
  const now = new Date().toISOString();
  
  const sql = `
    INSERT INTO subscriptions (id, phone, category, cities, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  
  await dbRun(sql, [sub.id, sub.phone, sub.category, citiesJson, sub.createdAt || now, now]);
  return sub.id;
}

// Find subscriptions by phone number
export async function findSubscriptionsByPhone(phone) {
  const sql = `SELECT * FROM subscriptions WHERE phone = ? ORDER BY createdAt DESC`;
  const rows = await dbAll(sql, [phone]);
  
  return rows.map(row => ({
    id: row.id,
    phone: row.phone,
    category: row.category,
    cities: JSON.parse(row.cities),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  }));
}

// Find all subscriptions (for job matching)
export async function findAllSubscriptions() {
  const sql = `SELECT * FROM subscriptions ORDER BY createdAt DESC`;
  const rows = await dbAll(sql);
  
  return rows.map(row => ({
    id: row.id,
    phone: row.phone,
    category: row.category,
    cities: JSON.parse(row.cities),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  }));
}

// Update subscription (keeping for potential future use)
export async function updateSubscription(id, patch) {
  const updates = [];
  const values = [];
  
  if (patch.phone) {
    updates.push('phone = ?');
    values.push(patch.phone);
  }
  if (patch.category) {
    updates.push('category = ?');
    values.push(patch.category);
  }
  if (patch.cities) {
    updates.push('cities = ?');
    values.push(JSON.stringify(patch.cities));
  }
  
  if (updates.length === 0) {
    return false;
  }
  
  updates.push('updatedAt = ?');
  values.push(new Date().toISOString());
  values.push(id);
  
  const sql = `UPDATE subscriptions SET ${updates.join(', ')} WHERE id = ?`;
  const result = await dbRun(sql, values);
  
  return result.changes > 0;
}

// Delete subscription by ID
export async function deleteSubscription(id) {
  const sql = `DELETE FROM subscriptions WHERE id = ?`;
  const result = await dbRun(sql, [id]);
  
  return (result?.changes || result || 0) > 0;
}

// Delete all subscriptions for a phone number (for SMS "STOP" functionality)
export async function deleteSubscriptionsByPhone(phone) {
  const sql = `DELETE FROM subscriptions WHERE phone = ?`;
  const result = await dbRun(sql, [phone]);
  
  // sqlite3 returns { changes: number, lastID: number } or just the number
  return result?.changes || result || 0;
}
