const apps = new Map();
export function initializeApp(config = {}, name = "[DEFAULT]") {
  const app = { name, options: config };
  apps.set(name, app);
  return app;
}
export function getApp(name = "[DEFAULT]") {
  return apps.get(name) || initializeApp({}, name);
}
export function getApps() { return Array.from(apps.values()); }
export async function deleteApp(app) { if (app && app.name) apps.delete(app.name); }
