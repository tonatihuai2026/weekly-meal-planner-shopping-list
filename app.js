/* app.js — DOM wiring + localStorage for the Weekly Meal Planner.
 * All aggregation logic lives in lib/planner.js (pure, unit-tested). This file
 * only reads/writes state, renders it, and handles user events. */
(function () {
  "use strict";

  var P = window.MealPlanner;
  var STORAGE_KEY = "wmp:v1";

  // ---- state ---------------------------------------------------------------
  // { dishes: Dish[], week: string[] }  (week = selected dish ids)
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          dishes: Array.isArray(parsed.dishes) ? parsed.dishes : [],
          week: Array.isArray(parsed.week) ? parsed.week : []
        };
      }
    } catch (e) { /* corrupt/blocked storage → fresh start */ }
    return { dishes: [], week: [] };
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* storage full/blocked → keep working in-memory */ }
  }

  // ---- elements ------------------------------------------------------------
  var els = {
    form: document.getElementById("dish-form"),
    name: document.getElementById("dish-name"),
    ingredients: document.getElementById("dish-ingredients"),
    dishList: document.getElementById("dish-list"),
    dishEmpty: document.getElementById("dish-empty"),
    planCount: document.getElementById("plan-count"),
    clearWeek: document.getElementById("clear-week"),
    shoppingList: document.getElementById("shopping-list"),
    shoppingEmpty: document.getElementById("shopping-empty")
  };

  // ---- helpers -------------------------------------------------------------
  function inWeek(id) { return state.week.indexOf(id) !== -1; }

  function toggleWeek(id, on) {
    var i = state.week.indexOf(id);
    if (on && i === -1) state.week.push(id);
    if (!on && i !== -1) state.week.splice(i, 1);
  }

  function removeDish(id) {
    state.dishes = state.dishes.filter(function (d) { return d.id !== id; });
    toggleWeek(id, false);
  }

  function pluralize(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }

  // ---- rendering -----------------------------------------------------------
  function renderDishes() {
    els.dishList.innerHTML = "";
    els.dishEmpty.style.display = state.dishes.length ? "none" : "";

    state.dishes.forEach(function (dish) {
      var li = document.createElement("li");
      li.className = "dish-item";

      var top = document.createElement("div");
      top.className = "dish-item-top";

      var label = document.createElement("label");
      label.className = "dish-check";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = inWeek(dish.id);
      cb.setAttribute("aria-label", "Add " + dish.name + " to this week");
      cb.addEventListener("change", function () {
        toggleWeek(dish.id, cb.checked);
        save();
        renderPlan();
      });
      var nameSpan = document.createElement("span");
      nameSpan.className = "dish-name";
      nameSpan.textContent = dish.name;
      label.appendChild(cb);
      label.appendChild(nameSpan);

      var del = document.createElement("button");
      del.type = "button";
      del.className = "btn tiny danger";
      del.textContent = "Delete";
      del.addEventListener("click", function () {
        removeDish(dish.id);
        save();
        renderAll();
      });

      top.appendChild(label);
      top.appendChild(del);

      var ings = document.createElement("p");
      ings.className = "dish-ings";
      ings.textContent = dish.ingredients.length
        ? dish.ingredients.join(", ")
        : "(no ingredients yet)";

      li.appendChild(top);
      li.appendChild(ings);
      els.dishList.appendChild(li);
    });
  }

  function renderPlan() {
    var plannedCount = state.week.filter(function (id) {
      return state.dishes.some(function (d) { return d.id === id; });
    }).length;
    els.planCount.textContent = pluralize(plannedCount, "dish") + " planned";

    var list = P.buildShoppingList(state.dishes, state.week);
    els.shoppingList.innerHTML = "";
    els.shoppingEmpty.style.display = list.length ? "none" : "";

    list.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "shop-item";

      var label = document.createElement("label");
      label.className = "shop-check";
      var cb = document.createElement("input");
      cb.type = "checkbox"; // in-session "got it" tick; not persisted (list is derived)
      cb.addEventListener("change", function () {
        li.classList.toggle("got", cb.checked);
      });
      var name = document.createElement("span");
      name.className = "shop-name";
      name.textContent = item.name;
      label.appendChild(cb);
      label.appendChild(name);

      var meta = document.createElement("span");
      meta.className = "shop-meta";
      meta.textContent = item.count > 1 ? ("×" + item.count) : "";
      meta.title = "Needed by: " + item.dishes.join(", ");

      li.appendChild(label);
      li.appendChild(meta);
      els.shoppingList.appendChild(li);
    });
  }

  function renderAll() {
    renderDishes();
    renderPlan();
  }

  // ---- events --------------------------------------------------------------
  els.form.addEventListener("submit", function (e) {
    e.preventDefault();
    var dish = P.makeDish(els.name.value, els.ingredients.value);
    if (!dish) { els.name.focus(); return; }
    state.dishes.push(dish);
    toggleWeek(dish.id, true); // adding a dish assumes you want it this week; toggle off anytime
    save();
    els.form.reset();
    els.name.focus();
    renderAll();
  });

  els.clearWeek.addEventListener("click", function () {
    state.week = [];
    save();
    renderAll();
  });

  // ---- go ------------------------------------------------------------------
  renderAll();
})();
