import assert from "node:assert/strict";
import { it } from "node:test";
import { galleryAlt } from "../src/models/galleryDescriptions.js";

it("matches reviewed images by identity and original name, respecting later edits", () => {
	const photo = "6b075e7a21de7d5d8b72e070";
	assert.match(galleryAlt(photo, "Photo 15") ?? "", /Snowy campus path/);
	assert.equal(galleryAlt(photo, "Winter walk"), undefined);
	assert.equal(galleryAlt("000000000000000000000001", "Photo 15"), undefined);
	assert.match(galleryAlt("6b075e6c21de7d5d8b72e020", "Untitled Artwork 48") ?? "", /green curved lines/);
	assert.match(galleryAlt("6b0877e1184c9f35c0caee62", "Swirlies") ?? "", /^Swirlies: .*infinity symbol/);
});
