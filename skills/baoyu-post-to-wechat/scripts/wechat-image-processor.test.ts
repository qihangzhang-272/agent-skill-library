import assert from "node:assert/strict";
import test from "node:test";

import {
  isWechatGifAsset,
  needsWechatBodyImageProcessing,
  prepareWechatBodyImageUpload,
  WECHAT_ANIMATED_GIF_MAX_SIZE,
  WECHAT_BODY_IMAGE_UNSUPPORTED_FORMATS,
  type WechatUploadAsset,
} from "./wechat-image-processor.ts";

const MINIMAL_GIF = Buffer.from(
  "47494638396101000100800000ffffff0000002c00000000010001000002024401003b",
  "hex",
);

test("GIF is exempt from WECHAT_BODY_IMAGE_UNSUPPORTED_FORMATS", () => {
  assert.equal(WECHAT_BODY_IMAGE_UNSUPPORTED_FORMATS.has(".gif"), false);
  assert.equal(WECHAT_BODY_IMAGE_UNSUPPORTED_FORMATS.has(".webp"), true);
});

test("animated GIF up to 10MB bypasses static Jimp conversion and preserves original bytes", async () => {
  const smallGif: WechatUploadAsset = {
    buffer: MINIMAL_GIF,
    filename: "opening-banner.gif",
    contentType: "image/gif",
    fileExt: ".gif",
    fileSize: MINIMAL_GIF.length,
  };
  assert.equal(isWechatGifAsset(smallGif), true);
  assert.equal(needsWechatBodyImageProcessing(smallGif), false);

  const preparedSmall = await prepareWechatBodyImageUpload(smallGif);
  assert.equal(preparedSmall.wasProcessed, false);
  assert.equal(preparedSmall.filename, "opening-banner.gif");
  assert.equal(preparedSmall.contentType, "image/gif");
  assert.deepEqual(preparedSmall.buffer, MINIMAL_GIF);

  const mediumGifBuffer = Buffer.concat([MINIMAL_GIF, Buffer.alloc(2 * 1024 * 1024)]);
  const mediumGif: WechatUploadAsset = {
    buffer: mediumGifBuffer,
    filename: "feature-demo.gif",
    contentType: "image/gif",
    fileExt: ".gif",
    fileSize: mediumGifBuffer.length,
  };
  assert.equal(needsWechatBodyImageProcessing(mediumGif), false);
  const preparedMedium = await prepareWechatBodyImageUpload(mediumGif);
  assert.equal(preparedMedium.wasProcessed, false);
  assert.equal(preparedMedium.contentType, "image/gif");
  assert.equal(preparedMedium.buffer.length, mediumGifBuffer.length);
});

test("GIF exceeding 10MB still triggers processing while non-GIF unsupported formats are still processed", () => {
  const oversizedGif: WechatUploadAsset = {
    buffer: MINIMAL_GIF,
    filename: "huge.gif",
    contentType: "image/gif",
    fileExt: ".gif",
    fileSize: WECHAT_ANIMATED_GIF_MAX_SIZE + 1,
  };
  assert.equal(needsWechatBodyImageProcessing(oversizedGif), true);

  const webpAsset: WechatUploadAsset = {
    buffer: Buffer.from("RIFF0000WEBP"),
    filename: "photo.webp",
    contentType: "image/webp",
    fileExt: ".webp",
    fileSize: 12,
  };
  assert.equal(needsWechatBodyImageProcessing(webpAsset), true);
});
