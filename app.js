
const $ = id => document.getElementById(id);

let recipes = [];
let currentIndex = 0;
let currentServings = 0;

/* Populate Recipe Selection */

function populateRecipeSelect() {
    const select = $("recipeSelect");

    select.innerHTML = "";

    // Table of Contents

    const tocOption = document.createElement("option");

    tocOption.value = 0;
    tocOption.textContent = "Table of Contents";

    select.appendChild(tocOption);

    // Recipes

    recipes.forEach((recipe, index) => {
        const option = document.createElement("option");

        option.value = index + 1;
        option.textContent = recipe.title;

        select.appendChild(option);
    });
}

/* Display Recipe */

function showRecipe(index) {
    if (index < 0 || index > recipes.length) return;

    currentIndex = index;

    currentServings = index === 0
        ? 0
        : Number(recipes[index - 1].servings) || 0;

    renderPage($("recipePage"), index);

    $("recipeSelect").value = index;

    $("pageNumber").textContent =
        `${currentIndex + 1} / ${recipes.length + 1}`;

    $("prevBtn").disabled = currentIndex === 0;
    $("nextBtn").disabled = currentIndex === recipes.length;
}

/* Render Book Page */

function renderPage(page, index) {
    const isTOC = index === 0;

    page.querySelector(".tocContent").hidden = !isTOC;
    page.querySelector(".recipeContent").hidden = isTOC;

    if (isTOC) {
        renderTOC(page);
    } else {
        renderRecipe(page, recipes[index - 1]);
    }

    page.scrollTop = 0;
}

/* Render Table of Contents */

function renderTOC(page) {
    const list = page.querySelector(".tocList");

    list.innerHTML = "";

    let currentCategory = null;

    recipes.forEach((recipe, index) => {
        const category = recipe.category || "Other";

        // Category heading

        if (category !== currentCategory) {
            const heading = document.createElement("div");

            heading.className = "tocCategory";
            heading.textContent = category;

            list.appendChild(heading);

            currentCategory = category;
        }

        // Recipe entry

        const entry = document.createElement("div");

        entry.className = "tocEntry";
        entry.dataset.index = index + 1;

        const title = document.createElement("span");
        title.textContent = recipe.title;

        const dots = document.createElement("span");
        dots.className = "tocDots";

        const number = document.createElement("span");
        number.className = "tocPageNumber";
        number.textContent = index + 2;

        entry.append(title, dots, number);

        list.appendChild(entry);
    });
}

/* Render Recipe Content */

function renderRecipe(page, recipe) {
  
    page.querySelector(".recipeContent .recipeTitle").textContent = recipe.title;

    // Recipe image

    const image = page.querySelector(".recipeImage");

    image.hidden = !recipe.image;

    if (recipe.image) {
        image.src = `images/${recipe.image}`;
        image.alt = recipe.title;
    } else {
        image.removeAttribute("src");
    }

    // Recipe information

    const info = [];

    renderServings(page, recipe, Number(recipe.servings) || 0);

    if (recipe.prepTime) {
        info.push(`Prep: ${recipe.prepTime} min`);
    }

    if (recipe.cookTime) {
        info.push(`Cook: ${recipe.cookTime} min`);
    }

    const recipeInfo = page.querySelector(".recipeInfo");

    recipeInfo.textContent = info.join(" â€¢ ");
    recipeInfo.hidden = info.length === 0;

    // Ingredients and instructions

    populateList(page.querySelector("ul"), recipe.ingredients);
    populateList(page.querySelector("ol"), recipe.instructions);

    // Notes

    const notes = page.querySelector("section:last-of-type");

    notes.hidden = !recipe.notes;
    notes.querySelector("p").textContent = recipe.notes || "";

    page.scrollTop = 0;
}

/* Render Serving Controls */

function renderServings(page, recipe, servings) {
    const control = page.querySelector(".servingsControl");

    control.hidden = !(Number(recipe.servings) > 0);

    if (control.hidden) return;

    control.querySelector(".servingsCount").textContent =
        `${servings} ${servings === 1 ? "serving" : "servings"}`;

    control.querySelector('[data-action="decrease"]').disabled =
    servings <= 1;

    control.querySelector('[data-action="half"]').disabled =
        servings / 2 < 1;
}

