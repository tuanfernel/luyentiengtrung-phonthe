// Máy chủ nhỏ của app tập đọc (Cloudflare Pages Functions), mọi đường /api/...
// Cần: kho KV gắn tên KHO; khoá giọng đọc Azure ở biến bí mật AZURE_SPEECH_KEY và AZURE_SPEECH_REGION;
//       Workers AI gắn tên AI (chỉ dùng cho file lạ: AI xếp chữ thành thẻ, gói miễn phí khoảng 2 file lớn mỗi ngày).
// Học viên ĐỌC (danh sách buổi, bài, tiếng); có thẻ tên thì nộp bài ghi âm và nghe bài của lớp. Thêm, sửa, ẩn, xoá bài và lấy vé giọng đọc cần mật khẩu quản lý.
//
// Trong kho KV:
//   cai:mk     mật khẩu quản lý đã băm (PBKDF2, có muối), anh tự đặt lần đầu
//   cai:khoa   khoá ký vé đăng nhập (ngẫu nhiên, tạo lần đầu)
//   sai:<ip>   số lần nhập sai, tự xoá sau 15 phút
//   ds         danh sách buổi học. Bài mẫu có sẵn trong app (b1, b2...) không nằm trong kho:
//              sửa thì ghi đè thông tin ở đây, xoá thì để dấu {ma, xoa:true}
//   bai:<ma>   một buổi học (JSON)
//   am:<ten>   một file tiếng đọc (mp3)
//   the:<id>   thẻ tên của một người trong lớp {id, ten, vai: hv|thay, ma (6 số), khoa (cho link riêng)}, chép cả vào metadata để liệt kê một lần
//   mathe:<ma> mã 6 số -> id; may:<id> số máy đã nhận thẻ; saithe:<ip> số lần nhập sai mã
//   ghi:<buổi>:<id>      bài ghi đang có của người đó, metadata {t, giay}
//   tg:<buổi>:<id>:<t>   file tiếng của bài ghi đó
//   ghi:<buổi>:<id>:g<t> một góp ý của thầy cho người đó (JSON {cua, chu}), metadata {t, giay (0 là không có tiếng), bai, ten}
//                        nằm chung đầu "ghi:<buổi>:" với bài ghi để mở cột lớp chỉ tốn một lần liệt kê kho
//   tg:<buổi>:<id>:g<t>  file tiếng của góp ý đó

const VE_NGAN = 12 * 3600, VE_DAI = 180 * 86400;  // vé đăng nhập: 12 giờ, hoặc 180 ngày nếu "nhớ trên máy"
const SAI_TOI_DA = 5, KHOA_PHUT = 15;
const LAP_BAM = 20000;                             // vòng PBKDF2 (gói miễn phí giới hạn thời gian máy cho mỗi lần gọi)
const TAI_TOI_DA = 20 * 1024 * 1024;

const enc = new TextEncoder();
function b64(buf) { let s = ""; for (const x of new Uint8Array(buf)) s += String.fromCharCode(x); return btoa(s); }
function ub64(s) { return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
function b64url(s) { return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function json(d, st = 200, them = {}) {
  return new Response(JSON.stringify(d), { status: st, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...them } });
}
function loi(thongBao, st = 400) { return json({ loi: thongBao }, st); }

async function bam(mk, muoi, lap) {
  const k = await crypto.subtle.importKey("raw", enc.encode(mk), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: muoi, iterations: lap }, k, 256));
}
function bangNhau(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
async function khoaKy(env) {
  let k = await env.KHO.get("cai:khoa");
  if (!k) { k = b64(crypto.getRandomValues(new Uint8Array(32))); await env.KHO.put("cai:khoa", k); }
  return crypto.subtle.importKey("raw", ub64(k), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
async function taoVe(env, nho) {
  const than = b64url(JSON.stringify({ h: Math.floor(Date.now() / 1000) + (nho ? VE_DAI : VE_NGAN) }));
  const ky = b64url(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", await khoaKy(env), enc.encode(than)))));
  return than + "." + ky;
}
async function laQuanLy(req, env) {
  const ve = req.headers.get("x-quan-ly") || "";
  const [than, ky] = ve.split(".");
  if (!than || !ky) return false;
  try {
    const kyB = Uint8Array.from(atob(ky.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    if (!await crypto.subtle.verify("HMAC", await khoaKy(env), kyB, enc.encode(than))) return false;
    const d = JSON.parse(atob(than.replace(/-/g, "+").replace(/_/g, "/")));
    return d.h > Date.now() / 1000;
  } catch (e) { return false; }
}

/* ---------- đăng nhập ---------- */
async function datMatKhau(req, env) {
  if (await env.KHO.get("cai:mk")) return loi("Đã có mật khẩu quản lý rồi.", 409);
  const { mk, nho } = await req.json().catch(() => ({}));
  if (!mk || String(mk).length < 6) return loi("Mật khẩu cần ít nhất 6 ký tự.");
  const muoi = crypto.getRandomValues(new Uint8Array(16));
  await env.KHO.put("cai:mk", JSON.stringify({ muoi: b64(muoi), bam: await bam(String(mk), muoi, LAP_BAM), lap: LAP_BAM }));
  return json({ ve: await taoVe(env, !!nho) });
}
async function dangNhap(req, env) {
  const ip = req.headers.get("cf-connecting-ip") || "?", kSai = "sai:" + ip;
  const sai = +(await env.KHO.get(kSai) || 0);
  if (sai >= SAI_TOI_DA) return loi(`Nhập sai ${SAI_TOI_DA} lần rồi. Anh chờ ${KHOA_PHUT} phút rồi thử lại.`, 429);
  const luu = JSON.parse(await env.KHO.get("cai:mk") || "null");
  if (!luu) return loi("Chưa có mật khẩu quản lý.", 404);
  const { mk, nho } = await req.json().catch(() => ({}));
  if (mk && bangNhau(await bam(String(mk), ub64(luu.muoi), luu.lap), luu.bam)) {
    if (sai) await env.KHO.delete(kSai);
    return json({ ve: await taoVe(env, !!nho) });
  }
  await env.KHO.put(kSai, String(sai + 1), { expirationTtl: KHOA_PHUT * 60 });
  const con = SAI_TOI_DA - sai - 1;
  return loi(con > 0 ? `Sai mật khẩu. Còn ${con} lần thử.` : `Sai ${SAI_TOI_DA} lần. Anh chờ ${KHOA_PHUT} phút rồi thử lại.`, 401);
}

/* ---------- tải file từ link (Google Doc, Google Drive, OneDrive, link thẳng .docx/.pdf) ---------- */
async function taiOneDrive(link) {
  // link chia sẻ OneDrive cá nhân: xin vé khách của Microsoft rồi lấy file qua đường chia sẻ
  const r = await fetch("https://api-badgerp.svc.ms/v1.0/token", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ appId: "5cbed6ac-a083-4e14-b191-b4ba07653de2" }) });
  const ve = r.ok ? (await r.json()).token : null;
  if (!ve) throw new Error("OneDrive không cho tải lúc này. Anh tải file về máy rồi chọn file giúp em.");
  const ma = "u!" + b64url(unescape(encodeURIComponent(link)));
  return fetch(`https://my.microsoftpersonalcontent.com/_api/v2.0/shares/${ma}/driveitem/content`, { headers: { authorization: "Badger " + ve, prefer: "autoredeem" } });
}
function loaiFile(u8) {
  if (u8[0] === 0x50 && u8[1] === 0x4b) return "docx";
  if (u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46) return "pdf";
  return null;
}
async function taiFile(url) {
  let u; try { u = new URL(url); } catch (e) { throw new Error("Link chưa đúng."); }
  if (u.protocol !== "https:") throw new Error("Link cần bắt đầu bằng https://");
  let m, r;
  if (u.hostname === "docs.google.com" && (m = /\/document\/d\/([\w-]+)/.exec(u.pathname))) {
    r = await fetch(`https://docs.google.com/document/d/${m[1]}/export?format=docx`, { redirect: "follow" });
  } else if (/(^|\.)drive\.google\.com$/.test(u.hostname) || u.hostname === "docs.google.com") {
    const id = (/\/d\/([\w-]+)/.exec(u.pathname) || [])[1] || u.searchParams.get("id");
    if (!id) throw new Error("Không nhận ra link Google Drive.");
    r = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, { redirect: "follow" });
  } else if (u.hostname === "1drv.ms" || /(^|\.)onedrive\.live\.com$/.test(u.hostname)) {
    r = await taiOneDrive(url);
  } else if (/\.sharepoint\.com$/.test(u.hostname)) {
    u.searchParams.set("download", "1");
    r = await fetch(u.toString(), { redirect: "follow" });
  } else {
    r = await fetch(u.toString(), { redirect: "follow" });
  }
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 || r.status === 404
    ? "Không tải được: link chưa mở chia sẻ. Anh để chế độ \"ai có link đều xem được\"."
    : "Không tải được file (mã lỗi " + r.status + ").");
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf.length > TAI_TOI_DA) throw new Error("File lớn quá 20 MB.");
  const loai = loaiFile(buf);
  if (!loai) throw new Error("Link không ra file Word hay PDF. Có thể link chưa mở chia sẻ \"ai có link đều xem được\".");
  return { buf, loai };
}

