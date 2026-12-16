// Local, on-device storage (IndexedDB via Dexie). Nothing here leaves the device.
import Dexie, { type Table } from 'dexie';
export interface Fav { key: string; kind: 'material' | 'profile'; label: string; at: number }
export interface Hist { id?: number; kind: 'search' | 'calc' | 'view'; label: string; route?: string; data?: unknown; at: number }
export interface Supplier { id?: number; name: string; city?: string; country?: string; contact?: string; phone?: string; email?: string; website?: string; materials?: string; payment?: string; leadTime?: string; moq?: string; notes?: string; at: number }
export interface PriceRec { id?: number; grade: string; dims?: string; condition?: string; price: number; currency: string; unit: 'kg' | 'm' | 'branch' | 'piece' | 'ton'; fxRate?: number; taxIncluded?: boolean; validUntil?: string; supplierId?: number; inquiryNo?: string; date: string; at: number }
export interface ProjectItem { name: string; drawing?: string; qty: number; material?: string; section?: string; dims?: string; massKg?: number; unitPrice?: number }
export interface Project { id?: number; name: string; customer?: string; inquiry?: string; date: string; due?: string; status: 'draft' | 'quoted' | 'won' | 'lost' | 'archived'; items: ProjectItem[]; notes?: string; revisions: { at: number; note: string; snapshot: string }[]; at: number }
export interface Note { key: string; text: string; at: number }

class MKDB extends Dexie {
  favorites!: Table<Fav, string>; history!: Table<Hist, number>; suppliers!: Table<Supplier, number>; prices!: Table<PriceRec, number>; projects!: Table<Project, number>; notes!: Table<Note, string>;
  constructor() {
    super('asaroll-metal-key');
    this.version(1).stores({ favorites: 'key, kind, at', history: '++id, kind, at', suppliers: '++id, name', prices: '++id, grade, date, supplierId', projects: '++id, name, status, at', notes: 'key' });
  }
}
export const db = new MKDB();
export async function logHistory(h: Omit<Hist, 'at' | 'id'>) {
  try { await db.history.add({ ...h, at: Date.now() }); const n = await db.history.count(); if (n > 500) { const old = await db.history.orderBy('at').limit(n - 500).primaryKeys(); await db.history.bulkDelete(old); } } catch { /* storage unavailable */ }
}
export async function exportAll() {
  return { app: 'asaroll-metal-key', version: 1, exportedAt: new Date().toISOString(),
    favorites: await db.favorites.toArray(), history: await db.history.toArray(), suppliers: await db.suppliers.toArray(), prices: await db.prices.toArray(), projects: await db.projects.toArray(), notes: await db.notes.toArray() };
}
export async function importAll(data: any) {
  if (data?.app !== 'asaroll-metal-key') throw new Error('فایل پشتیبان معتبر نیست');
  await db.transaction('rw', [db.favorites, db.history, db.suppliers, db.prices, db.projects, db.notes], async () => {
    for (const t of ['favorites', 'history', 'suppliers', 'prices', 'projects', 'notes'] as const) { if (Array.isArray(data[t])) await (db[t] as Table<any, any>).bulkPut(data[t]); }
  });
}
export async function wipeAll() { await Promise.all([db.favorites.clear(), db.history.clear(), db.suppliers.clear(), db.prices.clear(), db.projects.clear(), db.notes.clear()]); }
