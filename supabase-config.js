// =============================================
// SUPABASE CONFIGURATION - YEMITT TECH
// =============================================
// Get these from: Supabase Dashboard -> Project Settings -> API
const SUPABASE_URL = 'https://elhwtsceowpwqafmsndd.supabase.co';

// =============================================
// BROWSER-SAFE KEY (required - do not use secret key)
// =============================================
// IMPORTANT:
//   Using the SECRET key (sb_secret_...) in the browser is FORBIDDEN by
//   Supabase and login fails with:
//     "Forbidden use of secret API key in browser"
//
//   Use the PUBLISHABLE key instead. Get it at:
//     Supabase Dashboard -> Project Settings -> API -> Project API keys
//     -> "Publishable key"  (starts with "sb_publishable_")
//   (On older projects the "anon public" key starting with "eyJ..." also works.)
//
// 1. Copy your PUBLISHABLE (or anon) key from the dashboard.
// 2. Paste it below inside the quotes, replacing the placeholder.

const SUPABASE_KEY = "sb_publishable_Upl7wvZyQk32kfhTFd7phA_0SOEvqVq";

console.log('Supabase URL:', SUPABASE_URL);
console.log('Supabase key loaded:', !!SUPABASE_KEY);