
import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    getDoc,
    serverTimestamp,
    query,
    where,
    doc,
    updateDoc,
    runTransaction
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


/* AUTH ELEMENTS */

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
                auth, email, password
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
                auth, email, password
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

    const result = await addDoc(
        collection(db, "items"),
        {
            type: item.type,
            name: item.name,
            location: item.location,
            description: item.description,
            ownerUid: auth.currentUser.uid,
            createdAt: serverTimestamp()
        }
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

    return snapshot.docs.map(function (document) {

        return {
            id: document.id,
            ...document.data()
        };

    });

};


/* CREATE CLAIM REQUEST */

window.finditCreateClaim = async function (item) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login before claiming an item.");
    }

    if (!item || !item.id) {
        throw new Error("Invalid item. Please refresh the page.");
    }

    const itemRef = doc(db, "items", item.id);

    // One request document per item and claimant
    const claimId = item.id + "_" + user.uid;

    const claimRef = doc(db, "claims", claimId);

    return await runTransaction(db, async function (transaction) {

        const itemSnapshot = await transaction.get(itemRef);

        if (!itemSnapshot.exists()) {
            throw new Error("This item no longer exists.");
        }

        const itemData = itemSnapshot.data();

        if (itemData.type !== "found") {
            throw new Error("Only found items can be claimed.");
        }

        if (itemData.ownerUid === user.uid) {
            throw new Error("You cannot claim your own item.");
        }

        const claimSnapshot = await transaction.get(claimRef);

        if (claimSnapshot.exists()) {

            const oldStatus = claimSnapshot.data().status;

            if (oldStatus === "pending") {
                throw new Error("You already have a pending request for this item.");
            }

            if (oldStatus === "accepted") {
                throw new Error("Your claim for this item has already been accepted.");
            }

        }

        const claimData = {
            itemId: item.id,
            itemName: itemData.name,
            claimantUid: user.uid,
            claimantName: user.displayName || "User",
            ownerUid: itemData.ownerUid,
            status: "pending",
            createdAt: serverTimestamp()
        };

        transaction.set(claimRef, claimData);

        return claimId;

    });

};


/* LOAD MY CLAIMS */

window.finditLoadMyClaims = async function () {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login to view claim requests.");
    }

    const claimsCollection = collection(db, "claims");

    const sentQuery = query(
        claimsCollection,
        where("claimantUid", "==", user.uid)
    );

    const receivedQuery = query(
        claimsCollection,
        where("ownerUid", "==", user.uid)
    );

    const [sentSnapshot, receivedSnapshot] = await Promise.all([

        getDocs(sentQuery),
        getDocs(receivedQuery)

    ]);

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


/* ACCEPT / REJECT CLAIM */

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

    const claimRef = doc(db, "claims", claimId);

    await runTransaction(db, async function (transaction) {

        const claimSnapshot = await transaction.get(claimRef);

        if (!claimSnapshot.exists()) {
            throw new Error("Claim request not found.");
        }

        const claimData = claimSnapshot.data();

        if (claimData.ownerUid !== user.uid) {
            throw new Error("Only the item owner can update this request.");
        }

        if (claimData.status !== "pending") {
            throw new Error("This request has already been processed.");
        }

        transaction.update(claimRef, {
            status: status,
            reviewedAt: serverTimestamp()
        });

    });

    console.log("Claim status updated:", status);

    return true;

};


console.log("FindIt Claim System Ready!");
