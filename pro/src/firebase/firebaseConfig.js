// src/firebase/firebaseConfig.js
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth'; 
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'; 

const firebaseConfig = {
    apiKey: "AIzaSyC6aziVR2VQkyUHLxPliAxkI1k_aGiIDBQ",
    authDomain: "hypesin-recommendations.firebaseapp.com",
    projectId: "hypesin-recommendations",
    storageBucket: "hypesin-recommendations.appspot.com",
    messagingSenderId: "266257158875",
    appId: "1:266257158875:web:889167de5519117b4d72fe"
};

// src/firebase/firebaseConfig.js
// ... (All imports for initializeApp, getAuth, getFirestore, connectAuthEmulator, connectFirestoreEmulator)

// ...

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app); 
const db = getFirestore(app);

// Temporarily disabled emulators to use production database
// if (window.location.hostname === "localhost") {
//     // 🚨 ENSURE THIS LINE IS PRESENT AND CORRECT
//     connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
//     // And the Firestore line is also correct
//     connectFirestoreEmulator(db, "localhost", 8080); 
// }

export { auth, db };