// bài đã thu bằng giọng đời mới (mọi phần đều có nhip và bản đọc chậm riêng): ghi dấu gd vào danh sách để app biết bài nào cần thu lại.
// gd: 3 là bản có thêm chỗ nghỉ theo cụm từ (bài đọc có cum); gd: 2 là giọng mới nhưng câu dài còn đọc liền
function giongMoi(b) { const g = Object.values(b.am || {}); return g.length > 0 && g.every(a => Object.values(a).every(p => p && p.nhip && p.cham)); }

/* ---------- tiếng đọc: phát được cả khi học viên tua (Safari cần trả từng khúc) ---------- */
async function guiAm(req, env, ten) {
  const buf = await env.KHO.get("am:" + ten, "arrayBuffer");
  if (!buf) return new Response("Không có", { status: 404 });
  return guiKhuc(req, buf, "audio/mpeg", "public, max-age=31536000, immutable");
}
function guiKhuc(req, buf, loai, nhoDem) {
  const n = buf.byteLength, h = { "content-type": loai, "accept-ranges": "bytes", "cache-control": nhoDem, "x-content-type-options": "nosniff" };
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || "");
  if (m && (m[1] || m[2])) {
    let a = m[1] ? +m[1] : n - +m[2], b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
    if (a < 0) a = 0;
    if (a >= n || a > b) return new Response(null, { status: 416, headers: { "content-range": `bytes */${n}` } });
    return new Response(buf.slice(a, b + 1), { status: 206, headers: { ...h, "content-range": `bytes ${a}-${b}/${n}`, "content-length": String(b - a + 1) } });
  }
  return new Response(buf, { headers: { ...h, "content-length": String(n) } });
}

/* ---------- lớp: thẻ tên và bài ghi âm của học viên ----------
   Mỗi người một thẻ: link riêng (khoá dài) kèm mã 6 số, không cần email. Nhận thẻ xong máy giữ cookie HttpOnly
   (trang web không đọc được, thẻ <audio> tự gửi kèm). Ai không có thẻ vẫn học bài như thường, chỉ không thấy bài ghi. */
