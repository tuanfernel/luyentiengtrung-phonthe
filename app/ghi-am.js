/* Lớp học: thẻ tên của từng người, ghi âm cả bài rồi nộp, cột "Bài đọc của lớp" để nghe nhau.
   - Nhận tên: mở link riêng (?the=...) hoặc nhập mã 6 số. Máy chủ giữ bằng cookie, trang này chỉ nhớ tên để hiện cho nhanh.
   - Ghi âm: MediaRecorder -> đổi MP3 ngay trên máy (ghi-mp3.js) -> nghe lại -> nộp. Đổi không được thì nộp file gốc.
   - Thầy góp ý ngay dưới bài từng người, gõ chữ hoặc ghi âm (dùng chung máy ghi với học viên). Cả lớp cùng thấy, cái chưa xem có dấu "mới".
   - Bài chưa nộp giữ trong bộ nhớ trang: đóng cửa sổ nghe lại vẫn còn, bấm "Nộp bài" là mở lại. */
(function () {
"use strict";
var APP = window.TAPDOC_APP, P = document.getElementById("popup"), CS = P.querySelector(".cs");
var LOP = document.getElementById("lop"), GHI = document.getElementById("ghi"), NUT = document.getElementById("nut-lop"), PG = document.getElementById("p-ghi");
var DAI_NHAT = 15 * 60, RONG = matchMedia("(min-width:1100px)");
function I(p, day) { return '<svg viewBox="0 0 24 24" fill="' + (day ? "currentColor" : "none") + '" stroke="' + (day ? "none" : "currentColor") + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
var MIC = I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'), PLAY = I('<path d="M8 5v14l11-7z"/>', 1), PAU = I('<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>', 1), STOP = I('<rect x="6" y="6" width="12" height="12" rx="2"/>', 1);
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function $(s) { return CS.querySelector(s); }
function phut(g) { g = Math.max(0, Math.round(g || 0)); return Math.floor(g / 60) + ":" + ("0" + g % 60).slice(-2); }
function nho(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem("tapdoc." + k)); localStorage.setItem("tapdoc." + k, JSON.stringify(v)); } catch (e) { return null; } }
function luc(t) {
  var d = new Date(t), n = new Date(), ngay = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
  var c = Math.round((ngay(n) - ngay(d)) / 864e5), gio = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
  return (c <= 0 ? "hôm nay" : c === 1 ? "hôm qua" : "ngày " + d.getDate() + "/" + (d.getMonth() + 1)) + " " + gio;
}
function goi(duong, opt) {
  opt = opt || {}; opt.cache = "no-store"; opt.headers = Object.assign({}, opt.headers, APP.ve() ? { "x-quan-ly": APP.ve() } : {});
  if (opt.json) { opt.method = "POST"; opt.body = JSON.stringify(opt.json); opt.headers["content-type"] = "application/json"; }
  return fetch("api/" + duong, opt).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (d) {
      if (r.ok) return d;
      var e = new Error(d.loi || "Máy chủ báo lỗi " + r.status + ". Bạn thử lại sau ít phút."); e.st = r.status; throw e;
    });
  }, function () { throw new Error("Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại."); });
}

/* ---------- cửa sổ nhỏ ---------- */
function man(td, than, coX) {
  dungNghe();
  CS.className = "cs";
  CS.innerHTML = (td ? '<div class="dau"><h2 id="pp-td">' + td + '</h2><button class="x" aria-label="Đóng" title="Đóng">×</button></div>' : "") + '<div class="than" data-ga="1">' + than + '<div class="pp-bao" id="g-bao"></div></div>';
  var x = CS.querySelector(".dau .x"); if (x) x.onclick = dong;
  P.classList.add("hien"); CS.scrollTop = 0;
}
function cuaMinh() { return P.classList.contains("hien") && !!$("[data-ga]"); }
function dong() { if (!cuaMinh()) return; dungNghe(); P.classList.remove("hien"); }
function bao(chu) { var b = $("#g-bao"); if (b) { b.style.display = "block"; b.textContent = chu; } }
P.addEventListener("click", function (e) { if (e.target === P) dong(); });
addEventListener("keydown", function (e) { if (e.key === "Escape") { if (cuaMinh()) dong(); else if (moLop && !RONG.matches) datLop(false); } });

