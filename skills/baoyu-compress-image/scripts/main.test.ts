import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import {
  collectFiles,
  isAnimatedGifPath,
  SKIPPED_ANIMATED_EXTS,
  SUPPORTED_EXTS,
} from "./main.ts";

const execFileAsync = promisify(execFile);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = path.join(SCRIPT_DIR, "main.ts");

// Minimal valid 1x1 GIF89a header bytes
const MINIMAL_GIF = Buffer.from(
  "47494638396101000100800000ffffff0000002c00000000010001000002024401003b",
  "hex",
);

test("GIF is excluded from static compression formats and recognized as animated", () => {
  assert.equal(SUPPORTED_EXTS.includes(".gif"), false);
  assert.equal(SKIPPED_ANIMATED_EXTS.includes(".gif"), true);
  assert.equal(isAnimatedGifPath("opening-banner.gif"), true);
  assert.equal(isAnimatedGifPath("OPENING.GIF"), true);
  assert.equal(isAnimatedGifPath("diagram.png"), false);
});

test("CLI skips single .gif file and preserves exact bytes without creating webp/png", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "baoyu-compress-gif-single-"));
  const gifPath = path.join(root, "opening-banner.gif");
  await fs.writeFile(gifPath, MINIMAL_GIF);

  const { stdout } = await execFileAsync(
    process.execPath,
    [SCRIPT_PATH, gifPath, "--json"],
    { cwd: root },
  );

  const result = JSON.parse(stdout.trim()) as {
    input: string;
    output: string;
    skipped: boolean;
    compressor: string;
    reason: string;
  };
  assert.equal(result.skipped, true);
  assert.equal(result.compressor, "skipped");
  assert.equal(result.input, gifPath);
  assert.equal(result.output, gifPath);
  assert.match(result.reason, /GIF/i);

  const afterBytes = await fs.readFile(gifPath);
  assert.deepEqual(afterBytes, MINIMAL_GIF);

  const entries = await fs.readdir(root);
  assert.deepEqual(entries, ["opening-banner.gif"]);
});

test("directory scan and CLI skip .gif files while preserving them untouched", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "baoyu-compress-gif-dir-"));
  const gifPath = path.join(root, "banner.gif");
  await fs.writeFile(gifPath, MINIMAL_GIF);

  const collected = collectFiles(root, false);
  assert.deepEqual(collected.files, []);
  assert.deepEqual(collected.skippedGifs, [gifPath]);

  const { stdout } = await execFileAsync(
    process.execPath,
    [SCRIPT_PATH, root, "--json"],
    { cwd: root },
  );
  const result = JSON.parse(stdout.trim()) as {
    files: unknown[];
    skipped: Array<{ input: string; skipped: boolean }>;
    summary: { totalFiles: number; skippedFiles: number };
  };
  assert.equal(result.files.length, 0);
  assert.equal(result.skipped.length, 1);
  assert.equal(result.skipped[0]?.input, gifPath);
  assert.equal(result.skipped[0]?.skipped, true);
  assert.equal(result.summary.totalFiles, 0);
  assert.equal(result.summary.skippedFiles, 1);

  const afterBytes = await fs.readFile(gifPath);
  assert.deepEqual(afterBytes, MINIMAL_GIF);
});