const THE_NHO = 400 * 86400, GHI_TOI_DA = 15 * 1024 * 1024, GHI_GIAY = 3600;
function cookie(req, ten) { const m = new RegExp("(?:^|;\\s*)" + ten + "=([^;]*)").exec(req.headers.get("cookie") || ""); return m ? m[1] : ""; }
function datCookie(req, ten, gt, giay, duong) {
  return `${ten}=${gt}; Path=${duong}; HttpOnly; SameSite=Lax${giay == null ? "" : "; Max-Age=" + giay}${new URL(req.url).protocol === "https:" ? "; Secure" : ""}`;
}
// chỉ chữ thường và số: dán vào Zalo, Messenger thì cả link vẫn bấm được (dấu - hay _ ở cuối hay bị cắt)
function chuNgau(n) { return [...crypto.getRandomValues(new Uint8Array(n))].map(x => "abcdefghijkmnpqrstuvwxyz23456789"[x % 32]).join(""); }
const lo = t => ({ id: t.id, ten: t.ten, vai: t.vai });  // phần được phép cho cả lớp thấy
async function docThe(env, khoa) {  // khoá trong link và cookie: "<id>.<chuỗi ngẫu nhiên>"
  const id = String(khoa || "").split(".")[0];
  if (!/^[a-z0-9]{8}$/.test(id)) return null;
  const t = JSON.parse(await env.KHO.get("the:" + id) || "null");
  return t && bangNhau(t.khoa, String(khoa)) ? t : null;
}
async function lietKe(env, prefix) {
  const kq = []; let cursor;
  do { const r = await env.KHO.list({ prefix, cursor }); kq.push(...r.keys); cursor = r.list_complete ? null : r.cursor; } while (cursor);
  return kq;
}
async function xoaNhieu(env, ten) { for (let i = 0; i < ten.length; i += 20) await Promise.all(ten.slice(i, i + 20).map(k => env.KHO.delete(k))); }
async function dsThe(env) { return (await lietKe(env, "the:")).map(k => k.metadata).filter(Boolean).sort((a, b) => (a.vai === "thay" ? 0 : 1) - (b.vai === "thay" ? 0 : 1) || a.tao - b.tao); }
async function luuThe(env, t) {
  do { t.ma = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000); } while (await env.KHO.get("mathe:" + t.ma));
  t.khoa = t.id + "." + chuNgau(26);
  await env.KHO.put("the:" + t.id, JSON.stringify(t), { metadata: t });
  await env.KHO.put("mathe:" + t.ma, t.id);
  return t;
}
async function vaoThe(req, env) {
  const d = await req.json().catch(() => ({}));
  const ip = req.headers.get("cf-connecting-ip") || "?", kSai = "saithe:" + ip, sai = +(await env.KHO.get(kSai) || 0);
  if (sai >= SAI_TOI_DA) return loi(`Nhập sai ${SAI_TOI_DA} lần rồi. Bạn chờ ${KHOA_PHUT} phút rồi thử lại.`, 429);
  let t = null;
  if (d.khoa) t = await docThe(env, d.khoa);
  else {
    const ma = String(d.ma || "").replace(/\D/g, "");
    if (ma.length !== 6) return loi("Mã gồm đúng 6 số.");
    const id = await env.KHO.get("mathe:" + ma);
    t = id ? JSON.parse(await env.KHO.get("the:" + id) || "null") : null;
    if (t && t.ma !== ma) t = null;
  }
  if (!t) {
    await env.KHO.put(kSai, String(sai + 1), { expirationTtl: KHOA_PHUT * 60 });
    return loi(d.khoa ? "Link này không còn dùng được. Bạn xin người quản lý link mới." : "Mã chưa đúng. Bạn xem lại 6 số trong tin nhắn.", 401);
  }
  if (sai) await env.KHO.delete(kSai);
  if (d.xem) return json({ the: lo(t) });
  if (cookie(req, "the") !== t.khoa) await env.KHO.put("may:" + t.id, String(+(await env.KHO.get("may:" + t.id) || 0) + 1));
  return json({ the: lo(t) }, 200, { "set-cookie": datCookie(req, "the", t.khoa, THE_NHO, "/") });
}
async function lopBuoi(req, env, buoi, toi) {
  const [the, ghi] = await Promise.all([dsThe(env), lietKe(env, "ghi:" + buoi + ":")]);
  const co = {}, gy = {};
  await Promise.all(ghi.map(async k => {
    const [, , id, g] = k.name.split(":");
    if (!g) { co[id] = k.metadata; return; }
    const v = JSON.parse(await env.KHO.get(k.name) || "null");
    if (v) (gy[id] = gy[id] || []).push(loGopY(k.metadata, v, toi));
  }));
  const ds = the.filter(t => t.vai !== "thay").map(t => ({ ...lo(t), ghi: co[t.id] || null, gy: (gy[t.id] || []).sort((a, b) => a.t - b.t) }));
  // quản lý không có thẻ: thẻ <audio> không gửi được vé, nên đưa vé qua cookie chỉ dùng cho đường nghe
  return json({ toi: toi ? lo(toi) : null, ds }, 200, toi ? {} : { "set-cookie": datCookie(req, "nghe", req.headers.get("x-quan-ly"), null, "/api/ghi") });
}
/* góp ý của thầy: chữ, tiếng, hoặc cả hai. Cả lớp cùng thấy. bai = lúc nộp của bài thầy đã nghe, để biết góp ý nói về bài nào */
const GOP_Y_CHU = 2000, GOP_Y_TIENG = 6 * 1024 * 1024;
const loGopY = (m, v, toi) => ({ t: m.t, giay: m.giay, bai: m.bai, ten: m.ten, chu: v.chu, cua: !!toi && toi.id === v.cua });
async function nopGopY(req, env, buoi, id, toi) {
  const f = await req.formData().catch(() => null), am = f && f.get("am"), chu = String(f && f.get("chu") || "").replace(/\r\n?/g, "\n").trim();
  if (chu.length > GOP_Y_CHU) return loi("Góp ý dài quá " + GOP_Y_CHU + " chữ. Thầy viết ngắn lại giúp nhé.", 413);
  const buf = am && typeof am !== "string" ? await am.arrayBuffer() : null;
  if (!chu && !buf) return loi("Thầy gõ hoặc ghi âm góp ý trước nhé.");
  if (buf && buf.byteLength > GOP_Y_TIENG) return loi("Góp ý ghi âm dài quá. Thầy ghi ngắn lại giúp nhé.", 413);
  if (buf && !loaiTieng(new Uint8Array(buf, 0, Math.min(16, buf.byteLength)))) return loi("Bài ghi không đọc được. Thầy ghi lại giúp nhé.");
  if (await env.KHO.get("ghi:" + buoi + ":" + id) == null) return loi("Bài đọc này vừa bị xoá nên chưa gửi góp ý được.", 404);
  const m = { t: Date.now(), giay: buf ? Math.max(1, Math.min(GHI_GIAY, Math.round(+f.get("giay")) || 1)) : 0, bai: +f.get("bai") || 0, ten: toi.ten }, v = { cua: toi.id, chu };
  if (buf) await env.KHO.put("tg:" + buoi + ":" + id + ":g" + m.t, buf);
  await env.KHO.put("ghi:" + buoi + ":" + id + ":g" + m.t, JSON.stringify(v), { metadata: m });
  return json({ gy: loGopY(m, v, toi) });
}
// chỉ file tiếng của bài đọc, không lấy tiếng góp ý của thầy
async function tiengBai(env, buoi, id) { return (await lietKe(env, "tg:" + buoi + ":" + id + ":")).map(x => x.name).filter(k => /:\d+$/.test(k)); }
function loaiTieng(u) {
  if (u[0] === 0xff && (u[1] & 0xe0) === 0xe0 || u[0] === 0x49 && u[1] === 0x44 && u[2] === 0x33) return "audio/mpeg";
  if (u[4] === 0x66 && u[5] === 0x74 && u[6] === 0x79 && u[7] === 0x70) return "audio/mp4";
  if (u[0] === 0x1a && u[1] === 0x45 && u[2] === 0xdf && u[3] === 0xa3) return "audio/webm";
  if (u[0] === 0x4f && u[1] === 0x67 && u[2] === 0x67 && u[3] === 0x53) return "audio/ogg";
  return null;
}
async function nopGhi(req, env, buoi, toi) {
  if (toi.vai === "thay") return loi("Thẻ của thầy để nghe và góp ý, không nộp bài đọc.", 403);
  const buf = await req.arrayBuffer();
  if (buf.byteLength > GHI_TOI_DA) return loi("Bài ghi dài quá. Bạn ghi lại ngắn hơn giúp nhé.", 413);
  if (!loaiTieng(new Uint8Array(buf, 0, Math.min(16, buf.byteLength)))) return loi("Bài ghi không đọc được. Bạn ghi lại giúp nhé.");
  const k = "ghi:" + buoi + ":" + toi.id, cu = await tiengBai(env, buoi, toi.id);
  const ghi = { t: Date.now(), giay: Math.max(1, Math.min(GHI_GIAY, Math.round(+req.headers.get("x-giay")) || 1)) };
  await env.KHO.put("tg:" + buoi + ":" + toi.id + ":" + ghi.t, buf);
  await env.KHO.put(k, "1", { metadata: ghi });
  await xoaNhieu(env, cu);
  return json({ ghi });
}

