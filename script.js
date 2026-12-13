
/* =====================================
   FINDIT - MAIN JAVASCRIPT
   PROFESSIONAL NOTIFICATIONS
   PRIVATE CONTACT + CLAIM + RETURN
===================================== */

let currentFilter = "all";
let loadedFirestoreIds = new Set();
let firebaseItemsLoaded = false;


/* =====================================
   NOTIFICATION HELPER
===================================== */

function showNotification(title, message, type = "success") {
    if (typeof window.showFinditNotification === "function") {
        window.showFinditNotification(title, message, type);
    } else {
        console.log(title + ": " + message);
    }
}


/* =====================================
   PAGE NAVIGATION
===================================== */

function showPage(pageName, clickedButton) {

    const pages = [
        "dashboardPage",
        "itemsPage",
        "reportPage",
        "profilePage",
        "claimsPage",
        "myReportsPage"
    ];

    pages.forEach(function (id) {
        const page = document.getElementById(id);
        if (page) page.hidden = true;
    });

    const selectedPage = document.getElementById(pageName + "Page");

    if (selectedPage) selectedPage.hidden = false;

    document.querySelectorAll(".nav-link").forEach(function (button) {
        button.classList.remove("active");
    });

    if (clickedButton) clickedButton.classList.add("active");

    if (pageName === "claims") loadClaimRequests();
    if (pageName === "myReports") loadMyReports();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


/* =====================================
   CLAIMS PAGE CREATION
===================================== */

function createClaimsPage() {

    createMyReportsPage();

    const main = document.querySelector(".main-content");
    const sidebar = document.querySelector(".sidebar");

    if (!main || !sidebar) return;
    if (document.getElementById("claimsPage")) return;

    const claimsButton = document.createElement("button");

    claimsButton.className = "nav-link";
    claimsButton.textContent = "📨 Claim Requests";

    claimsButton.addEventListener("click", function () {
        showPage("claims", claimsButton);
    });

    const sidebarBottom = sidebar.querySelector(".sidebar-bottom");

    if (sidebarBottom) {
        sidebar.insertBefore(claimsButton, sidebarBottom);
    }

    const page = document.createElement("section");

    page.id = "claimsPage";
    page.className = "page";
    page.hidden = true;

    page.innerHTML = `
        <div class="page-heading">
            <span class="badge">SMART ITEM RECOVERY</span>
            <h1>Claim Requests</h1>
            <p class="muted">
                Manage requests and track your claimed items.
            </p>
        </div>

        <div class="section-heading">
            <div>
                <h2>Received Requests</h2>
                <p class="muted">
                    Requests sent by other users for your found items.
                </p>
            </div>
        </div>

        <div id="receivedClaims" class="claim-list">
            <p class="muted">Loading requests...</p>
        </div>

        <div class="section-heading">
            <div>
                <h2>My Requests</h2>
                <p class="muted">
                    Check the status of items you have claimed.
                </p>
            </div>
        </div>

        <div id="sentClaims" class="claim-list">
            <p class="muted">Loading requests...</p>
        </div>

        <button
            type="button"
            class="btn secondary"
            id="refreshClaimsButton">
            ↻ Refresh Requests
        </button>

        <p id="claimsMessage" class="message" role="status"></p>
    `;

    main.appendChild(page);

    document.getElementById("refreshClaimsButton")
        .addEventListener("click", loadClaimRequests);
}


/* =====================================
   MY REPORTS PAGE
===================================== */

function createMyReportsPage() {

    const main = document.querySelector(".main-content");
    const sidebar = document.querySelector(".sidebar");

    if (!main || !sidebar) return;
    if (document.getElementById("myReportsPage")) return;

    const reportsButton = document.createElement("button");

    reportsButton.className = "nav-link";
    reportsButton.textContent = "📋 My Reports";

    reportsButton.addEventListener("click", function () {
        showPage("myReports", reportsButton);
    });

    const sidebarBottom = sidebar.querySelector(".sidebar-bottom");

    if (sidebarBottom) {
        sidebar.insertBefore(reportsButton, sidebarBottom);
    }

    const page = document.createElement("section");

    page.id = "myReportsPage";
    page.className = "page";
    page.hidden = true;

    page.innerHTML = `
        <div class="page-heading">
            <span class="badge">SMART ITEM RECOVERY</span>
            <h1>My Reports</h1>
            <p class="muted">
                View all the lost and found items reported by you.
            </p>
        </div>

        <div class="section-heading">
            <h2>Your Reported Items</h2>
        </div>

        <div id="myReportsContainer">
            <p class="muted">Your reports will appear here.</p>
        </div>

        <button
            type="button"
            class="btn secondary"
            id="refreshMyReports">
            ↻ Refresh Reports
        </button>

        <p id="myReportsMessage" class="message" role="status"></p>
    `;

    main.appendChild(page);

    document.getElementById("refreshMyReports")
        .addEventListener("click", loadMyReports);
}


/* =====================================
   LOAD MY REPORTS
===================================== */

async function loadMyReports() {

    const container = document.getElementById("myReportsContainer");
    const message = document.getElementById("myReportsMessage");

    if (!container) return;

    if (typeof window.finditLoadMyReports !== "function") {
        container.textContent = "Firebase is not ready.";
        return;
    }

    container.innerHTML =
        '<p class="muted">Loading your reports...</p>';

    try {

        const reports = await window.finditLoadMyReports();

        renderMyReportItems(reports);

        if (message) {
            message.textContent = "Your reports have been updated.";
        }

    } catch (error) {

        console.error("My Reports Error:", error);

        container.textContent = "Unable to load your reports.";

        if (message) message.textContent = error.message;

        showNotification(
            "Loading Failed",
            "Unable to load your reports.",
            "error"
        );
    }
}


/* =====================================
   RENDER MY REPORTS
===================================== */

function renderMyReportItems(reports) {

    const container = document.getElementById("myReportsContainer");

    if (!container) return;

    if (!Array.isArray(reports) || reports.length === 0) {

        container.innerHTML = `
            <div class="panel">
                <h3>📭 No Reports Yet</h3>
                <p class="muted">
                    Items reported by you will appear here.
                </p>
            </div>
        `;

        return;
    }

    container.innerHTML = reports.map(function (item) {

        const name = escapeHTML(item.name || "Unknown Item");
        const location = escapeHTML(item.location || "Not specified");
        const description = escapeHTML(
            item.description || "No description provided"
        );

        const type = item.type === "found" ? "found" : "lost";
        const returned = item.status === "returned";

        const status = returned
            ? "✓ Returned"
            : item.claimed === true
                ? "✓ Claimed"
                : "Active";

        const returnButton = returned
            ? `<button class="btn secondary" disabled>✓ Already Returned</button>`
            : `
                <button
                    type="button"
                    class="btn primary"
                    data-return-item-id="${escapeHTML(item.id)}">
                    ✓ Mark as Returned
                </button>
            `;

        return `
            <div class="panel claim-card">
                <span class="status ${type}">
                    ${type === "lost" ? "🔴 Lost Item" : "🟢 Found Item"}
                </span>

                <h3>${name}</h3>

                <p>📍 ${location}</p>
                <p>${description}</p>

                <p>
                    Report Status:
                    <strong>${status}</strong>
                </p>

                <div class="claim-actions">
                    ${returnButton}
                </div>
            </div>
        `;

    }).join("");
}


/* =====================================
   MARK ITEM AS RETURNED
===================================== */

async function markItemAsReturned(itemId, button) {

    if (typeof window.finditMarkAsReturned !== "function") {
        showNotification(
            "Service Unavailable",
            "Firebase return service is not ready.",
            "error"
        );
        return;
    }

    const confirmed = confirm(
        "MARK ITEM AS RETURNED\n\n" +
        "Only continue if the item has actually been handed back to its owner.\n\n" +
        "Do you want to continue?"
    );

    if (!confirmed) return;

    if (button) {
        button.disabled = true;
        button.textContent = "Updating...";
    }

    try {

        await window.finditMarkAsReturned(itemId);

        showNotification(
            "Item Returned Successfully!",
            "The item has been marked as returned.",
            "success"
        );

        await loadMyReports();

        firebaseItemsLoaded = false;
        loadedFirestoreIds.clear();

        const itemsContainer = document.getElementById("itemsContainer");

        if (itemsContainer) {
            itemsContainer.innerHTML = "";
        }

        await loadFirestoreItems();

    } catch (error) {

        console.error("Return Error:", error);

        showNotification(
            "Update Failed",
            error.message || "Unable to mark item as returned.",
            "error"
        );

        if (button) {
            button.disabled = false;
            button.textContent = "✓ Mark as Returned";
        }
    }
}


/* =====================================
   OPEN ITEMS
===================================== */

function openItems(type, clickedButton) {

    currentFilter = type;

    const heading = document.getElementById("itemsHeading");
    const filter = document.getElementById("filter");
    const search = document.getElementById("searchInput");

    if (type === "lost") {
        if (heading) heading.textContent = "Lost Items";
        if (filter) filter.value = "lost";
    }
    else if (type === "found") {
        if (heading) heading.textContent = "Found Items";
        if (filter) filter.value = "found";
    }
    else {
        if (heading) heading.textContent = "All Items";
        if (filter) filter.value = "all";
    }

    if (search) search.value = "";

    showPage("items", clickedButton);
    applyItemFilters();
}


/* =====================================
   SEARCH AND FILTER
===================================== */

function applyItemFilters() {

    const searchInput = document.getElementById("searchInput");
    const filterInput = document.getElementById("filter");
    const container = document.getElementById("itemsContainer");

    if (!container) return;

    const searchText = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const selectedType = filterInput
        ? filterInput.value
        : "all";

    const cards = container.querySelectorAll(".item-card");
    let visibleCount = 0;

    cards.forEach(function (card) {

        const name = card.querySelector("h3");
        const itemName = name ? name.textContent.toLowerCase() : "";
        const type = card.dataset.type || "";

        const matchesSearch = itemName.includes(searchText);
        const matchesType =
            selectedType === "all" || selectedType === type;

        if (matchesSearch && matchesType) {
            card.style.display = "";
            visibleCount++;
        } else {
            card.style.display = "none";
        }
    });

    const noItems = document.getElementById("noItems");

    if (noItems) noItems.hidden = visibleCount !== 0;
}

function searchItems() {
    applyItemFilters();
}

function filterItems() {
    applyItemFilters();
}


/* =====================================
   SEARCH BUTTON
===================================== */

function focusSearch() {

    showPage("items");

    const search = document.getElementById("searchInput");

    if (search) search.focus();
}


/* =====================================
   ITEM DETAILS
===================================== */

function viewItem(itemName) {

    showNotification(
        "Item Details",
        "Item: " + itemName + ". Please contact school staff for verification.",
        "success"
    );
}


/* =====================================
   POSSIBLE MATCH
===================================== */

function showMatch() {

    showNotification(
        "Possible Match Found!",
        "Please verify the matching item with school staff before claiming.",
        "success"
    );
}


/* =====================================
   CLAIM ITEM
===================================== */

async function claimItem(item) {

    if (!item || typeof item !== "object" || !item.id) {
        showNotification(
            "Demo Item",
            "This sample item cannot receive real claim requests.",
            "error"
        );
        return;
    }

    if (typeof window.finditCreateClaim !== "function") {
        showNotification(
            "Service Unavailable",
            "Firebase is not ready. Please try again.",
            "error"
        );
        return;
    }

    const confirmed = confirm(
        "CLAIM REQUEST\n\n" +
        "Item: " + item.name +
        "\n\nDo you want to send a claim request?"
    );

    if (!confirmed) return;

    try {

        await window.finditCreateClaim({
            id: item.id
        });

        showNotification(
            "Claim Request Sent!",
            "Your request has been sent successfully. Check Claim Requests for updates.",
            "success"
        );

    } catch (error) {

        console.error("Claim Error:", error);

        showNotification(
            "Claim Request Failed",
            error.message || "Unable to send your claim request.",
            "error"
        );
    }
}


/* =====================================
   REPORT LOST / FOUND
===================================== */

function reportLost() {

    showPage("report");

    const type = document.getElementById("itemType");

    if (type) type.value = "lost";
}

function reportFound() {

    showPage("report");

    const type = document.getElementById("itemType");

    if (type) type.value = "found";
}


/* =====================================
   SAFE HTML
===================================== */

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function (char) {

        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[char];
    });
}


/* =====================================
   ADD ITEM CARD
===================================== */

function addNewItem(
    type,
    name,
    location,
    description,
    itemId,
    claimed,
    returned
) {

    const container = document.getElementById("itemsContainer");

    if (!container) return;

    if (itemId && loadedFirestoreIds.has(itemId)) return;

    if (itemId) loadedFirestoreIds.add(itemId);

    const safeName = escapeHTML(name);
    const safeLocation = escapeHTML(location);
    const safeDescription = escapeHTML(description);

    const card = document.createElement("article");

    card.className = "item-card";
    card.dataset.type = type;

    if (itemId) card.dataset.itemId = itemId;

    if (returned) {
        card.dataset.returned = "true";
    }

    const claimButtonHTML = type === "found"
        ? (
            returned
                ? `<button class="claim-btn" disabled>✓ Returned</button>`
                : claimed
                    ? `<button class="claim-btn" disabled>✓ Already Claimed</button>`
                    : `<button class="claim-btn">🤝 Claim Item</button>`
        )
        : "";

    card.innerHTML = `
        <div class="item-visual">
            <div class="dynamic-item-image">📦</div>

            <span class="status ${type}">
                ${returned
                    ? "✓ Returned"
                    : type === "lost" ? "🔴 Lost" : "🟢 Found"}
            </span>
        </div>

        <div class="item-info">
            <h3>${safeName}</h3>
            <p>📍 ${safeLocation}</p>
            <p>${safeDescription}</p>

            <button class="details-button">
                View Details
            </button>

            ${claimButtonHTML}
        </div>
    `;

    card.querySelector(".details-button")
        .addEventListener("click", function () {
            viewItem(name);
        });

    const claimButton = card.querySelector(".claim-btn");

    if (claimButton && !claimed && !returned) {

        claimButton.addEventListener("click", function () {
            claimItem({
                id: itemId,
                name: name
            });
        });
    }

    container.prepend(card);
    applyItemFilters();
}


/* =====================================
   LOAD FIRESTORE ITEMS
===================================== */

async function loadFirestoreItems() {

    if (firebaseItemsLoaded) return;

    if (typeof window.finditLoadItems !== "function") return;

    try {

        const items = await window.finditLoadItems();

        if (!Array.isArray(items)) return;

        items.forEach(function (item) {

            if (!item.name || !item.type) return;

            if (item.type !== "lost" && item.type !== "found") return;

            addNewItem(
                item.type,
                item.name,
                item.location || "Location not specified",
                item.description || "No description provided",
                item.id,
                item.claimed === true,
                item.status === "returned"
            );
        });

        firebaseItemsLoaded = true;

    } catch (error) {
        console.error("FindIt loading error:", error);
    }
}


/* =====================================
   LOAD CLAIM REQUESTS
===================================== */

async function loadClaimRequests() {

    const receivedContainer = document.getElementById("receivedClaims");
    const sentContainer = document.getElementById("sentClaims");
    const message = document.getElementById("claimsMessage");

    if (!receivedContainer || !sentContainer) return;

    if (typeof window.finditLoadMyClaims !== "function") {
        receivedContainer.textContent = "Firebase is not ready.";
        sentContainer.textContent = "Firebase is not ready.";
        return;
    }

    receivedContainer.innerHTML =
        '<p class="muted">Loading received requests...</p>';

    sentContainer.innerHTML =
        '<p class="muted">Loading your requests...</p>';

    try {

        const claims = await window.finditLoadMyClaims();

        const received = claims.filter(function (claim) {
            return claim.requestType === "received";
        });

        const sent = claims.filter(function (claim) {
            return claim.requestType === "sent";
        });

        renderReceivedClaims(received);
        renderSentClaims(sent);

        if (message) message.textContent = "Requests updated successfully.";

    } catch (error) {

        console.error("Claim loading error:", error);

        receivedContainer.textContent = "Unable to load received requests.";
        sentContainer.textContent = "Unable to load your requests.";

        if (message) message.textContent = error.message;

        showNotification(
            "Unable to Load Requests",
            "Please try refreshing your claim requests.",
            "error"
        );
    }
}


/* =====================================
   ACCEPTED CONTACT BUTTON
===================================== */

function acceptedContactButton(claim) {

    if (claim.status !== "accepted") return "";

    return `
        <button
            class="btn primary"
            data-contact-claim-id="${escapeHTML(claim.id)}">
            📞 View Contact
        </button>
    `;
}


/* =====================================
   RENDER RECEIVED REQUESTS
===================================== */

function renderReceivedClaims(claims) {

    const container = document.getElementById("receivedClaims");

    if (!container) return;

    if (claims.length === 0) {

        container.innerHTML = `
            <div class="panel claim-card">
                <h3>📭 No Received Requests</h3>
                <p class="muted">
                    Requests for your found items will appear here.
                </p>
            </div>
        `;

        return;
    }

    container.innerHTML = claims.map(function (claim) {

        const name = escapeHTML(claim.claimantName || "User");
        const itemName = escapeHTML(claim.itemName || "Unknown Item");
        const status = escapeHTML(claim.status || "pending");

        const actionButtons = claim.status === "pending"
            ? `
                <button
                    class="btn primary"
                    data-claim-action="accepted"
                    data-claim-id="${escapeHTML(claim.id)}">
                    ✓ Accept
                </button>

                <button
                    class="btn secondary"
                    data-claim-action="rejected"
                    data-claim-id="${escapeHTML(claim.id)}">
                    ✕ Reject
                </button>
            `
            : acceptedContactButton(claim);

        return `
            <div class="panel claim-card">
                <h3>${itemName}</h3>
                <p>👤 Requested by: ${name}</p>

                <p>
                    Status:
                    <strong class="claim-status ${status}">
                        ${status.toUpperCase()}
                    </strong>
                </p>

                <div class="claim-actions">
                    ${actionButtons}
                </div>
            </div>
        `;

    }).join("");
}


/* =====================================
   RENDER SENT REQUESTS
===================================== */

function renderSentClaims(claims) {

    const container = document.getElementById("sentClaims");

    if (!container) return;

    if (claims.length === 0) {

        container.innerHTML = `
            <div class="panel claim-card">
                <h3>📦 No Requests Yet</h3>
                <p class="muted">
                    Items you request will appear here.
                </p>
            </div>
        `;

        return;
    }

    container.innerHTML = claims.map(function (claim) {

        const itemName = escapeHTML(claim.itemName || "Unknown Item");
        const status = escapeHTML(claim.status || "pending");

        return `
            <div class="panel claim-card">
                <h3>${itemName}</h3>

                <p>
                    Request Status:
                    <strong class="claim-status ${status}">
                        ${status.toUpperCase()}
                    </strong>
                </p>

                <div class="claim-actions">
                    ${acceptedContactButton(claim)}
                </div>
            </div>
        `;

    }).join("");
}


/* =====================================
   VIEW ACCEPTED CONTACT
===================================== */

async function viewAcceptedContact(claimId) {

    if (typeof window.finditGetAcceptedContact !== "function") {
        showNotification(
            "Contact Unavailable",
            "Contact service is not ready.",
            "error"
        );
        return;
    }

    try {

        const contact = await window.finditGetAcceptedContact(claimId);

        alert(
            "PRIVATE CONTACT DETAILS\n\n" +
            "Contact Name: " + contact.contactName +
            "\nContact Information: " + contact.contactInfo +
            "\n\nPlease use these details responsibly."
        );

    } catch (error) {

        console.error("Contact access error:", error);

        showNotification(
            "Contact Access Denied",
            error.message || "Unable to access private contact details.",
            "error"
        );
    }
}


/* =====================================
   ACCEPT / REJECT BUTTONS
===================================== */

async function updateClaimStatus(claimId, status) {

    if (typeof window.finditUpdateClaimStatus !== "function") {
        showNotification(
            "Service Unavailable",
            "Firebase is not ready.",
            "error"
        );
        return;
    }

    const actionName = status === "accepted" ? "accept" : "reject";

    const confirmed = confirm(
        "Are you sure you want to " +
        actionName +
        " this claim request?"
    );

    if (!confirmed) return;

    try {

        await window.finditUpdateClaimStatus(claimId, status);

        if (status === "accepted") {
            showNotification(
                "Claim Accepted!",
                "The claim request has been accepted successfully.",
                "success"
            );
        } else {
            showNotification(
                "Claim Rejected",
                "The claim request has been rejected.",
                "success"
            );
        }

        await loadClaimRequests();

    } catch (error) {

        console.error("Status update error:", error);

        showNotification(
            "Request Update Failed",
            error.message || "Unable to update claim request.",
            "error"
        );
    }
}


/* =====================================
   AUTHENTICATION SCREEN CONTROL
===================================== */

function updateUserInterface(user) {

    const authView = document.getElementById("authView");
    const appView = document.getElementById("appView");

    const signupForm = document.getElementById("signupForm");
    const loginForm = document.getElementById("loginForm");

    const welcomeName = document.getElementById("welcomeName");
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");

    if (!authView || !appView) return;

    if (user) {

        authView.hidden = true;
        appView.hidden = false;

        const name = user.displayName || "User";

        if (welcomeName) welcomeName.textContent = name;
        if (profileName) profileName.textContent = name;
        if (profileEmail) profileEmail.textContent = user.email || "";

        if (signupForm) signupForm.hidden = true;
        if (loginForm) loginForm.hidden = true;

        createClaimsPage();
        showPage("dashboard");
        loadFirestoreItems();

    } else {

        authView.hidden = false;
        appView.hidden = true;

        firebaseItemsLoaded = false;
        loadedFirestoreIds.clear();

        if (signupForm) signupForm.hidden = false;
        if (loginForm) loginForm.hidden = false;
    }
}


/* =====================================
   REPORT FORM AND PAGE SETUP
===================================== */

document.addEventListener("DOMContentLoaded", function () {

    const searchInput = document.getElementById("searchInput");
    const reportForm = document.getElementById("reportForm");
    const logoutButton = document.getElementById("logoutButton");

    createClaimsPage();


    /* ALL ACTION BUTTONS */

    document.addEventListener("click", function (event) {

        const actionButton = event.target.closest("[data-claim-action]");

        if (actionButton) {

            updateClaimStatus(
                actionButton.dataset.claimId,
                actionButton.dataset.claimAction
            );

            return;
        }

        const contactButton = event.target.closest("[data-contact-claim-id]");

        if (contactButton) {
            viewAcceptedContact(contactButton.dataset.contactClaimId);
            return;
        }

        const returnButton = event.target.closest("[data-return-item-id]");

        if (returnButton) {

            markItemAsReturned(
                returnButton.dataset.returnItemId,
                returnButton
            );

            return;
        }
    });


    /* SEARCH */

    if (searchInput) {
        searchInput.addEventListener("input", applyItemFilters);
    }


    /* REPORT FORM */

    if (reportForm) {

        reportForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const type = document.getElementById("itemType").value;
            const name = document.getElementById("itemName").value.trim();
            const location = document.getElementById("itemLocation").value.trim();
            const description = document.getElementById("itemDescription").value.trim();
            const contactName = document.getElementById("contactName").value.trim();
            const contactInfo = document.getElementById("contactInfo").value.trim();

            if (
                !type ||
                !name ||
                !location ||
                !description ||
                !contactName ||
                !contactInfo
            ) {
                showNotification(
                    "Missing Information",
                    "Please fill in all the required fields.",
                    "error"
                );
                return;
            }

            if (typeof window.finditSaveItem !== "function") {
                showNotification(
                    "Service Unavailable",
                    "Firebase is not ready. Please try again.",
                    "error"
                );
                return;
            }

            const submitButton = reportForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Submitting...";
            }

            try {

                const itemId = await window.finditSaveItem({

                    type: type,
                    name: name,
                    location: location,
                    description: description,
                    contactName: contactName,
                    contactInfo: contactInfo

                });

                addNewItem(
                    type,
                    name,
                    location,
                    description,
                    itemId,
                    false,
                    false
                );

                reportForm.reset();

                showNotification(
                    "Report Submitted Successfully!",
                    "Your " + type + " item report has been saved in FindIt.",
                    "success"
                );

                openItems(type);

            } catch (error) {

                console.error("Report error:", error);

                showNotification(
                    "Report Submission Failed",
                    error.message || "Unable to submit your report.",
                    "error"
                );

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "🚀 Submit Report";
                }
            }
        });
    }


    /* LOGOUT */

    if (logoutButton) {

        logoutButton.addEventListener("click", async function () {

            if (typeof window.finditLogout === "function") {

                try {
                    await window.finditLogout();
                } catch (error) {
                    console.error("Logout error:", error);

                    showNotification(
                        "Logout Failed",
                        error.message || "Unable to logout. Please try again.",
                        "error"
                    );
                }

            } else {
                showNotification(
                    "Service Unavailable",
                    "Firebase authentication is not ready.",
                    "error"
                );
            }
        });
    }


    /* ENTER KEY SEARCH */

    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Enter" &&
            document.activeElement === searchInput
        ) {
            event.preventDefault();
            searchItems();
        }
    });

});


/* =====================================
   GLOBAL FUNCTIONS
===================================== */

window.showPage = showPage;
window.openItems = openItems;
window.searchItems = searchItems;
window.filterItems = filterItems;
window.focusSearch = focusSearch;
window.viewItem = viewItem;
window.showMatch = showMatch;
window.reportLost = reportLost;
window.reportFound = reportFound;
window.updateUserInterface = updateUserInterface;


console.log("FindIt Professional Notification System Ready!");
console.log("FindIt Private Contact Interface Ready!");
console.log("FindIt Mark as Returned Interface Ready!");