/* ---------- tôi là ai ---------- */
var toi = nho("toi");  // {id, ten, vai: hv|thay}; máy chủ xác nhận lại ngay bên dưới
function datToi(t) {
  var doi = (toi && toi.id) !== (t && t.id); toi = t; nho("toi", t || null);
  if (doi) { lopCo = null; cuaToi = {}; gyToi = {}; lucTai = 0; }
  veNut(); if (moLop) { if (duocXem()) taiLop(); else datLop(false); } else xemTruoc();
}
function duocXem() { return !!toi || APP.laQL(); }
function veNut() {
  // thầy chỉ nghe; người quản lý không có thẻ cũng chỉ nghe. Người chưa nhận tên thì bấm vào là hỏi mã
  var an = toi ? toi.vai === "thay" : APP.laQL();
  PG.hidden = an; document.getElementById("vach-ghi").hidden = an;
  PG.innerHTML = MIC + (cho ? "Nộp bài" : "Ghi âm"); PG.classList.toggle("cho", !!cho);
}
function manChao(t, khoa, y) {
  var khac = toi && toi.id !== t.id;
  man("", '<div class="canh"><div class="to">👋</div><h3 id="pp-td">Chào ' + esc(t.ten) + "!</h3><p>" +
    (khac ? "Máy này đang nhớ là <b>" + esc(toi.ten) + "</b>. Bấm nút dưới thì đổi sang <b>" + esc(t.ten) + "</b>." :
      t.vai === "thay" ? "Từ giờ máy này nhớ đây là <b>" + esc(t.ten) + "</b>. Bấm nút hình hai người ở góc trên để nghe bài đọc của cả lớp và góp ý." :
        "Từ giờ máy này nhớ bạn là <b>" + esc(t.ten) + "</b>. Bài bạn ghi âm sẽ được cất dưới tên " + esc(t.ten) + ".") + "</p></div>" +
    '<button class="nut-luu" id="g-vao">' + (y === "ghi" && t.vai !== "thay" ? "Bắt đầu ghi âm" : "Vào học") + "</button>" +
    (khoa ? '<div class="nho">Không phải ' + esc(t.ten) + '? <button class="chu-nut" id="g-khac">Nhập mã khác</button></div>' : ""));
  $("#g-vao").onclick = function () {
    var nut = this;
    if (!khoa) { dong(); if (y === "ghi" && t.vai !== "thay") batDau(); return; }
    nut.disabled = true;
    goi("vao", { json: { khoa: khoa } }).then(function (d) { datToi(d.the); dong(); }).catch(function (e) { nut.disabled = false; bao(e.message); });
  };
  if (khoa) $("#g-khac").onclick = function () { manMa(); };
}
function manMa(y) {
  man(toi ? "Đổi người dùng máy này" : "Bạn là ai trong lớp?",
    "<div>" + (toi ? "Máy đang nhớ là <b>" + esc(toi.ten) + "</b>. Nhập mã 6 số của người khác để đổi." : "Nhập mã 6 số mà người quản lý gửi cho bạn.") + "</div>" +
    '<input class="otp" id="g-ma" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000 000" aria-label="Mã 6 số">' +
    '<button class="nut-luu" id="g-ok">Vào lớp</button>' +
    (toi ? '<div class="nho"><button class="chu-nut" id="g-ra">Thoát tên ' + esc(toi.ten) + " khỏi máy này</button></div>" :
      '<div class="nho">Chỉ nhập một lần trên mỗi máy. Không có mã vẫn học bài như thường, chỉ không ghi âm và không nghe bài của lớp.</div>'));
  var o = $("#g-ma"), nut = $("#g-ok"), vao = function () {
    if (o.value.replace(/\D/g, "").length !== 6) return bao("Mã gồm đúng 6 số.");
    nut.disabled = true;
    goi("vao", { json: { ma: o.value } }).then(function (d) {
      datToi(d.the);
      if (y === "lop") { dong(); datLop(true); } else manChao(d.the, null, y);
    }).catch(function (e) { nut.disabled = false; o.select(); bao(e.message); });
  };
  o.oninput = function () { var s = o.value.replace(/\D/g, "").slice(0, 6); o.value = s.length > 3 ? s.slice(0, 3) + " " + s.slice(3) : s; };
  o.onkeydown = function (e) { if (e.key === "Enter") vao(); };
  nut.onclick = vao;
  if (toi) $("#g-ra").onclick = function () { goi("ra", { json: {} }).then(function () { datToi(null); dong(); }).catch(function (e) { bao(e.message); }); };
  setTimeout(function () { o.focus(); }, 50);
}

/* ---------- nghe bài ghi: một máy phát chung ---------- */
var A = new Audio(), dangNghe = null;  // dangNghe: khung .nghe đang gắn với máy phát
A.preload = "none";
function khungNghe(src, giay, nhanGi) { return '<div class="nghe" data-src="' + esc(src) + '" data-giay="' + giay + '"><button aria-label="Nghe" title="' + (nhanGi || "Nghe") + '">' + PLAY + '</button><input type="range" min="0" max="' + Math.max(1, giay) + '" step="0.1" value="0" aria-label="Tua"><span class="g">' + phut(giay) + "</span></div>"; }
function veNghe() {
  if (!dangNghe) return;
  var b = dangNghe.querySelector("button"), r = dangNghe.querySelector("input"), g = +dangNghe.dataset.giay, chay = !A.paused;
  if (b.dataset.chay !== String(chay)) { b.dataset.chay = chay; b.innerHTML = chay ? PAU : PLAY; b.setAttribute("aria-label", chay ? "Tạm dừng" : "Nghe"); }
  if (!r.matches(":active")) r.value = A.currentTime;
  dangNghe.querySelector(".g").textContent = (A.currentTime > 0.3 ? phut(A.currentTime) + " / " : "") + phut(g);
}
function dungNghe() { if (!A.paused) A.pause(); }
function gan(k) {
  if (dangNghe === k) return;
  dungNghe(); var cu = dangNghe; dangNghe = k;
  if (cu) { cu.querySelector("button").innerHTML = PLAY; cu.querySelector("button").dataset.chay = false; cu.querySelector("input").value = 0; cu.querySelector(".g").textContent = phut(+cu.dataset.giay); }
  A.src = k.dataset.src;
}
function phatNghe(k) {
  APP.dungDoc(); gan(k);
  var p = A.play(); if (p && p.catch) p.catch(function () {});
}
document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest(".nghe button"); if (!b || rec) return;
  var k = b.parentNode; if (k === dangNghe && !A.paused) A.pause(); else phatNghe(k);
});
document.addEventListener("input", function (e) {
  if (!e.target.matches || !e.target.matches(".nghe input")) return;
  var v = +e.target.value; gan(e.target.parentNode);
  if (A.readyState >= 1) A.currentTime = v; else { A.addEventListener("loadedmetadata", function () { A.currentTime = v; }, { once: true }); A.load(); }
});
["timeupdate", "play", "pause", "ended", "seeked"].forEach(function (s) { A.addEventListener(s, veNghe); });
A.addEventListener("ended", function () { A.currentTime = 0; });
A.addEventListener("error", function () {
  // bài vừa được thay hay xoá thì đường link cũ không còn: lấy lại danh sách
  if (dangNghe && LOP.contains(dangNghe)) { dangNghe = null; taiLop("Bài này vừa được thay hoặc mạng bị ngắt. Danh sách đã tải lại, bạn bấm nghe lại nhé."); }
});