/* ----- file lạ: AI xếp một khúc chữ thành thẻ. AI chỉ chép, không dịch, không thêm; máy anh đếm lại chữ Hán sau ----- */
const MO_HINH_AI = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const KHUC_TOI_DA = 9000;
const LOI_DAN_AI = `You restructure raw text extracted from a Chinese-Vietnamese study document into JSON. You NEVER translate, never invent, never fix text: you only copy pieces of the input into the right fields.
Output ONLY one JSON object: {"the":[{"loai":"tieu-de"|"muc"|"cau","phan":[{"loai":"tu"|"giai-nghia"|"vi-du"|"cau","zh":"","py":"","vi":""}]}],"con_do":""}
Rules:
- "the" = one card. A dictionary-style entry (a word, its explanation, its example) is ONE card with loai "muc" and parts tu / giai-nghia / vi-du. A plain lesson sentence is a card with loai "cau". Titles and section headings are cards with loai "tieu-de".
- zh: the Chinese text copied EXACTLY character for character (Traditional characters, keep punctuation). Remove only decorations: emoji, numbering like "01", labels like 【解釋 / Giải nghĩa】 or 例.
- py: pinyin copied exactly from the input if the input gives it for that part, else "". Drop junk that is not pinyin (e.g. ",z,c,s,zh,ch,sh,r +i").
- vi: the Vietnamese copied exactly from the input for that part, else "". Strip stray trailing commas/spaces and flag emoji.
- If the text ends in the middle of a card, do not output that card; put the raw text of that unfinished card in "con_do".
- The output must be valid JSON: write any double quote inside a string value as \\".`;
// AI hay bọc JSON trong ```json ... ``` hoặc nói thêm vài chữ: lấy từ dấu { đầu tới dấu } cuối
function docJsonAi(r) {
  let s = r && typeof r === "object" && "response" in r ? r.response : r;
  if (s && typeof s === "object") return s;
  s = String(s || ""); const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}
async function aiXep(req, env) {
  if (!env.AI) return loi("Máy chủ chưa bật AI nên chưa xếp được file lạ. Anh nhờ em gắn Workers AI (tên AI) cho trang.", 503);
  const d = await req.json().catch(() => ({})), chu = String(d.chu || "");
  if (!chu.trim()) return loi("Không có chữ để xếp.");
  if (chu.length > KHUC_TOI_DA) return loi("Khúc chữ quá dài cho AI.", 413);
  let r;
  try {
    r = await env.AI.run(MO_HINH_AI, { messages: [{ role: "system", content: LOI_DAN_AI }, { role: "user", content: chu }], max_tokens: 6000, temperature: 0 });
  } catch (e) {
    const m = String((e && e.message) || e);
    if (/neuron|quota|limit|429|4006|exceeded/i.test(m)) return loi("Hôm nay đã dùng hết lượt AI miễn phí. Anh nạp lại file này vào ngày mai giúp em.", 429);
    return loi("AI đang bận hoặc lỗi (" + m.slice(0, 160) + "). Anh thử lại sau ít phút.", 502);
  }
  const o = docJsonAi(r);
  if (!o || !Array.isArray(o.the)) return loi("AI trả về kết quả không đọc được.", 502);
  const sach = x => String(x == null ? "" : x).slice(0, 4000);
  const the = o.the.filter(t => t && Array.isArray(t.phan)).map(t => ({
    loai: ["tieu-de", "muc", "cau"].includes(t.loai) ? t.loai : "cau",
    phan: t.phan.filter(p => p && typeof p === "object").map(p => ({ loai: sach(p.loai), zh: sach(p.zh), py: sach(p.py), vi: sach(p.vi) })),
  }));
  return json({ the, con_do: sach(o.con_do) });
}

