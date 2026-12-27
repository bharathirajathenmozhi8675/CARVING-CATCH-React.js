// Base URL of the backend.
// - Default (Render / local dev): the Railway backend.
// - Docker/AWS build (vite --mode aws): empty string, so the app calls /api/... on its own
//   host and nginx forwards it to the backend container.
export const API_BASE = import.meta.env.VITE_API_URL ?? "https://java-production-56027c51.up.railway.app";
