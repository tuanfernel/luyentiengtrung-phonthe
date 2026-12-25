// Thử phần thẻ tên và bài ghi âm của máy chủ với kho giả lập (không gọi Cloudflare thật).
// Chạy: node cong-cu/thu-ghi-am.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const goc = new URL("../functions/api/[[duong]].js", import.meta.url);
const tam = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "thu-ghi-")), "duong.mjs");
fs.copyFileSync(goc, tam);
const { onRequest } = await import(pathToFileURL(tam).href);

const kho = new Map(), mt = new Map();
const KHO = {
  get: async (k, kieu) => { const v = kho.get(k); return v == null ? null : kieu === "arrayBuffer" ? (v.buffer ? v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength) : v) : v; },
  put: async (k, v, o) => { kho.set(k, v); if (o && o.metadata) mt.set(k, o.metadata); },
  delete: async k => { kho.delete(k); mt.delete(k); },
  list: async ({ prefix }) => ({ keys: [...kho.keys()].filter(k => k.startsWith(prefix)).sort().map(name => ({ name, metadata: mt.get(name) })), list_complete: true }),
};
const env = { KHO };
const goi = async (M, duong, than, { ve, ck, h, ip } = {}) => {
  const laBytes = than instanceof Uint8Array || than instanceof FormData;
  const req = new Request("https://x/api/" + duong, { method: M, headers: { ...(than && !laBytes ? { "content-type": "application/json" } : {}), ...(ve ? { "x-quan-ly": ve } : {}), ...(ck ? { cookie: ck } : {}), "cf-connecting-ip": ip || "1.1.1.1", ...h }, body: than ? (laBytes ? than : JSON.stringify(than)) : undefined });
  const r = await onRequest({ request: req, env, params: { duong: duong.split("/") } });
  const loai = r.headers.get("content-type") || "", buf = await r.arrayBuffer();
  return { st: r.status, h: r.headers, ck: (r.headers.get("set-cookie") || "").split(";")[0], ckDu: r.headers.get("set-cookie") || "", buf, d: /json/.test(loai) ? JSON.parse(new TextDecoder().decode(buf)) : null };
};
let sai = 0;
const dung = (ten, ok, ct) => { console.log((ok ? "  đúng: " : "  SAI: ") + ten + (ok ? "" : " -> " + JSON.stringify(ct))); if (!ok) sai++; };
const mp3 = (n, x = 7) => { const u = new Uint8Array(n).fill(x); u[0] = 0xff; u[1] = 0xf3; return u; };

const ve = (await goi("POST", "dat-mk", { mk: "thu-123456" })).d.ve;
let r = await goi("POST", "the", { ten: "Lan", vai: "hv" });
dung("không có mật khẩu quản lý thì không tạo được thẻ", r.st === 401, r);
const taoThe = async (ten, vai) => (await goi("POST", "the", { ten, vai }, { ve })).d;
const lan = (await taoThe("  Lan ", "hv")).the, minh = (await taoThe("Minh", "hv")).the, thay = (await taoThe("Thầy Hoà", "thay")).the;
dung("tạo thẻ: có tên sạch, mã 6 số, khoá dài cho link", lan && lan.ten === "Lan" && /^\d{6}$/.test(lan.ma) && lan.khoa.length >= 24 && lan.ma !== minh.ma, lan);
r = await goi("POST", "the", { ten: "lan", vai: "hv" }, { ve });
dung("trùng tên thì báo, không tạo thẻ thứ hai", r.st === 409, r);
r = await goi("POST", "the", { ten: " ", vai: "hv" }, { ve });
dung("tên trống thì báo", r.st === 400, r);

