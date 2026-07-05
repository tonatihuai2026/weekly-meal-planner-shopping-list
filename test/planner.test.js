"use strict";
const test = require("node:test");
const assert = require("node:assert");
const P = require("../lib/planner.js");

test("parseIngredients: splits lines and commas, trims, dedupes (case-insensitive)", () => {
  const out = P.parseIngredients("Eggs\n  milk , Flour\nflour\nEGGS");
  assert.deepStrictEqual(out, ["Eggs", "milk", "Flour"]);
});

test("parseIngredients: empty / whitespace-only yields empty list", () => {
  assert.deepStrictEqual(P.parseIngredients("   \n , \n"), []);
  assert.deepStrictEqual(P.parseIngredients(""), []);
  assert.deepStrictEqual(P.parseIngredients(null), []);
});

test("makeDish: builds a dish with cleaned name + parsed ingredients", () => {
  const d = P.makeDish("  Pancakes ", "flour\neggs\nmilk");
  assert.strictEqual(d.name, "Pancakes");
  assert.deepStrictEqual(d.ingredients, ["flour", "eggs", "milk"]);
  assert.ok(typeof d.id === "string" && d.id.length > 0);
});

test("makeDish: accepts an ingredients array too", () => {
  const d = P.makeDish("Salad", ["Lettuce", "tomato", "Lettuce"]);
  assert.deepStrictEqual(d.ingredients, ["Lettuce", "tomato"]);
});

test("makeDish: returns null when name is blank", () => {
  assert.strictEqual(P.makeDish("   ", "eggs"), null);
});

test("buildShoppingList: aggregates only selected dishes, counts overlaps, lists dishes", () => {
  const dishes = [
    { id: "a", name: "Pancakes", ingredients: ["Flour", "Eggs", "Milk"] },
    { id: "b", name: "Omelette", ingredients: ["eggs", "Cheese"] },
    { id: "c", name: "Not Chosen", ingredients: ["Gold"] }
  ];
  const list = P.buildShoppingList(dishes, ["a", "b"]);
  const names = list.map((i) => i.name);
  // Alphabetical by display name; "Gold" excluded (dish c not selected).
  assert.deepStrictEqual(names, ["Cheese", "Eggs", "Flour", "Milk"]);

  const eggs = list.find((i) => i.key === "eggs");
  assert.strictEqual(eggs.count, 2, "eggs needed by both selected dishes");
  assert.deepStrictEqual(eggs.dishes.sort(), ["Omelette", "Pancakes"]);

  const cheese = list.find((i) => i.key === "cheese");
  assert.strictEqual(cheese.count, 1);
  assert.deepStrictEqual(cheese.dishes, ["Omelette"]);
});

test("buildShoppingList: empty selection or empty dishes yields empty list", () => {
  assert.deepStrictEqual(P.buildShoppingList([], []), []);
  assert.deepStrictEqual(
    P.buildShoppingList([{ id: "a", name: "X", ingredients: ["y"] }], []),
    []
  );
});

test("buildShoppingList: a dish selected but with no ingredients contributes nothing", () => {
  const dishes = [{ id: "a", name: "Water", ingredients: [] }];
  assert.deepStrictEqual(P.buildShoppingList(dishes, ["a"]), []);
});
