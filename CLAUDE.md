# Plotland – Arbeitsregeln (Wunsch von Ulf, 01.01.2027)

- Eine gemeinsame Welt (Insel-Stadt) für alle Spieler. Statische Seite (index.html, game.js, sprites.js, style.css, lib/) + Vercel-Funktionen in api/.
- Datenbank: Neon-Projekt „Plotland“ (sweet-cell-19370524, EU Frankfurt), Tabellen mit Präfix pl_ (db/schema.sql, nur hinzufügend ändern).
- Lokal testen: `DEV_SEED=1 npm run dev` (Arbeitsspeicher statt Datenbank), Tests: `npm test`.
- Live stellen nur mit ausdrücklicher Zustimmung von Ulf. Antworten an Ulf immer auf Deutsch, kurz.
- Spätere App (TestFlight/App Store) wie bei My Farm World als Browser-Variante: die App lädt die Website, Updates kommen über GitHub → Vercel.