// ----- nhận tên -----
r = await goi("GET", "toi");
dung("chưa có thẻ thì máy chủ không biết là ai", r.st === 200 && r.d.the === null, r);
r = await goi("POST", "vao", { khoa: lan.khoa, xem: true });
dung("mở link lần đầu: xem tên trước, chưa nhận máy", r.st === 200 && r.d.the.ten === "Lan" && !r.ck, r);
dung("xem tên không lộ mã hay khoá", !JSON.stringify(r.d).includes(lan.ma) && !JSON.stringify(r.d).includes(lan.khoa), r.d);
r = await goi("POST", "vao", { khoa: lan.khoa });
const ckLan = r.ck;
dung("vào bằng link: cookie HttpOnly, Secure, SameSite, nhớ lâu", /^the=/.test(ckLan) && /HttpOnly/i.test(r.ckDu) && /Secure/i.test(r.ckDu) && /SameSite=Lax/i.test(r.ckDu) && /Max-Age=\d{8}/.test(r.ckDu), r.ckDu);
r = await goi("GET", "toi", null, { ck: ckLan });
dung("máy nhớ đúng tên", r.d.the && r.d.the.id === lan.id && r.d.the.vai === "hv", r.d);
const ckMinh = (await goi("POST", "vao", { ma: minh.ma.slice(0, 3) + " " + minh.ma.slice(3) })).ck;
dung("vào bằng mã 6 số, có dấu cách cũng được", /^the=/.test(ckMinh), ckMinh);
const ckThay = (await goi("POST", "vao", { ma: thay.ma })).ck;
await goi("POST", "vao", { ma: lan.ma });  // máy thứ hai của Lan
await goi("POST", "vao", { ma: lan.ma }, { ck: ckLan });  // máy cũ vào lại: không đếm thêm
r = await goi("GET", "the", null, { ve });
dung("quản lý thấy đủ thẻ, số máy đang dùng", r.d.ds.length === 3 && r.d.ds.find(x => x.id === lan.id).may === 2 && r.d.ds.find(x => x.id === minh.id).may === 1, r.d);
r = await goi("GET", "the", null, { ck: ckLan });
dung("học viên không xem được danh sách mã", r.st === 401, r);
for (let i = 0; i < 5; i++) r = await goi("POST", "vao", { ma: "000000" }, { ip: "9.9.9.9" });
r = await goi("POST", "vao", { ma: lan.ma }, { ip: "9.9.9.9" });
dung("nhập sai mã 5 lần thì khoá, kể cả nhập đúng", r.st === 429, r);
r = await goi("GET", "toi", null, { ck: "the=" + lan.id + ".khoagia" });
dung("vé giả không vào được", r.d.the === null, r.d);

// ----- nộp và nghe -----
r = await goi("GET", "lop/b1");
dung("chỉ có link lớp thì không thấy bài ghi", r.st === 401, r);
r = await goi("PUT", "ghi/b1", mp3(1000), { h: { "x-giay": "63" } });
dung("không có thẻ thì không nộp được", r.st === 401, r);
r = await goi("PUT", "ghi/b1", mp3(1000), { ck: ckThay, h: { "x-giay": "63" } });
dung("thầy không nộp bài đọc", r.st === 403, r);
r = await goi("PUT", "ghi/b1", new TextEncoder().encode("<html>khong phai tieng</html>"), { ck: ckLan, h: { "x-giay": "3" } });
dung("file không phải tiếng thì từ chối", r.st === 400, r);
r = await goi("PUT", "ghi/b1", mp3(1000), { ck: ckLan, h: { "x-giay": "63.4" } });
const g1 = r.d.ghi;
dung("Lan nộp bài", r.st === 200 && g1.giay === 63 && g1.t > 0, r);
await goi("PUT", "ghi/b10", mp3(500), { ck: ckLan, h: { "x-giay": "9" } });
r = await goi("GET", "lop/b1", null, { ck: ckMinh });
dung("Minh thấy Lan đã nộp, mình chưa nộp, không thấy thầy trong danh sách nộp", r.d.ds.length === 2 && r.d.ds.find(x => x.id === lan.id).ghi.giay === 63 && r.d.ds.find(x => x.id === minh.id).ghi === null && r.d.toi.id === minh.id, r.d);
dung("danh sách lớp không lộ mã, khoá", !JSON.stringify(r.d).includes(lan.ma) && !JSON.stringify(r.d).includes(lan.khoa), r.d);
const dgLan = "ghi/b1/" + lan.id + "/" + g1.t;
r = await goi("GET", dgLan, null, { ck: ckMinh });
dung("Minh nghe được bài của Lan", r.st === 200 && r.h.get("content-type") === "audio/mpeg" && r.buf.byteLength === 1000, r.st);
r = await goi("GET", dgLan, null, { ck: ckThay, h: { range: "bytes=100-199" } });
dung("nghe từng khúc (iPhone cần)", r.st === 206 && r.buf.byteLength === 100 && r.h.get("content-range") === "bytes 100-199/1000", r.st);
dung("bài ghi không cho máy trung gian giữ lại", /private/.test(r.h.get("cache-control")), r.h.get("cache-control"));
r = await goi("GET", dgLan);
dung("người ngoài có đường link tiếng cũng không nghe được", r.st === 401, r.st);
r = await goi("GET", "lop/b1", null, { ve });
dung("quản lý xem được cả lớp dù không có thẻ", r.st === 200 && r.d.toi === null && r.d.ds.length === 2 && /^nghe=/.test(r.ck), r);
r = await goi("GET", dgLan, null, { ck: r.ck });
dung("quản lý nghe được bài", r.st === 200, r.st);
r = await goi("GET", "the", null, { ck: (await goi("GET", "lop/b1", null, { ve })).ck });
dung("cookie nghe của quản lý không dùng để quản lý được", r.st === 401, r.st);

