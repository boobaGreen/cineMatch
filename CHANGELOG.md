# Changelog — CineDuo (Bia&Clod · privata)

Tutte le modifiche rilevanti della versione privata (`MySide/cineMatch`) sono documentate qui.
La versione mostrata nel frontend viene letta automaticamente da `package.json`.

## [2.0.0] - 2026-12-31

### Aggiunto
- **Versione nel frontend:** badge versione (`v2.0.0`) visibile nell'header sotto `Bia&Clod`, nel footer e nel modale Impostazioni, iniettata automaticamente da `package.json` tramite Vite (`__APP_VERSION__`).
- **Navigazione a 3 tab** (*Stasera*, *Esplora*, *Diario*): Watchlist (*In programma*) integrata direttamente nella Home (*Stasera*).
- **Pagina Consigliati dedicata** (Opzione C) accessibile da *Per Voi*.
- **Ricerca locale istantanea** nella tab *Diario*.
- **Presenza online in tempo reale** del partner nell'header.
- **Export / Import `v2` JSON:** esportazione separata archivio personale e backup completo stanza, con supporto all'importazione di archivi personali `v2`.

### Migliorato
- **Esplora:** barra di ricerca unificata, ordinamento **A–Z**, filtri desktop sempre visibili e nuovi mood (*Action*, *Crime*, *Fantasy*).
- **Mobile UI:** note e commenti a tutta larghezza e auto-espandibili nelle card *Watchlist* e *Diario*, wrap dei titoli lunghi (evita overflow e pulsante `X` tagliato), stelle voto impilate nel *Diario*, filtri *Diario* in griglia 2×2 senza scroll orizzontale.
- **Branding:** sottotitolo header aggiornato a **`Bia&Clod`** (rebrand frontend a **CineDuo**).
- **Header:** badge *Cloud live* nascosto salvo errori di sincronizzazione; sostituito `overflow-x-hidden` con `overflow-x-clip` per mantenere lo sticky header ancorato.
- **Diario:** rimosso il selettore data `watched_at` e il chip *Visto da uno* per schede più pulite.
