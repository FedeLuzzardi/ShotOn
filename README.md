# ShotOn

Diario degli scatti su pellicola. Segna ora, luogo, fotocamera, pellicola ed esposizione di ogni scatto, con una foto del posto fatta dal telefono e, dopo lo sviluppo, la scansione.

- Web app installabile, funziona offline. Nessuna dipendenza.
- I dati stanno sul dispositivo (IndexedDB) e, con un account, su Supabase: ognuno accede solo ai propri, chi gestisce può vedere quelli di tutti.
- Server: `server/setup.sql` crea tabelle, permessi e deposito foto, `server/admin.sql` nomina il gestore. Indirizzo e chiave pubblica in `js/config.js`.
- Nomi dei luoghi da OpenStreetMap (Nominatim). © OpenStreetMap contributors.
- Font Anybody e Familjen Grotesk, licenza OFL.

Test: `npm test`