/* ---------- cột "Bài đọc của lớp" ---------- */
// màn rộng: cột nằm cạnh bài và nhớ cho lần sau; màn hẹp: cột nổi lên trên, mỗi lần mở trang đều bắt đầu ở trạng thái đóng
var moLop = false, mo = { rong: !!nho("lopmo"), hep: false }, lopCo = null, cuaToi = {}, lucTai = 0, luot = 0;
function datLop(m, khongNho) {
  if (!khongNho) { mo[RONG.matches ? "rong" : "hep"] = m; if (RONG.matches) nho("lopmo", m); }
  if (m && !moLop) { moLop = true; doDau(); LOP.hidden = false; if (lopCo) veLop(); if (Date.now() - lucTai > 15000) taiLop(); }
  else if (!m && moLop) { moLop = false; luotNay = {}; if (dangNghe && LOP.contains(dangNghe)) { dungNghe(); dangNghe = null; } LOP.hidden = true; }
  document.body.classList.toggle("co-lop", moLop); NUT.classList.toggle("mo", moLop); NUT.setAttribute("aria-expanded", moLop);
}
function theoMan() { if (rec && rec.gy) return datLop(true); datLop(duocXem() && (RONG.matches ? mo.rong : mo.hep && !rec), true); }
if (RONG.addEventListener) RONG.addEventListener("change", theoMan); else RONG.addListener(theoMan);
var dauCu = -1;
function doDau() { var y = Math.round(document.querySelector("header").getBoundingClientRect().bottom); if (y !== dauCu) { dauCu = y; document.documentElement.style.setProperty("--dau", y + "px"); } }
addEventListener("scroll", function () { if (moLop) doDau(); }, { passive: true });
addEventListener("resize", function () { if (moLop) doDau(); });
if (window.ResizeObserver) new ResizeObserver(function () { if (moLop) doDau(); }).observe(document.querySelector("header"));

