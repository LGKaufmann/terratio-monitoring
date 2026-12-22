import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { TEST_POSITIONS } from "../src/constants/test-positions";
import type { Field } from "../src/types/fields";
import { detectField, relocateFields } from "../src/utils/geo";

const fixture = JSON.parse(readFileSync(new URL("../../backend/data/lotes.geojson", import.meta.url), "utf8")) as {
  features: {
    properties: { id: number; nombre: string; cultivo: string };
    geometry: Field["geometry"];
  }[];
};
const fields: Field[] = fixture.features.map(({ properties, geometry }) => ({
  id: properties.id,
  name: properties.nombre,
  crop: properties.cultivo,
  geometry,
  updatedAt: "",
}));

const cases: [string, number | undefined, number[]][] = [
  ["inside", 1, [1]],
  ["ambiguous", undefined, [1, 2]],
  ["inside", 4, [4]],
  ["ambiguous", undefined, [2, 4]],
  ["outside", undefined, []],
];

for (const [index, { label, position }] of TEST_POSITIONS.entries()) {
  test(label, () => {
    const [status, fieldId, candidates] = cases[index];
    const result = detectField(fields, position);
    assert.equal(result.status, status);
    assert.equal(result.field?.id, fieldId);
    assert.deepEqual(result.candidates.map(field => field.id), candidates);
  });
}

test("el traslado ubica el primer lote en el GPS sin mutar los originales", () => {
  const snapshot = structuredClone(fields);
  const position = { latitude: -31.42, longitude: -64.18, accuracy: 10 };
  const moved = relocateFields(fields, position);

  assert.equal(detectField(moved, position).field?.id, 1);
  assert.deepEqual(moved.map(field => field.id), fields.map(field => field.id));
  assert.deepEqual(fields, snapshot);
});
