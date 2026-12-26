// Thử phần giọng đọc: kịch bản gửi dịch vụ đọc (nghỉ theo câu, đọc chậm thật), bài thu bằng giọng cũ vẫn nghe được, dấu "giọng mới" trong danh sách.
// Không gọi Azure thật. Chạy: node cong-cu/thu-giong.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const X = createRequire(import.meta.url)("../app/xu-ly.js");
let sai = 0;
const dung = (ten, ok, ct) => { console.log((ok ? "  đúng: " : "  SAI: ") + ten + (ok ? "" : " -> " + JSON.stringify(ct))); if (!ok) sai++; };
const NU = "zh-TW-HsiaoChen:DragonLatestNeural", NAM = "zh-TW-YunJheNeural", BK = "zh-CN-Yunfan:DragonHDLatestNeural";

// 1. kịch bản đọc
let k = X.kichBan(["大家好。", "我學法", "他說，", "你好嗎？"], NU, "cau");
dung("đọc chậm thật, đúng giọng, đúng vùng", k.length === 1 && /<prosody rate="-15%">/.test(k[0].ssml) && k[0].ssml.includes('<voice name="' + NU + '">') && /xml:lang="zh-TW"/.test(k[0].ssml), k);
dung("câu thiếu dấu thì thêm dấu chấm, câu có dấu thì giữ nguyên", k[0].ssml.includes("我學法。<") && k[0].ssml.includes("大家好。<") && k[0].ssml.includes("他說，<") && k[0].ssml.includes("你好嗎？<") && !/。。|？。|，。/.test(k[0].ssml), k[0].ssml);
dung("giọng đời mới: hết mỗi câu đều có nhịp nghỉ, dài hơn chỗ nghỉ giữa cụm từ", (k[0].ssml.match(/[。？，]<break time="[5-6]\d0ms"\/>/g) || []).length === 4, k[0].ssml);
dung("chữ dùng để gán mốc giữ y nguyên từng câu", k[0].noi === "大家好。\n我學法\n他說，\n你好嗎？" && k[0].ds.join() === "0,1,2,3", k[0]);
k = X.kichBan(["大家好。", "我學法。"], NAM, "cau");
dung("giọng nam Đài Loan: rút khoảng lặng, không chêm thêm nghỉ", /Sentenceboundary-exact/.test(k[0].ssml) && !/<break/.test(k[0].ssml), k[0].ssml);
dung("từ vựng nghỉ dài hơn câu", (X.kichBan(["學法", "靜心"], NU, "tu")[0].ssml.match(/<break\/>/g) || []).length === 2);
k = X.kichBan(["第一", "大家好。", "我學法。"], BK, "cau", [true, false, false]);
const ch = X.kichBan(["大家好。", "我學法"], NU, "cau", null, true)[0];
dung("bản Chậm thu riêng: đọc chậm hơn bản Vừa, không quá 30%, câu nào cũng nghỉ dài, chữ gán mốc như bản Vừa", /rate="-30%"/.test(ch.ssml) && (ch.ssml.match(/<break\/>/g) || []).length === 2 && ch.noi === "大家好。\n我學法", ch);
const ngat = s => [...s.matchAll(/<break time="(\d+)ms"\/>/g)].map(x => +x[1]), nBK = ngat(k[0].ssml), cBK = ngat(X.kichBan(["大家好。", "我學法"], BK, "cau", null, true)[0].ssml), tBK = ngat(X.kichBan(["學法", "靜心"], BK, "tu")[0].ssml);
dung("hết tiêu đề, hết thẻ thì nghỉ dài", /第一。<break\/>大家好。<break time/.test(X.kichBan(["第一", "大家好。"], NU, "cau", [true, false])[0].ssml) && nBK.length === 3 && nBK[0] > nBK[1], k[0].ssml);
dung("giọng Vân Phàm vốn nghỉ ngắn: được chêm nghỉ nhiều hơn, bản Chậm và từ vựng nghỉ dài hơn bản Vừa", nBK[1] >= 300 && cBK.length === 2 && cBK.every(x => x > 1.5 * nBK[1]) && tBK.length === 2 && tBK.every(x => x > nBK[1]), [nBK, cBK, tBK]);
dung("app dùng giọng nam Bắc Kinh Vân Phàm", /TAPDOC_GIONG=\[.*?zh-CN-Yunfan:DragonHDLatestNeural.*?\];window/.test(fs.readFileSync(new URL("../app/index.html", import.meta.url), "utf8")));
dung("vùng Bắc Kinh", /xml:lang="zh-CN"/.test(k[0].ssml));
k = X.kichBan(["A & B < C 學", "震動 / 靜音", "得到大法 (xìng yùn)", "第一（一）講"], NU, "cau");
dung("chữ đặc biệt không làm hỏng kịch bản, dấu / đọc thành hai vế", k[0].ssml.includes("A &amp; B &lt; C 學") && k[0].ssml.replace(/<[^>]+>/g, "").includes("震動 、 靜音"), k[0].ssml);
dung("bính âm trong ngoặc không đọc thành tiếng, ngoặc chữ Hán vẫn đọc", !/xìng/.test(k[0].ssml) && k[0].ssml.includes("第一（一）講"), k[0].ssml);
const dai = Array.from({ length: 50 }, (_, i) => "我".repeat(30) + "。");
k = X.kichBan(dai, NU, "cau");
dung("bài dài chia khúc vừa sức, không sót câu nào", k.length >= 3 && k.every(x => x.noi.length <= 640) && k.flatMap(x => x.ds).join() === dai.map((_, i) => i).join(), k.map(x => x.noi.length));

