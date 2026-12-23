// Thử đường máy dịch /api/dich của máy chủ với kho và AI giả lập (không gọi Cloudflare thật).
// Chạy: node cong-cu/thu-dich.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const goc = new URL("../functions/api/[[duong]].js", import.meta.url);
const tam = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "thu-dich-")), "duong.mjs");
fs.copyFileSync(goc, tam);
const { onRequest } = await import(pathToFileURL(tam).href);

const kho = new Map();
const KHO = { get: async k => kho.has(k) ? kho.get(k) : null, put: async (k, v) => { kho.set(k, v); }, delete: async k => { kho.delete(k); } };
let goiAi = [];
// AI giả: "sot" thì lần đầu để lọt chữ Hán vào câu 體悟, lần dịch lại thì đúng
const ai = kieu => ({
  run: async (m, o) => {
    const ds = JSON.parse(o.messages[1].content); goiAi.push(ds.length);
    if (kieu === "het") throw new Error("4006: you have used up your daily free allocation of 10,000 neurons");
    if (kieu === "lech") return { response: { vi: ["một"] } };
    if (kieu === "sot-mai") return { response: { vi: ds.map(z => z === "體悟" ? "cảm悟" : "câu " + z.length) } };
    return { response: { vi: ds.map(z => z === "體悟" && kieu === "sot" && goiAi.length === 1 ? "cảm悟" : z === "體悟" ? "thể ngộ" : "câu " + z.length) } };
  },
});
const goi = async (duong, than, env, ve) => {
  const req = new Request("http://x/api/" + duong, { method: "POST", headers: { "content-type": "application/json", ...(ve ? { "x-quan-ly": ve } : {}) }, body: JSON.stringify(than) });
  const r = await onRequest({ request: req, env, params: { duong: duong.split("/") } });
  return { st: r.status, d: await r.json() };
};

let sai = 0;
const dung = (ten, ok, chiTiet) => { console.log((ok ? "  đúng: " : "  SAI: ") + ten + (ok ? "" : " -> " + JSON.stringify(chiTiet))); if (!ok) sai++; };

const env = { KHO };
const ve = (await goi("dat-mk", { mk: "thu-123456" }, env)).d.ve;
dung("đặt mật khẩu cho ra vé", !!ve);

let r = await goi("dich", { zh: ["你好"] }, { KHO, AI: ai("ok") });
dung("chưa đăng nhập thì không cho dịch", r.st === 401, r);

r = await goi("dich", { zh: ["你好"] }, env, ve);
dung("máy chủ chưa gắn AI thì báo 503", r.st === 503 && /chưa bật AI/.test(r.d.loi), r);

goiAi = []; r = await goi("dich", { zh: ["你好", "體悟"] }, { KHO, AI: ai("ok") }, ve);
dung("dịch đủ, đúng thứ tự, gọi AI một lần", r.st === 200 && r.d.vi.join("|") === "câu 2|thể ngộ" && goiAi.join() === "2", { r, goiAi });

goiAi = []; r = await goi("dich", { zh: ["你好", "體悟"] }, { KHO, AI: ai("sot") }, ve);
dung("câu sót chữ Hán thì dịch lại riêng câu đó", r.st === 200 && r.d.vi.join("|") === "câu 2|thể ngộ" && goiAi.join() === "2,1", { r, goiAi });

goiAi = []; r = await goi("dich", { zh: ["你好", "體悟"] }, { KHO, AI: ai("sot-mai") }, ve);
dung("dịch lại vẫn sót chữ Hán thì để trống câu đó", r.st === 200 && r.d.vi.join("|") === "câu 2|", { r, goiAi });

r = await goi("dich", { zh: ["你好"] }, { KHO, AI: ai("het") }, ve);
dung("hết lượt AI miễn phí thì báo 429", r.st === 429 && /hết lượt/.test(r.d.loi), r);

r = await goi("dich", { zh: ["你好", "體悟"] }, { KHO, AI: ai("lech") }, ve);
dung("AI trả thiếu câu thì báo 502", r.st === 502, r);