await new Promise(x => setTimeout(x, 5));
r = await goi("PUT", "ghi/b1", mp3(800, 9), { ck: ckLan, h: { "x-giay": "50" } });
const g2 = r.d.ghi;
r = await goi("GET", "ghi/b1/" + lan.id + "/" + g2.t, null, { ck: ckLan });
dung("nộp lại thì bản mới thay bản cũ", r.st === 200 && r.buf.byteLength === 800 && [...kho.keys()].filter(k => k.startsWith("tg:b1:")).length === 1, [...kho.keys()]);
r = await goi("DELETE", "ghi/b1", null, { ck: ckMinh });
r = await goi("GET", "lop/b1", null, { ck: ckLan });
dung("Minh xoá thì không đụng bài của Lan", r.d.ds.find(x => x.id === lan.id).ghi !== null, r.d);
await goi("PUT", "ghi/b1", mp3(300), { ck: ckMinh, h: { "x-giay": "5" } });
r = await goi("DELETE", "ghi/b1", null, { ck: ckLan });
r = await goi("GET", "lop/b1", null, { ck: ckLan });
dung("Lan tự xoá bài của mình, bài Minh còn", r.d.ds.find(x => x.id === lan.id).ghi === null && r.d.ds.find(x => x.id === minh.id).ghi !== null, r.d);

// ----- thầy góp ý (Minh đang có bài ở b1) -----
const gopY = (o, x) => { const f = new FormData(); if (o.chu != null) f.set("chu", o.chu); if (o.am) { f.set("am", new Blob([o.am], { type: "audio/mpeg" }), "g.mp3"); f.set("giay", String(o.giay)); } f.set("bai", String(o.bai || 0)); return goi("POST", "gop-y/b1/" + (o.cho || minh.id), f, x); };
const cuaMinh = async ck => (await goi("GET", "lop/b1", null, { ck })).d.ds.find(x => x.id === minh.id);
const baiMinh = (await cuaMinh(ckMinh)).ghi.t;
r = await gopY({ chu: "x", bai: baiMinh }, {});
dung("không có thẻ thì không góp ý được", r.st === 401, r);
r = await gopY({ chu: "x", bai: baiMinh }, { ck: ckLan });
dung("học viên không góp ý được", r.st === 403, r);
r = await gopY({ chu: "x", bai: baiMinh }, { ve });
dung("quản lý không có thẻ thầy thì không góp ý được", r.st === 401, r);
r = await gopY({ chu: "  ", bai: baiMinh }, { ck: ckThay });
dung("góp ý trống thì báo", r.st === 400, r);
r = await gopY({ chu: "x", bai: 1, cho: lan.id }, { ck: ckThay });
dung("người chưa nộp bài thì không góp ý được", r.st === 404, r);
r = await gopY({ am: new TextEncoder().encode("<html>khong phai tieng</html>"), giay: 3, bai: baiMinh }, { ck: ckThay });
dung("góp ý bằng file không phải tiếng thì từ chối", r.st === 400, r);
r = await gopY({ chu: " Câu 3 chú ý thanh 4.\nĐọc <b>chậm</b> hơn. ", bai: baiMinh }, { ck: ckThay });
const gy1 = r.d && r.d.gy;
dung("thầy góp ý bằng chữ, giữ nguyên chỗ xuống dòng", r.st === 200 && gy1.chu === "Câu 3 chú ý thanh 4.\nĐọc <b>chậm</b> hơn." && gy1.giay === 0 && gy1.bai === baiMinh, r);
await new Promise(x => setTimeout(x, 5));
r = await gopY({ chu: "Nghe thầy đọc mẫu", am: mp3(600), giay: 12.3, bai: baiMinh }, { ck: ckThay });
const gy2 = r.d && r.d.gy;
dung("thầy góp ý bằng giọng nói kèm chữ", r.st === 200 && gy2.giay === 12 && gy2.t > gy1.t, r);
r = await cuaMinh(ckLan);
dung("cả lớp thấy góp ý, đúng thứ tự, có tên thầy, bài ghi vẫn đúng", r.ghi.t === baiMinh && r.gy.length === 2 && r.gy[0].chu === gy1.chu && r.gy[1].giay === 12 && r.gy[0].ten === "Thầy Hoà" && !r.gy[0].cua, r);
r = await cuaMinh(ckThay);
dung("thầy biết góp ý nào của mình", r.gy.every(x => x.cua === true), r);
r = await goi("GET", "lop/b1", null, { ck: ckLan });
dung("góp ý không lộ mã, khoá của thầy", !JSON.stringify(r.d).includes(thay.ma) && !JSON.stringify(r.d).includes(thay.khoa), r.d);
const dgGy = "ghi/b1/" + minh.id + "/g" + gy2.t;
r = await goi("GET", dgGy, null, { ck: ckLan });
dung("cả lớp nghe được góp ý", r.st === 200 && r.buf.byteLength === 600, r.st);
dung("người ngoài không nghe được góp ý", (await goi("GET", dgGy)).st === 401);
await goi("PUT", "ghi/b1", mp3(310), { ck: ckMinh, h: { "x-giay": "6" } });
r = await cuaMinh(ckMinh);
dung("học viên nộp bài mới: góp ý cũ còn nguyên cả tiếng, ghi rõ là của bài trước", r.gy.length === 2 && r.gy.every(x => x.bai !== r.ghi.t) && (await goi("GET", dgGy, null, { ck: ckMinh })).st === 200, r);
r = await goi("DELETE", "gop-y/b1/" + minh.id + "/" + gy2.t, null, { ck: ckMinh });
dung("học viên không xoá được góp ý của thầy", r.st === 403 && (await cuaMinh(ckMinh)).gy.length === 2, r);
const thay2 = (await taoThe("Cô Mai", "thay")).the, ckThay2 = (await goi("POST", "vao", { ma: thay2.ma })).ck;
r = await goi("DELETE", "gop-y/b1/" + minh.id + "/" + gy2.t, null, { ck: ckThay2 });
dung("thầy cô khác không xoá được góp ý của nhau", r.st === 403, r);
r = await goi("DELETE", "gop-y/b1/" + minh.id + "/" + gy2.t, null, { ck: ckThay });
dung("thầy xoá góp ý của mình, xoá cả tiếng", r.st === 200 && (await cuaMinh(ckMinh)).gy.length === 1 && (await goi("GET", dgGy, null, { ck: ckMinh })).st === 404, r);
await gopY({ am: mp3(200), giay: 4, bai: baiMinh }, { ck: ckThay });
await goi("DELETE", "ghi/b1", null, { ck: ckMinh });
r = await cuaMinh(ckMinh);
dung("học viên xoá bài mình: góp ý của thầy còn", r.ghi === null && r.gy.length === 2 && r.gy[1].giay === 4 && [...kho.keys()].some(k => k.startsWith("tg:b1:" + minh.id + ":g")), r);
await goi("PUT", "ghi/b1", mp3(300), { ck: ckMinh, h: { "x-giay": "5" } });