/* ----- máy dịch: câu, từ thiếu tiếng Việt thì AI dịch, app gắn nhãn "máy dịch" ----- */
const DICH_TOI_DA = 40, DICH_DAI = 800;
const LOI_DAN_DICH = `You translate Traditional Chinese into natural, plain Vietnamese for Vietnamese adults learning Chinese. The texts come from Falun Dafa study and cultivation materials.
Input: a JSON array of Chinese strings. Output ONLY one JSON object {"vi":[...]} with exactly one Vietnamese translation per input string, same order, same count.
Rules:
- Translate the meaning faithfully and simply. Do not explain, do not add pinyin, do not add notes or quotes.
- A single word or short phrase gets a short Vietnamese equivalent (a few words), not a sentence.
- Use the usual Vietnamese terms: 修煉 tu luyện, 煉功 luyện công, 學法 học Pháp, 大法 Đại Pháp, 法輪 Pháp Luân, 師父 Sư phụ, 同修 đồng tu, 心性 tâm tính, 執著 chấp trước, 業力 nghiệp lực, 德 đức, 消業 tiêu nghiệp, 真善忍 Chân-Thiện-Nhẫn, 常人 người thường, 眾生 chúng sinh, 魔難 ma nạn, 正念 chính niệm, 發正念 phát chính niệm, 提高 đề cao, 私心 tư tâm, 向內找 hướng nội tìm, 體悟 thể ngộ, 悟 ngộ.
- Never leave any Chinese character in the Vietnamese output; write everything in Vietnamese.
- The output must be valid JSON: write any double quote inside a string as \\".`;
async function dich(req, env) {
  if (!env.AI) return loi("Máy chủ chưa bật AI nên chưa dịch được.", 503);
  const d = await req.json().catch(() => ({}));
  const ds = Array.isArray(d.zh) ? d.zh.map(x => String(x == null ? "" : x).slice(0, DICH_DAI)) : [];
  if (!ds.length) return loi("Không có câu để dịch.");
  if (ds.length > DICH_TOI_DA) return loi("Quá nhiều câu cho một lần dịch.", 413);
  let vi = await goiAiDich(env, ds);
  if (vi.loi) return vi.loi;
  vi = vi.vi;
  // câu nào AI để sót chữ Hán thì dịch lại riêng một lần; vẫn sót thì bỏ trống (app báo chưa dịch được)
  const sot = vi.map((x, i) => HAN_DICH.test(x) ? i : -1).filter(i => i >= 0);
  if (sot.length) {
    const lai = await goiAiDich(env, sot.map(i => ds[i]), 0.3);
    sot.forEach((i, j) => { const t = lai.vi ? lai.vi[j] : ""; vi[i] = t && !HAN_DICH.test(t) ? t : ""; });
  }
  return json({ vi });
}
const HAN_DICH = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
async function goiAiDich(env, ds, nhiet = 0) {
  let r;
  try {
    r = await env.AI.run(MO_HINH_AI, { messages: [{ role: "system", content: LOI_DAN_DICH }, { role: "user", content: JSON.stringify(ds) }], max_tokens: 4000, temperature: nhiet });
  } catch (e) {
    const m = String((e && e.message) || e);
    if (/neuron|quota|limit|429|4006|exceeded/i.test(m)) return { loi: loi("Hôm nay đã dùng hết lượt AI miễn phí nên chưa dịch được.", 429) };
    return { loi: loi("AI đang bận hoặc lỗi (" + m.slice(0, 160) + ").", 502) };
  }
  const o = docJsonAi(r);
  if (!o || !Array.isArray(o.vi) || o.vi.length !== ds.length) return { loi: loi("AI dịch thiếu hay thừa câu.", 502) };
  return { vi: o.vi.map(x => String(x == null ? "" : x).trim().slice(0, 2000)) };
}

/* ----- máy chọn từ vựng: bài chưa có từ vựng thì AI chọn từ đáng học kèm nghĩa; bính âm, chú âm do app lấy từ câu ----- */
const TU_TOI_DA = 20, TU_BAI_DAI = 6000;
const LOI_DAN_TU = `You pick vocabulary for Vietnamese adults learning Traditional Chinese. The texts come from Falun Dafa study and cultivation materials.
Input: a JSON object {"so":N,"bai":"the lesson text, one sentence per line"}.
Output ONLY one JSON object {"tu":[{"zh":"","vi":""}]} with about N words, most useful first.
Rules:
- zh: a word or fixed phrase of 2 to 4 Chinese characters (at most 6) copied EXACTLY as it appears in the text (same Traditional characters). Never invent a word that is not in the text.
- Pick words worth learning: cultivation terms, useful verbs, nouns, set phrases. Skip very basic words (我們, 你們, 他們, 這個, 那個, 什麼, 沒有, 可以, 因為, 所以, 但是, 已經, 現在, 今天, 很多, 一個) and skip people's names.
- No duplicates.
- vi: a short Vietnamese meaning (a few words) as used in this text. Never put any Chinese character in vi.
- Use the usual Vietnamese terms: 修煉 tu luyện, 煉功 luyện công, 學法 học Pháp, 大法 Đại Pháp, 法輪 Pháp Luân, 師父 Sư phụ, 同修 đồng tu, 心性 tâm tính, 執著 chấp trước, 業力 nghiệp lực, 德 đức, 消業 tiêu nghiệp, 真善忍 Chân-Thiện-Nhẫn, 常人 người thường, 眾生 chúng sinh, 魔難 ma nạn, 正念 chính niệm, 發正念 phát chính niệm, 提高 đề cao, 私心 tư tâm, 向內找 hướng nội tìm, 體悟 thể ngộ, 悟 ngộ.
- The output must be valid JSON: write any double quote inside a string as \\".`;
const TU_HAN = /^[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]{2,6}$/;
async function tuVung(req, env) {
  if (!env.AI) return loi("Máy chủ chưa bật AI nên chưa chọn được từ vựng.", 503);
  const d = await req.json().catch(() => ({}));
  const bai = (Array.isArray(d.cau) ? d.cau : []).map(x => String(x == null ? "" : x).trim()).filter(Boolean).join("\n");
  if (!bai) return loi("Không có bài để chọn từ.");
  if (bai.length > TU_BAI_DAI) return loi("Bài quá dài cho một lần chọn từ.", 413);
  const so = Math.max(1, Math.min(TU_TOI_DA, Math.round(+d.so) || 10));
  let r;
  try {
    r = await env.AI.run(MO_HINH_AI, { messages: [{ role: "system", content: LOI_DAN_TU }, { role: "user", content: JSON.stringify({ so, bai }) }], max_tokens: 2000, temperature: 0 });
  } catch (e) {
    const m = String((e && e.message) || e);
    if (/neuron|quota|limit|429|4006|exceeded/i.test(m)) return loi("Hôm nay đã dùng hết lượt AI miễn phí nên chưa chọn được từ vựng.", 429);
    return loi("AI đang bận hoặc lỗi (" + m.slice(0, 160) + ").", 502);
  }
  const o = docJsonAi(r);
  if (!o || !Array.isArray(o.tu)) return loi("AI trả về kết quả không đọc được.", 502);
  // chỉ giữ từ có thật trong bài, nghĩa không lẫn chữ Hán, không lặp
  const da = new Set(), tu = [];
  for (const x of o.tu) {
    if (tu.length >= so) break;
    const zh = String((x && x.zh) || "").trim(), vi = String((x && x.vi) || "").trim().slice(0, 200);
    if (!TU_HAN.test(zh) || !bai.includes(zh) || !vi || HAN_DICH.test(vi) || da.has(zh)) continue;
    da.add(zh); tu.push({ zh, vi });
  }
  return json({ tu });
}