function taiLop(nhan) {
  var b = APP.buoi(), l = ++luot; if (!b) { lopCo = null; if (moLop) veLop(); return Promise.resolve(); }
  if (lopCo && lopCo.buoi !== b) { lopCo = null; if (moLop) veLop(); }
  lucTai = Date.now();
  return goi("lop/" + encodeURIComponent(b)).then(function (d) {
    if (l !== luot) return;
    lopCo = { buoi: b, ds: d.ds, nhan: nhan }; if (moLop) veLop(); else veDem();
  }).catch(function (e) {
    if (l !== luot) return;
    lucTai = 0;
    if (e.st === 401) { if (toi) datToi(null); datLop(false, true); return; }
    lopCo = { buoi: b, ds: lopCo ? lopCo.ds : null, nhan: e.message }; if (moLop) veLop();
  });
}
// kho dữ liệu có khi trễ tới một phút: bài mình vừa nộp hay vừa xoá thì tin máy mình trước
function ghiCua(t, b) {
  var c = cuaToi[b]; if (!toi || t.id !== toi.id || !c) return t.ghi;
  return t.ghi && t.ghi.t > c.luc ? t.ghi : c.ghi;
}
// ----- góp ý của thầy -----
var gyToi = {};      // buổi -> góp ý máy này vừa gửi hay vừa xoá, tin trước trong lúc chờ kho cập nhật: [{id, t, g|null, luc}]
var luotNay = {};    // góp ý chưa xem lúc mở cột: giữ dấu "mới" tới khi đóng cột
var nhap = {};       // góp ý đang soạn: khoá -> {chu, am:{blob, url, giay, im, nhan}, mo, bao, gui}
var GOP_Y_GIAY = 5 * 60;
function laThay() { return !!toi && toi.vai === "thay"; }
function gopYCua(t, b) {
  var ds = (t.gy || []).slice();
  gyToi[b] = (gyToi[b] || []).filter(function (x) { return Date.now() - x.luc < 90000; });
  gyToi[b].forEach(function (x) { if (x.id !== t.id) return; ds = ds.filter(function (g) { return g.t !== x.t; }); if (x.g) ds.push(x.g); });
  return ds.sort(function (x, y) { return x.t - y.t; });
}
function choGopY(t) { return !!t.ghi && !t.gy.some(function (g) { return g.bai === t.ghi.t; }); }
function dsLop() { return lopCo.ds.map(function (t) { return { id: t.id, ten: t.ten, ghi: ghiCua(t, lopCo.buoi), gy: gopYCua(t, lopCo.buoi), toi: !!toi && toi.id === t.id }; }); }
function daXem() { return nho("gyxem") || []; }
function maGy(t, g) { return t.id + g.t; }
// con số trên nút hai người: học viên là góp ý chưa xem, thầy là bài chưa góp ý
function veDem() {
  var n = 0, xem = daXem(), cu = NUT.querySelector(".dem");
  if (toi && lopCo && lopCo.ds) dsLop().forEach(function (t) { if (laThay()) n += choGopY(t) ? 1 : 0; else t.gy.forEach(function (g) { if (xem.indexOf(maGy(t, g)) < 0) n++; }); });
  if (!n) { if (cu) cu.remove(); } else { if (!cu) { cu = document.createElement("span"); cu.className = "dem"; NUT.appendChild(cu); } cu.textContent = n > 9 ? "9+" : n; }
  var ten = "Bài đọc của lớp" + (n ? ", " + n + (laThay() ? " bài chờ góp ý" : " góp ý mới") : ""); NUT.title = ten; NUT.setAttribute("aria-label", ten);
}
function xemTruoc() { veDem(); if (toi && !moLop && !rec && APP.buoi()) taiLop(); }  // chỉ máy có thẻ: tải sẵn để hiện con số
function khoaNhap(b, id) { return toi.id + ":" + b + ":" + id; }
function coNhap() { return Object.keys(nhap).some(function (k) { return nhap[k].am || nhap[k].chu.trim(); }); }
function layNhap(b, id) { var k = khoaNhap(b, id); return nhap[k] || (nhap[k] = { chu: "", am: null }); }
function boAm(n) { if (n.am && n.am.url) { if (dangNghe && dangNghe.dataset.src === n.am.url) { dungNghe(); dangNghe = null; A.removeAttribute("src"); } URL.revokeObjectURL(n.am.url); } n.am = null; }
function khungGopY(t, g, b) {
  return '<div class="gy"><div class="t"><span>' + esc(g.ten || "Thầy") + " góp ý</span>" + (luotNay[maGy(t, g)] ? ' <span class="moi">mới</span>' : "") + "<em>" + luc(g.t).replace(/^hôm nay /, "") + "</em></div>" +
    (g.chu ? '<div class="chu">' + esc(g.chu) + "</div>" : "") + (g.giay ? khungNghe("api/ghi/" + encodeURIComponent(b) + "/" + t.id + "/g" + g.t, g.giay, "Nghe góp ý") : "") +
    (g.cua ? '<button class="xoa" data-xoa-gy="' + g.t + '">Xoá góp ý</button>' : "") + "</div>";
}
function khungSoan(t, b, daCo) {
  var n = nhap[khoaNhap(b, t.id)] || { chu: "" }, dangGhi = rec && rec.gy && rec.gy.id === t.id && rec.buoi === b;
  if (dangGhi) return '<div class="soan"><div class="r"><span class="g" role="timer">' + phut(Math.floor(daDai(rec))) + '</span><span class="song" aria-hidden="true"></span></div><div class="h"><button data-v="bo-ghi">Bỏ</button><button class="g2" data-v="xong">' + STOP + "Xong, nghe lại</button></div></div>";
  if (daCo && !n.mo && !n.am && !n.chu.trim()) return '<button class="gopy" data-v="them">Góp ý thêm</button>';
  var k = n.gui || !!rec, am = n.am;
  return '<div class="soan"><textarea rows="2" maxlength="2000" placeholder="Gõ góp ý cho ' + esc(t.ten) + '..." aria-label="Góp ý cho ' + esc(t.ten) + '"' + (n.gui ? " readonly" : "") + ">" + esc(n.chu) + "</textarea>" +
    (am ? (am.nhan ? '<div class="hop-bao">' + esc(am.nhan) + "</div>" : "") + (am.url ? khungNghe(am.url, am.giay, "Nghe lại") : '<div class="goi-y">Đang chuẩn bị bài ghi...</div>') + (am.im ? '<div class="hop-bao">Bài ghi gần như không có tiếng. Thầy cô nghe thử rồi ghi lại nếu cần.</div>' : "") : "") +
    '<div class="h">' + (am ? '<button data-v="bo-am"' + (k ? " disabled" : "") + ">Bỏ bài ghi</button>" : '<button data-v="ghi"' + (k ? " disabled" : "") + ">" + MIC + "Ghi âm góp ý</button>") +
    '<button class="g2" data-v="gui"' + (k || (am && !am.url) ? " disabled" : "") + ">" + (n.gui ? "Đang gửi..." : "Gửi") + "</button></div>" + (n.bao ? '<div class="hop-bao">' + esc(n.bao) + "</div>" : "") + "</div>";
}
function guiGopY(t, b) {
  var n = layNhap(b, t.id), f = new FormData(), chu = n.chu.trim();
  if (!chu && !n.am) { var o = LOP.querySelector('[data-id="' + t.id + '"] textarea'); if (o) o.focus(); return; }
  if (chu) f.append("chu", chu);
  if (n.am) { f.append("am", n.am.blob, "gop-y"); f.append("giay", String(n.am.giay)); }
  f.append("bai", String(t.ghi.t)); n.gui = true; n.bao = ""; veLop();
  goi("gop-y/" + encodeURIComponent(b) + "/" + t.id, { method: "POST", body: f }).then(function (d) {
    boAm(n); Object.keys(nhap).forEach(function (k) { if (nhap[k] === n) delete nhap[k]; });
    (gyToi[b] = gyToi[b] || []).push({ id: t.id, t: d.gy.t, g: d.gy, luc: Date.now() }); veLaiLop(b);
  }).catch(function (e) {
    n.gui = false; n.bao = "Chưa gửi được: " + e.message + " Góp ý vẫn còn đây."; veLaiLop(b);
    if (e.st === 401) { datToi(null); manMa(); bao("Thẻ trên máy này không còn dùng được. Nhập lại mã, góp ý đang soạn vẫn còn."); }
  });
}
function veLaiLop(b) { if (moLop && lopCo && lopCo.buoi === b) veLop(); else veDem(); }
function lamGopY(v, t, b) {
  var n = layNhap(b, t.id);
  if (v === "them") { n.mo = true; veLop(); var o = LOP.querySelector('[data-id="' + t.id + '"] textarea'); if (o) o.focus(); }
  else if (v === "ghi") batGopY(t, b);
  else if (v === "xong") ketThuc();
  else if (v === "bo-ghi") { if (rec) { rec.bo = true; ketThuc(); } }
  else if (v === "bo-am") { boAm(n); veLop(); }
  else if (v === "gui") guiGopY(t, b);
}
LOP.addEventListener("input", function (e) {
  if (e.target.tagName === "TEXTAREA" && lopCo && laThay()) layNhap(lopCo.buoi, e.target.closest("[data-id]").dataset.id).chu = e.target.value;
});
LOP.addEventListener("click", function (e) {
  var x = e.target.closest("[data-v],[data-xoa-gy]"); if (!x || !lopCo || !lopCo.ds) return;
  var b = lopCo.buoi, id = x.closest("[data-id]").dataset.id, t = dsLop().filter(function (y) { return y.id === id; })[0]; if (!t) return;
  if (x.dataset.v) return lamGopY(x.dataset.v, t, b);
  if (rec) return;
  var luot1 = +x.dataset.xoaGy;
  hoi("Xoá góp ý này?", "Cả lớp sẽ không thấy góp ý này nữa, không lấy lại được.", "Không xoá", "Xoá", function () {
    return goi("gop-y/" + encodeURIComponent(b) + "/" + id + "/" + luot1, { method: "DELETE" }).then(function () { (gyToi[b] = gyToi[b] || []).push({ id: id, t: luot1, g: null, luc: Date.now() }); veLaiLop(b); });
  });
});