// 1b. nghỉ giữa các cụm từ: câu dài không có dấu phẩy vẫn có chỗ thở, dài ngắn tuỳ chỗ
const cum = (s, them) => { let p = 0; const ra = []; X.chiaCum(s, them).forEach(c => { ra.push(s.slice(p, c.i)); p = c.i; }); ra.push(s.slice(p)); return ra.join("|"); };
for (const m of ["我的師父|目前住在|美國紐約。", "妒嫉心|會讓人失去|善良和平靜。", "她在聚會上|一句話|都不敢說，自卑心|讓她錯過了|很多機會。", "我是|燕窩加工廠的|管理人員，", "大家好。", "今天"])
  dung("chia cụm: " + m, cum(m.replace(/\|/g, "")) === m, cum(m.replace(/\|/g, "")));
dung("không cắt rời số và lượng từ, không cắt đôi từ trong bài", !/三十\|歲|第二\|套/.test(cum("依賴心讓他三十歲還沒有主見。") + cum("他第二套功法不標準")) && !/攔\|路|路\|虎/.test(cum("若總為自己辯護就是去掉執著的攔路虎", ["攔路虎"])));
const CAU = "她在聚會上一句話都不敢說，自卑心讓她錯過了很多機會。";
for (const g of [NU, NAM, BK, "zh-CN-Xiaoyue:DragonHDOmniLatestNeural"]) for (const c of [false, true]) {
  const x = X.kichBan([CAU], g, "cau", null, c)[0], trong = x.ssml.split("很多機會。")[0], n = ngat(trong.replace(/，<break[^>]*>/, "，")), ph = ngat(trong.match(/，(<break[^>]*>)?/)[0])[0];
  dung("nghỉ giữa cụm " + g.slice(0, 13) + (c ? " (Chậm)" : " (Vừa)") + ": đúng số chỗ, chữ và chữ gán mốc giữ nguyên", n.length === 4 && ph > Math.max(...n) && x.noi === CAU && x.ssml.replace(/<[^>]+>/g, "") === CAU, [n, x.ssml]);
}
dung("chỗ nghỉ dài ngắn khác nhau cho tự nhiên", new Set(X.chiaCum("昨天我剛買了一個蘋果手機但是今天早上不小心把它弄丟了。").map(c => c.ms)).size > 1 && X.chiaCum(CAU).every(c => c.ms >= 500 && c.ms <= 850), X.chiaCum(CAU));
dung("giọng nam Đài Loan: dòng hết bằng dấu phẩy cũng nghỉ như hết câu", ngat(X.kichBan(["他說，", "我學法。"], NAM, "cau")[0].ssml).length === 1);
dung("số có dấu phẩy, giờ có hai chấm thì không ngắt", ngat(X.kichBan(["有 1,500 人 10:30 到"], NU, "cau")[0].ssml).length === 1);
dung("từ vựng không bị ngắt giữa chừng", ngat(X.kichBan(["她在聚會上一句話都不敢說"], NU, "tu")[0].ssml).length === 0);
{ const S = Intl.Segmenter; Intl.Segmenter = undefined; const y = X.kichBan([CAU], NU, "cau")[0]; Intl.Segmenter = S;
  dung("trình duyệt đời cũ không tách được từ: vẫn thu được, chỉ nghỉ ở dấu câu", ngat(y.ssml.split("很多機會。")[0]).length === 1 && y.noi === CAU); }

