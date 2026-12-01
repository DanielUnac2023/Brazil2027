// Inicializa Firebase. Los scripts de firebase-*-compat se cargan en index.html y dejan `firebase` global.

const firebaseConfig = {
    apiKey: 'AIzaSyASnPyDR2tJswE7VyyqrIPIzmF-hn0zy1w',
    databaseURL: 'https://brazil2027-3560c-default-rtdb.firebaseio.com',
};

firebase.initializeApp(firebaseConfig);

export const auth = firebase.auth();
export const db = firebase.database();

// Solo para desarrollo: en localhost, con ?emulador, usa los emuladores locales en vez de tu Firebase real.
const enLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if (enLocal && new URLSearchParams(location.search).has('emulador')) {
    auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true });
    db.useEmulator('127.0.0.1', 9000);
}
export const TIMESTAMP = firebase.database.ServerValue.TIMESTAMP;
