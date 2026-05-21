// ============================================================
//  supabaseClient.js — единствен Supabase клиент за целия сайт
//  Зарежда се ПРЕДИ всички останали JS файлове на всяка страница.
// ============================================================

(function () {
  // ✅ Твоите данни от Supabase Dashboard → Project Settings → API
  const SUPABASE_URL      = "https://najqoxcfctksybtmiygr.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_Qw0eAcxS2zg6wMY__2CylA_brUT1Ams";

  if (!window.supabase) {
    console.error("supabaseClient.js: Supabase library not loaded. Add the CDN script BEFORE this file.");
    return;
  }

  // Create the client once and expose it globally as window.sb
  window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  // Legacy aliases so any file that uses window.supabaseClient still works
  window.supabaseClient = window.sb;
})();