// 1c. gán mốc từng chữ. Giọng nam Đài Loan đời cũ báo nhầm từ đứng trước chỗ nghỉ thành cả phần chữ còn lại (số liệu thật Azure trả về 26/12/2026)
{ const noi = "她在聚會上一句話都不敢說。\n很多機會。\n大家好", con = "很多機會。大家好。";
  const moc = [[0, .3, "她"], [.3, .5, "在"], [.5, .8, "聚會"], [.8, 1.4, "上一句話都不敢說。" + con], [2, 3, "一句話都不敢說。" + con], [3.4, 3.6, "都"], [3.6, 3.9, "不敢"], [3.9, 4.4, "說"], [5, 5.4, "很多機會。大家好。"], [6, 6.6, "機會"], [7, 7.4, "大家"], [7.4, 7.8, "好。"]];
  const muon = [0, .3, .5, .65, .8, 2, 2.333, 2.667, 3.4, 3.6, 3.75, 3.9, null, null, 5, 5.2, 6, 6.3, null, null, 7, 7.2, 7.4];
  const js = X.tinhMoc ? X.tinhMoc(noi, moc) : null;
  dung("mốc từng chữ đúng cả khi dịch vụ báo dư chữ (app)", JSON.stringify(js) === JSON.stringify(muon), js);
  const ma = "import sys,json,importlib.util as u\ns=u.spec_from_file_location('nb',sys.argv[1]);m=u.module_from_spec(s);s.loader.exec_module(m)\nv=json.load(sys.stdin);print(json.dumps(m.tinh_moc(*v)))";
  const py = JSON.parse(execFileSync("python3", ["-c", ma, fileURLToPath(new URL("nap-buoi.py", import.meta.url))], { input: JSON.stringify([noi, moc]), encoding: "utf8" }));
  dung("mốc từng chữ đúng cả khi dịch vụ báo dư chữ (nap-buoi.py)", JSON.stringify(py) === JSON.stringify(muon), py);
  dung("từ thường vẫn gán như trước", !!X.tinhMoc && X.tinhMoc("好好學習，天天向上", [[0, 1, "好好"], [1, 2, "學習"], [2, 2.1, "，"], [3, 4, "天天"], [4, 5, "向上"]]).join() === "0,0.5,1,1.5,2,3,3.5,4,4.5"); }

// 2. nap-buoi.py và app dùng chung danh sách giọng; index mang đủ giọng mới và giọng cũ thay thế
const idx = fs.readFileSync(new URL("../app/index.html", import.meta.url), "utf8");
const gi = JSON.parse((idx.match(/TAPDOC_GIONG=(\[.*?\]);window/) || [])[1] || "[]");
dung("app có 4 giọng: 3 giọng đời mới và nam Đài Loan", gi.length === 4 && gi.filter(g => /:Dragon/.test(g.ma)).length === 3 && gi.some(g => g.ma === NAM), gi);
dung("mỗi giọng đổi đều ghi giọng cũ để bài chưa thu lại vẫn nghe được", ["zh-TW-HsiaoChenNeural", "zh-CN-XiaoxiaoNeural", "zh-CN-YunjianNeural"].every(c => gi.some(g => (g.cu || []).includes(c))), gi);
for (const m of ["b1", "b2"]) {
  const t = fs.readFileSync(new URL("../app/data/" + m + ".js", import.meta.url), "utf8"), b = JSON.parse(t.slice(t.indexOf("=", t.indexOf("TAPDOC[")) + 1).trim().replace(/;$/, ""));
  const han = (ds, dn) => { let c = 0, n = 0; ds.forEach((x, i) => [...x.zh].forEach((h, j) => { if (/[\u3400-\u9fff]/.test(h)) { n++; if (dn[i].t[j] != null) c++; } })); return [c, n]; };
  const kq = gi.map(g => { const a = b.am[g.ma]; if (!a) return [g.ma, "thiếu"]; const [c, n] = han(b.cau, a.cau.doan), [c2, n2] = han(b.tu, a.tu.doan); return [g.ma, c, n, c2, n2, a.cau.nhip, fs.existsSync(new URL("../app/" + a.cau.file, import.meta.url)) && fs.existsSync(new URL("../app/" + a.tu.file, import.meta.url))]; });
  dung("bài mẫu " + m + ": đủ 4 giọng, chữ nào cũng có mốc để tô vàng, có file tiếng", kq.every(x => x[1] === x[2] && x[3] === x[4] && x[5] && x[6] === true), kq);
  dung("bài mẫu " + m + ": giọng nào cũng có bản Chậm riêng, đủ mốc, đủ file", gi.every(g => b.am[g.ma] && [["cau", b.cau], ["tu", b.tu]].every(([p, ds]) => { const c = b.am[g.ma][p].cham; if (!c) return false; const [x, n] = han(ds, c.doan); return x === n && fs.existsSync(new URL("../app/" + c.file, import.meta.url)); })));
  dung("bài mẫu " + m + ": đã thu bản có nghỉ theo cụm từ", gi.every(g => b.am[g.ma] && b.am[g.ma].cau.cum === 1));
  dung("bài mẫu " + m + ": mốc luôn tăng dần", gi.every(g => b.am[g.ma] && [["cau"], ["tu"], ["cau", 1], ["tu", 1]].every(([p, c]) => { let t0 = -1; const a = b.am[g.ma][p]; return (c ? a.cham || a : a).doan.every(d => d.t.every(v => v == null || (v >= t0 && ((t0 = v), true)))); })));
}

