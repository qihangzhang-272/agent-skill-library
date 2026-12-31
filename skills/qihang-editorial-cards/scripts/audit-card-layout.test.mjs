import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { auditCardLayouts, loadPresetContract, loadRegistry } from "./audit-card-layout.mjs";

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BENCHMARK_D_TEMPLATE = path.join(
  SKILL_DIR,
  "presets",
  "magazine-editorial-d",
  "template-reference.html",
);

test("registry routes default preset to magazine-editorial-d", () => {
  const registry = loadRegistry();
  assert.equal(registry.defaultPreset, "magazine-editorial-d");
  const { contract } = loadPresetContract();
  assert.equal(contract.id, "magazine-editorial-d");
  assert.equal(contract.canvas.width, 1200);
  assert.equal(contract.canvas.height, 1600);
  assert.equal(contract.layoutRules.maxCardNestingDepth, 1);
  assert.equal(contract.layoutRules.forbidProseCardWalls, true);
});

test("benchmark D template-reference.html passes audit-card-layout.mjs", async () => {
  const report = await auditCardLayouts(BENCHMARK_D_TEMPLATE, {
    preset: "magazine-editorial-d",
  });
  assert.equal(report.ok, true, JSON.stringify(report.errors, null, 2));
  assert.equal(report.failedFiles, 0);
  assert.equal(report.results[0].checks.noNestedCards.ok, true);
  assert.equal(report.results[0].checks.noProseCardWalls.ok, true);
  assert.equal(report.results[0].checks.paletteWhitelist.ok, true);
  assert.equal(report.results[0].checks.noLeftAccentStripe.ok, true);
  assert.equal(report.results[0].checks.dimensionsAndOverflow.ok, true);
});

test("audit-card-layout.mjs rejects nested cards, rainbow prose card walls, and left accent stripe", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "asl-card-audit-test-"));
  const badCardPath = path.join(tmpDir, "bad-nested-rainbow.html");
  fs.writeFileSync(
    badCardPath,
    `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
      body { margin: 0; width: 1200px; height: 1600px; background: #fff; font-family: sans-serif; }
      .page { width: 1200px; height: 1600px; padding: 48px; box-sizing: border-box; }
      .outer { border: 2px solid #2563eb; background: #eff6ff; border-radius: 16px; padding: 24px; margin-bottom: 24px; }
      .inner-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
      .inner { border: 1px solid #16a34a; background: #ecfdf5; border-radius: 10px; padding: 16px; height: 100px; }
      .callout { border-left: 5px solid #d97706; background: #fffbeb; padding: 18px; height: 90px; }
    </style></head><body><main class="page">
      <div class="outer">
        <div class="inner-grid">
          <div class="inner">Nested green box 1</div>
          <div class="inner">Nested green box 2</div>
        </div>
      </div>
      <div class="callout">Warm amber callout with left accent stripe</div>
    </main></body></html>`,
    "utf8",
  );

  try {
    const report = await auditCardLayouts(badCardPath, {
      preset: "magazine-editorial-d",
    });
    assert.equal(report.ok, false);
    const checks = report.results[0].checks;
    assert.equal(checks.noNestedCards.ok, false);
    assert.equal(checks.noProseCardWalls.ok, false);
    assert.equal(checks.paletteWhitelist.ok, false);
    assert.equal(checks.noLeftAccentStripe.ok, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