/* Scale Ingredient Quantity */

function scaleIngredient(ingredient, factor) {
    const fractions = {
        "?": "1/8",
        "¼": "1/4",
        "?": "1/3",
        "?": "3/8",
        "½": "1/2",
        "?": "5/8",
        "?": "2/3",
        "¾": "3/4",
        "?": "7/8"
    };

    const normalized = ingredient.replace(
        /[?¼??½??¾?]/g,
        char => " " + fractions[char]
    ).trimStart();

    const match = normalized.match(
        /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|\.\d+)(?=\s|$)(.*)$/
    );

    if (!match) return ingredient;

    const quantity = match[1].split(/\s+/)
        .reduce((total, part) => {
            if (part.includes("/")) {
                const [numerator, denominator] =
                    part.split("/").map(Number);

                return total + numerator / denominator;
            }

            return total + Number(part);
        }, 0);

    if (!Number.isFinite(quantity)) return ingredient;

    return formatQuantity(quantity * factor) + match[2];
}

/* Format Ingredient Quantity */

function formatQuantity(quantity) {
    const whole = Math.floor(quantity);
    const fraction = quantity - whole;

    const fractions = [
        [0, ""],
        [1 / 8, "1/8"],
        [1 / 4, "1/4"],
        [1 / 3, "1/3"],
        [3 / 8, "3/8"],
        [1 / 2, "1/2"],
        [5 / 8, "5/8"],
        [2 / 3, "2/3"],
        [3 / 4, "3/4"],
        [7 / 8, "7/8"],
        [1, ""]
    ];

    for (const [value, symbol] of fractions) {
        if (Math.abs(fraction - value) < 0.005) {
            if (value === 1) return String(whole + 1);
            if (value === 0) return String(whole);

            return whole ? `${whole} ${symbol}` : symbol;
        }
    }

    return String(Number(quantity.toFixed(2)));
}

/* Adjust Servings */

function adjustServings(action) {
    if (currentIndex === 0) return;

    const recipe = recipes[currentIndex - 1];
    const originalServings = Number(recipe.servings);

    if (!(originalServings > 0)) return;

    switch (action) {
        case "decrease":
            currentServings = Math.max(1, currentServings - 1);
            break;

        case "half":
            if (currentServings / 2 >= 1) {
                currentServings /= 2;
            }
            break;

        case "double":
            currentServings *= 2;
            break;

        case "increase":
            currentServings++;
            break;

        case "reset":
            currentServings = originalServings;
            break;

        default:
            return;
    }

    const factor = currentServings / originalServings;

    const ingredients = factor === 1
        ? recipe.ingredients
        : (recipe.ingredients || []).map(ingredient =>
            scaleIngredient(ingredient, factor)
        );

    renderServings($("recipePage"), recipe, currentServings);

    populateList(
        $("ingredientsList"),
        ingredients
    );
}

/* Populate List */

function populateList(list, items) {
    list.innerHTML = "";

    (items || []).forEach(item => {
        const li = document.createElement("li");

        li.textContent = item;

        list.appendChild(li);
    });
}

/* Page Navigation */

function prevRecipe() {
    animatePageTurn(-1);
}

function nextRecipe() {
    animatePageTurn(1);
}

/* Event Listeners */

$("appLogo").addEventListener("click", () => {
    if (turning || dragging || pointerId !== null) return;

    showRecipe(0);
});

$("recipePage").addEventListener("click", event => {
    if (turning || dragging || pointerId !== null) return;

    const button = event.target.closest(".servingsControl button");

    if (!button) return;

    adjustServings(button.dataset.action);
});

$("recipeSelect").addEventListener("change", event => {
    if (turning || dragging || pointerId !== null) {
        $("recipeSelect").value = currentIndex;
        return;
    }

    showRecipe(Number(event.target.value));
});

