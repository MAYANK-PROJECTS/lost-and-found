
/* ==============================
   FINDIT - SMART LOST & FOUND
   FIRESTORE VERSION
   ============================== */


/* SEARCH ITEMS */

function searchItems() {

    const searchInput = document.getElementById("searchInput");
    const search = searchInput.value.toLowerCase().trim();
    const cards = document.querySelectorAll(".item-card");

    cards.forEach(function(card) {

        const nameElement = card.querySelector("h3");
        if (!nameElement) return;

        const name = nameElement.innerText.toLowerCase();

        card.style.display = name.includes(search) ? "flex" : "none";

    });

}


/* FILTER ITEMS */

function filterItems() {

    const filter = document.getElementById("filter").value;
    const cards = document.querySelectorAll(".item-card");

    cards.forEach(function(card) {

        const type = card.getAttribute("data-type");

        card.style.display =
            (filter === "all" || filter === type)
                ? "flex"
                : "none";

    });

}


/* HERO SEARCH */

function focusSearch() {

    const searchInput = document.getElementById("searchInput");

    searchInput.focus();

    searchInput.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


/* VIEW ITEM */

function viewItem(itemName) {

    alert(
        "ITEM DETAILS\n\n" +
        "Item: " + itemName +
        "\nStatus: Reported" +
        "\n\nFindIt helps connect this item with its rightful owner."
    );

}


/* POSSIBLE MATCH */

function showMatch() {

    alert(
        "POSSIBLE MATCH FOUND!\n\n" +
        "Item: Black Wallet\n" +
        "Location: Computer Lab\n\n" +
        "Please verify ownership before claiming."
    );

}


/* REPORT LOST */

function reportLost() {

    document.getElementById("itemType").value = "lost";

    document.getElementById("reportSection").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


/* REPORT FOUND */

function reportFound() {

    document.getElementById("itemType").value = "found";

    document.getElementById("reportSection").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


/* CLAIM ITEM */

function claimItem(itemName) {

    const userName = prompt(
        "CLAIM ITEM\n\nItem: " + itemName +
        "\n\nEnter your name:"
    );

    if (!userName) return;

    alert(
        "CLAIM REQUEST NOTED!\n\n" +
        "Item: " + itemName +
        "\nName: " + userName +
        "\n\nPlease contact the school staff or item reporter " +
        "through a safe school-approved channel."
    );

}


/* SECURITY HELPERS */

function escapeHTML(text) {

    return String(text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


function escapeQuotes(text) {

    return String(text || "")
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "\\'")
        .replace(/"/g, "&quot;");

}


/* ADD ITEM CARD */

function addNewItem(type, name, location, description) {

    const itemsContainer = document.getElementById("itemsContainer");

    if (!itemsContainer) return;

    const card = document.createElement("div");

    card.className = "item-card";
    card.setAttribute("data-type", type);

    const statusText = type === "lost" ? "Lost" : "Found";
    const statusIcon = type === "lost" ? "🔴" : "🟢";
    const itemIcon = type === "lost" ? "📦" : "🔎";

    let buttons =
        "<button onclick=\"viewItem('" +
        escapeQuotes(name) +
        "')\">View Details</button>";

    if (type === "found") {

        buttons +=
            "<button class=\"claim-btn\" onclick=\"claimItem('" +
            escapeQuotes(name) +
            "')\">🤝 Claim Item</button>";

    }

    card.innerHTML =

        "<div class=\"item-icon\">" +
        itemIcon +
        "</div>" +

        "<div class=\"item-info\">" +

        "<h3>" + escapeHTML(name) + "</h3>" +

        "<span class=\"status " + escapeHTML(type) + "\">" +
        statusIcon + " " + statusText +
        "</span>" +

        "<p>📍 " + escapeHTML(location) + "</p>" +

        "<p>" + escapeHTML(description) + "</p>" +

        buttons +

        "</div>";

    itemsContainer.appendChild(card);

}


/* LOAD ITEMS FROM FIRESTORE */

async function loadFirestoreItems() {

    const itemsContainer = document.getElementById("itemsContainer");

    if (!itemsContainer) return;

    try {

        if (typeof window.finditLoadItems !== "function") {
            throw new Error("Firestore connection is not ready.");
        }

        const items = await window.finditLoadItems();

        items.forEach(function(item) {

            addNewItem(
                item.type,
                item.name,
                item.location,
                item.description
            );

        });

        console.log("Firestore items loaded:", items.length);

    } catch (error) {

        console.error("Firestore loading error:", error);

        alert(
            "Could not load online items.\n" +
            "Please refresh the website and try again."
        );

    }

}


/* PAGE LOAD */

document.addEventListener("DOMContentLoaded", function() {


    /* LOAD ONLINE ITEMS */

    loadFirestoreItems();


    /* SEARCH WITH ENTER */

    const searchInput = document.getElementById("searchInput");

    if (searchInput) {

        searchInput.addEventListener("keyup", function(event) {

            if (event.key === "Enter") {
                searchItems();
            }

        });

    }


    /* REPORT FORM */

    const reportForm = document.getElementById("reportForm");

    if (reportForm) {

        reportForm.addEventListener("submit", async function(event) {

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

                alert("Please fill all required fields.");
                return;

            }


            if (
                typeof window.finditSaveItem !== "function"
            ) {

                alert("Firestore is not ready. Please refresh the page.");
                return;

            }


            try {

                alert("Submitting your report...");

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


                alert(
                    "REPORT SUBMITTED SUCCESSFULLY!\n\n" +
                    "Your " + type + " item has been saved online."
                );


                reportForm.reset();


                document.getElementById("itemsContainer")
                    .lastElementChild
                    .scrollIntoView({
                        behavior: "smooth",
                        block: "center"
                    });


            } catch (error) {

                console.error("Report submission error:", error);

                alert(
                    "REPORT FAILED!\n\n" +
                    error.message +
                    "\n\nPlease check that you are logged in."
                );

            }

        });

    }

});
