// Checks that apply to every page in src/. Run them with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "src");
const pages = fs.readdirSync(SRC).filter((name) => name.endsWith(".html"));

test("every page loads the shared look and the dark mode script in its <head>", () => {
  assert.ok(pages.length >= 8, `found only ${pages.length} pages`);
  for (const page of pages) {
    const head = fs.readFileSync(path.join(SRC, page), "utf8").split("</head>")[0];
    assert.match(head, /<link rel="stylesheet" href="css\/style\.css">/, `${page} needs css/style.css`);
    // In the <head>, so the page is drawn in the right colours from the start.
    assert.match(head, /<script src="js\/theme\.js"><\/script>/, `${page} needs js/theme.js in its <head>`);
  }
});
