/**
 * Configurazione di "CineMatch"
 * Puoi inserire qui la tua chiave TMDB e la config Firebase Firestore,
 * oppure incollarle direttamente dal pulsante Impostazioni (⚙️) nell'app.
 */
window.BiaFilmConfig = {
  // Chiave API gratuita di TMDB (v3): https://www.themoviedb.org/settings/api
  TMDB_API_KEY: '',

  // Oggetto di configurazione Firebase Firestore (opzionale, per sync in tempo reale tra dispositivi)
  // Esempio:
  // FIREBASE_CONFIG: {
  //   apiKey: "...",
  //   authDomain: "...",
  //   projectId: "...",
  //   storageBucket: "...",
  //   messagingSenderId: "...",
  //   appId: "..."
  // }
  FIREBASE_CONFIG: null,

  // Lingua predefinita per TMDB
  LANGUAGE: 'it-IT',

  // Nomi dei due profili
  USER_A_NAME: 'Claudio',
  USER_B_NAME: 'Eusebia',
};
