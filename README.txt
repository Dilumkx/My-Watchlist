My Watchlist
============
Quick start (browser-only save)
  Double-click index.html. Your list is saved in this browser.

TMDB (posters + film/series search)
  Paste your "API Read Access Token" into js/config.js (TMDB_TOKEN).

Accounts + cloud save (Supabase)
  1. Create a free project at supabase.com.
  2. SQL Editor > New query > paste supabase-schema.sql > Run.
  3. Project Settings > API: copy the Project URL and the publishable (anon) key
     into js/config.js (SUPABASE_URL, SUPABASE_KEY).
  4. For easy testing, turn off "Confirm email" in Authentication > Providers > Email.
     If you keep it on, users must click the link in the email before logging in
     (set Authentication > URL Configuration > Site URL to where you host the app).
  5. Open index.html, click "Sign in" > "Create account".

The Supabase publishable key is meant to be public: the SQL rules make each
user able to read and write only their own list. The TMDB token is different:
do not publish it publicly.

Files
  index.html, css/style.css
  js/config.js    keys
  js/catalog.js   built-in film + series list
  js/app.js       app logic
  js/cloud.js     login + cloud sync
  supabase-schema.sql
