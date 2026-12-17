import test from "node:test";
import assert from "node:assert/strict";
import { displayValue, finiteNumber, readMetric, readMonitor } from "../src/lib/monitoramento.ts";

test("missing values remain distinct from zero", () => {
  for (const value of [null, undefined, "", " ", false, Infinity]) assert.equal(finiteNumber(value), null);
  assert.equal(displayValue(0, "ml"), "0 ml");
  assert.equal(displayValue(null, "ml"), "Sem registro");
});
test("metrics preserve source and only show confirmed or stale values", () => {
  assert.equal(readMetric({ value: 0, status: "available", source: ["registro"] }).value, 0);
  assert.equal(readMetric({ value: 42, status: "not_collected" }).value, null);
  assert.equal(readMetric({ value: 42, status: "error" }).value, null);
  assert.equal(readMetric({ value: 42, status: "stale", source: "sensor" }).source, "sensor");
});
test("incomplete snapshots do not fabricate scores or totals", () => {
  const m = readMonitor({});
  assert.equal(m.sync.value, null);
  assert.equal(m.readiness, null);
  assert.equal(m.workouts, null);
  assert.equal(readMonitor({ weekly: { treinos: 0 } }).workouts, 0);
});
