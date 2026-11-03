import assert from "node:assert/strict";
import test from "node:test";
import { parseSmartQuery, serializeFiltersToParams } from "../src/lib/smart-search";

test("interpretuje typowe zapytanie o rodzinne auto", () => {
  const result = parseSmartQuery(
    "Szukam rodzinnego SUV-a do 80 tysięcy, automat, benzyna, najlepiej od 2019 roku",
  );
  assert.equal(result.filters.nadwozie, "suv");
  assert.equal(result.filters.paliwo, "benzyna");
  assert.equal(result.filters.skrzynia, "automatyczna");
  assert.equal(result.filters.cena_do, 80000);
  assert.equal(result.filters.rok_od, 2019);
  assert.equal(result.filters.przebieg_do, undefined);
  assert.ok(result.recognized.length >= 4);
});

test("odróżnia przebieg w kilometrach od budżetu", () => {
  const result = parseSmartQuery("Audi A4 kombi, przebieg do 150 000 km, rocznik od 2018, Kraków");
  assert.equal(result.filters.marka, "Audi");
  assert.equal(result.filters.model, "A4");
  assert.equal(result.filters.nadwozie, "kombi");
  assert.equal(result.filters.przebieg_do, 150000);
  assert.equal(result.filters.cena_do, undefined);
  assert.equal(result.filters.lokalizacja, "Kraków");
});

test("serializuje filtry do parametrów URL", () => {
  const result = parseSmartQuery("BMW Seria 3 diesel do 100 tys zł, automat");
  const params = serializeFiltersToParams(result.filters);
  assert.equal(params.get("marka"), "BMW");
  assert.equal(params.get("model"), "Seria 3");
  assert.equal(params.get("paliwo"), "diesel");
  assert.equal(params.get("skrzynia"), "automatyczna");
  assert.equal(params.get("cena_do"), "100000");
});

test("nie tworzy marki z fragmentu innego słowa", () => {
  const result = parseSmartQuery("minivan rodzinny, benzyna");
  assert.equal(result.filters.nadwozie, "minivan");
  assert.notEqual(result.filters.marka, "MINI");
});

test("brak rozpoznanych filtrów zachowuje zapytanie tekstowe", () => {
  const result = parseSmartQuery("auto z ciekawą historią");
  assert.ok(result.filters.q);
  assert.equal(result.recognized.length, 0);
});