$("recipePage").addEventListener("click", event => {
    if (turning || dragging || pointerId !== null) return;

    const entry = event.target.closest(".tocEntry");

    if (!entry) return;

    showRecipe(Number(entry.dataset.index));
});

$("prevBtn").addEventListener("click", prevRecipe);
$("nextBtn").addEventListener("click", nextRecipe);

/* Keyboard Navigation */

document.addEventListener("keydown", event => {
    if (event.target.tagName === "SELECT") return;

    if (event.key === "ArrowLeft") {
        prevRecipe();
    }

    if (event.key === "ArrowRight") {
        nextRecipe();
    }
});


/* Interactive Page Turn */

const book = $("recipeBook");
const page = $("recipePage");
const adjacent = $("adjacentPage");
const shadow = $("pageShadow");

let pointerId = null;
let startX = 0;
let startY = 0;

let dragging = false;
let turning = false;
let direction = 0;
let progress = 0;

/* Prepare Adjacent Page */

function preparePageTurn(dir) {
    const index = currentIndex + dir;

    if (index < 0 || index > recipes.length) {
        return false;
    }

    direction = dir;

    renderPage(adjacent, index);

    page.style.transition = "none";
    shadow.style.transition = "none";

    page.style.transformOrigin =
        direction === 1 ? "left center" : "right center";

    shadow.style.background = direction === 1
        ? "linear-gradient(90deg, transparent 15%, #0005 100%)"
        : "linear-gradient(270deg, transparent 15%, #0005 100%)";

    book.classList.add("turning");

    return true;
}

/* Update Page Rotation */

function updatePageTurn(value) {
    progress = Math.max(0, Math.min(1, value));

    const angle = -direction * progress * 90;

    page.style.transform = `rotateY(${angle}deg)`;

    shadow.style.opacity =
        Math.sin(progress * Math.PI) * 0.55;
}

/* Complete or Cancel Page Turn */

function finishPageTurn(commit) {
    turning = true;

    page.style.transition = "transform 300ms ease-out";
    shadow.style.transition = "opacity 300ms ease-out";

    updatePageTurn(commit ? 1 : 0);

    setTimeout(() => {
        if (commit) {
            showRecipe(currentIndex + direction);
        }

        page.style.transition = "none";
        page.style.transform = "none";

        shadow.style.transition = "none";
        shadow.style.opacity = 0;

        book.classList.remove("turning");

        direction = 0;
        progress = 0;
        turning = false;

    }, 310);
}

/* Navigation Button and Keyboard Animation */

function animatePageTurn(dir) {
    if (turning || dragging || pointerId !== null) return;

    if (!preparePageTurn(dir)) return;

    updatePageTurn(0);

    void page.offsetWidth;

    finishPageTurn(true);
}

/* Pointer Down */

book.addEventListener("pointerdown", event => {
    if (event.target.closest(".servingsControl")) return;
    if (event.pointerType === "touch") return;
    if (turning || pointerId !== null) return;
    if (event.button !== 0) return;

    pointerId = event.pointerId;

    startX = event.clientX;
    startY = event.clientY;

    dragging = false;
    direction = 0;
    progress = 0;
});

/* Pointer Move */

book.addEventListener("pointermove", event => {
    if (event.pointerId !== pointerId || turning) return;

    const deltaX = event.clientX - startX;
    const deltaY = event.clientY - startY;

    if (!dragging) {
        if (Math.abs(deltaX) < 8) return;

        if (Math.abs(deltaY) >= Math.abs(deltaX)) {
            pointerId = null;
            return;
        }

        dragging = true;

        book.setPointerCapture(event.pointerId);
    }

    const dir = deltaX < 0 ? 1 : -1;

    if (dir !== direction) {
        if (!preparePageTurn(dir)) {
            updatePageTurn(0);
            return;
        }
    }

    updatePageTurn(Math.abs(deltaX) / book.clientWidth);
});

/* Pointer Release */

function releasePointer(event, cancelled = false) {
    if (event.pointerId !== pointerId) return;

    pointerId = null;

    if (dragging && direction !== 0) {
        finishPageTurn(!cancelled && progress >= 0.25);
    }

    dragging = false;
}

