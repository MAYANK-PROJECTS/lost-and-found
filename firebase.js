
/* =====================================
   FINDIT - FIREBASE CONNECTION
   ===================================== */

import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";


import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";


import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";



/* =====================================
   FIREBASE CONFIGURATION
   ===================================== */

const firebaseConfig = {

    apiKey: "AIzaSyDoYJUIQTBppnUvsOpYUekUjEXddvmASPo",

    authDomain: "findit-smart-lost-found.firebaseapp.com",

    projectId: "findit-smart-lost-found",

    storageBucket: "findit-smart-lost-found.firebasestorage.app",

    messagingSenderId: "709134542050",

    appId: "1:709134542050:web:e01acb9804449a6a676abb",

    measurementId: "G-52NGP78H50"

};



/* =====================================
   INITIALIZE FIREBASE
   ===================================== */

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);

const auth = getAuth(app);

console.log("FindIt Firebase initialized!");



/* =====================================
   HTML ELEMENTS
   ===================================== */

const signupForm = document.getElementById("signupForm");

const loginForm = document.getElementById("loginForm");

const authMessage = document.getElementById("authMessage");



/* =====================================
   MESSAGE FUNCTION
   ===================================== */

function showAuthMessage(message) {

    if (authMessage) {
        authMessage.textContent = message;
    }

}



/* =====================================
   SIGN UP
   ===================================== */

if (signupForm) {

    signupForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const name = document.getElementById("signupName").value.trim();

        const email = document.getElementById("signupEmail").value.trim();

        const password = document.getElementById("signupPassword").value;


        try {

            showAuthMessage("Creating your account...");

            const result = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );


            await updateProfile(result.user, {
                displayName: name
            });


            showAuthMessage("Account created successfully!");

            signupForm.reset();

        }

        catch (error) {

            console.error("Signup Error:", error);

            showAuthMessage(
                "Signup Error: " + error.message
            );

        }

    });

}



/* =====================================
   LOGIN
   ===================================== */

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();

        const password = document.getElementById("loginPassword").value;


        try {

            showAuthMessage("Logging in...");

            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );


            showAuthMessage("Login successful!");

            loginForm.reset();

        }

        catch (error) {

            console.error("Login Error:", error);

            showAuthMessage(
                "Login Error: " + error.message
            );

        }

    });

}



/* =====================================
   LOGOUT
   ===================================== */

window.finditLogout = async function () {

    await signOut(auth);

    showAuthMessage("You have logged out successfully.");

};



/* =====================================
   AUTH STATE LISTENER
   ===================================== */

onAuthStateChanged(auth, function (user) {

    if (typeof window.updateUserInterface === "function") {

        window.updateUserInterface(user);

    }

});



/* =====================================
   SAVE ITEM TO FIRESTORE
   ===================================== */

window.finditSaveItem = async function (item) {

    if (!auth.currentUser) {

        throw new Error("Please login before reporting an item.");

    }


    const itemData = {

        type: item.type,

        name: item.name,

        location: item.location,

        description: item.description,

        ownerUid: auth.currentUser.uid,

        createdAt: serverTimestamp()

    };


    const result = await addDoc(
        collection(db, "items"),
        itemData
    );


    console.log("Item saved:", result.id);

    return result.id;

};



/* =====================================
   LOAD ITEMS FROM FIRESTORE
   ===================================== */

window.finditLoadItems = async function () {

    if (!auth.currentUser) {

        return [];

    }


    const snapshot = await getDocs(
        collection(db, "items")
    );


    const items = [];


    snapshot.forEach(function (document) {

        items.push({

            id: document.id,

            ...document.data()

        });

    });


    return items;

};