function veLop() {
  // đang gõ mà cột vẽ lại (tải xong danh sách...) thì trả con trỏ về đúng chỗ
  var o = document.activeElement, dangGo = o && o.tagName === "TEXTAREA" && LOP.contains(o) ? { id: o.closest("[data-id]").dataset.id, a: o.selectionStart, z: o.selectionEnd } : null;
  var cuon = LOP.querySelector(".lt"), y = cuon ? cuon.scrollTop : 0, buoiCu = LOP.dataset.buoi, cuMo = [].map.call(LOP.querySelectorAll("details[open]"), function (d) { return d.closest("[data-id]").dataset.id; });
  veLop2();
  LOP.dataset.buoi = lopCo ? lopCo.buoi : ""; if (LOP.dataset.buoi === buoiCu) LOP.querySelector(".lt").scrollTop = y;
  cuMo.forEach(function (id) { var d = LOP.querySelector('[data-id="' + id + '"] details'); if (d) d.open = true; });
  if (dangGo && (o = LOP.querySelector('[data-id="' + dangGo.id + '"] textarea'))) { o.focus({ preventScroll: true }); o.setSelectionRange(dangGo.a, dangGo.z); }
  veDem();
}
function veLop2() {
  if (dangNghe && LOP.contains(dangNghe)) { dungNghe(); dangNghe = null; }
  var b = lopCo && lopCo.buoi, ds = lopCo && lopCo.ds, h = "", dem = "";
  if (!ds) h = '<div class="trong">' + esc(lopCo && lopCo.nhan || (APP.buoi() ? "Đang tải..." : "Chưa có buổi học nào.")) + "</div>";
  else {
    ds = dsLop();
    if (toi && !laThay()) {
      var xem = daXem(), moiCo = false;
      ds.forEach(function (t) { t.gy.forEach(function (g) { var k = maGy(t, g); if (xem.indexOf(k) < 0) { xem.push(k); luotNay[k] = moiCo = true; } }); });
      if (moiCo) nho("gyxem", xem.slice(-400));
    }
    ds.sort(function (x, y) { return y.toi - x.toi || !!y.ghi - !!x.ghi || (x.ghi ? y.ghi.t - x.ghi.t : 0); });
    dem = ds.length ? ds.filter(function (t) { return t.ghi; }).length + " trên " + ds.length + " người đã nộp" : "";
    if (laThay()) { var con = ds.filter(choGopY).length; if (con) dem += " · " + con + " bài chờ góp ý"; }
    if (lopCo.nhan) h += '<div class="hop-bao" style="margin:0 0 10px">' + esc(lopCo.nhan) + "</div>";
    var gopY = function (t) {
      var nay = t.gy.filter(function (g) { return t.ghi && g.bai === t.ghi.t; }), cu = t.gy.filter(function (g) { return nay.indexOf(g) < 0; }), ve = function (g) { return khungGopY(t, g, b); };
      var cuMoi = cu.some(function (g) { return luotNay[maGy(t, g)]; });
      return nay.map(ve).join("") + (cu.length ? "<details" + (cuMoi ? " open" : "") + "><summary>" + cu.length + " góp ý cho bài đọc trước</summary>" + cu.map(ve).join("") + "</details>" : "") + (laThay() && t.ghi ? khungSoan(t, b, nay.length) : "");
    };
    h += ds.map(function (t) {
      return '<div class="bg' + (t.toi ? " toi" : "") + (t.ghi ? "" : " chua") + '" data-id="' + t.id + '"><div class="n"><span class="av" aria-hidden="true">' + esc(Array.from(t.ten)[0]) + "</span><span><b>" + esc(t.ten) + (t.toi ? " (bạn)" : "") + "</b><small>" + (t.ghi ? "Nộp " + luc(t.ghi.t) : "Chưa nộp") + "</small></span>" +
        (t.toi && t.ghi ? '<button class="xoa" id="lop-xoa">Xoá</button>' : "") + "</div>" + (t.ghi ? khungNghe("api/ghi/" + encodeURIComponent(b) + "/" + t.id + "/" + t.ghi.t, t.ghi.giay) : "") + gopY(t) + "</div>";
    }).join("") || '<div class="trong">Lớp chưa có thẻ tên của học viên nào.' + (APP.laQL() ? '<button class="nut-luu" id="lop-tao">Tạo thẻ tên</button>' : "") + "</div>";
  }
  LOP.innerHTML = '<div class="ld"><h2>Bài đọc của lớp<small>' + (dem || "&nbsp;") + '</small></h2><button class="x" aria-label="Đóng cột" title="Đóng">×</button></div><div class="lt">' + h + '</div><div class="lc">' +
    (toi ? "Đang dùng máy này: <b>" + esc(toi.ten) + '</b> · <button class="chu-nut" id="lop-doi">Đổi người</button>' : 'Đang xem bằng mật khẩu quản lý · <button class="chu-nut" id="lop-doi">Nhập mã thẻ</button>') + "</div>";
  LOP.querySelector(".ld .x").onclick = function () { if (!rec) datLop(false); };
  LOP.querySelector("#lop-doi").onclick = function () { if (!rec) manMa(); };
  var x = LOP.querySelector("#lop-xoa"); if (x) x.onclick = function () { if (!rec) manXoa(b); };
  var t = LOP.querySelector("#lop-tao"); if (t) t.onclick = function () { APP.moThe(); };
}
function hoi(td, chu, nutThoi, nut, lam, thoi) {
  man("", '<div class="canh"><div class="to">🗑️</div><h3 id="pp-td">' + td + "</h3><p>" + chu + '</p></div><div class="hai"><button class="nut-luu phu2" id="g-khong">' + nutThoi + '</button><button class="nut-luu do" id="g-xoa">' + nut + "</button></div>");
  $("#g-khong").onclick = thoi || dong;
  $("#g-xoa").onclick = function () { var n = this; n.disabled = true; lam().then(dong).catch(function (e) { n.disabled = false; bao(e.message); }); };
}
function manXoa(b) {
  hoi("Xoá bài ghi của bạn?", "Cả lớp sẽ không nghe được bài này nữa. Bạn vẫn ghi và nộp bài mới được.", "Không xoá", "Xoá", function () {
    return goi("ghi/" + encodeURIComponent(b), { method: "DELETE" }).then(function () { cuaToi[b] = { ghi: null, luc: Date.now() }; if (moLop) veLop(); });
  });
}
NUT.onclick = function () {
  if (moLop) return datLop(false);
  if (duocXem()) datLop(true); else manMa("lop");
};
document.addEventListener("visibilitychange", function () { if (!document.hidden && (moLop || toi) && !rec && A.paused && Date.now() - lucTai > (moLop ? 60000 : 300000)) taiLop(); });

