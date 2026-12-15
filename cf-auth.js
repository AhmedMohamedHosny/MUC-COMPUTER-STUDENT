import { CONFIG } from "./config.js";
const API = CONFIG.apiBaseUrl;
const TOKEN_KEY = "muc_csai_student_jwt";
const USER_KEY = "muc_csai_student_user";
export const browserLocalPersistence = { type: "LOCAL" };
export const browserSessionPersistence = { type: "SESSION" };
export const inMemoryPersistence = { type: "NONE" };
const listeners = new Set();
function loadStoredUser() {
  try { const raw = localStorage.getItem(USER_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}
function saveSession(token, user) {
  if (token && user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
  primaryAuth.currentUser = user || null;
  listeners.forEach((cb) => { try { cb(primaryAuth.currentUser); } catch {} });
}
const primaryAuth = { currentUser: loadStoredUser() };
export function getAuth() { return primaryAuth; }
export async function setPersistence() {}
export function onAuthStateChanged(auth, callback) {
  listeners.add(callback);
  queueMicrotask(() => callback(primaryAuth.currentUser));
  return () => listeners.delete(callback);
}
export async function signInAnonymously() {
  const res = await fetch(API + "/api/auth/anon", { method: "POST" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "auth/anon-failed");
  saveSession(data.token, data.user);
  return { user: data.user };
}
export async function signOut() { saveSession(null, null); }
export async function getIdToken() { return getStoredToken(); }