// 3. máy chủ: bài thu giọng mới thì danh sách có dấu gd, sửa tiêu đề không làm mất dấu
const tam = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "thu-giong-")), "duong.mjs");
fs.copyFileSync(new URL("../functions/api/[[duong]].js", import.meta.url), tam);
const { onRequest } = await import(pathToFileURL(tam).href);
const kho = new Map(), KHO = { get: async key => kho.has(key) ? kho.get(key) : null, put: async (key, v) => { kho.set(key, v); }, delete: async key => { kho.delete(key); }, list: async ({ prefix }) => ({ keys: [...kho.keys()].filter(x => x.startsWith(prefix)).map(name => ({ name })), list_complete: true }) };
let ve = "";
const goi = async (M, d, than) => { const r = await onRequest({ request: new Request("https://x/api/" + d, { method: M, headers: { "content-type": "application/json", "x-quan-ly": ve }, body: than ? JSON.stringify(than) : undefined }), env: { KHO }, params: { duong: d.split("/") } }); return r.json(); };
ve = (await goi("POST", "dat-mk", { mk: "thu-123456" })).ve;
const bai = (ma, am) => ({ ma, ngay: "2026-12-01", tieude: "", ghichu: "", cau: [{ zh: "好" }], tu: [], am });
await goi("POST", "bai", bai("cu-1", { x: { cau: { doan: [] } } }));
await goi("POST", "bai", bai("moi-1", { x: { cau: { doan: [], nhip: 0.85, cum: 1, cham: { doan: [] } } } }));
await goi("POST", "bai", bai("chua-cum", { x: { cau: { doan: [], nhip: 0.85, cham: { doan: [] } } } }));
await goi("POST", "bai", bai("dang-do", { x: { cau: { doan: [], nhip: 0.85 } } }));
dung("bài chưa có bản Chậm riêng thì chưa tính là giọng mới", !(await goi("GET", "ds")).find(x => x.ma === "dang-do").gd);
const lay = async ma => { const d = await goi("GET", "ds"); return (Array.isArray(d) ? d : d.ds).find(x => x.ma === ma); };
dung("bài giọng cũ không có dấu, bài giọng mới có dấu", !(await lay("cu-1")).gd && (await lay("moi-1")).gd === 3, [await lay("cu-1"), await lay("moi-1")]);
dung("bài giọng mới nhưng chưa nghỉ theo cụm từ thì vẫn được mời thu lại", !((await lay("chua-cum")).gd >= 3) && /function giongCu\(\)\{return DS\.filter\(function\(x\)\{return !\(x\.gd>=3\)/.test(idx));
await goi("POST", "sua", { ma: "moi-1", ngay: "2026-12-02", tieude: "Tên mới", ghichu: "", an: false });
dung("sửa tiêu đề không mất dấu giọng mới", (await lay("moi-1")).gd === 3 && (await lay("moi-1")).tieude === "Tên mới", await lay("moi-1"));

console.log(sai ? sai + " chỗ SAI" : "Tất cả đúng");
process.exit(sai ? 1 : 0);
