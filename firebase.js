
import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";

import {
    getFirestore,
    collection,
    getDocs,
    getDoc,
    serverTimestamp,
    query,
    where,
    doc,
    runTransaction,
    writeBatch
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


/* NOTIFICATION HELPER */

function notify(title, message, type = "success") {

    if (typeof window.showFinditNotification === "function") {
        window.showFinditNotification(title, message, type);
    } else {
        const authMessage = document.getElementById("authMessage");

        if (authMessage) {
            authMessage.textContent = title + " " + message;
        }
    }
}


/* AUTH ELEMENTS */

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");
const authMessage = document.getElementById("authMessage");

function showAuthMessage(message) {
    if (authMessage) authMessage.textContent = message;
}


/* SIGNUP */

if (signupForm) {

    signupForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const name = document.getElementById("signupName").value.trim();
        const email = document.getElementById("signupEmail").value.trim();
        const password = document.getElementById("signupPassword").value;

        const button = signupForm.querySelector('button[type="submit"]');

        try {

            if (button) {
                button.disabled = true;
                button.textContent = "Creating Account...";
            }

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

            signupForm.reset();

            notify(
                "Account Created!",
                "Your FindIt account is ready.",
                "success"
            );

            showAuthMessage("Account created successfully!");

        } catch (error) {

            console.error("Signup Error:", error);

            notify(
                "Signup Failed",
                error.message,
                "error"
            );

            showAuthMessage("Signup Error: " + error.message);

        } finally {

            if (button) {
                button.disabled = false;
                button.textContent = "Sign Up";
            }
        }
    });
}


/* LOGIN */

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        const button = loginForm.querySelector('button[type="submit"]');

        try {

            if (button) {
                button.disabled = true;
                button.textContent = "Logging In...";
            }

            showAuthMessage("Logging in...");

            const result = await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            loginForm.reset();

            if (typeof window.updateUserInterface === "function") {
                window.updateUserInterface(result.user);
            }

            notify(
                "Welcome Back!",
                "You have successfully logged in.",
                "success"
            );

            showAuthMessage("Login successful!");

        } catch (error) {

            console.error("Login Error:", error);

            notify(
                "Login Failed",
                error.message,
                "error"
            );

            showAuthMessage("Login Error: " + error.message);

        } finally {

            if (button) {
                button.disabled = false;
                button.textContent = "Login";
            }
        }
    });
}


/* LOGOUT */

window.finditLogout = async function () {

    try {

        await signOut(auth);

        notify(
            "Logged Out!",
            "You have safely logged out.",
            "success"
        );

        showAuthMessage("You have logged out successfully.");

    } catch (error) {

        notify(
            "Logout Failed",
            error.message,
            "error"
        );

        throw error;
    }
};


/* AUTH STATE */

onAuthStateChanged(auth, function (user) {

    if (typeof window.updateUserInterface === "function") {
        window.updateUserInterface(user);
    }
});


/* SAVE ITEM + PRIVATE CONTACT */

window.finditSaveItem = async function (item) {

    if (!auth.currentUser) {
        throw new Error("Please login before reporting an item.");
    }

    if (
        !item ||
        !item.name ||
        !item.type ||
        !item.contactName ||
        !item.contactInfo
    ) {
        throw new Error("Please provide all item and contact details.");
    }

    const user = auth.currentUser;

    const itemRef = doc(collection(db, "items"));
    const contactRef = doc(db, "itemContacts", itemRef.id);

    const batch = writeBatch(db);

    batch.set(itemRef, {
        type: item.type,
        name: item.name,
        location: item.location,
        description: item.description,
        ownerUid: user.uid,
        createdAt: serverTimestamp()
    });

    batch.set(contactRef, {
        itemId: itemRef.id,
        ownerUid: user.uid,
        contactName: item.contactName,
        contactInfo: item.contactInfo,
        createdAt: serverTimestamp()
    });

    await batch.commit();

    console.log("Item and private contact saved:", itemRef.id);

    return itemRef.id;
};


/* LOAD ITEMS */