/* ----- đọc chữ trong ảnh bài học: hai máy đọc cùng chép một ảnh. Lấy bản của máy chính, chỗ hai máy đọc khác nhau thì
   gửi kèm để anh so với ảnh. Máy phụ lỗi thì thôi, vẫn dùng bản của máy chính ----- */
const MAY_DOC_ANH = "@cf/qwen/qwen3.8-27b", MAY_DOC_PHU = "@cf/google/gemma-4-26b-a4b-it";
const ANH_TOI_DA = 4000000;  // độ dài chuỗi base64, khoảng 3 MB; app đã thu nhỏ ảnh trước khi gửi
const LOI_DAN_ANH = `Copy ALL text in this picture of a Chinese-Vietnamese lesson, exactly as printed, from top to bottom.
Copy only: never translate, never correct, never add text that is not printed. Keep Traditional Chinese characters exactly as printed.
Rules for the output:
- Plain text only, one printed item per line. No comments, no markdown.
- A Chinese sentence goes on its own line; its pinyin (if printed) on the next line; its Vietnamese (if printed) on the next line.
- Word lists or tables: one word per line as: Chinese | pinyin | Vietnamese (leave out the pinyin part if it is not printed). If the table has two halves side by side, copy the left half first, then the right half.
- Drop item numbers, icons, page numbers and watermarks.
- If the picture has no Chinese text, output nothing.`;
function chuAi(r) {
  let s = r && typeof r === "object" ? ("response" in r && r.response != null ? r.response : ((r.choices || [])[0] || {}).message?.content) : r;
  if (Array.isArray(s)) s = s.map(x => (x && x.text) || "").join("");
  return String(s || "").replace(/<think>[\s\S]*?<\/think>/g, "").replace(/^\s*```\w*\s*$/gm, "").replace(/\r/g, "").trim();
}
const CUM_HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/g;
// các cụm chữ Hán của bản a mà bản b đọc khác: [{doc, kia}]; kia là đoạn giống nhất trong bản b, trống nếu bản b không có đoạn nào gần giống
function soHaiBan(a, b) {
  const kho = (b.match(CUM_HAN) || []), da = new Set(), ra = [];
  if (!kho.length) return ra;
  const noi = kho.join("");
  for (const cum of a.match(CUM_HAN) || []) {
    if (da.has(cum) || noi.includes(cum)) continue;
    da.add(cum);
    let tot = 0, kia = "";
    for (const k of kho) for (let i = 0; i + cum.length <= k.length; i++) {
      let n = 0; for (let j = 0; j < cum.length; j++) if (k[i + j] === cum[j]) n++;
      if (n > tot) { tot = n; kia = k.slice(i, i + cum.length); }
    }
    ra.push({ doc: cum, kia: tot * 2 >= cum.length ? kia : "" });
  }
  return ra.slice(0, 40);
}
async function docAnh(req, env) {
  if (!env.AI) return loi("Máy chủ chưa bật AI nên chưa đọc được ảnh.", 503);
  const d = await req.json().catch(() => ({})), anh = String(d.anh || "");
  if (anh.length > ANH_TOI_DA) return loi("Ảnh nặng quá. Anh chụp hoặc cắt nhỏ lại giúp em.", 413);
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(anh)) return loi("Không nhận ra ảnh. Anh dùng ảnh JPG hoặc PNG giúp em.");
  const doc = may => env.AI.run(may, { messages: [{ role: "user", content: [{ type: "text", text: LOI_DAN_ANH }, { type: "image_url", image_url: { url: anh } }] }], max_tokens: 4000, temperature: 0, chat_template_kwargs: { enable_thinking: false } });
  const [chinh, phu] = await Promise.allSettled([doc(MAY_DOC_ANH), doc(MAY_DOC_PHU)]);
  const a = chinh.status === "fulfilled" ? chuAi(chinh.value) : "", b = phu.status === "fulfilled" ? chuAi(phu.value) : "";
  if (chinh.status === "rejected" && !HAN_DICH.test(b)) {
    const m = String((chinh.reason && chinh.reason.message) || chinh.reason);
    if (/neuron|quota|limit|429|4006|exceeded/i.test(m)) return loi("Hôm nay đã dùng hết lượt AI miễn phí nên chưa đọc được ảnh. Mai anh thử lại, hoặc gõ chữ vào thẻ Dán chữ.", 429);
    return loi("AI đọc ảnh đang bận hoặc lỗi (" + m.slice(0, 160) + "). Anh thử lại sau ít phút.", 502);
  }
  const chu = HAN_DICH.test(a) ? a : b;
  if (!HAN_DICH.test(chu)) return loi("Không thấy chữ Hán nào trong ảnh. Anh chụp lại cho rõ và thẳng giúp em.", 422);
  return json({ chu: chu.slice(0, 20000), khac: chu === a && b ? soHaiBan(a, b) : [], hai_may: !!(a && b) });
}

const TEN = /^[a-z0-9][a-z0-9-]{0,80}$/i;
async function docDs(env) { return JSON.parse(await env.KHO.get("ds") || "[]"); }

export async function onRequest({ request: req, env, params }) {
  if (!env.KHO) return loi("Máy chủ chưa gắn kho lưu bài.", 500);
  const duong = [].concat(params.duong || []), viec = duong[0] || "", M = req.method;
  try {
    // ----- ai cũng dùng được -----
    if (viec === "trang-thai" && M === "GET") return json({ coMatKhau: !!(await env.KHO.get("cai:mk")), quanLy: await laQuanLy(req, env) });
    if (viec === "dat-mk" && M === "POST") return datMatKhau(req, env);
    if (viec === "dang-nhap" && M === "POST") return dangNhap(req, env);
    if (viec === "ds" && M === "GET") {
      const ql = await laQuanLy(req, env);
      // học viên: buổi ẩn hay đã xoá chỉ trả mã kèm bo:true, để app bỏ luôn cả bài mẫu có sẵn
      return json((await docDs(env)).map(x => ql || !(x.an || x.xoa) ? x : { ma: x.ma, bo: true }));
    }
    if (viec === "bai" && M === "GET" && TEN.test(duong[1] || "")) {
      const s = await env.KHO.get("bai:" + duong[1]);
      if (!s) return loi("Không có buổi này.", 404);
      if (JSON.parse(s).an && !await laQuanLy(req, env)) return loi("Không có buổi này.", 404);
      return new Response(s, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-cache" } });
    }
    if (viec === "am" && (M === "GET" || M === "HEAD") && TEN.test(duong[1] || "")) return guiAm(req, env, duong[1]);

    // ----- lớp: thẻ tên, bài ghi âm. Cần thẻ của mình; quản lý thì nghe được mà không cần thẻ -----
    if (viec === "vao" && M === "POST") return vaoThe(req, env);
    if (viec === "ra" && M === "POST") return json({ ok: true }, 200, { "set-cookie": datCookie(req, "the", "", 0, "/") });
    if (viec === "toi" && M === "GET") { const t = await docThe(env, cookie(req, "the")); return json({ the: t ? lo(t) : null }); }
    if ((viec === "lop" || viec === "ghi" || viec === "gop-y") && TEN.test(duong[1] || "")) {
      const buoi = duong[1], toi = await docThe(env, cookie(req, "the"));
      if (viec === "lop" && M === "GET") return toi || await laQuanLy(req, env) ? lopBuoi(req, env, buoi, toi) : loi("Bạn cần nhập mã của mình để vào lớp.", 401);
      if (viec === "ghi" && M === "GET" && /^[a-z0-9]{8}$/.test(duong[2] || "") && /^g?\d+$/.test(duong[3] || "")) {
        if (!toi && !await laQuanLy(new Request(req.url, { headers: { "x-quan-ly": cookie(req, "nghe") } }), env)) return loi("Bạn cần nhập mã của mình để nghe.", 401);
        const buf = await env.KHO.get("tg:" + buoi + ":" + duong[2] + ":" + duong[3], "arrayBuffer");
        if (!buf) return loi("Bài ghi này không còn.", 404);
        return guiKhuc(req, buf, loaiTieng(new Uint8Array(buf, 0, Math.min(16, buf.byteLength))) || "application/octet-stream", "private, max-age=86400");
      }
      if (viec === "ghi" && (M === "PUT" || M === "DELETE") && !duong[2]) {
        if (!toi) return loi("Bạn cần nhập mã của mình trước khi nộp.", 401);
        if (M === "PUT") return nopGhi(req, env, buoi, toi);
        await env.KHO.delete("ghi:" + buoi + ":" + toi.id);
        await xoaNhieu(env, await tiengBai(env, buoi, toi.id));  // góp ý của thầy vẫn giữ
        return json({ ok: true });
      }
      if (viec === "gop-y" && /^[a-z0-9]{8}$/.test(duong[2] || "") && (M === "POST" && !duong[3] || M === "DELETE" && /^\d+$/.test(duong[3] || ""))) {
        if (!toi) return loi("Cần thẻ của thầy để góp ý.", 401);
        if (toi.vai !== "thay") return loi("Chỉ thầy giáo góp ý được.", 403);
        if (M === "POST") return nopGopY(req, env, buoi, duong[2], toi);
        const duoi = buoi + ":" + duong[2] + ":g" + duong[3], v = JSON.parse(await env.KHO.get("ghi:" + duoi) || "null");
        if (v && v.cua !== toi.id) return loi("Góp ý này của người khác.", 403);
        await xoaNhieu(env, ["ghi:" + duoi, "tg:" + duoi]);
        return json({ ok: true });
      }
    }

    // ----- từ đây cần mật khẩu quản lý -----
    if (!await laQuanLy(req, env)) return loi("Cần mật khẩu quản lý.", 401);

    if (viec === "the" && !duong[1] && M === "GET") {
      const ds = await dsThe(env);
      return json({ ds: await Promise.all(ds.map(async t => ({ ...t, may: +(await env.KHO.get("may:" + t.id) || 0) }))) });
    }
    if (viec === "the" && !duong[1] && M === "POST") {
      const d = await req.json().catch(() => ({})), ten = String(d.ten || "").replace(/\s+/g, " ").trim().slice(0, 40);
      if (!ten) return loi("Anh gõ tên hoặc biệt danh trước.");
      const cu = await dsThe(env);
      if (cu.some(t => t.ten.toLowerCase() === ten.toLowerCase())) return loi("Đã có thẻ tên " + ten + " rồi.", 409);
      if (cu.length >= 60) return loi("Lớp đã có 60 thẻ, anh xoá bớt thẻ cũ trước.", 409);
      const id = chuNgau(8);
      return json({ the: { ...await luuThe(env, { id, ten, vai: d.vai === "thay" ? "thay" : "hv", tao: Date.now() }), may: 0 } });
    }
    if (viec === "the" && /^[a-z0-9]{8}$/.test(duong[1] || "") && (M === "POST" || M === "DELETE")) {
      const t = JSON.parse(await env.KHO.get("the:" + duong[1]) || "null");
      if (!t) return loi("Không có thẻ này.", 404);
      await env.KHO.delete("mathe:" + t.ma);
      await env.KHO.delete("may:" + t.id);
      if (M === "POST") return json({ the: { ...await luuThe(env, t), may: 0 } });  // đổi link mới: mọi máy cũ phải nhận lại
      const cua = [...await lietKe(env, "ghi:"), ...await lietKe(env, "tg:")].map(k => k.name).filter(k => k.split(":")[2] === t.id);
      await xoaNhieu(env, cua);
      await env.KHO.delete("the:" + t.id);
      return json({ ok: true });
    }

    if (viec === "tai" && M === "POST") {
      const { url } = await req.json().catch(() => ({}));
      try {
        const f = await taiFile(String(url || ""));
        return new Response(f.buf, { headers: { "content-type": f.loai === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "x-loai": f.loai, "cache-control": "no-store" } });
      } catch (e) { return loi(e.message, 422); }
    }
    if (viec === "ai-xep" && M === "POST") return aiXep(req, env);
    if (viec === "dich" && M === "POST") return dich(req, env);
    if (viec === "tu-vung" && M === "POST") return tuVung(req, env);
    if (viec === "doc-anh" && M === "POST") return docAnh(req, env);
    if (viec === "ve-giong" && M === "GET") {
      if (!env.AZURE_SPEECH_KEY || !env.AZURE_SPEECH_REGION) return loi("Máy chủ chưa có khoá giọng đọc.", 503);
      const r = await fetch(`https://${env.AZURE_SPEECH_REGION}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, { method: "POST", headers: { "Ocp-Apim-Subscription-Key": env.AZURE_SPEECH_KEY, "content-length": "0" } });
      if (!r.ok) return loi("Dịch vụ giọng đọc từ chối (mã " + r.status + ").", 502);
      return json({ ve: await r.text(), vung: env.AZURE_SPEECH_REGION });
    }
    if (viec === "am" && M === "PUT" && TEN.test(duong[1] || "")) {
      const buf = await req.arrayBuffer();
      if (!buf.byteLength || buf.byteLength > 24 * 1024 * 1024) return loi("File tiếng không hợp lệ.");
      await env.KHO.put("am:" + duong[1], buf);
      return json({ ok: true });
    }
    if (viec === "bai" && M === "POST") {
      const b = await req.json().catch(() => null);
      if (!b || !TEN.test(b.ma || "") || !/^\d{4}-\d{2}-\d{2}$/.test(b.ngay || "") || !Array.isArray(b.cau)) return loi("Dữ liệu buổi học chưa đủ.");
      await env.KHO.put("bai:" + b.ma, JSON.stringify(b));
      const ds = (await docDs(env)).filter(x => x.ma !== b.ma);
      ds.push({ ma: b.ma, ngay: b.ngay, tieude: b.tieude || "", ghichu: b.ghichu || "", an: !!b.an, ...(giongMoi(b) ? { gd: Object.values(b.am).every(a => !a.cau || a.cau.cum) ? 3 : 2 } : {}) });
      ds.sort((x, y) => x.ngay < y.ngay ? -1 : x.ngay > y.ngay ? 1 : 0);
      await env.KHO.put("ds", JSON.stringify(ds));
      return json({ ok: true, ma: b.ma });
    }
    if (viec === "sua" && M === "POST") {
      // sửa ngày, tiêu đề, ghi chú, ẩn với học viên. Bài trong kho thì sửa cả trong bài.
      const b = await req.json().catch(() => null);
      if (!b || !TEN.test(b.ma || "") || !/^\d{4}-\d{2}-\d{2}$/.test(b.ngay || "")) return loi("Thông tin buổi học chưa đủ.");
      const tt = { ngay: b.ngay, tieude: String(b.tieude || "").slice(0, 200), ghichu: String(b.ghichu || "").slice(0, 1000), an: !!b.an };
      const s = await env.KHO.get("bai:" + b.ma);
      if (s) await env.KHO.put("bai:" + b.ma, JSON.stringify(Object.assign(JSON.parse(s), tt)));
      const ds = await docDs(env), cu = ds.find(x => x.ma === b.ma);
      if (cu && cu.xoa) return loi("Buổi này đã xoá rồi.", 404);
      const moi = ds.filter(x => x.ma !== b.ma);
      moi.push(Object.assign({ ma: b.ma }, s ? {} : { goc: true }, cu && cu.gd ? { gd: cu.gd } : {}, tt));
      moi.sort((x, y) => x.ngay < y.ngay ? -1 : x.ngay > y.ngay ? 1 : 0);
      await env.KHO.put("ds", JSON.stringify(moi));
      return json({ ok: true });
    }
    if (viec === "bai" && M === "DELETE" && TEN.test(duong[1] || "")) {
      // xoá hẳn: bài, mọi file tiếng của bài, dòng trong danh sách. Bài mẫu có sẵn thì để dấu đã xoá.
      const ma = duong[1], coTrongKho = !!(await env.KHO.get("bai:" + ma));
      let cursor;
      do {
        const r = await env.KHO.list({ prefix: "am:" + ma + "-", cursor });
        await Promise.all(r.keys.map(k => env.KHO.delete(k.name)));
        cursor = r.list_complete ? null : r.cursor;
      } while (cursor);
      await xoaNhieu(env, [...await lietKe(env, "ghi:" + ma + ":"), ...await lietKe(env, "tg:" + ma + ":")].map(k => k.name));
      if (coTrongKho) await env.KHO.delete("bai:" + ma);
      const ds = (await docDs(env)).filter(x => x.ma !== ma);
      if (!coTrongKho) ds.push({ ma, xoa: true });
      await env.KHO.put("ds", JSON.stringify(ds));
      return json({ ok: true });
    }
    return loi("Không có việc này.", 404);
  } catch (e) {
    return loi("Máy chủ gặp lỗi: " + (e && e.message || e), 500);
  }
}