r = await goi("dich", { zh: Array(41).fill("你") }, { KHO, AI: ai("ok") }, ve);
dung("quá 40 câu một lần thì từ chối", r.st === 413, r);

r = await goi("dich", { zh: [] }, { KHO, AI: ai("ok") }, ve);
dung("không có câu thì báo lỗi", r.st === 400, r);

// ----- máy chọn từ vựng /api/tu-vung (bài chưa có từ vựng) -----
const BAI = ["張怡君是我的同修", "張怡君最近發正念很多。", "我家人都修煉大法", "你來瞭解法輪功真相了嗎？"];
let traTu = null;  // AI giả trả gì
const aiTu = kieu => ({
  run: async (m, o) => {
    goiAi.push(JSON.parse(o.messages[1].content));
    if (kieu === "het") throw new Error("4006: you have used up your daily free allocation of 10,000 neurons");
    if (kieu === "hong") return { response: "xin lỗi, tôi không biết" };
    return { response: { tu: traTu } };
  },
});
r = await goi("tu-vung", { cau: BAI, so: 5 }, { KHO, AI: aiTu("ok") });
dung("chọn từ: chưa đăng nhập thì không cho", r.st === 401, r);
r = await goi("tu-vung", { cau: BAI, so: 5 }, env, ve);
dung("chọn từ: máy chủ chưa gắn AI thì báo 503", r.st === 503, r);
traTu = [
  { zh: "同修", vi: "đồng tu" },
  { zh: "發正念", vi: "phát chính niệm" },
  { zh: "同修", vi: "đồng tu (lặp)" },          // lặp: bỏ
  { zh: "學法", vi: "học Pháp" },               // không có trong bài: bỏ
  { zh: "修煉", vi: "tu 煉" },                  // nghĩa còn chữ Hán: bỏ
  { zh: "我", vi: "tôi" },                      // 1 chữ: bỏ
  { zh: "法輪功", vi: "Pháp Luân Công" },
  { zh: "真相", vi: "  sự thật  " },
  { zh: "瞭解", vi: "tìm hiểu" },
];
goiAi = []; r = await goi("tu-vung", { cau: BAI, so: 4 }, { KHO, AI: aiTu("ok") }, ve);
dung("chọn từ: chỉ giữ từ có thật trong bài, 2 chữ trở lên, nghĩa không lẫn chữ Hán, không lặp, đủ số xin",
  r.st === 200 && r.d.tu.map(x => x.zh + "=" + x.vi).join("|") === "同修=đồng tu|發正念=phát chính niệm|法輪功=Pháp Luân Công|真相=sự thật", r);
dung("chọn từ: gửi AI đúng số từ cần và chữ của bài", goiAi.length === 1 && goiAi[0].so === 4 && /同修/.test(goiAi[0].bai), goiAi);
r = await goi("tu-vung", { cau: BAI, so: 99 }, { KHO, AI: aiTu("ok") }, ve);
dung("chọn từ: xin quá 20 từ thì chỉ hỏi 20", goiAi.length === 2 && goiAi[1].so === 20, goiAi);
r = await goi("tu-vung", { cau: BAI, so: 5 }, { KHO, AI: aiTu("het") }, ve);
dung("chọn từ: hết lượt AI thì báo 429", r.st === 429, r);
r = await goi("tu-vung", { cau: BAI, so: 5 }, { KHO, AI: aiTu("hong") }, ve);
dung("chọn từ: AI trả sai dạng thì báo 502", r.st === 502, r);
r = await goi("tu-vung", { cau: [], so: 5 }, { KHO, AI: aiTu("ok") }, ve);
dung("chọn từ: không có bài thì báo lỗi", r.st === 400, r);

fs.rmSync(path.dirname(tam), { recursive: true, force: true });
console.log(sai ? `Có ${sai} chỗ sai` : "Tất cả đúng");
process.exit(sai ? 1 : 0);
