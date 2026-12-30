/* Lưu bản dự phòng public/sites.json và chụp màn hình các trang chưa có ảnh.
   npm run snapshot            chỉ chụp trang mới
   npm run snapshot -- --all   chụp lại tất cả */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { loadSites } from "../lib/sites.js";

const at = (path) => new URL(`../public/${path}`, import.meta.url);
const previous = existsSync(at("sites.json")) ? JSON.parse(readFileSync(at("sites.json"), "utf8")) : [];
const sites = await loadSites();
// Trang tạm lỗi thì giữ thông tin đã lưu lần trước
const kept = sites.map((s) => (s.ok ? s : previous.find((p) => p.id === s.id && p.url === s.url) || s));
writeFileSync(at("sites.json"), JSON.stringify(kept, null, 2) + "\n");

const todo = sites.filter((s) => s.ok && (process.argv.includes("--all") || !existsSync(at(`shots/${s.id}.jpg`))));
if (todo.length) {
  const browser = await chromium.launch({ channel: "chrome" });
  const shoot = async (s) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "vi-VN", timezoneId: "Asia/Ho_Chi_Minh" });
    try {
      const res = await page.goto(s.url, { waitUntil: "load", timeout: 30000 });
      if (!res?.ok()) throw new Error(`HTTP ${res?.status()}`);
      await page.waitForTimeout(5000); // chờ font, bản đồ và hiệu ứng mở đầu
      await page.screenshot({ path: at(`shots/${s.id}.jpg`).pathname, type: "jpeg", quality: 82 });
      console.log("Đã chụp", s.id);
    } catch (err) {
      console.error("Không chụp được", s.id, err.message);
    } finally {
      await page.close();
    }
  };
  for (let i = 0; i < todo.length; i += 3) await Promise.all(todo.slice(i, i + 3).map(shoot));
  await browser.close();
}
console.log(`${sites.length} trang, ${todo.length} trang cần chụp`);
