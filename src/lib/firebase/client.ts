"use client";

import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirebaseWebConfig } from "./config";

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

export function getFirebaseClientApp(): FirebaseApp | null {
  const config = getFirebaseWebConfig();
  if (!config) return null;

  if (cachedApp) return cachedApp;

  cachedApp = getApps().length > 0 ? getApp() : initializeApp(config);
  return cachedApp;
}

export function getFirebaseClientAuth(): Auth | null {
  if (cachedAuth) return cachedAuth;

  const app = getFirebaseClientApp();
  if (!app) return null;

  cachedAuth = getAuth(app);
  return cachedAuth;
}
