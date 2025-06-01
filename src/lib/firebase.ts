
// Import the functions you need from the SDKs you need
import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For a production app, you should store these in environment variables
const firebaseConfig = {
  apiKey: "AIzaSyATtxlLc3TN9TPKNZpOXperh_u6dsLizx0",
  authDomain: "stock-pilot-be4b6.firebaseapp.com",
  projectId: "stock-pilot-be4b6",
  storageBucket: "stock-pilot-be4b6.firebasestorage.app",
  messagingSenderId: "658400277001",
  appId: "1:658400277001:web:586dbf08733cdf438ebed8"
};

// Initialize Firebase
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };

