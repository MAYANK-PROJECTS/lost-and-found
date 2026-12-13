
/* =====================================
   FINDIT - MAIN JAVASCRIPT
   ===================================== */

let currentFilter = "all";
let loadedFirestoreIds = new Set();
let firebaseItemsLoaded = false;


/* =====================================
   PAGE NAVIGATION
   ===================================== */

function showPage(pageName, clickedButton) {

    const pages = [
        "dashboardPage",
        "itemsPage",
        "reportPage",
        "profilePage"
    ];

    pages.forEach(function (id) {
        const page = document.getElementById(id);

        if (page) {
            page.hidden = true;
        }
    });

    const selectedPage = document.getElementById(
        pageName + "Page"
    );

    if (selectedPage) {
        selectedPage.hidden = false;
    }

    document.querySelectorAll(".nav-link").forEach(function (button) {
        button.classList.remove("active");
    });

    if (clickedButton) {
        clickedButton.classList.add("active");
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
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
        heading.textContent = "Lost Items";
        filter.value = "lost";
    }

    else if (type === "found") {
        heading.textContent = "Found Items";
        filter.value = "found";
    }

    else {
        heading.textContent = "All Items";
        filter.value = "all";
    }

    if (search) {
        search.value = "";
    }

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

        const itemName = name
            ? name.textContent.toLowerCase()
            : "";

        const type = card.dataset.type || "";

        const matchesSearch = itemName.includes(searchText);

        const matchesType =
            selectedType === "all" ||
            selectedType === type;

        if (matchesSearch && matchesType) {
            card.style.display = "";
            visibleCount++;
        } else {
            card.style.display = "none";
        }

    });

    const noItems = document.getElementById("noItems");

    if (noItems) {
        noItems.hidden = visibleCount !== 0;
    }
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

    if (search) {
        search.focus();
    }
}


/* =====================================
   ITEM DETAILS
   ===================================== */

function viewItem(itemName) {

    alert(
        "ITEM DETAILS\n\n" +
        "Item: " + itemName +
        "\n\nFor more information, contact your school staff."
    );

}


/* =====================================
   POSSIBLE MATCH
   ===================================== */

function showMatch() {

    alert(
        "POSSIBLE MATCH FOUND!\n\n" +
        "FindIt has identified a possible matching item.\n\n" +
        "Please verify the item with school staff before claiming."
    );

}


/* =====================================
   CLAIM ITEM
   ===================================== */

function claimItem(itemName) {

    alert(
        "CLAIM REQUEST\n\n" +
        "Item: " + itemName +
        "\n\nPlease contact the school staff to verify ownership."
    );

}


/* =====================================
   REPORT LOST / FOUND
   ===================================== */

function reportLost() {

    showPage("report");

    const type = document.getElementById("itemType");

    if (type) {
        type.value = "lost";
    }

}


function reportFound() {

    showPage("report");

    const type = document.getElementById("itemType");

    if (type) {
        type.value = "found";
    }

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
    itemId
) {

    const container = document.getElementById("itemsContainer");

    if (!container) return;

    if (itemId && loadedFirestoreIds.has(itemId)) {
        return;
    }

    if (itemId) {
        loadedFirestoreIds.add(itemId);
    }

    const safeName = escapeHTML(name);
    const safeLocation = escapeHTML(location);
    const safeDescription = escapeHTML(description);

    const card = document.createElement("article");

    card.className = "item-card";
    card.dataset.type = type;

    card.innerHTML = `

        <div class="item-visual">

            <div class="dynamic-item-image">
                📦
            </div>

            <span class="status ${type}">
                ${type === "lost" ? "🔴 Lost" : "🟢 Found"}
            </span>

        </div>

        <div class="item-info">

            <h3>${safeName}</h3>

            <p>📍 ${safeLocation}</p>

            <p>${safeDescription}</p>

            <button class="details-button">
                View Details
            </button>

            ${
                type === "found"
                ? `<button class="claim-btn">🤝 Claim Item</button>`
                : ""
            }

        </div>

    `;

    const detailsButton = card.querySelector(".details-button");

    detailsButton.addEventListener("click", function () {
        viewItem(name);
    });

    const claimButton = card.querySelector(".claim-btn");

    if (claimButton) {
        claimButton.addEventListener("click", function () {
            claimItem(name);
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

    if (typeof window.finditLoadItems !== "function") {
        return;
    }

    try {

        const items = await window.finditLoadItems();

        if (!Array.isArray(items)) return;

        items.forEach(function (item) {

            if (!item.name || !item.type) return;

            if (item.type !== "lost" && item.type !== "found") {
                return;
            }

            addNewItem(
                item.type,
                item.name,
                item.location || "Location not specified",
                item.description || "No description provided",
                item.id
            );

        });

        firebaseItemsLoaded = true;

    }

    catch (error) {

        console.error("FindIt loading error:", error);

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

    if (user) {

        authView.hidden = true;
        appView.hidden = false;

        const name = user.displayName || "User";

        welcomeName.textContent = name;
        profileName.textContent = name;
        profileEmail.textContent = user.email || "";

        if (signupForm) signupForm.hidden = true;
        if (loginForm) loginForm.hidden = true;

        showPage("dashboard");

        loadFirestoreItems();

    }

    else {

        authView.hidden = false;
        appView.hidden = true;

        if (signupForm) signupForm.hidden = false;
        if (loginForm) loginForm.hidden = false;

    }

}


/* =====================================
   REPORT FORM
   ===================================== */

document.addEventListener("DOMContentLoaded", function () {

    const searchInput = document.getElementById("searchInput");

    const reportForm = document.getElementById("reportForm");

    const logoutButton = document.getElementById("logoutButton");


    if (searchInput) {

        searchInput.addEventListener("input", function () {
            applyItemFilters();
        });

    }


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

                alert("Please fill all the fields.");

                return;

            }


            if (
                typeof window.finditSaveItem !== "function"
            ) {

                alert("Firebase is not ready. Please try again.");

                return;

            }


            const submitButton = reportForm.querySelector(
                'button[type="submit"]'
            );

            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";


            try {

                await window.finditSaveItem({

                    type: type,
                    name: name,
                    location: location,
                    description: description

                });


                addNewItem(
                    type,
                    name,
                    location,
                    description
                );


                reportForm.reset();

                alert("Your item has been reported successfully!");

                openItems(type);

            }

            catch (error) {

                console.error("Report error:", error);

                alert(
                    "Unable to submit report.\n\n" +
                    "Please check your Firebase connection and try again."
                );

            }

            finally {

                submitButton.disabled = false;
                submitButton.textContent = "🚀 Submit Report";

            }

        });

    }


    if (logoutButton) {

        logoutButton.addEventListener("click", async function () {

            if (typeof window.finditLogout === "function") {

                try {

                    await window.finditLogout();

                }

                catch (error) {

                    console.error("Logout error:", error);

                    alert("Unable to logout. Please try again.");

                }

            }

            else {

                alert("Firebase authentication is not ready.");

            }

        });

    }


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