window.finditLoadItems = async function () {

    if (!auth.currentUser) return [];

    const snapshot = await getDocs(collection(db, "items"));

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

        if (itemData.status === "returned") {
            throw new Error("This item has already been returned.");
        }

        if (itemData.claimed === true) {
            throw new Error("This item has already been claimed.");
        }

        const claimSnapshot = await transaction.get(claimRef);

        if (claimSnapshot.exists()) {

            const oldStatus = claimSnapshot.data().status;

            if (oldStatus === "pending") {
                throw new Error("You already have a pending request.");
            }

            if (oldStatus === "accepted") {
                throw new Error("Your claim has already been accepted.");
            }
        }

        transaction.set(claimRef, {
            itemId: item.id,
            itemName: itemData.name,
            claimantUid: user.uid,
            claimantName: user.displayName || "User",
            ownerUid: itemData.ownerUid,
            status: "pending",
            createdAt: serverTimestamp()
        });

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

        if (status === "accepted") {

            const itemRef = doc(db, "items", claimData.itemId);
            const itemSnapshot = await transaction.get(itemRef);

            if (!itemSnapshot.exists()) {
                throw new Error("Item no longer exists.");
            }

            if (itemSnapshot.data().status === "returned") {
                throw new Error("This item has already been returned.");
            }

            if (itemSnapshot.data().claimed === true) {
                throw new Error("This item has already been claimed.");
            }

            transaction.update(itemRef, {
                claimed: true,
                claimedBy: claimData.claimantUid
            });
        }

        transaction.update(claimRef, {
            status: status,
            reviewedAt: serverTimestamp()
        });
    });

    console.log("Claim status updated:", status);

    return true;
};


/* GET CONTACT AFTER ACCEPTANCE */

window.finditGetAcceptedContact = async function (claimId) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login first.");
    }

    const claimRef = doc(db, "claims", claimId);
    const claimSnapshot = await getDoc(claimRef);

    if (!claimSnapshot.exists()) {
        throw new Error("Claim request not found.");
    }

    const claim = claimSnapshot.data();

    if (
        claim.status !== "accepted" ||
        (
            claim.ownerUid !== user.uid &&
            claim.claimantUid !== user.uid
        )
    ) {
        throw new Error("Contact details are not available for this request.");
    }

    const contactRef = doc(db, "itemContacts", claim.itemId);
    const contactSnapshot = await getDoc(contactRef);

    if (!contactSnapshot.exists()) {
        throw new Error("Contact details not found.");
    }

    const contact = contactSnapshot.data();

    if (contact.ownerUid !== claim.ownerUid) {
        throw new Error("Contact verification failed.");
    }

    return {
        contactName: contact.contactName,
        contactInfo: contact.contactInfo
    };
};


/* LOAD MY REPORTED ITEMS */

window.finditLoadMyReports = async function () {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login to view your reports.");
    }

    const reportsQuery = query(
        collection(db, "items"),
        where("ownerUid", "==", user.uid)
    );

    const snapshot = await getDocs(reportsQuery);

    return snapshot.docs.map(function (document) {
        return {
            id: document.id,
            ...document.data()
        };
    });
};


/* MARK ITEM AS RETURNED */

window.finditMarkAsReturned = async function (itemId) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login first.");
    }

    if (!itemId) {
        throw new Error("Invalid item ID.");
    }

    const itemRef = doc(db, "items", itemId);

    await runTransaction(db, async function (transaction) {

        const itemSnapshot = await transaction.get(itemRef);

        if (!itemSnapshot.exists()) {
            throw new Error("Item not found.");
        }

        const itemData = itemSnapshot.data();

        if (itemData.ownerUid !== user.uid) {
            throw new Error("Only the report owner can mark this item as returned.");
        }

        if (itemData.status === "returned") {
            throw new Error("This item is already marked as returned.");
        }

        transaction.update(itemRef, {
            status: "returned"
        });
    });

    console.log("Item marked as returned:", itemId);

    return true;
};


console.log("FindIt My Reports System Ready!");
console.log("FindIt Private Contact System Ready!");
console.log("FindIt Universal Notifications Firebase Ready!");
