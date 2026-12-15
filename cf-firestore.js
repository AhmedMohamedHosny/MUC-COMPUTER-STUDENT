import { CONFIG } from "./config.js";
import { getStoredToken } from "./cf-auth.js";
const API = CONFIG.apiBaseUrl;
export const CACHE_SIZE_UNLIMITED = -1;
export function persistentLocalCache() { return {}; }
export function persistentMultipleTabManager() { return {}; }
export function memoryLocalCache() { return {}; }
export function initializeFirestore(app) { return { __kind: "db", app }; }
export function getFirestore(app) { return { __kind: "db", app }; }
export async function enableIndexedDbPersistence() {}
export async function clearIndexedDbPersistence() {}
export async function terminate() {}
export class Timestamp {
  constructor(seconds, nanoseconds = 0) { this.seconds = Number(seconds) || 0; this.nanoseconds = Number(nanoseconds) || 0; }
  toDate() { return new Date(this.toMillis()); }
  toMillis() { return this.seconds * 1000 + Math.floor(this.nanoseconds / 1e6); }
  valueOf() { return this.toMillis(); }
  static now() { return Timestamp.fromMillis(Date.now()); }
  static fromDate(d) { return Timestamp.fromMillis(d instanceof Date ? d.getTime() : Date.parse(d)); }
  static fromMillis(ms) { const n = Number(ms) || Date.now(); return new Timestamp(Math.floor(n / 1000), (n % 1000) * 1e6); }
}
export function serverTimestamp() { return { __op: "serverTimestamp" }; }
export function increment(delta) { return { __op: "increment", delta: Number(delta) || 0 }; }
export function arrayUnion(...elements) { return { __op: "arrayUnion", elements }; }
export function arrayRemove(...elements) { return { __op: "arrayRemove", elements }; }
export function deleteField() { return { __op: "deleteField" }; }
export function documentId() { return "__name__"; }
export class FieldPath { constructor(...s) { this._segments = s; } toString() { return this._segments.join('.'); } }
function genId() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const arr = new Uint8Array(20); crypto.getRandomValues(arr);
  let out = ""; for (let i = 0; i < 20; i++) out += chars[arr[i] % chars.length]; return out;
}
function splitSegs(basePath, segs) {
  const all = [];
  if (basePath) all.push(...String(basePath).split("/").filter(Boolean));
  for (const s of segs) { if (s !== undefined && s !== null && s !== "") all.push(...String(s).split("/").filter(Boolean)); }
  return all;
}
export function collection(parent, ...segments) {
  const parts = splitSegs(parent && parent.path ? parent.path : "", segments);
  const path = parts.join("/");
  return { __kind: "collection", col: path, path, id: parts[parts.length - 1] || "" };
}
export function doc(parent, ...segments) {
  if (parent && parent.__kind === "collection" && segments.length === 0) {
    const id = genId(); return { __kind: "doc", col: parent.col, id, path: parent.col + "/" + id };
  }
  const parts = splitSegs(parent && parent.path ? parent.path : "", segments);
  const id = parts.pop(); const col = parts.join("/");
  return { __kind: "doc", col, id, path: col + "/" + id };
}
export function where(field, op, value) {
  const f = typeof field === "string" ? field : (field && field._segments ? field._segments.join(".") : String(field));
  return { __constraint: "where", field: f, op, value: serializeVal(value) };
}
export function orderBy(field, direction = "asc") { return { __constraint: "orderBy", field: String(field), direction }; }
export function limit(n) { return { __constraint: "limit", value: Number(n) }; }
export function limitToLast(n) { return { __constraint: "limitToLast", value: Number(n) }; }
export function query(colRef, ...constraints) {
  const base = colRef && colRef.constraints ? [...colRef.constraints] : [];
  return { __kind: "query", col: colRef.col, path: colRef.path, constraints: [...base, ...constraints.filter(Boolean)] };
}
function serializeVal(v) {
  if (v === null || v === undefined) return v;
  if (v instanceof Timestamp) return { __type: "timestamp", seconds: v.seconds, nanoseconds: v.nanoseconds };
  if (v instanceof Date) return { __type: "timestamp", seconds: Math.floor(v.getTime() / 1000), nanoseconds: (v.getTime() % 1000) * 1e6 };
  if (Array.isArray(v)) return v.map(serializeVal);
  if (typeof v === "object") {
    if (v.__op || v.__type === "timestamp") return v;
    const out = {}; for (const [k, val] of Object.entries(v)) { if (val !== undefined) out[k] = serializeVal(val); } return out;
  }
  return v;
}
function reviveVal(v) {
  if (v === null || v === undefined) return v;
  if (Array.isArray(v)) return v.map(reviveVal);
  if (typeof v === "object") {
    if (v.__type === "timestamp") return new Timestamp(v.seconds, v.nanoseconds);
    const out = {}; for (const [k, val] of Object.entries(v)) out[k] = reviveVal(val); return out;
  }
  return v;
}
function getPathVal(obj, path) {
  if (!obj || !path) return undefined;
  return String(path).split(".").reduce((a, k) => (a && a[k] !== undefined ? a[k] : undefined), obj);
}
function makeDocSnap(col, id, rawData, existsFlag) {
  const revived = existsFlag ? reviveVal(rawData) : undefined;
  return { id, ref: { __kind: "doc", col, id, path: col + "/" + id }, exists: () => Boolean(existsFlag), data: () => revived, get: (f) => (existsFlag ? getPathVal(revived, f) : undefined) };
}
async function apiPost(endpoint, body) {
  const token = getStoredToken();
  const res = await fetch(API + endpoint, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) { const err = new Error(data.error || ("API Error " + res.status)); err.code = res.status === 403 ? "permission-denied" : "internal"; throw err; }
  return data;
}
export async function getDoc(docRef) {
  const res = await apiPost("/api/docs/get", { col: docRef.col, id: docRef.id });
  return makeDocSnap(docRef.col, docRef.id, res.data, res.exists);
}
export const getDocFromCache = getDoc;
export const getDocFromServer = getDoc;
function applyClientConstraints(list, constraints = []) {
  let arr = [...list];
  const orders = constraints.filter((c) => c.__constraint === "orderBy");
  if (orders.length > 0) {
    arr.sort((a, b) => {
      for (const o of orders) {
        const va = o.field === "__name__" ? a.id : getPathVal(a.data(), o.field);
        const vb = o.field === "__name__" ? b.id : getPathVal(b.data(), o.field);
        const na = va instanceof Timestamp ? va.toMillis() : (va ?? "");
        const nb = vb instanceof Timestamp ? vb.toMillis() : (vb ?? "");
        if (na < nb) return o.direction === "desc" ? 1 : -1;
        if (na > nb) return o.direction === "desc" ? -1 : 1;
      }
      return 0;
    });
  }
  const lim = constraints.find((c) => c.__constraint === "limit");
  if (lim && lim.value > 0) arr = arr.slice(0, lim.value);
  const limL = constraints.find((c) => c.__constraint === "limitToLast");
  if (limL && limL.value > 0) arr = arr.slice(-limL.value);
  return arr;
}
export async function getDocs(qOrCol) {
  const constraints = qOrCol.constraints || [];
  const filters = constraints.filter((c) => c.__constraint === "where").map((c) => ({ field: c.field, op: c.op, value: c.value }));
  const res = await apiPost("/api/docs/query", { col: qOrCol.col, filters });
  const finalDocs = applyClientConstraints((res.docs || []).map((d) => makeDocSnap(qOrCol.col, d.id, d.data, true)), constraints);
  return { docs: finalDocs, empty: finalDocs.length === 0, size: finalDocs.length, forEach: (cb) => finalDocs.forEach(cb), docChanges: () => finalDocs.map((d, i) => ({ type: "added", doc: d, oldIndex: -1, newIndex: i })) };
}
export const getDocsFromCache = getDocs;
export const getDocsFromServer = getDocs;
export async function getCountFromServer(qOrCol) {
  const constraints = qOrCol.constraints || [];
  const filters = constraints.filter((c) => c.__constraint === "where").map((c) => ({ field: c.field, op: c.op, value: c.value }));
  const res = await apiPost("/api/docs/query", { col: qOrCol.col, filters, countOnly: true });
  return { data: () => ({ count: Number(res.count) || 0 }) };
}
export async function setDoc(docRef, data, options = {}) {
  await apiPost("/api/docs/write", { ops: [{ type: "set", col: docRef.col, id: docRef.id, data: serializeVal(data), merge: Boolean(options && options.merge) }] });
}
export async function addDoc(colRef, data) { const ref = doc(colRef); await setDoc(ref, data); return ref; }
function normUpdate(a, more) {
  if (typeof a === "string") { const o = { [a]: more[0] }; for (let i = 1; i < more.length; i += 2) o[more[i]] = more[i + 1]; return o; }
  return a || {};
}
export async function updateDoc(docRef, a, ...more) {
  await apiPost("/api/docs/write", { ops: [{ type: "update", col: docRef.col, id: docRef.id, data: serializeVal(normUpdate(a, more)), merge: true }] });
}
export async function deleteDoc(docRef) {
  await apiPost("/api/docs/write", { ops: [{ type: "delete", col: docRef.col, id: docRef.id }] });
}
export function writeBatch() {
  const ops = [];
  return {
    set(r, d, o = {}) { ops.push({ type: "set", col: r.col, id: r.id, data: serializeVal(d), merge: Boolean(o && o.merge) }); return this; },
    update(r, a, ...m) { ops.push({ type: "update", col: r.col, id: r.id, data: serializeVal(normUpdate(a, m)), merge: true }); return this; },
    delete(r) { ops.push({ type: "delete", col: r.col, id: r.id }); return this; },
    async commit() { if (ops.length) await apiPost("/api/docs/write", { ops }); }
  };
}
export async function runTransaction(db, fn) {
  const ops = [];
  const tx = {
    async get(r) { return await getDoc(r); },
    set(r, d, o = {}) { ops.push({ type: "set", col: r.col, id: r.id, data: serializeVal(d), merge: Boolean(o && o.merge) }); return tx; },
    update(r, a, ...m) { ops.push({ type: "update", col: r.col, id: r.id, data: serializeVal(normUpdate(a, m)), merge: true }); return tx; },
    delete(r) { ops.push({ type: "delete", col: r.col, id: r.id }); return tx; }
  };
  const res = await fn(tx);
  if (ops.length) await apiPost("/api/docs/write", { ops });
  return res;
}
export function onSnapshot(target, arg2, arg3, arg4) {
  const onNext = typeof arg2 === "function" ? arg2 : (arg2 && arg2.next ? arg2.next : arg3);
  const onError = typeof arg2 === "function" ? arg3 : (arg2 && arg2.error ? arg2.error : arg4);
  let active = true, lastSig = "";
  const poll = async () => {
    if (!active || document.hidden) return;
    try {
      const snap = target.__kind === "doc" ? await getDoc(target) : await getDocs(target);
      const sig = target.__kind === "doc" ? JSON.stringify([snap.exists(), snap.data()]) : JSON.stringify(snap.docs.map((d) => [d.id, d.data()]));
      if (sig !== lastSig) { lastSig = sig; if (onNext) onNext(snap); }
    } catch (e) { if (onError) onError(e); }
  };
  poll();
  const t = setInterval(poll, 3500);
  return () => { active = false; clearInterval(t); };
}