/* ---------- ghi âm ---------- */
var rec = null;  // lần ghi đang chạy {mr, luong, khuc, buoi, xong, dem, ctx...}; có gy {id, n} là thầy đang ghi góp ý, hiện ngay trong cột lớp
var cho = null;  // bài đã ghi, chưa nộp {buoi, ngay, blob, url, giay, im}
var dangXin = false;
var LA_ZALO = /zalo/i.test(navigator.userAgent), LA_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function manMic(loi, lai) {
  var chan = loi === "NotAllowedError" || loi === "SecurityError";
  var h = loi === "NotFoundError" ? ["Máy này không có micro", "Bạn cắm micro hay tai nghe có micro rồi bấm Thử lại, hoặc mở app trên điện thoại, iPad."] :
    loi === "NotReadableError" || loi === "AbortError" ? ["Micro đang bận", "Có app khác đang dùng micro, ví dụ đang gọi điện. Bạn tắt app đó rồi bấm Thử lại."] :
      chan ? ["Máy đang chặn micro của trang này", ""] : ["Trình duyệt này không ghi âm được", "Bạn mở trang bằng Safari hoặc Chrome bản mới, rồi nhập mã 6 số của mình."];
  man("Chưa ghi âm được", '<div class="canh"><div class="to">🎙️</div><h3>' + h[0] + "</h3>" + (h[1] ? "<p>" + h[1] + "</p>" : "") + "</div>" +
    (chan ? '<ol class="buoc-mic"><li>Bấm nút bên trái thanh địa chỉ, chỗ ghi tên trang.</li><li>Tìm dòng <b>Micro</b>, chọn <b>Cho phép</b>.</li><li>Quay lại đây bấm <b>Thử lại</b>.</li></ol>' +
      (LA_IOS ? '<div class="goi-y">Không thấy dòng Micro? Mở <b>Cài đặt</b> của máy, vào <b>Safari</b> (hoặc <b>Chrome</b>), bật <b>Micro</b>.</div>' : "") : "") +
    (LA_ZALO || (chan && LA_IOS) ? '<div class="hop-bao">Đang mở trong Zalo? Hãy mở trang bằng Safari hoặc Chrome, rồi nhập mã 6 số của bạn.</div>' : "") +
    '<button class="nut-luu" id="g-lai">Thử lại</button><button class="nut-luu phu2" id="g-sau" style="margin-top:10px">Để sau, học bài tiếp</button>');
  $("#g-lai").onclick = function () { dong(); (lai || batDau)(); };
  $("#g-sau").onclick = dong;
}
function batDau() {
  if (rec || dangXin) return;
  if (!toi) return manMa("ghi");
  if (toi.vai === "thay") return;
  if (cho) return manNop();
  var b = APP.layBuoi(APP.buoi()); if (!b) return;
  xinMic(function (luong) { chayGhi(luong, b.x); }, batDau);
}
function batGopY(t, b) {
  if (rec || dangXin) return;
  var x = APP.layBuoi(b); if (!x) return;
  xinMic(function (luong) { chayGhi(luong, x.x, { id: t.id, n: layNhap(b, t.id) }); }, function () { batGopY(t, b); });
}
function xinMic(chay, lai) {
  APP.dungDoc(); dungNghe();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return manMic("", lai);
  dangXin = true; PG.disabled = true;
  navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (luong) {
    dangXin = false; PG.disabled = false;
    try { chay(luong); } catch (e) { luong.getTracks().forEach(function (t) { t.stop(); }); thoiGhi(); manMic("", lai); }
  }, function (e) { dangXin = false; PG.disabled = false; manMic(e && e.name, lai); });
}
PG.onclick = batDau;
function kieuGhi() {
  // Safari ghi MP4, Chrome và Firefox ghi WebM: chọn loại chính trình duyệt đó đọc lại được
  var saf = LA_IOS || (/Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Firefox/.test(navigator.userAgent));
  var ds = saf ? ["audio/mp4"] : ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];
  return ds.filter(function (k) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(k); })[0];
}
function khoaMan(k) {
  document.body.classList.toggle("dang-ghi", k && !(rec && rec.gy)); document.body.classList.toggle("dang-gopy", k && !!(rec && rec.gy));
  ["chon-buoi", "nut-them", "nut-lop"].forEach(function (id) { document.getElementById(id).disabled = k; });
}
function chayGhi(luong, x, gy) {
  var kieu = kieuGhi(), mr = new MediaRecorder(luong, Object.assign({ audioBitsPerSecond: 64000 }, kieu ? { mimeType: kieu } : {}));
  var r = rec = { mr: mr, luong: luong, khuc: [], buoi: x.ma, ngay: x.ngay, daGhi: 0, tu: Date.now(), cot: [], gy: gy };
  mr.ondataavailable = function (e) { if (e.data && e.data.size) r.khuc.push(e.data); };
  mr.onstop = function () { if (rec === r) xongGhi(); };
  mr.onerror = function () { ketThuc(); };
  var td = luong.getAudioTracks()[0];
  td.onended = function () { r.nhan = "Micro bị ngắt giữa chừng (có cuộc gọi hoặc rút tai nghe). Phần đã ghi vẫn còn đây."; ketThuc(); };
  td.onmute = function () { if (rec !== r || mr.state !== "recording") return; if (gy) td.onended(); else tamDung("Micro vừa bị ngắt. Bấm Ghi tiếp khi bạn đọc tiếp."); };
  mr.start(1000);
  khoaMan(true);
  if (gy) { gy.n.bao = ""; veLop(); } else veThanhGhi(mr);
  try {
    var AC = window.AudioContext || window.webkitAudioContext; r.ctx = new AC(); if (r.ctx.resume) r.ctx.resume();
    r.do = r.ctx.createAnalyser(); r.do.fftSize = 1024; r.ctx.createMediaStreamSource(luong).connect(r.do); r.mau = new Uint8Array(1024);
  } catch (e) { r.do = null; }
  giuSang(r);
  r.dem = setInterval(function () { nhip(r); }, 100);
}
function veThanhGhi(mr) {
  if (!RONG.matches) datLop(false);
  GHI.innerHTML = '<div class="r"><span class="g" role="timer">0:00</span><span class="song" aria-hidden="true"></span><button id="ghi-tam">' + PAU + '<span class="t2">Tạm dừng</span></button><button class="xg" id="ghi-xong">' + STOP + "Xong</button></div><p></p>";
  GHI.hidden = false; loiNhan();
  GHI.querySelector("#ghi-tam").onclick = function () { if (mr.state === "paused") ghiTiep(); else tamDung(); };
  GHI.querySelector("#ghi-xong").onclick = ketThuc;
}
function giuSang(r) { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (k) { if (rec === r) r.sang = k; else k.release(); }).catch(function () {}); }
document.addEventListener("visibilitychange", function () { if (!document.hidden && rec) giuSang(rec); });
function daDai(r) { return (r.daGhi + (r.tu ? Date.now() - r.tu : 0)) / 1000; }
function nhip(r) {
  if (rec !== r) return;
  var g = daDai(r), o = r.gy ? LOP.querySelector('[data-id="' + r.gy.id + '"] .soan') : GHI, toiDa = r.gy ? GOP_Y_GIAY : DAI_NHAT;
  if (o && o.querySelector(".g")) o.querySelector(".g").textContent = phut(Math.floor(g)); else o = null;
  if (o && r.do && r.tu) {
    r.do.getByteTimeDomainData(r.mau); var m = 0; for (var i = 0; i < r.mau.length; i++) m = Math.max(m, Math.abs(r.mau[i] - 128));
    r.cot.push(Math.round(3 + Math.min(1, m / 80) * 23)); if (r.cot.length > 160) r.cot.shift();
    o.querySelector(".song").innerHTML = r.cot.map(function (h) { return '<i style="height:' + h + 'px"></i>'; }).join("");
  }
  if (g >= toiDa) { r.nhan = "Đã ghi đủ " + toiDa / 60 + " phút nên máy tự dừng."; ketThuc(); }
}
function loiNhan(chu, bo) {
  var p = GHI.querySelector("p"); p.textContent = chu || "Cứ đọc và vuốt bài lên bình thường. Đọc vấp thì đọc lại câu đó, không cần ghi lại từ đầu.";
  if (!bo) return;
  var n = document.createElement("button"); n.className = "chu-nut"; n.id = "ghi-bo"; n.textContent = "Bỏ, không ghi nữa"; p.append(" ", n);
  n.onclick = function () { hoi("Bỏ bài đang ghi?", "Bài này chưa nộp. Bỏ rồi thì không lấy lại được.", "Giữ lại", "Bỏ bài", function () { if (rec) { rec.bo = true; ketThuc(); } return Promise.resolve(); }); };
}
function nutTam(dung) { var n = GHI.querySelector("#ghi-tam"); n.innerHTML = (dung ? MIC : PAU) + '<span class="t2">' + (dung ? "Ghi tiếp" : "Tạm dừng") + "</span>"; n.setAttribute("aria-label", dung ? "Ghi tiếp" : "Tạm dừng"); GHI.classList.toggle("tam", dung); }
function tamDung(chu) { var r = rec; if (!r || r.mr.state !== "recording") return; r.mr.pause(); r.daGhi += Date.now() - r.tu; r.tu = 0; nutTam(true); loiNhan(chu || "Đang tạm dừng. Bấm Ghi tiếp để đọc tiếp, hoặc Xong để nghe lại.", true); }
function ghiTiep() { var r = rec; if (!r || r.mr.state !== "paused") return; r.mr.resume(); r.tu = Date.now(); if (r.ctx && r.ctx.resume) r.ctx.resume(); nutTam(false); loiNhan(); }
function ketThuc() { var r = rec; if (!r || r.dung) return; r.dung = true; r.giay = daDai(r); if (r.mr.state === "inactive") xongGhi(); else r.mr.stop(); }
function thoiGhi() {
  var r = rec; rec = null; GHI.hidden = true; GHI.classList.remove("tam"); khoaMan(false); theoMan();
  if (!r) return; clearInterval(r.dem);
  r.luong.getTracks().forEach(function (t) { t.onended = t.onmute = null; t.stop(); });
  if (r.ctx) r.ctx.close().catch(function () {}); if (r.sang) r.sang.release().catch(function () {});
}
function xongGhi() {
  var r = rec, giay = r.giay == null ? daDai(r) : r.giay, goc = new Blob(r.khuc, { type: r.mr.mimeType || (r.khuc[0] || {}).type || "" });
  thoiGhi();
  if (r.bo) { if (r.gy) veLaiLop(r.buoi); return; }
  if (!goc.size) { if (r.gy) veLaiLop(r.buoi); return manMic("NotReadableError", r.gy && function () {}); }
  if (r.gy) return xongGopY(r, goc, giay);
  var c = cho = { buoi: r.buoi, ngay: r.ngay, giay: Math.max(1, Math.round(giay)), nhan: r.nhan, blob: null };
  veNut(); manNop();
  doiMp3(goc, function (p) { var i = cho === c && $("#g-tien"); if (i) i.style.width = Math.round(p * 100) + "%"; }).then(function (kq) {
    c.blob = kq.blob; c.giay = Math.max(1, Math.round(kq.giay)); c.im = kq.im;
  }, function () { c.blob = goc; }).then(function () {
    if (cho !== c) return;
    c.url = URL.createObjectURL(c.blob); if (cuaMinh() && $("#g-chuan-bi")) manNop();
  });
}
function xongGopY(r, goc, giay) {
  var n = r.gy.n, am = n.am = { giay: Math.max(1, Math.round(giay)), nhan: r.nhan, blob: null }; veLaiLop(r.buoi);
  doiMp3(goc, function () {}).then(function (kq) { am.blob = kq.blob; am.giay = Math.max(1, Math.round(kq.giay)); am.im = kq.im; }, function () { am.blob = goc; }).then(function () {
    if (n.am === am) { am.url = URL.createObjectURL(am.blob); veLaiLop(r.buoi); }
  });
}
function doiMp3(blob, tien) {
  var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  return blob.arrayBuffer().then(function (buf) {
    return new Promise(function (ok, hong) { var o = new OC(1, 1, 24000), p = o.decodeAudioData(buf, ok, hong); if (p && p.catch) p.catch(hong); });
  }).then(function (am) {
    var pcm = new Float32Array(am.getChannelData(0)), to = 0;
    for (var i = 0; i < pcm.length; i++) { var v = Math.abs(pcm[i]); if (v > to) to = v; }
    return new Promise(function (ok, hong) {
      var w = new Worker("ghi-mp3.js?v=" + APP.phienBan);
      w.onerror = function () { w.terminate(); hong(new Error("mp3")); };
      w.onmessage = function (e) {
        if (e.data.tien) return tien(e.data.tien);
        w.terminate(); if (!e.data.mp3.size) return hong(new Error("mp3")); ok({ blob: e.data.mp3, giay: am.duration, im: to < 0.01 });
      };
      w.postMessage({ pcm: pcm, hz: am.sampleRate }, [pcm.buffer]);
    });
  });
}
function boCho() { if (cho && cho.url) { dungNghe(); dangNghe = null; A.removeAttribute("src"); URL.revokeObjectURL(cho.url); } cho = null; veNut(); }
function manNop() {
  var c = cho, khac = c.buoi !== APP.buoi();
  man("Nghe lại rồi nộp",
    (c.nhan ? '<div class="hop-bao" style="margin:0 0 10px">' + esc(c.nhan) + "</div>" : "") +
    (khac ? '<div class="goi-y" style="margin:0 0 8px">Bài ghi của <b>buổi ' + esc(APP.ngayVN(c.ngay)) + "</b>, chưa nộp.</div>" : "") +
    (c.url ? '<div class="pm">' + khungNghe(c.url, c.giay) + "</div>" : '<div class="pm" id="g-chuan-bi"><div class="goi-y" style="margin:8px 0 6px">Đang chuẩn bị bài ghi...</div><div class="thanh"><i id="g-tien"></i></div></div>') +
    (c.im ? '<div class="hop-bao">Bài ghi gần như không có tiếng. Bạn nghe thử, nếu im thì kiểm tra micro rồi ghi lại.</div>' : "") +
    '<div class="hop-bao" id="g-thay" hidden></div>' +
    '<button class="nut-luu" id="g-nop"' + (c.url ? "" : " disabled") + ">Nộp bài</button>" +
    '<button class="nut-luu phu2" id="g-ghi-lai" style="margin-top:10px">' + (khac ? "Bỏ bài này, ghi buổi đang mở" : "Ghi lại từ đầu") + "</button>" +
    '<button class="nut-luu phu2 bo" id="g-bo" style="margin-top:10px">Không nộp, bỏ bài này</button>' +
    '<div class="nho">Nộp xong, cả lớp và thầy nghe được bài của bạn. Muốn nộp sau thì bấm × ở góc trên, bài vẫn giữ tới khi bạn đóng trang.</div>');
  $("#g-bo").onclick = function () { hoi("Bỏ bài vừa ghi?", "Bài này chưa nộp nên chưa ai nghe được. Bỏ rồi thì không lấy lại được.", "Giữ lại", "Bỏ bài", function () { if (cho === c) boCho(); return Promise.resolve(); }, manNop); };
  $("#g-ghi-lai").onclick = function () { dong(); boCho(); batDau(); };
  $("#g-nop").onclick = function () { nop(c, this); };
  // đã nộp buổi này rồi thì nhắc bản mới thay bản cũ
  var nhac = function () {
    var ds = lopCo && lopCo.buoi === c.buoi && lopCo.ds, t = ds && toi && ds.filter(function (x) { return x.id === toi.id; })[0], g = t && ghiCua(t, c.buoi), o = $("#g-thay");
    if (g && o && cho === c) { o.hidden = false; o.innerHTML = "Bạn đã nộp bài này " + luc(g.t) + ". Nộp lần này thì bản mới <b>thay</b> bản cũ."; }
  };
  if (lopCo && lopCo.buoi === c.buoi) nhac(); else if (!khac && !c.hoi) { c.hoi = true; taiLop().then(nhac); }
}
function nop(c, nut) {
  dungNghe(); nut.disabled = true; nut.textContent = "Đang nộp..."; $("#g-ghi-lai").disabled = $("#g-bo").disabled = true;
  goi("ghi/" + encodeURIComponent(c.buoi), { method: "PUT", headers: { "x-giay": String(c.giay), "content-type": c.blob.type || "application/octet-stream" }, body: c.blob }).then(function (d) {
    cuaToi[c.buoi] = { ghi: d.ghi, luc: d.ghi.t }; if (cho === c) { dong(); boCho(); }
    if (moLop) taiLop(); else datLop(true);
  }).catch(function (e) {
    if (cho !== c) return;
    if (e.st === 401) { datToi(null); manMa(); return bao("Thẻ tên trên máy này không còn dùng được. Nhập lại mã, bài ghi vẫn còn, bấm Nộp bài là gửi tiếp."); }
    if (!cuaMinh() || !$("#g-nop")) return;
    $("#g-nop").disabled = $("#g-ghi-lai").disabled = $("#g-bo").disabled = false; $("#g-nop").textContent = "Nộp lại"; bao("Chưa nộp được: " + e.message + " Bài ghi vẫn còn đây.");
  });
}
addEventListener("beforeunload", function (e) { if (rec || cho || coNhap()) { e.preventDefault(); e.returnValue = ""; } });

