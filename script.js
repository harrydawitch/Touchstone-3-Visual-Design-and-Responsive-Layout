"use strict";

const STORAGE_KEYS = {
  favorites: "northstarFavorites",
  contact: "northstarContact"
};

const PRODUCTS = [
  { id: "country-sourdough", name: "Country Sourdough", category: "Bread" },
  { id: "whole-wheat-loaf", name: "Whole Wheat Sandwich Loaf", category: "Bread" },
  { id: "butter-croissant", name: "Butter Croissant", category: "Pastry" },
  { id: "fruit-danish", name: "Seasonal Fruit Danish", category: "Pastry" },
  { id: "chocolate-cookie", name: "Chocolate Chunk Cookie", category: "Pastry" },
  { id: "honey-lemon-cake", name: "Honey Lemon Cake", category: "Cake" },
  { id: "custom-cake", name: "Custom Celebration Cake", category: "Cake" }
];

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
  }
}

function findProduct(id) {
  return PRODUCTS.find(function (product) { return product.id === id; });
}

function getFavorites() {
  const saved = readStorage(STORAGE_KEYS.favorites, []);
  if (!Array.isArray(saved)) return [];
  return saved.filter(function (id) { return findProduct(id) !== undefined; });
}

function toggleFavorite(id) {
  const favorites = getFavorites();
  const index = favorites.indexOf(id);
  if (index === -1) {
    favorites.push(id);
  } else {
    favorites.splice(index, 1);
  }
  writeStorage(STORAGE_KEYS.favorites, favorites);
  return favorites;
}

function getFavoriteNames() {
  return getFavorites().map(function (id) { return findProduct(id).name; });
}

function updateFavoriteButton(button, isSaved) {
  button.setAttribute("aria-pressed", String(isSaved));
  button.textContent = isSaved ? "Saved to my list" : "Save to my list";
}

function renderFavoriteSummary() {
  const summary = document.getElementById("saved-summary") || document.getElementById("favorite-summary");
  if (!summary) return;
  const names = getFavoriteNames();
  if (names.length === 0) {
    summary.textContent = "Tap \u201CSave as favorite\u201D on any bake to remember it for your next pre-order.";
  } else {
    summary.textContent = "Your favorites (" + names.length + "): " + names.join(", ") +
      ". We will offer them on the pre-order form.";
  }
}

function initFavorites() {
  const buttons = document.querySelectorAll(".save-btn");
  if (buttons.length === 0) return;

  const saved = getFavorites();
  buttons.forEach(function (button) {
    updateFavoriteButton(button, saved.includes(button.closest(".product").dataset.id));
    button.addEventListener("click", function () {
      const id = button.closest(".product").dataset.id;
      toggleFavorite(id);
      updateFavoriteButton(button, getFavorites().includes(id));
      renderFavoriteSummary();
    });
  });

  const clear = document.getElementById("clear-saved");
  if (clear) clear.addEventListener("click", function () {
    writeStorage(STORAGE_KEYS.favorites, []);
    buttons.forEach(function (button) { updateFavoriteButton(button, false); });
    renderFavoriteSummary();
  });

  initFilters();
  renderFavoriteSummary();
}

