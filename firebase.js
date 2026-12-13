
import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    serverTimestamp,
    query,
    where,
    doc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";


/* FIREBASE CONFIG */

const firebaseConfig = {
    apiKey: "AIzaSyDoYJUIQTBppnUvsOpYUekUjEXddvmASPo",
    authDomain: "findit-smart-lost-found.firebaseapp.com",
    projectId: "findit-smart-lost-found",
    storageBucket: "findit-smart-lost-found.firebasestorage.app",
    messagingSenderId: "709134542050",
    appId: "1:709134542050:web:e01acb9804449a6a676abb",
    measurementId: "G-52NGP78H50"
};


/* INITIALIZE */

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

console.log("FindIt Firebase initialized!");


/* HTML ELEMENTS */

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");
const authMessage = document.getElementById("authMessage");


function showAuthMessage(message) {
    if (authMessage) {
        authMessage.textContent = message;
    }
}


/* SIGNUP */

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

            if (typeof window.updateUserInterface === "function") {
                window.updateUserInterface(result.user);
            }

            showAuthMessage("Account created successfully!");

            signupForm.reset();

        } catch (error) {

            console.error("Signup Error:", error);
            showAuthMessage("Signup Error: " + error.message);

        }

    });

}


/* LOGIN */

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

        } catch (error) {

            console.error("Login Error:", error);
            showAuthMessage("Login Error: " + error.message);

        }

    });

}


/* LOGOUT */

window.finditLogout = async function () {

    await signOut(auth);

    showAuthMessage("You have logged out successfully.");

};


/* AUTH STATE */

onAuthStateChanged(auth, function (user) {

    if (typeof window.updateUserInterface === "function") {
        window.updateUserInterface(user);
    }

});


/* SAVE ITEM */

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


/* LOAD ITEMS */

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


/* CREATE CLAIM REQUEST */

window.finditCreateClaim = async function (item) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login before claiming an item.");
    }

    if (!item || !item.id || !item.ownerUid) {
        throw new Error("This item is not available for claiming.");
    }

    if (item.type !== "found") {
        throw new Error("Only found items can be claimed.");
    }

    if (item.ownerUid === user.uid) {
        throw new Error("You cannot claim your own item.");
    }

    // Prevent duplicate pending requests
    const existingQuery = query(
        collection(db, "claims"),
        where("claimantUid", "==", user.uid),
        where("itemId", "==", item.id)
    );

    const existingRequests = await getDocs(existingQuery);

    const alreadyPending = existingRequests.docs.some(function (request) {
        return request.data().status === "pending";
    });

    if (alreadyPending) {
        throw new Error("You have already requested this item.");
    }

    const claimData = {
        itemId: item.id,
        itemName: item.name,
        claimantUid: user.uid,
        claimantName: user.displayName || "User",
        ownerUid: item.ownerUid,
        status: "pending",
        createdAt: serverTimestamp()
    };

    const result = await addDoc(
        collection(db, "claims"),
        claimData
    );

    console.log("Claim request created:", result.id);

    return result.id;

};


/* LOAD CLAIM REQUESTS */

window.finditLoadMyClaims = async function () {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login to view claim requests.");
    }

    const claimsCollection = collection(db, "claims");

    // Requests sent by the logged-in user
    const sentQuery = query(
        claimsCollection,
        where("claimantUid", "==", user.uid)
    );

    // Requests received by the logged-in user
    const receivedQuery = query(
        claimsCollection,
        where("ownerUid", "==", user.uid)
    );

    const sentSnapshot = await getDocs(sentQuery);
    const receivedSnapshot = await getDocs(receivedQuery);

    const claims = [];

    sentSnapshot.forEach(function (document) {

        claims.push({
            id: document.id,
            ...document.data(),
            requestType: "sent"
        });

    });

    receivedSnapshot.forEach(function (document) {

        claims.push({
            id: document.id,
            ...document.data(),
            requestType: "received"
        });

    });

    return claims;

};


/* ACCEPT OR REJECT CLAIM */

window.finditUpdateClaimStatus = async function (claimId, status) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login first.");
    }

    if (!["accepted", "rejected"].includes(status)) {
        throw new Error("Invalid claim status.");
    }

    if (!claimId) {
        throw new Error("Claim request ID is missing.");
    }

    await updateDoc(
        doc(db, "claims", claimId),
        {
            status: status
        }
    );

    console.log("Claim status updated:", status);

    return true;

};