/* ---------- nối với phần đọc bài ---------- */
window.TAPDOC_GA = {
  // sắp phát giọng mẫu: đang ghi âm thì chặn (trả true), không thì tắt bài đang nghe
  truocKhiDoc: function () { if (rec) return true; dungNghe(); return false; },
  doiBuoi: function () { if (dangNghe && LOP.contains(dangNghe)) { dungNghe(); dangNghe = null; } if (moLop && (!lopCo || lopCo.buoi !== APP.buoi())) taiLop(); else if (!moLop && lopCo && lopCo.buoi !== APP.buoi()) xemTruoc(); },
  quyen: function () { veNut(); if (moLop && !duocXem()) datLop(false, true); else if (moLop) veLop(); },
  taiLop: function () { if (moLop) taiLop(); }
};
veNut();
var m = /[?&]the=([^&#]+)/.exec(location.search);
goi("toi").then(function (d) { datToi(d.the); }).catch(function () {}).then(function () {
  theoMan();
  if (!m) return;
  var khoa = decodeURIComponent(m[1]), boLink = function () { history.replaceState(null, "", location.pathname); };
  return goi("vao", { json: { khoa: khoa, xem: true } }).then(function (d) {
    boLink(); if (!toi || toi.id !== d.the.id) manChao(d.the, khoa); else datToi(d.the);
  }).catch(function (e) { if (e.st === 401) boLink(); if (toi && e.st === 401) return; manMa(); bao(e.message); });
});
})();
