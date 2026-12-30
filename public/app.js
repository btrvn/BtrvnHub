const $ = (id) => document.getElementById(id);
const list = $("list"), stage = $("stage"), find = $("find"), note = $("note");
const REFRESH = 5 * 60 * 1000;
let sites = [], shown = "", active = null, chosen = false;

const el = (tag, cls, ...kids) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.append(...kids);
  return node;
};
const link = (cls, url, ...kids) => Object.assign(el("a", cls, ...kids), { href: url, target: "_blank", rel: "noopener" });
const domain = (url) => { const u = new URL(url); return (u.host + u.pathname).replace(/\/$/, ""); };
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

/* Màu nền lấy từ ảnh chụp: sắc độ chiếm nhiều nhất, luôn đủ tối để chữ trắng đọc được */
function tintOf(img) {
  const c = document.createElement("canvas");
  c.width = 144; c.height = 90;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0, 144, 90);
  const px = g.getImageData(0, 0, 144, 90).data;
  const bins = Array(24).fill(0);
  let total = 0;
  for (let i = 0; i < px.length; i += 4) {
    const [r, gr, b] = [px[i], px[i + 1], px[i + 2]];
    const max = Math.max(r, gr, b), d = max - Math.min(r, gr, b);
    if (d < 40) continue; // bỏ qua xám và trắng ngà, giữ màu nhấn
    const h = max === r ? ((gr - b) / d + 6) % 6 : max === gr ? (b - r) / d + 2 : (r - gr) / d + 4;
    bins[Math.floor(h * 4) % 24] += d;
    total += d;
  }
  if (total < 600) return "hsl(160 8% 24%)";
  return `hsl(${bins.indexOf(Math.max(...bins)) * 15 + 7} 42% 26%)`;
}

const tints = new Map();
function shot(site, lazy) {
  const box = el("span", "shot");
  box.dataset.name = site.name;
  const img = new Image();
  img.alt = "";
  img.width = 1440; img.height = 900;
  if (lazy) img.loading = "lazy";
  img.onload = () => {
    if (!tints.has(site.id)) tints.set(site.id, tintOf(img));
    paint(site.id);
  };
  // Trang vừa thêm chưa kịp chụp: hiện tên thay cho ảnh
  img.onerror = () => { img.remove(); box.classList.add("blank"); };
  img.src = `/shots/${encodeURIComponent(site.id)}.jpg`;
  box.append(img);
  return box;
}
function paint(id) {
  const tint = tints.get(id);
  if (!tint) return;
  for (const card of list.querySelectorAll(".card")) if (card.dataset.id === id) card.style.setProperty("--card", tint);
  if (id === active) stage.style.setProperty("--tint", tint);
}

function activate(id) {
  active = id;
  for (const node of [...list.children, ...stage.children]) node.classList.toggle("on", node.dataset.id === id);
  if (tints.has(id)) paint(id); else stage.style.removeProperty("--tint");
}

function render() {
  const key = JSON.stringify(sites);
  if (key === shown) return;
  shown = key;
  const focused = document.activeElement?.closest?.("#list li")?.dataset.id;

  list.replaceChildren(...sites.map((s) => {
    const card = el("span", "card", shot(s, true));
    card.dataset.id = s.id;
    const li = el("li", "", link("site", s.url, card, el("span", "name", s.name), el("span", "year", String(s.year)), el("span", "desc", s.description || domain(s.url))));
    li.dataset.id = s.id;
    for (const type of ["pointerenter", "focusin"]) li.addEventListener(type, () => { chosen = true; activate(s.id); });
    return li;
  }));
  // Sân khấu lặp lại nội dung danh sách cho người dùng chuột, nên ẩn với trình đọc màn hình và phím Tab
  stage.replaceChildren(...sites.map((s) => {
    const picture = link("", s.url, shot(s)), open = link("open", s.url, "Mở trang");
    picture.tabIndex = open.tabIndex = -1;
    const text = el("p", "", s.description, el("span", "", [domain(s.url), s.language].filter(Boolean).join(" · ")));
    const view = el("div", "view", picture, el("div", "info", text, open));
    view.dataset.id = s.id;
    return view;
  }));
  document.querySelector(".find").hidden = sites.length < 9;
  $("count").textContent = `${sites.length} trang, mới nhất ở trên cùng`;
  activate(chosen && sites.some((s) => s.id === active) ? active : sites[0]?.id);
  if (focused) [...list.children].find((li) => li.dataset.id === focused)?.firstChild.focus();
  filter();
}

function filter() {
  const q = plain(find.value.trim());
  let first = null, activeVisible = false;
  for (const [i, li] of [...list.children].entries()) {
    const s = sites[i];
    li.hidden = !plain(`${s.name} ${s.id} ${s.description} ${s.language}`).includes(q);
    if (!li.hidden) { first ??= s.id; activeVisible ||= s.id === active; }
  }
  note.hidden = !!first;
  note.textContent = sites.length ? "Không có trang nào khớp. Thử từ khác nhé." : "Chưa tải được danh sách. Tải lại trang để thử lần nữa.";
  if (first && !activeVisible) activate(first);
}
find.oninput = filter;

const read = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
};
let last = 0;
async function refresh() {
  last = Date.now();
  try {
    const fresh = await read("/api/sites");
    // Trang tạm lỗi thì giữ tên và mô tả đang có
    sites = fresh.map((s) => (s.ok ? s : sites.find((p) => p.id === s.id && p.url === s.url) || s));
  } catch (err) {
    console.warn("Dùng bản dự phòng:", err.message);
  }
  render();
}

// Hiện ngay bản đã lưu, rồi thay bằng danh sách sống từ GitHub
try { sites = await read("/sites.json"); } catch {}
if (sites.length) render();
await refresh();
const maybe = () => { if (!document.hidden && Date.now() - last >= REFRESH) refresh(); };
setInterval(maybe, 60 * 1000);
document.addEventListener("visibilitychange", maybe);