// ----- đổi link, xoá thẻ, xoá buổi -----
r = await goi("POST", "the/" + lan.id, { doi: true }, { ve });
const lan2 = r.d.the;
dung("đổi link mới: khoá và mã đổi, tên giữ", r.st === 200 && lan2.khoa !== lan.khoa && lan2.ma !== lan.ma && lan2.ten === "Lan" && lan2.may === 0, r.d);
dung("link cũ, mã cũ, máy cũ đều hết vào được", (await goi("GET", "toi", null, { ck: ckLan })).d.the === null && (await goi("POST", "vao", { ma: lan.ma })).st === 401 && (await goi("POST", "vao", { khoa: lan.khoa })).st === 401);
dung("link mới vào được", (await goi("POST", "vao", { khoa: lan2.khoa })).st === 200);
const ckL2 = (await goi("POST", "vao", { ma: lan2.ma })).ck;
await goi("PUT", "ghi/b1", mp3(300), { ck: ckL2, h: { "x-giay": "5" } });
r = await goi("DELETE", "the/" + lan.id, null, { ve });
dung("xoá thẻ thì xoá luôn mọi bài ghi của người đó, người khác còn", r.st === 200 && ![...kho.keys()].some(k => k.includes(lan.id)) && [...kho.keys()].some(k => k.startsWith("tg:b1:" + minh.id)), [...kho.keys()]);
await goi("PUT", "ghi/b10", mp3(300), { ck: ckMinh, h: { "x-giay": "5" } });
await goi("DELETE", "bai/b1", null, { ve });
dung("xoá buổi b1 thì xoá bài ghi của b1, không đụng b10", ![...kho.keys()].some(k => /^(ghi|tg):b1:/.test(k)) && [...kho.keys()].some(k => k.startsWith("tg:b10:")), [...kho.keys()]);
r = await goi("POST", "ra", {}, { ck: ckMinh });
dung("thoát tên trên máy: cookie bị xoá", /Max-Age=0/.test(r.ckDu), r.ckDu);

fs.rmSync(path.dirname(tam), { recursive: true, force: true });
console.log(sai ? `Có ${sai} chỗ sai` : "Tất cả đúng");
process.exit(sai ? 1 : 0);
