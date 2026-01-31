import test from "node:test";
import assert from "node:assert/strict";
import { formatSettings, parseStoredJson, serializePayload } from "../src/serialization";

test("serializePayload returns json string for objects", () => {
  const result = serializePayload({ ok: true, count: 3 });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value, JSON.stringify({ ok: true, count: 3 }));
  }
});

test("serializePayload normalizes undefined to null", () => {
  const result = serializePayload(undefined);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value, "null");
  }
});

test("serializePayload rejects unserializable data", () => {
  const result = serializePayload(BigInt(1));
  assert.equal(result.ok, false);
});

test("parseStoredJson returns object when valid", () => {
  const parsed = parseStoredJson("{\"a\":1}");
  assert.deepEqual(parsed, { a: 1 });
});

test("parseStoredJson returns original string when invalid", () => {
  const parsed = parseStoredJson("{not-json");
  assert.equal(parsed, "{not-json");
});

test("formatSettings replaces data with parsed json", () => {
  const formatted = formatSettings({
    id: "id-1",
    data: "{\"flag\":true}",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  assert.deepEqual(formatted.data, { flag: true });
});
