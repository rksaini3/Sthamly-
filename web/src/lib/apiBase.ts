// Sthamly AI web: Worker ka pata ek hi jagah. VITE_API_BASE set na ho to bhi sahi Worker chuna jaata hai.
// Ye URL secret nahi hai, browser mein pehle se dikhta hai.
const FALLBACK = "https://sthamly.rajasaini22086.workers.dev";

const fromEnv = (import.meta.env.VITE_API_BASE ?? "").trim();

export const API_BASE: string = (fromEnv || FALLBACK).replace(/\/+$/, "");