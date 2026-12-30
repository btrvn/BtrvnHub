import test from "node:test";
import assert from "node:assert/strict";
import { parseList, parseMeta, pickName, webUrl } from "./sites.js";

test("lấy đúng tên từ tiêu đề trang", () => {
  assert.equal(pickName("Đăng nhập – Zok", "Zok"), "Zok");
  assert.equal(pickName("MergeVN — Chuyển đổi địa chỉ", "MergeVN"), "MergeVN");
  assert.equal(pickName("Vệt", "VET"), "Vệt");
  assert.equal(pickName("", "Window-Music-Player"), "Window Music Player");
});
test("đọc mô tả bất kể thứ tự thuộc tính", () => {
  assert.deepEqual(parseMeta(`<title>A &amp; B</title><meta content="Nó's &quot;hay&quot;" name="description">`), { title: "A & B", description: `Nó's "hay"` });
});
test("chỉ nhận link http(s)", () => {
  assert.equal(webUrl("javascript:alert(1)"), null);
  assert.equal(webUrl(""), null);
  assert.equal(webUrl("a.vercel.app"), "https://a.vercel.app/");
});
test("đọc repo trong star list", () => {
  const html = `<div id="user-list-repositories"><div class="d-inline-block mb-1"><h2><a href="/btrvn/VET">x</a></h2></div></div>`;
  assert.deepEqual(parseList(html), [{ owner: "btrvn", name: "VET" }]);
});
