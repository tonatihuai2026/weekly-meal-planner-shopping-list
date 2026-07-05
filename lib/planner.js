/* planner.js — pure meal-plan + shopping-list logic (browser-global + CommonJS).
 * No DOM, no storage: everything here is deterministic and unit-testable.
 *
 * Data shapes:
 *   Dish = { id: string, name: string, ingredients: string[] }
 *   ShoppingItem = { key: string, name: string, count: number, dishes: string[] }
 */
(function (root) {
  "use strict";

  // Stable-ish id from time + randomness; fine for a single-device localStorage app.
  function newId() {
    return "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // Collapse internal whitespace and trim. Preserves the caller's casing for display.
  function cleanText(s) {
    return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  }

  // Split a free-text ingredients blob (one per line, or comma-separated) into a
  // clean, de-duplicated list preserving first-seen order + casing.
  function parseIngredients(blob) {
    var raw = String(blob == null ? "" : blob).split(/[\n,]+/);
    var out = [];
    var seen = Object.create(null);
    for (var i = 0; i < raw.length; i++) {
      var name = cleanText(raw[i]);
      if (!name) continue;
      var key = name.toLowerCase();
      if (seen[key]) continue;
      seen[key] = true;
      out.push(name);
    }
    return out;
  }

  // Build a dish from a name + ingredients text (or array). Returns null if unusable.
  function makeDish(name, ingredients) {
    var cleanName = cleanText(name);
    var list = Array.isArray(ingredients)
      ? parseIngredients(ingredients.join("\n"))
      : parseIngredients(ingredients);
    if (!cleanName) return null;
    return { id: newId(), name: cleanName, ingredients: list };
  }

  // Aggregate the ingredients of the selected dishes into one shopping list.
  // Case-insensitive dedupe; count = how many selected dishes need the item;
  // dishes = names of those dishes. Sorted alphabetically by display name.
  function buildShoppingList(dishes, selectedIds) {
    var wanted = Object.create(null);
    (selectedIds || []).forEach(function (id) { wanted[id] = true; });

    var byKey = Object.create(null);
    (dishes || []).forEach(function (dish) {
      if (!dish || !wanted[dish.id]) return;
      (dish.ingredients || []).forEach(function (ing) {
        var name = cleanText(ing);
        if (!name) return;
        var key = name.toLowerCase();
        if (!byKey[key]) {
          byKey[key] = { key: key, name: name, count: 0, dishes: [] };
        }
        var item = byKey[key];
        item.count += 1;
        if (item.dishes.indexOf(dish.name) === -1) item.dishes.push(dish.name);
      });
    });

    return Object.keys(byKey)
      .map(function (k) { return byKey[k]; })
      .sort(function (a, b) { return a.name.localeCompare(b.name); });
  }

  var api = {
    newId: newId,
    cleanText: cleanText,
    parseIngredients: parseIngredients,
    makeDish: makeDish,
    buildShoppingList: buildShoppingList
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MealPlanner = api;
})(typeof window !== "undefined" ? window : globalThis);
