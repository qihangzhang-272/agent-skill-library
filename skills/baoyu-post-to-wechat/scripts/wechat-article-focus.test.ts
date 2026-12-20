import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  assertCdpImageIntegrity,
  findRemainingManagedPlaceholders,
  parseHtmlMeta,
  WechatCdpImageError,
} from "./wechat-article.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const articleScript = fs.readFileSync(path.join(__dirname, "wechat-article.ts"), "utf8");

test("browser article paste uses CDP-targeted paste instead of global macOS keystrokes", () => {
  assert.equal(
    articleScript.includes('tell application "System Events" to keystroke "v" using command down'),
    false,
  );
});

test("browser article publishing verifies the title before saving drafts", () => {
  assert.match(articleScript, /verifyTitleUnchangedBeforeSave/);
  assert.match(articleScript, /Title was modified during paste/);
});

test("browser article body insertion does not paste HTML through the active form field", () => {
  assert.match(articleScript, /insertHtmlIntoEditorFromFile/);
  assert.doesNotMatch(articleScript, /await copyHtmlFromBrowser\(cdp, effectiveHtmlFile, contentImages\)/);
});

test("browser article body operations target the body ProseMirror, not the title ProseMirror", () => {
  assert.match(articleScript, /BODY_EDITOR_SELECTOR = '\.rich_media_content \.ProseMirror'/);
  assert.doesNotMatch(articleScript, /clickElement\(session, '\\.ProseMirror'\)/);
});

test("browser article reuses the selected account Chrome profile before launching", () => {
  assert.match(articleScript, /await findExistingChromeDebugPort\(profileDir\)/);
});

test("browser article inserts inline images through WeChat local upload instead of clipboard paste", () => {
  assert.match(articleScript, /uploadImageThroughFileInput/);
  assert.match(articleScript, /DOM\.setFileInputFiles/);
  assert.doesNotMatch(articleScript, /await copyImageToClipboard\(img\.localPath\)/);
});

test("browser article uploads original images before fallback processing", () => {
  const rawUploadIndex = articleScript.indexOf("await uploadImagePathThroughFileInput(session, absolutePath, beforeCount)");
  const fallbackIndex = articleScript.indexOf("const fallback = await prepareFallbackWechatBodyImageUpload(absolutePath)");

  assert.notEqual(rawUploadIndex, -1);
  assert.notEqual(fallbackIndex, -1);
  assert.ok(rawUploadIndex < fallbackIndex);
  assert.match(articleScript, /prepareWechatBodyImageUpload/);
  assert.match(articleScript, /Raw image upload failed, retrying with fallback processing/);
});

test("browser article waits for a saved draft appmsgid before reporting success", () => {
  assert.match(articleScript, /waitForDraftSaved/);
  assert.match(articleScript, /appmsgid/);
  assert.doesNotMatch(articleScript, /Waiting for save confirmation/);
});

test("browser article blocks draft save when placeholders are missing or image insertion fails", () => {
  const integrityCheckIndex = articleScript.indexOf("assertCdpImageIntegrity(imageFailures, remainingPlaceholders)");
  const submitClickIndex = articleScript.indexOf("document.querySelector('#js_submit button').click()");
  assert.notEqual(integrityCheckIndex, -1);
  assert.notEqual(submitClickIndex, -1);
  assert.ok(integrityCheckIndex < submitClickIndex);

  assert.deepEqual(
    findRemainingManagedPlaceholders("正文 WECHATIMGPH_1 与 WECHATIMGPH_2"),
    ["WECHATIMGPH_1", "WECHATIMGPH_2"],
  );

  assert.throws(
    () =>
      assertCdpImageIntegrity(
        [{ placeholder: "WECHATIMGPH_1", source: "demo.gif", reason: "placeholder not found in editor" }],
        ["WECHATIMGPH_1"],
      ),
    (err: unknown) => {
      assert.ok(err instanceof WechatCdpImageError);
      assert.match(err.message, /WECHATIMGPH_1/);
      assert.match(err.message, /demo\.gif/);
      assert.deepEqual(err.remainingPlaceholders, ["WECHATIMGPH_1"]);
      return true;
    },
  );
});

test("parseHtmlMeta rejects preview wrapper HTML, decodes entities, falls back to local src, and assigns managed placeholders", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "wechat-article-html-meta-"));
  const previewPath = path.join(root, "06-final.preview.html");
  fs.writeFileSync(previewPath, '<!doctype html><html data-qihang-publish-preview="true"><body></body></html>', "utf8");

  assert.throws(
    () => parseHtmlMeta(previewPath),
    /Refusing to publish read-only preview wrapper/,
  );

  const imgDir = path.join(root, "R&D");
  fs.mkdirSync(imgDir, { recursive: true });
  const imgFile = path.join(imgDir, "demo.png");
  fs.writeFileSync(imgFile, "png", "utf8");

  const htmlPath = path.join(root, "06-final.html");
  fs.writeFileSync(
    htmlPath,
    [
      '<!doctype html><html><head>',
      '<title>标题 &amp; 副标题</title>',
      '<meta name="author" content="启航">',
      '<meta name="description" content="摘要 &lt;预览一致&gt;">',
      '</head><body><div id="output">',
      '<img src="R&amp;D/demo.png" data-local-path="/stale/old/demo.png">',
      '<img src="R&amp;D/demo.png" data-local-path="/stale/old/demo.png">',
      '</div></body></html>',
    ].join(""),
    "utf8",
  );

  const meta = parseHtmlMeta(htmlPath);
  assert.equal(meta.title, "标题 & 副标题");
  assert.equal(meta.author, "启航");
  assert.equal(meta.summary, "摘要 <预览一致>");
  assert.deepEqual(meta.contentImages, [
    { placeholder: "WECHATIMGPH_1", localPath: imgFile, originalPath: "R&D/demo.png" },
    { placeholder: "WECHATIMGPH_2", localPath: imgFile, originalPath: "R&D/demo.png" },
  ]);

  fs.rmSync(root, { recursive: true, force: true });
});
