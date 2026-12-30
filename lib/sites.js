/* Nguồn dữ liệu của hub: GitHub Star List "Study".
   Repo có sao, nằm trong list Study và có link ở About → Website sẽ thành một trang trong hub.
   Tên và mô tả lấy từ chính trang web đó, nên không phải khai báo gì thêm. */
const OWNER = "btrvn";
const LIST = "study";
const HUB = "btrvnhub"; // không liệt kê chính hub
const PAGE_SIZE = 30;
const HEADERS = { "User-Agent": "btrvn-hub" };

// Chỉ dùng khi cả GitHub lẫn trang web đều không có mô tả
const NOTES = {
  VET: "Biến một hành trình thành video lộ trình động trên bản đồ, xuất ngay trong trình duyệt.",
  TextGen: "Công cụ nhỏ giúp ghi nhớ bảng chữ cái: nhập từ hoặc tải file lên rồi luyện từng chữ.",
};

const get = (url, headers = {}) => fetch(url, { headers: { ...HEADERS, ...headers }, signal: AbortSignal.timeout(7000) });

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s = "") =>
  s
    .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) =>
      hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : ENTITIES[name.toLowerCase()] ?? all)
    .replace(/\s+/g, " ")
    .trim();

export function parseList(html) {
  const start = html.indexOf('id="user-list-repositories"');
  if (start < 0) return [];
  return html.slice(start).split('<div class="d-inline-block mb-1">').slice(1).flatMap((block) => {
    const m = block.match(/<a href="\/([\w.-]+)\/([\w.-]+)">/);
    return m ? [{ owner: m[1], name: m[2] }] : [];
  });
}

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]/g, "");

// "Đăng nhập – Zok" → "Zok"; "MergeVN — Chuyển đổi…" → "MergeVN"
export function pickName(title, repo) {
  const parts = title.split(/\s+[—–|·-]\s+/).filter(Boolean);
  return parts.find((p) => plain(p) === plain(repo)) || parts[0] || repo.replace(/[-_]+/g, " ");
}

export function parseMeta(html) {
  const metas = (html.match(/<meta\b[^>]*>/gi) || []).map((tag) =>
    Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1].toLowerCase(), m[2] ?? m[3]])));
  const meta = (key) => decode(metas.find((m) => (m.name || m.property || "").toLowerCase() === key)?.content);
  return {
    title: decode(html.match(/<title[^>]*>([^<]*)/i)?.[1]) || meta("og:title"),
    description: meta("description") || meta("og:description"),
  };
}

async function readMeta(url) {
  try {
    const res = await get(url);
    return res.ok ? parseMeta(await res.text()) : null;
  } catch {
    return null; // trang đang lỗi: vẫn hiện trong hub với thông tin có được
  }
}

async function readList() {
  const repos = [];
  for (let page = 1; page <= 10; page++) {
    const res = await get(`https://github.com/stars/${OWNER}/lists/${LIST}?page=${page}`);
    if (!res.ok) throw new Error(`Star list: ${res.status}`);
    const found = parseList(await res.text());
    const fresh = found.filter((r) => !repos.some((x) => x.owner === r.owner && x.name === r.name));
    repos.push(...fresh);
    if (found.length < PAGE_SIZE || !fresh.length) break;
  }
  if (!repos.length) throw new Error("Không đọc được repo nào từ star list");
  return repos;
}

async function readJson(path) {
  const token = process.env.GITHUB_TOKEN;
  const res = await get(`https://api.github.com/${path}`, { Accept: "application/vnd.github+json", ...(token && { Authorization: `Bearer ${token}` }) });
  if (!res.ok) throw new Error(`GitHub API: ${res.status}`);
  return res.json();
}

export const webUrl = (value) => {
  if (!value) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`);
    return /^https?:$/.test(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

export async function loadSites() {
  const [list, owned] = await Promise.all([readList(), readJson(`users/${OWNER}/repos?per_page=100`)]);
  const known = new Map(owned.map((r) => [r.full_name.toLowerCase(), r]));
  const sites = await Promise.all(list.map(async ({ owner, name }) => {
    if (name.toLowerCase() === HUB) return null;
    const repo = known.get(`${owner}/${name}`.toLowerCase()) || (await readJson(`repos/${owner}/${name}`));
    const url = webUrl(repo.homepage);
    if (!url) return null;
    const meta = await readMeta(url);
    return {
      id: name,
      name: pickName(meta?.title || "", name),
      description: repo.description || meta?.description || NOTES[name] || "",
      url,
      source: repo.html_url,
      language: repo.language || "",
      year: Number(repo.created_at.slice(0, 4)),
      ok: !!meta,
    };
  }));
  return sites.filter(Boolean).reverse(); // repo gắn sao sau cùng nằm trên đầu
}