book.addEventListener("pointerup", event => {
    releasePointer(event);
});

book.addEventListener("pointercancel", event => {
    releasePointer(event, true);
});

book.addEventListener("lostpointercapture", event => {
    releasePointer(event, true);
});

book.addEventListener("pointerleave", event => {
    if (!dragging) {
        releasePointer(event, true);
    }
});

book.addEventListener("dragstart", event => {
    event.preventDefault();
});

/* Touch Navigation */

book.addEventListener("touchstart", event => {
    if (event.target.closest(".servingsControl")) return;
    if (turning || pointerId !== null) return;
    if (event.touches.length !== 1) return;

    pointerId = "touch";

    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;

    dragging = false;
    direction = 0;
    progress = 0;

}, { passive: true });

book.addEventListener("touchmove", event => {
    if (pointerId !== "touch" || turning) return;
    if (event.touches.length !== 1) return;

    const deltaX = event.touches[0].clientX - startX;
    const deltaY = event.touches[0].clientY - startY;

    if (!dragging) {
        if (Math.abs(deltaX) < 8 &&
            Math.abs(deltaY) < 8) return;

        if (Math.abs(deltaY) >= Math.abs(deltaX)) {
            pointerId = null;
            return;
        }

        dragging = true;
    }

    if (event.cancelable) {
        event.preventDefault();
    }

    const dir = deltaX < 0 ? 1 : -1;

    if (dir !== direction) {
        if (!preparePageTurn(dir)) {
            updatePageTurn(0);
            return;
        }
    }

    updatePageTurn(Math.abs(deltaX) / book.clientWidth);

}, { passive: false });

function releaseTouch(cancelled = false) {
    if (pointerId !== "touch") return;

    pointerId = null;

    if (dragging && direction !== 0) {
        finishPageTurn(!cancelled && progress >= 0.25);
    }

    dragging = false;
}

book.addEventListener("touchend", () => {
    releaseTouch();
});

book.addEventListener("touchcancel", () => {
    releaseTouch(true);
});


/* Get and Display Application Version */

function getAppVersion() {
    navigator.serviceWorker.controller?.postMessage({
        type: "GET_VERSION"
    });
}

/* Display Received Application Version */

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", event => {
        if (event.data?.type === "APP_VERSION") {
            $("appVersion").textContent = event.data.version;
        }
    });
}

/* Service Worker */

async function startServiceWorker() {
    if (!("serviceWorker" in navigator)) return;

    let hadController = !!navigator.serviceWorker.controller;
    let reloading = false;

    navigator.serviceWorker.addEventListener(
        "controllerchange", () => {

            if (hadController && !reloading) {
                reloading = true;
                window.location.reload();
                return;
            }

            hadController = true;
            getAppVersion();
        }
    );

    try {
        const registration =
            await navigator.serviceWorker.register(
                "./service-worker.js",
                { updateViaCache: "none" }
            );

        await navigator.serviceWorker.ready;

        getAppVersion();

        // Check for updates at startup

        registration.update().catch(console.error);

        // Check again when returning to the app

        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible") {
                registration.update().catch(console.error);
            }
        });

    } catch (error) {
        console.error("Service worker error:", error);
    }
}

/* Initialization */

async function init() {
    try {
        const response = await fetch("recipes.json");

        if (!response.ok) {
            throw new Error("Unable to load recipes");
        }

        recipes = await response.json();
        
        // Sort recipes by category and title

        recipes.sort((a, b) =>
            (a.category || "Other").localeCompare(b.category || "Other") ||
            a.title.localeCompare(b.title)
        );

        // Create the adjacent page using the existing page structure

        $("adjacentPage").innerHTML = $("recipePage").innerHTML;

        $("adjacentPage").querySelectorAll("[id]").forEach(element => {
            element.removeAttribute("id");
        });

        populateRecipeSelect();

        showRecipe(0);
        
    } catch (error) {
        console.error(error);
        $("recipeTitle").textContent = "Unable to load recipes";
    }
}

/* Start Application */

init();
startServiceWorker();