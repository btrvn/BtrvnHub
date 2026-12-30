import { loadSites } from "../lib/sites.js";

export default async function handler(req, res) {
  try {
    const sites = await loadSites();
    // CDN giữ 5 phút rồi lấy bản mới ở nền, để không vượt giới hạn gọi GitHub
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=86400");
    res.status(200).json(sites);
  } catch (err) {
    console.error(err);
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "Không đọc được danh sách từ GitHub" });
  }
}
