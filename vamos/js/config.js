export const BUILD_ID = '1796858901';

/* Waiting-list gate. true = the whole app sits behind the waiting-list screen.
   false = normal app. This is the only switch. */
export const WAITLIST_GATE = true;
/* the two steps in front of the waiting list: install the app, then notifications.
   Set false to drop them and land straight on the waiting list. */
export const INSTALL_STEP = true;
/* true = a small "continue in the browser" link lets a visitor past the install step */
export const INSTALL_SKIPPABLE = true;
/* the one password that lifts the gate; after it the app asks for a normal sign-in */
export const GATE_PASSWORD = 'omar1980vamos';

export const CFG = {
  SUPABASE_URL: "https://ywcwseivfsnbkttkozsd.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl3Y3dzZWl2ZnNuYmt0dGtvenNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMzczNzAsImV4cCI6MjExMTgxMzM3MH0.-oR6hlNvcWt4wjQRk1LDgpukg-CS8cEjK7Tj2Wjpp4k",
  VAPID_KEY: "BGC8a87No9rXUjkzR6O1i6MEXyEHK5HbXH6UUm1by18isE5d9cSdl1MisY58_nyb22KsWsP_BO2wUpF02-f2CEk",
  FIREBASE: { apiKey: "AIzaSyAe8ZsNisPc2Gnu3O-d9_rXV-L0mBJ9T-0", authDomain: "vamos-padel-ed577.firebaseapp.com", projectId: "vamos-padel-ed577", storageBucket: "vamos-padel-ed577.firebasestorage.app", messagingSenderId: "478749806649", appId: "1:478749806649:web:71ef2fbd5db8c4872efde8" },
  TZ: "Africa/Cairo",
  INSTAGRAM: "https://www.instagram.com/vamos_padel_academy/"
};