const VALIDATORS = {
  "name": function (value) {
    return value.trim().length < 2 ? "Please enter your full name (at least 2 characters)." : "";
  },
  "email": function (value) {
    const email = value.trim();
    if (email === "") return "Please enter your email address.";
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Enter a valid email, like name@example.com.";
  },
  "request-type": function (value) {
    return value === "" ? "Please choose a request type." : "";
  },
  "pickup-date": function (value) {
    if (value === "") return "Please choose a pickup date.";
    const chosen = new Date(value + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (chosen < today) return "Pickup date cannot be in the past.";
    if (chosen.getDay() === 1) return "We are closed on Mondays. Please choose Tuesday through Sunday.";
    return "";
  },
  "item-details": function (value) {
    return value.trim().length < 10 ? "Tell us what you would like (at least 10 characters)." : "";
  }
};

function validateField(field) {
  const check = VALIDATORS[field.id];
  if (!check) return true;
  const message = check(field.value);
  const errorBox = document.getElementById(field.id + "-error");
  if (errorBox) errorBox.textContent = message;
  field.classList.toggle("field-invalid", message !== "");
  field.setAttribute("aria-invalid", String(message !== ""));
  return message === "";
}

function clearErrors(form) {
  form.querySelectorAll(".error-message").forEach(function (box) { box.textContent = ""; });
  form.querySelectorAll(".field-invalid").forEach(function (field) {
    field.classList.remove("field-invalid");
    field.removeAttribute("aria-invalid");
  });
}

function setMinPickupDate(form) {
  const input = form.elements["pickup-date"];
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  input.min = now.getFullYear() + "-" + month + "-" + day;
}

function prefillContact(form) {
  const contact = readStorage(STORAGE_KEYS.contact, null);
  if (!contact || typeof contact !== "object") return;
  form.elements["name"].value = contact.name || "";
  form.elements["email"].value = contact.email || "";
  form.elements["remember"].checked = true;
}

function saveContact(form) {
  if (form.elements["remember"].checked) {
    writeStorage(STORAGE_KEYS.contact, {
      name: form.elements["name"].value.trim(),
      email: form.elements["email"].value.trim()
    });
  } else {
    removeStorage(STORAGE_KEYS.contact);
  }
}

function initFavoritePanel(form) {
  const panel = document.getElementById("saved-box");
  if (!panel) return;
  const names = getFavoriteNames();
  if (names.length === 0) return;

  const list = document.getElementById("saved-list");
  names.forEach(function (name) {
    const item = document.createElement("li");
    item.textContent = name;
    list.appendChild(item);
  });
  panel.hidden = false;

  document.getElementById("add-favorites").addEventListener("click", function () {
    const details = form.elements["item-details"];
    const line = "I would like: " + names.join(", ") + ".";
    if (!details.value.includes(line)) {
      details.value = details.value ? details.value + "\n" + line : line;
    }
    validateField(details);
    details.focus();
  });
}

function initContactForm() {
  const form = document.getElementById("preorder-form");
  if (!form) return;

  form.noValidate = true;
  setMinPickupDate(form);
  prefillContact(form);
  initFavoritePanel(form);

  const fields = Object.keys(VALIDATORS).map(function (id) { return form.elements[id]; });
  fields.forEach(function (field) {
    field.addEventListener("blur", function () { validateField(field); });
    field.addEventListener("input", function () {
      if (field.classList.contains("field-invalid")) validateField(field);
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const success = document.getElementById("form-success");
    success.hidden = true;

    const invalid = fields.filter(function (field) { return !validateField(field); });
    if (invalid.length > 0) {
      invalid[0].focus();
      return;
    }

    const firstName = form.elements["name"].value.trim().split(" ")[0];
    saveContact(form);
    form.reset();
    clearErrors(form);
    prefillContact(form);
    success.textContent = "Thank you, " + firstName + "! Your request was received. We reply within one business day.";
    success.hidden = false;
  });
}

function initFilters() {
  const buttons = document.querySelectorAll(".filter-btn");
  const sections = document.querySelectorAll("main > section[data-category]");
  const status = document.getElementById("filter-status");
  if (!buttons.length) return;

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      const category = button.dataset.filter;
      let visible = 0;
      buttons.forEach(function (item) { item.setAttribute("aria-pressed", String(item === button)); });
      sections.forEach(function (section) {
        const show = category === "all" || section.dataset.category === category;
        section.hidden = !show;
        if (show) visible += 1;
      });
      if (status) status.textContent = category === "all"
        ? "Showing all products."
        : "Showing " + visible + " " + category + " section" + (visible === 1 ? "." : "s.");
    });
  });
}

document.addEventListener("DOMContentLoaded", function () {
  initFavorites();
  initContactForm();
});