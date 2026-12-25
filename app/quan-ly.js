/* Chế độ quản lý của app tập đọc: nút + (thêm buổi học) và nút ✏️ (sửa, ẩn, xoá buổi học).
   Chỉ tải file này khi bấm + hay ✏️, học viên bình thường không tải.
   Luồng: mật khẩu quản lý -> link hoặc file Word/PDF + ngày, tiêu đề, ghi chú -> máy nạp bài
          (tải file, tách chữ, điền chú âm Đài Loan, thu 4 giọng đọc) -> xem lại -> lưu lên máy chủ.
   File PDF (file lạ, không theo mẫu chuẩn) thì nhờ AI xếp thành thẻ, máy đếm lại chữ Hán từng thẻ với file gốc,
   thẻ thiếu chữ tô vàng để anh sửa tay. AI lỗi hay hết lượt thì quay về cách đọc thường. Word, Google Doc giữ cách đọc chuẩn. */
(function () {
"use strict";
var APP = window.TAPDOC_APP, P = document.getElementById("popup"), CS = P.querySelector(".cs");
var GIONG = window.TAPDOC_GIONG || [];
var SDK = "https://cdn.jsdelivr.net/npm/microsoft-cognitiveservices-speech-sdk@1.53.0/distrib/browser/microsoft.cognitiveservices.speech.sdk.bundle-min.js";
var PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/";
var X = null, TD = null, dangNap = false, veG = null;

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function $(s) { return CS.querySelector(s); }
function layVe() { try { return localStorage.getItem("tapdoc.ve") || ""; } catch (e) { return ""; } }
function datVe(v) { try { if (v) localStorage.setItem("tapdoc.ve", v); else localStorage.removeItem("tapdoc.ve"); } catch (e) {} APP.veQuanLy(); }
var veTam = "";  // không nhớ trên máy: giữ vé trong lúc mở trang
function ve() { return veTam || layVe(); }

function goi(duong, opt) {
  opt = opt || {}; opt.headers = Object.assign({}, opt.headers, { "x-quan-ly": ve() });
  return fetch("api/" + duong, opt).then(function (r) {
    if (r.ok) return r;
    return r.json().catch(function () { return {}; }).then(function (d) {
      var e = new Error(d.loi || (r.status === 404 ? "Máy chủ chưa sẵn sàng (chưa có phần lưu bài)." : "Máy chủ báo lỗi " + r.status));
      e.st = r.status; throw e;
    });
  }, function () { throw new Error("Không kết nối được máy chủ. Anh kiểm tra mạng rồi thử lại."); });
}
function napScript(src) {
  return new Promise(function (ok, hong) {
    var s = document.createElement("script"); s.src = src; s.onload = ok;
    s.onerror = function () { hong(new Error("Không tải được bộ phận " + src.split("/").pop() + ". Anh kiểm tra mạng.")); };
    document.head.appendChild(s);
  });
}
function napXuLy() {
  if (TD) return Promise.resolve();
  return (window.TAPDOC_XL ? Promise.resolve() : napScript("xu-ly.js?v=" + (APP.phienBan || "1"))).then(function () {
    // máy còn giữ bộ xử lý cũ (thiếu phần AI) thì tải lại bản mới, bỏ qua bộ nhớ đệm
    if (window.TAPDOC_XL && window.TAPDOC_XL.suaThe) return;
    return napScript("xu-ly.js?v=" + Date.now());
  }).then(function () {
    X = window.TAPDOC_XL;
    return fetch("tu-dien/tw.txt?v=" + (APP.phienBan || "1")).then(function (r) { if (!r.ok) throw new Error("Không tải được bảng chú âm Đài Loan."); return r.text(); });
  }).then(function (t) { TD = X.TuDien(t); });
}

/* ---------- khung cửa sổ ---------- */
function man(tieuDe, than, coX, lop) {
  CS.className = "cs" + (lop ? " " + lop : "");
  CS.innerHTML = '<div class="dau"><h2 id="pp-td">' + tieuDe + '</h2>' + (coX === false ? "" : '<button class="x" aria-label="Đóng" title="Đóng">×</button>') + '</div><div class="than">' + than + "</div>";
  var x = CS.querySelector(".dau .x"); if (x) x.onclick = dong;
  P.classList.add("hien"); CS.scrollTop = 0;
}
function dong() {
  if (dangNap) return;
  P.classList.remove("hien");
}
function bao(el, chu, tot) { el.style.display = "block"; el.className = "pp-bao" + (tot ? " tot" : ""); el.innerHTML = chu; }

/* ---------- 1. mật khẩu ---------- */
var sauVao = null;  // màn mở tiếp sau khi nhập đúng mật khẩu (thêm hay sửa buổi)
function manMatKhau(coMatKhau, tieuDe) {
  if (!coMatKhau) {
    man("Đặt mật khẩu quản lý",
      '<div class="canh"><div class="to">🔑</div><h3>Lần đầu dùng: anh đặt mật khẩu quản lý</h3><p>Chỉ người có mật khẩu này mới thêm hoặc sửa bài. Học viên không cần mật khẩu.</p></div>' +
      '<label for="q-mk">Mật khẩu mới (ít nhất 6 ký tự)</label><input id="q-mk" type="password" autocomplete="new-password">' +
      '<label for="q-mk2">Nhập lại mật khẩu</label><input id="q-mk2" type="password" autocomplete="new-password">' +
      '<label class="chk"><input type="checkbox" id="q-nho" checked> Nhớ trên máy này, không hỏi lại</label>' +
      '<button class="nut-luu" id="q-ok">Đặt mật khẩu</button><div class="pp-bao" id="q-bao"></div>');
    $("#q-ok").onclick = function () {
      var a = $("#q-mk").value, b = $("#q-mk2").value, nho = $("#q-nho").checked;
      if (a.length < 6) return bao($("#q-bao"), "Mật khẩu cần ít nhất 6 ký tự.");
      if (a !== b) return bao($("#q-bao"), "Hai lần nhập chưa giống nhau.");
      this.disabled = true;
      goi("dat-mk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mk: a, nho: nho }) })
        .then(function (r) { return r.json(); }).then(function (d) { daVao(d.ve, nho); })
        .catch(function (e) { $("#q-ok").disabled = false; bao($("#q-bao"), esc(e.message)); });
    };
    return;
  }
  man(tieuDe || "Thêm buổi học",
    '<div class="canh"><div class="to">🔒</div><h3>Chỉ người quản lý mới thêm hoặc sửa bài</h3><p>Học viên chỉ cần mở link lớp để nghe, không cần mật khẩu.</p></div>' +
    '<label for="q-mk">Mật khẩu quản lý</label><input id="q-mk" type="password" autocomplete="current-password">' +
    '<label class="chk"><input type="checkbox" id="q-nho" checked> Nhớ trên máy này, không hỏi lại</label>' +
    '<button class="nut-luu" id="q-ok">Mở khoá</button><div class="nho">Nhập sai 5 lần thì phải chờ 15 phút rồi thử lại.</div><div class="pp-bao" id="q-bao"></div>');
  var vao = function () {
    var mk = $("#q-mk").value, nho = $("#q-nho").checked; if (!mk) return;
    $("#q-ok").disabled = true;
    goi("dang-nhap", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mk: mk, nho: nho }) })
      .then(function (r) { return r.json(); }).then(function (d) { daVao(d.ve, nho); })
      .catch(function (e) { $("#q-ok").disabled = false; $("#q-mk").select(); bao($("#q-bao"), esc(e.message)); });
  };
  $("#q-ok").onclick = vao;
  $("#q-mk").onkeydown = function (e) { if (e.key === "Enter") vao(); };
  setTimeout(function () { var i = $("#q-mk"); if (i) i.focus(); }, 50);
}
function daVao(v, nho) {
  if (nho) { veTam = ""; datVe(v); } else { veTam = v; datVe(""); APP.veQuanLy(true); }
  var f = sauVao || manThem; sauVao = null; f();
}

/* ---------- 2. thêm buổi ---------- */
var nhap = { tab: "link" };
function homNay() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
function manThem() {
  var napLai = nhap.maCu ? APP.layBuoi(nhap.maCu) : null;
  if (nhap.maCu && !napLai) nhap = { tab: nhap.tab };
  man(napLai ? "Nạp lại buổi học" : "Thêm buổi học",
    (napLai ? '<div class="dang-nap-lai">Nạp lại buổi <b>' + esc(APP.ngayVN(napLai.x.ngay)) + "</b>. Bài mới sẽ thay bài cũ khi anh bấm Lưu ở bước xem lại." +
      (nhap.tab === "file" ? " Bài này nạp từ file trên máy, anh chọn lại file đã sửa." : nhap.tab === "chu" ? " Chữ đã dán của bài cũ có sẵn trong ô, anh sửa rồi bấm Nạp bài." : "") + ' <button id="q-bo-nap-lai">Thôi, thêm buổi mới</button></div>' : "") +
    '<div class="tab" role="tablist"><button data-t="link">Dán link</button><button data-t="file">Chọn file</button><button data-t="chu">Dán chữ</button></div>' +
    '<div id="q-o-link"><label for="q-link">Link bài học</label><input id="q-link" type="url" inputmode="url" placeholder="https://...">' +
    '<div class="nguon"><span>OneDrive</span><span>Google Drive</span><span>Google Doc</span><span>file .docx</span><span>file .pdf</span></div>' +
    '<div class="goi-y">Link phải để chế độ "ai có link đều xem được".</div></div>' +
    '<div id="q-o-file"><label for="q-file">File bài học</label><input id="q-file" type="file" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document">' +
    '<div class="goi-y">File Word (.docx) hoặc PDF có chữ (không phải PDF chụp ảnh).</div></div>' +
    '<div id="q-o-chu"><label for="q-chu">Chữ của bài học</label><textarea id="q-chu" class="o-dan" rows="7"></textarea>' +
    '<div class="dem-dan"><span id="q-dem"></span><span>Bấm giữ trong ô rồi chọn Dán</span></div>' +
    '<div class="goi-y">Dán chữ anh soạn trong Zalo, Messenger, Word, Google Doc hay trang web. File PDF thì anh dùng thẻ Chọn file. Bài cần có chữ Hán phồn thể; bính âm, tiếng Việt có thì giữ, thiếu thì máy điền.</div>' +
    '<label class="cong-tac ai"><span class="chu"><b>Nhờ AI xếp <span class="nhan-ai">AI</span></b><small>Bật khi chữ dán lộn xộn, không theo mẫu. Để tắt thì app đọc theo cách thường.</small></span><input type="checkbox" id="q-ai"><span class="nut-gat" aria-hidden="true"></span></label>' +
    '<div class="goi-y tu-may">📚 Bài chưa có từ vựng thì máy tự lọc từ đáng học, nghĩa có nhãn <span class="may">máy dịch</span>. Anh xem và bỏ bớt ở bước sau.</div>' +
    '<div class="goi-y ai" id="q-ai-nho">AI sẽ xếp lại thành thẻ, rồi em đếm chữ Hán từng thẻ so với chữ anh dán. Thẻ nào thiếu chữ thì tô vàng để anh sửa tay. Mỗi ngày dùng được khoảng 2 file cỡ 20 trang.</div></div>' +
    '<label for="q-ngay">Ngày buổi học</label><input id="q-ngay" type="date">' +
    '<label for="q-td">Tiêu đề buổi học</label><input id="q-td" type="text" placeholder="Ví dụ: Bài 2, luyện công buổi sáng">' +
    '<label for="q-gc">Ghi chú (không bắt buộc)</label><textarea id="q-gc" rows="2"></textarea>' +
    '<button class="nut-luu" id="q-nap">Nạp bài</button><div class="pp-bao" id="q-bao"></div>' +
    '<div class="ql-dong">🔓 Đang ở chế độ quản lý · <button id="q-khoa">Khoá lại</button></div>');
  $("#q-link").value = nhap.link || ""; $("#q-ngay").value = nhap.ngay || homNay();
  $("#q-td").value = nhap.tieude || ""; $("#q-gc").value = nhap.ghichu || "";
  $("#q-chu").value = nhap.chu || ""; $("#q-ai").checked = !!nhap.ai;
  var veDem = function () {
    var d = demDan($("#q-chu").value), ai = $("#q-ai").checked, el = $("#q-dem");
    el.className = d.han ? "" : "chua";
    el.textContent = d.han ? "✓ " + (ai ? "" : d.dong + " câu tiếng Trung · ") + d.han + " chữ Hán" : $("#q-chu").value.trim() ? "Chưa thấy chữ Hán trong chữ anh dán" : "";
    $("#q-ai-nho").style.display = ai ? "" : "none";
  };
  $("#q-chu").oninput = veDem; $("#q-ai").onchange = veDem; veDem();
  var veTab = function () {
    CS.querySelectorAll(".tab button").forEach(function (b) { b.classList.toggle("chon", b.dataset.t === nhap.tab); b.setAttribute("aria-selected", b.dataset.t === nhap.tab); });
    $("#q-o-link").style.display = nhap.tab === "link" ? "" : "none"; $("#q-o-file").style.display = nhap.tab === "file" ? "" : "none";
    $("#q-o-chu").style.display = nhap.tab === "chu" ? "" : "none";
  };
  CS.querySelectorAll(".tab button").forEach(function (b) { b.onclick = function () { nhap.tab = b.dataset.t; veTab(); }; });
  veTab();
  $("#q-khoa").onclick = khoa;
  if (napLai) $("#q-bo-nap-lai").onclick = function () { nhap = { tab: nhap.tab }; manThem(); };
  $("#q-nap").onclick = function () {
    var f = { tab: nhap.tab, link: $("#q-link").value.trim(), file: $("#q-file").files[0], chu: $("#q-chu").value, ai: $("#q-ai").checked,
              ngay: $("#q-ngay").value, tieude: $("#q-td").value.trim(), ghichu: $("#q-gc").value.trim(), maCu: nhap.maCu, an: nhap.an };
    nhap = { tab: f.tab, link: f.link, chu: f.chu, ai: f.ai, ngay: f.ngay, tieude: f.tieude, ghichu: f.ghichu, maCu: f.maCu, an: f.an };
    if (f.tab === "link" && !/^https:\/\/\S+$/i.test(f.link)) return bao($("#q-bao"), "Anh dán link bắt đầu bằng https:// giúp em.");
    if (f.tab === "file" && !f.file) return bao($("#q-bao"), "Anh chọn file Word hoặc PDF giúp em.");
    if (f.tab === "file" && !/\.(docx|pdf)$/i.test(f.file.name)) return bao($("#q-bao"), "Em chỉ đọc được file .docx hoặc .pdf.");
    if (f.tab === "chu") { var loiDan = kiemDan(f.chu); if (loiDan) return bao($("#q-bao"), loiDan); }
    if (!f.ngay) return bao($("#q-bao"), "Anh chọn ngày buổi học giúp em.");
    if (f.tab !== "file") f.file = null;
    if (f.tab !== "link") f.link = "";
    if (f.tab !== "chu") { f.chu = ""; f.ai = false; }
    napBai(f);
  };
}

// chữ anh dán: đếm chữ Hán và số dòng có chữ Hán (mỗi dòng như vậy thường là một câu)
// AI so thẻ với chữ gốc: file gốc, hay chữ anh dán
var tenGoc = "file gốc";
var HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g, DAN_TOI_DA = 200000;
function demDan(s) {
  s = String(s || "");
  return { han: (s.match(HAN) || []).length, dong: s.split(/\r?\n/).filter(function (d) { return (d.match(HAN) || []).length; }).length };
}
function kiemDan(s) {
  if (!String(s || "").trim()) return "Anh dán chữ của bài học vào ô giúp em.";
  if (!demDan(s).han) return "Chưa thấy chữ Hán trong chữ anh dán. Bài cần có chữ Hán phồn thể.";
  if (s.length > DAN_TOI_DA) return "Chữ dán dài quá (hơn 200.000 ký tự). Anh chia thành vài buổi giúp em.";
  return "";
}

/* ---------- 3. nạp bài ---------- */
var BUOC = [["tai", "Tải file về"], ["doc", "Đọc chữ Hán phồn thể"], ["ai", 'AI xếp bài thành thẻ <span class="nhan-ai">AI</span>'], ["dem", "Đếm lại chữ Hán từng thẻ"],
            ["am", "Điền chú âm và bính âm"], ["dich", 'Máy dịch tiếng Việt chỗ thiếu <span class="nhan-ai">AI</span>'], ["tu", 'Máy chọn từ vựng <span class="nhan-ai">AI</span>'], ["giong", "Thu giọng đọc"], ["xem", "Chờ xem lại rồi lưu"]];
var CHI_AI = { ai: 1, dem: 1 };  // hai bước này chỉ hiện khi file đi đường AI
function manNap() {
  man("Đang nạp bài",
    '<div class="thanh"><i id="q-thanh"></i></div><div class="goi-y" style="margin-bottom:8px">Khoảng 2 đến 4 phút. Anh để nguyên màn hình này, đừng đóng.</div>' +
    '<ul class="buoc">' + BUOC.map(function (b) { return '<li class="doi" id="q-b-' + b[0] + '"' + (CHI_AI[b[0]] || b[0] === "dich" || b[0] === "tu" ? ' hidden' : "") + '><span class="dot"></span><div>' + b[1] + '<small></small></div></li>'; }).join("") + "</ul>" +
    '<div class="pp-bao" id="q-bao"></div>', false);
  soBuoc();
}
// đánh số lại các bước đang hiện (bước AI chỉ hiện với file PDF)
function soBuoc() {
  var i = 0;
  CS.querySelectorAll(".buoc li").forEach(function (li) { if (li.hidden) return; i++; var d = li.querySelector(".dot"); if (!/[✓!]/.test(d.textContent)) d.textContent = i; });
}
function hienBuocAi() {
  Object.keys(CHI_AI).forEach(function (t) { var li = document.getElementById("q-b-" + t); if (li) li.hidden = false; });
  var g = CS.querySelector(".thanh + .goi-y"); if (g) g.textContent = "Khoảng 1 đến 2 phút cho phần AI, rồi thêm 2 đến 4 phút thu giọng. Anh để nguyên màn hình này, đừng đóng.";
  if (!$("#q-nho-ai")) { var n = document.createElement("div"); n.className = "nho"; n.id = "q-nho-ai"; n.textContent = "AI chạy trên gói miễn phí của Cloudflare: mỗi ngày nạp được khoảng 2 file PDF cỡ 20 trang."; CS.querySelector(".than").appendChild(n); }
  soBuoc();
}
function buoc(ten, trangThai, ghi) {
  var li = document.getElementById("q-b-" + ten); if (!li) return;
  li.className = trangThai; if (ghi != null) li.querySelector("small").innerHTML = ghi;
  if (trangThai === "xong") li.querySelector(".dot").textContent = "✓";
  if (trangThai === "loi") li.querySelector(".dot").textContent = "!";
}
function thanh(p) { var t = document.getElementById("q-thanh"); if (t) t.style.width = Math.round(p * 100) + "%"; }
function hong(e) {
  dangNap = false;
  CS.querySelectorAll(".buoc li.dang").forEach(function (li) { li.className = "loi"; li.querySelector(".dot").textContent = "!"; });
  var d = document.createElement("div"); d.className = "hai";
  d.innerHTML = '<button class="nut-luu phu2" id="q-lai">Quay lại</button>';
  CS.querySelector(".than").appendChild(d);
  bao($("#q-bao"), esc(e.message || e));
  $("#q-lai").onclick = manThem;
  var dau = CS.querySelector(".dau"); if (!dau.querySelector(".x")) { var x = document.createElement("button"); x.className = "x"; x.textContent = "×"; x.onclick = dong; dau.appendChild(x); }
}

function taiNguon(f) {
  if (f.file) return f.file.arrayBuffer().then(function (buf) { return { buf: buf, loai: /\.pdf$/i.test(f.file.name) ? "pdf" : "docx", ten: f.file.name }; });
  return goi("tai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: f.link }) })
    .then(function (r) { var loai = r.headers.get("x-loai"); return r.arrayBuffer().then(function (buf) { return { buf: buf, loai: loai, ten: loai === "pdf" ? "file PDF" : "file Word" }; }); });
}

/* PDF có chữ: lấy chữ từng trang, ghép các mảnh cùng một dòng (cùng độ cao) thành một dòng */
function docPdf(buf) {
  return import(PDFJS + "pdf.min.mjs").then(function (pdfjs) {
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs";
    return pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  }).then(function (pdf) {
    var dong = [], viec = Promise.resolve();
    for (var i = 1; i <= pdf.numPages; i++) (function (i) {
      viec = viec.then(function () { return pdf.getPage(i); }).then(function (tr) { return tr.getTextContent(); }).then(function (nd) {
        var hang = [], cuoi = null;
        nd.items.forEach(function (it) {
          if (!("str" in it)) return;
          var y = it.transform[5], h = Math.abs(it.transform[3]) || 10;
          if (cuoi && Math.abs(cuoi.y - y) < h * 0.5 && !it.hasEOL) { cuoi.t += it.str; }
          else if (cuoi && Math.abs(cuoi.y - y) < h * 0.5) { cuoi.t += it.str; cuoi = null; }
          else { cuoi = { y: y, t: it.str }; hang.push(cuoi); if (it.hasEOL) cuoi = null; }
        });
        hang.forEach(function (h) { dong.push(h.t); });
      });
    })(i);
    return viec.then(function () { return dong.join("\n"); });
  });
}

/* ---------- thu giọng đọc (khoá Azure ở máy chủ, máy anh chỉ nhận vé ngắn hạn) ---------- */
function veGiong() {
  if (veG && Date.now() - veG.luc < 8 * 60 * 1000) return Promise.resolve(veG);
  return goi("ve-giong").then(function (r) { return r.json(); }).then(function (d) { veG = { ve: d.ve, vung: d.vung, luc: Date.now() }; return veG; });
}
function cho(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function doc1(text, giong) {
  return veGiong().then(function (v) {
    return new Promise(function (ok, hong) {
      var S = window.SpeechSDK, cfg = S.SpeechConfig.fromAuthorizationToken(v.ve, v.vung), moc = [];
      cfg.speechSynthesisVoiceName = giong;
      cfg.speechSynthesisOutputFormat = S.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;
      var may = new S.SpeechSynthesizer(cfg, null);
      may.wordBoundary = function (s, e) {
        if (e.boundaryType === S.SpeechSynthesisBoundaryType.Word || e.boundaryType === "WordBoundary") { var a = e.audioOffset / 1e7; moc.push([a, a + e.duration / 1e7, e.text]); }
      };
      may.speakTextAsync(text, function (r) {
        may.close();
        if (r.reason === S.ResultReason.SynthesizingAudioCompleted) ok({ audio: r.audioData, moc: moc, dai: r.audioDuration / 1e7 });
        else hong(new Error(r.errorDetails || "Dịch vụ giọng đọc không trả tiếng."));
      }, function (e) { may.close(); hong(new Error(String(e))); });
    });
  });
}
function doc1Lai(text, giong, lan) {
  return doc1(text, giong).catch(function (e) {
    if ((lan || 0) >= 3) throw e;
    if (/401|token|auth/i.test(e.message)) veG = null;
    return cho(/429|too many|throttl/i.test(e.message) ? 20000 : 3000).then(function () { return doc1Lai(text, giong, (lan || 0) + 1); });
  });
}
// gán thời điểm bắt đầu cho từng ký tự của text theo mốc từng từ (giống tinh_moc của nap-buoi.py)
function tinhMoc(text, moc) {
  var t = new Array(text.length).fill(null), cur = 0;
  moc.forEach(function (m) {
    var i = text.indexOf(m[2], cur); if (i < 0 || !m[2]) return;
    var n = m[2].length;
    for (var k = 0; k < n; k++) t[i + k] = Math.round((m[0] + (m[1] - m[0]) * k / n) * 1000) / 1000;
    cur = i + n;
  });
  return t;
}
// đọc một phần (bài đọc hoặc từ vựng): chia nhóm cho vừa sức dịch vụ, nối tiếng lại, cộng dồn thời gian
function docPhan(ds, sep, giong) {
  var nhom = [[]], dem = 0;
  ds.forEach(function (s, k) {
    if (dem + s.length > 1200 && nhom[nhom.length - 1].length) { nhom.push([]); dem = 0; }
    nhom[nhom.length - 1].push(k); dem += s.length + sep.length;
  });
  var manh = [], bu = 0, doan = new Array(ds.length), viec = Promise.resolve();
  nhom.forEach(function (g) {
    viec = viec.then(function () {
      var noi = g.map(function (k) { return ds[k]; }).join(sep).replace(/[／/]/g, "、");
      return doc1Lai(noi, giong).then(function (r) {
        if (!r.moc.length) throw new Error("Dịch vụ giọng đọc không trả mốc thời gian từng chữ.");
        var t = tinhMoc(noi, r.moc), start = 0;
        g.forEach(function (k) {
          var s = ds[k], tt = [];
          for (var i = 0; i < s.length;) { var v = t[start + i]; tt.push(v == null ? null : Math.round((v + bu) * 1000) / 1000); i += s.codePointAt(i) > 0xffff ? 2 : 1; }
          var co = tt.filter(function (x) { return x != null; });
          doan[k] = { s: co.length ? co[0] : null, t: tt };
          start += s.length + sep.length;
        });
        manh.push(new Uint8Array(r.audio)); bu += r.dai;
      });
    });
  });
  return viec.then(function () {
    doan.forEach(function (d, k) { var sau = null; for (var j = k + 1; j < doan.length; j++) if (doan[j].s != null) { sau = doan[j].s; break; } d.e = sau; });
    return { tieng: new Blob(manh, { type: "audio/mpeg" }), doan: doan };
  });
}

/* ---------- file lạ: AI xếp thành thẻ, máy đếm lại chữ Hán ---------- */
var AI_SONG_SONG = 3, AI_LAM_LAI = 10;
function goiAi(chu) {
  return goi("ai-xep", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chu: chu }) }).then(function (r) { return r.json(); });
}
// AI bận (502) thì chờ một chút rồi thử lại một lần
function goiAiLai(chu) {
  return goiAi(chu).catch(function (e) { if (e.st !== 502) throw e; return cho(2500).then(function () { return goiAi(chu); }); });
}
function hanPhan(ds) { return ds.reduce(function (a, t) { return a.concat((t.phan || []).reduce(function (b, p) { return b.concat(X.hanCua(p.zh)); }, [])); }, []); }
function trich(s) { s = String(s || "").trim(); return s.length > 24 ? s.slice(0, 22) + "..." : s; }
function aiXepBai(chu) {
  var khuc = X.chiaKhuc(chu), ketQua = new Array(khuc.length), hang = khuc.map(function (k, i) { return i; }), xong = 0, soMuc = 0, bao = [], hong1 = null;
  hienBuocAi(); buoc("ai", "dang", "Phần 0 / " + khuc.length); thanh(0.12);
  function chay() {
    if (hong1 || !hang.length) return Promise.resolve();
    var i = hang.shift();
    return goiAiLai(khuc[i].dong.join("\n")).then(function (d) {
      var ds = d.the || [], rac = X.khopThe(ds, khuc[i]);
      if (rac.length) bao.push("AI bỏ qua " + rac.length + " dòng chữ Hán ở đầu phần " + (i + 1) + ' ("' + trich(rac[0]) + '"). Anh xem lại " + tenGoc + " chỗ này.');
      ketQua[i] = ds; xong++;
      soMuc += ds.filter(function (t) { return t.loai === "muc"; }).length;
      buoc("ai", "dang", "Phần " + xong + " / " + khuc.length + " · đã xếp " + soMuc + " mục"); thanh(0.12 + 0.3 * xong / khuc.length);
    }, function (e) { hong1 = e; throw e; }).then(chay);
  }
  var luong = []; for (var n = 0; n < Math.min(AI_SONG_SONG, khuc.length); n++) luong.push(chay());
  return Promise.all(luong).then(function () {
    var ds = [].concat.apply([], ketQua);
    buoc("ai", "xong", khuc.length + " phần · " + ds.length + " thẻ");
    // thẻ thiếu chữ: đưa riêng đoạn gốc của thẻ cho AI làm lại một lần, khá hơn thì thay
    buoc("dem", "dang", "so từng thẻ với " + tenGoc + "...");
    var chung = {}; ds.forEach(function (t) { if (t._k && t._k.tu >= 0) chung[t._k.tu] = (chung[t._k.tu] || 0) + 1; });
    var lamLai = ds.filter(function (t) { return t._k && t._k.vang && t._k.dong.length && chung[t._k.tu] === 1; }).slice(0, AI_LAM_LAI);
    var viec = Promise.resolve(), daLam = 0, kha = 0;
    lamLai.forEach(function (t) {
      viec = viec.then(function () {
        daLam++; buoc("dem", "dang", "AI làm lại thẻ thiếu chữ " + daLam + " / " + lamLai.length);
        return goiAi(t._k.dong.join("\n")).then(function (d) {
          var moi = d.the || []; if (!moi.length) return;
          X.khopThe(moi, { tu: t._k.tu, dong: t._k.dong });
          var k = X.soHan(t._k.dong, hanPhan(moi));
          if (k.thieu < t._k.thieu && k.thua <= t._k.thua + 2) { ds.splice.apply(ds, [ds.indexOf(t), 1].concat(moi)); kha++; }
        }, function (e) { if (e.st === 401) throw e; });  // làm lại không được thì giữ thẻ cũ
      });
    });
    return viec.then(function () {
      var kq = X.xepAi(ds, TD), vang = kq.muc.filter(function (m) { return m.vang; }).length;
      if (kha) bao.unshift("AI làm lại " + kha + " thẻ thiếu chữ cho đủ.");
      if (vang) bao.unshift(vang + " thẻ chữ Hán chưa khớp với " + tenGoc + " (có thể AI làm rơi chữ). Máy tô vàng để anh xem.");
      kq.bao = bao; kq.ai = true; kq.dongGoc = chu.split(/\r?\n/).length;
      buoc("dem", "xong", vang ? vang + " thẻ cần anh xem" : "thẻ nào cũng đủ chữ");
      return kq;
    });
  });
}

var ban = null;  // bài đang nạp
// thu 4 giọng đọc cho bài; tienDo(chữ báo, tỉ lệ 0..1)
// chi = "tu": chỉ thu lại phần từ vựng (anh bỏ bớt từ máy chọn), giữ nguyên tiếng bài đọc
function thuGiong(b, tienDo, chi) {
  if (!chi) { b.am = {}; b._tieng = {}; }
  else Object.keys(b.am).forEach(function (g) { delete b.am[g][chi]; delete b._tieng[g + "-" + chi]; if (!Object.keys(b.am[g]).length) delete b.am[g]; });
  return Promise.all([window.SpeechSDK ? null : napScript(SDK), veGiong()]).then(function () {
    var phan = [["cau", b.cau.map(function (c) { return c.zh; }), "\n"], ["tu", b.tu.map(function (w) { return w.zh; }), "。\n"]].filter(function (p) { return p[1].length && (!chi || p[0] === chi); });
    var viec = Promise.resolve(), tong = GIONG.length * phan.length, xong = 0, ghi = {};
    GIONG.forEach(function (g) {
      var ten = g.vung + " " + (/\(nam\)/.test(g.ten) ? "nam" : "nữ");
      phan.forEach(function (p) {
        viec = viec.then(function () {
          ghi[g.ma] = ten + " ...";
          tienDo(GIONG.map(function (x) { return ghi[x.ma] || ""; }).filter(Boolean).join(" · "), xong / tong);
          return docPhan(p[1], p[2], g.ma).then(function (r) {
            b.am[g.ma] = b.am[g.ma] || {};
            b.am[g.ma][p[0]] = { doan: r.doan };
            b._tieng[g.ma + "-" + p[0]] = r.tieng;
            xong++;
            if (p === phan[phan.length - 1]) ghi[g.ma] = ten + " ✓";
            tienDo(GIONG.map(function (x) { return ghi[x.ma] || ""; }).filter(Boolean).join(" · "), xong / tong);
          });
        });
      });
    });
    return viec;
  });
}
function napBai(f) {
  dangNap = true; manNap(); thanh(0.03);
  var laDan = f.tab === "chu"; tenGoc = laDan ? "chữ anh dán" : "file gốc";
  buoc("tai", "dang", f.file ? esc(f.file.name) : laDan ? "chữ anh dán" : "từ link");
  var nguon;
  // nhờ AI xếp, AI lỗi thì quay về cách đọc thường
  var quaAi = function (chu, ghi) {
    buoc("doc", "xong", chu.split(/\r?\n/).length + " dòng chữ · " + ghi);
    return Promise.resolve().then(function () { return aiXepBai(chu); }).catch(function (e) {
      if (e.st === 401) throw e;
      buoc("ai", "loi", esc(e.message)); buoc("dem", "loi", "bỏ qua, dùng cách đọc thường");
      var kq = X.xuLy(X.docChu(chu), TD);
      kq.bao = ["AI chưa xếp được nên em đọc theo cách thường: " + e.message].concat(kq.bao || []);
      return kq;
    });
  };
  napXuLy().then(function () { return laDan ? { chu: f.chu, loai: "chu", ten: "Chữ anh dán" } : taiNguon(f); }).then(function (kq) {
    nguon = kq;
    buoc("tai", "xong", laDan ? "chữ anh dán · " + demDan(f.chu).han + " chữ Hán" : esc(nguon.ten) + " · " + Math.max(1, Math.round(nguon.buf.byteLength / 1024)) + " KB"); thanh(0.1);
    buoc("doc", "dang");
    // chữ dán: đọc thường, anh bật công tắc thì nhờ AI xếp
    if (laDan) return f.ai ? quaAi(f.chu, "chữ anh dán, nhờ AI xếp lại thành thẻ") : X.xuLy(X.docChu(f.chu), TD);
    // Word, Google Doc: cách đọc chuẩn. PDF (file lạ): nhờ AI xếp
    if (nguon.loai !== "pdf") return Promise.resolve(X.docDocx(nguon.buf)).then(function (khoi) { return X.xuLy(khoi, TD); });
    return docPdf(nguon.buf).then(function (chu) { return quaAi(chu, "file PDF, nhờ AI xếp lại thành thẻ"); });
  }).then(function (kq) {
    if (!kq.cau.length && !kq.tu.length) throw new Error("Không thấy câu tiếng Trung nào trong " + (laDan ? "chữ anh dán" : "file") + ". Bài cần có chữ Hán phồn thể.");
    if (!kq.ai) buoc("doc", "xong", kq.muc ? soThe(kq) + " mục" : kq.cau.length + " câu, " + kq.tu.length + " từ vựng");
    buoc("am", "xong", (kq.ai ? "theo sách Đài Loan, bính âm có trong file giữ nguyên, chỗ thiếu máy điền" : "theo sách Đài Loan, bính âm giữ đúng như anh viết") +
      (kq.duyet.length ? " · " + kq.duyet.length + " chữ cần xem lại" : ""));
    // câu, từ thiếu tiếng Việt: máy dịch, gắn nhãn "máy dịch"
    return dichThieu(kq).then(function () { return locTuMay(kq); }).then(function () { return kq; });
  }).then(function (kq) {
    ban = { ma: f.ngay.replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6), ngay: f.ngay, tieude: f.tieude, ghichu: f.ghichu,
            nguon: f.link || nguon.ten, cau: kq.cau, tu: kq.tu, muc: kq.muc, am: {}, _duyet: kq.duyet, _bao: kq.bao || [], _tieng: {},
            _maCu: f.maCu || null, an: !!f.an, _ai: !!kq.ai };
    // giữ nguyên chữ anh dán để sau này bấm ✏️ sửa rồi nạp lại
    if (laDan) { ban.chu_dan = f.chu; if (f.ai) ban.dan_ai = true; }
    thanh(kq.ai ? 0.45 : 0.18);
    buoc("giong", "dang", "đang chuẩn bị...");
    var dau = kq.ai ? 0.45 : 0.18;
    return thuGiong(ban, function (ghi, p) { buoc("giong", "dang", ghi); thanh(dau + (0.98 - dau) * p); });
  }).then(function () {
    buoc("giong", "xong", GIONG.length + " giọng: Đài Loan nữ, nam; Bắc Kinh nữ, nam");
    thanh(1); dangNap = false;
    manXem();
  }).catch(hong);
}

/* máy dịch: gom các câu, từ chưa có tiếng Việt (trùng chữ thì dịch một lần), gửi AI từng lô */
var DICH_LO = 25, DICH_CHU = 500;
function goiDich(zh) {
  return goi("dich", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ zh: zh }) }).then(function (r) { return r.json(); });
}
function goiDichLai(zh) {
  return goiDich(zh).catch(function (e) { if (e.st !== 502) throw e; return cho(2000).then(function () { return goiDich(zh); }); });
}
function dichThieu(kq) {
  var tat = kq.cau.concat(kq.tu);
  tat.forEach(function (m) { delete m.vi_may; m.vi = String(m.vi || "").trim(); });
  var can = tat.filter(function (m) { return !m.vi && X.demHan(m.zh || ""); });
  if (!can.length) return Promise.resolve();
  var zh = []; can.forEach(function (m) { if (zh.indexOf(m.zh) < 0) zh.push(m.zh); });
  var li = document.getElementById("q-b-dich"); if (li) li.hidden = false; soBuoc();
  buoc("dich", "dang", "0 / " + zh.length + " câu, từ");
  // chia lô: tối đa 25 câu hoặc khoảng 500 chữ Hán một lô, để bản dịch không bị cắt cụt
  var cacLo = [], lo = [], dai = 0;
  zh.forEach(function (z) {
    var n = X.demHan(z);
    if (lo.length && (lo.length >= DICH_LO || dai + n > DICH_CHU)) { cacLo.push(lo); lo = []; dai = 0; }
    lo.push(z); dai += n;
  });
  if (lo.length) cacLo.push(lo);
  var vi = {}, xong = 0, loiCuoi = null, v = Promise.resolve();
  cacLo.forEach(function (lo) {
    v = v.then(function () {
      if (loiCuoi && loiCuoi.st !== 502) return;  // hết lượt hay chưa bật AI thì thôi, không gọi tiếp
      return goiDichLai(lo).then(function (d) {
        lo.forEach(function (z, j) { var t = String((d.vi || [])[j] || "").trim(); if (t) vi[z] = t; });
        xong += lo.length; buoc("dich", "dang", xong + " / " + zh.length + " câu, từ");
      }, function (e) { if (e.st === 401) throw e; loiCuoi = e; });
    });
  });
  return v.then(function () {
    var n = 0; can.forEach(function (m) { if (vi[m.zh]) { m.vi = vi[m.zh]; m.vi_may = true; n++; } });
    var con = can.length - n;
    if (!con) return buoc("dich", "xong", n + " câu, từ · có nhãn máy dịch");
    buoc("dich", n ? "xong" : "loi", (n ? "dịch được " + n + ", " : "") + "còn " + con + " chưa dịch" + (loiCuoi ? ": " + esc(loiCuoi.message) : ""));
    kq.bao = ["Máy chưa dịch được " + con + " câu hoặc từ" + (loiCuoi ? " (" + loiCuoi.message + ")" : "") + ", tạm để trống. Muốn dịch lại thì anh nạp lại bài sau."].concat(kq.bao || []);
  });
}

/* máy chọn từ vựng: bài chưa có bảng từ vựng thì AI chọn từ đáng học kèm nghĩa (nhãn máy dịch).
   Bính âm, chú âm lấy đúng từ câu chứa từ đó, nên khớp với bài đọc. Anh bỏ tích ở màn xem lại thì lúc lưu bỏ từ đó. */
var TU_BAI_DAI = 5800;
function soTuMay(n) { return Math.max(3, Math.min(20, Math.round(n / 3))); }
function chuCuaTu(cau, k, i, n) { return cau[k].chu.slice(i, i + n).map(function (x) { return x.slice(); }); }
function locTuMay(kq) {
  if (kq.tu.length || kq.muc || kq.cau.length < 2) return Promise.resolve();
  var cau = [], dai = 0;
  kq.cau.forEach(function (c) { if (!X.demHan(c.zh || "") || dai + c.zh.length > TU_BAI_DAI) return; cau.push(c.zh); dai += c.zh.length + 1; });
  if (!cau.length) return Promise.resolve();
  var so = soTuMay(kq.cau.length);
  var li = document.getElementById("q-b-tu"); if (li) li.hidden = false; soBuoc();
  buoc("tu", "dang", "bài chưa có từ vựng, máy lọc khoảng " + so + " từ");
  var goiTu = function () { return goi("tu-vung", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cau: cau, so: so }) }).then(function (r) { return r.json(); }); };
  return goiTu().catch(function (e) { if (e.st !== 502) throw e; return cho(2000).then(goiTu); }).then(function (d) {
    (d.tu || []).forEach(function (w) {
      for (var k = 0; k < kq.cau.length; k++) {
        var c = kq.cau[k], vt = c.zh.indexOf(w.zh); if (vt < 0) continue;
        var i = Array.from(c.zh.slice(0, vt)).length, n = Array.from(w.zh).length, chu = chuCuaTu(kq.cau, k, i, n);
        var m = { zh: w.zh, py: chu.map(function (x) { return x[1]; }).filter(Boolean).join(" "), vi: w.vi, chu: chu, vi_may: true, may_chon: true, _goc: [k, i, n] };
        if (c.py_may) m.py_may = true;
        kq.tu.push(m); return;
      }
    });
    if (kq.tu.length) return buoc("tu", "xong", kq.tu.length + " từ · anh bỏ bớt ở bước xem lại");
    buoc("tu", "loi", "máy không tìm được từ nào hợp");
    kq.bao = ["Máy chưa chọn được từ vựng nào cho bài này, bài lưu không có từ vựng."].concat(kq.bao || []);
  }, function (e) {
    if (e.st === 401) throw e;
    buoc("tu", "loi", esc(e.message));
    kq.bao = ["Máy chưa chọn được từ vựng (" + e.message + "), bài lưu không có từ vựng."].concat(kq.bao || []);
  });
}
function veHopTuMay(b) {
  var ds = b.tu.filter(function (m) { return m.may_chon; });
  if (!ds.length) return "";
  return '<div class="hop-tu-may"><div class="tm-dau">📚 Máy lọc ' + ds.length + ' từ vựng từ bài này <span class="may">máy dịch</span></div>' +
    '<div class="tm-goi">Bỏ dấu tích ở từ không cần học. Học viên thấy nhãn máy dịch ở phần nghĩa.</div><ul>' +
    b.tu.map(function (m, j) {
      if (!m.may_chon) return "";
      return '<li' + (m._bo ? ' class="bo"' : "") + '><label><input type="checkbox" data-tu-may="' + j + '"' + (m._bo ? "" : " checked") + '><span class="tm-zh">' + esc(m.zh) +
        '</span><span class="tm-py">' + esc(m.py) + '</span><span class="tm-vi">' + esc(m.vi) + "</span></label></li>";
    }).join("") + "</ul></div>";
}
// lúc lưu: bỏ từ anh đã bỏ tích, lấy lại bính âm, chú âm của từ máy chọn theo câu (anh có thể vừa chọn lại cách đọc)
function chotTuMay(b) {
  var co = b.tu.some(function (m) { return m._bo; });
  b.tu = b.tu.filter(function (m) { return !m._bo; });
  b.tu.forEach(function (m) {
    if (!m._goc) return;
    m.chu = chuCuaTu(b.cau, m._goc[0], m._goc[1], m._goc[2]);
    m.py = m.chu.map(function (x) { return x[1]; }).filter(Boolean).join(" ");
    delete m._goc; delete m._bo;
  });
  return co;
}

/* ---------- 4. xem lại rồi lưu ---------- */
/* thẻ AI ở màn xem lại: thẻ vàng (chữ Hán chưa khớp file gốc) có nút Sửa tay */
var NHAN = { "giai-nghia": "GIẢI NGHĨA", "vi-du": "VÍ DỤ", cau: "CÂU", "tieu-de": "TIÊU ĐỀ" };
function phanCua(m) { var r = []; ban.cau.forEach(function (c, k) { if (c.m === m) r.push(k); }); return r; }
function demThe(m) { return phanCua(m).reduce(function (a, k) { return a + X.hanCua(ban.cau[k].zh).length; }, 0); }
function veThe(m) {
  var mm = ban.muc[m], ks = phanCua(m), tu = null, dong = "";
  ks.forEach(function (k, j) {
    var c = ban.cau[k];
    if (c.l === "tu" && !tu) { tu = c; return; }
    dong += '<div class="dong"><span class="nl">' + (NHAN[c.l] || "") + '</span><span class="zh">' + esc(c.zh) + "</span>" +
      (mm.vang && j === ks.length - 1 && mm.thieu ? '<span class="thieu">… thiếu</span>' : "") + "</div>";
  });
  var dau = '<div class="dau-the">' + (mm.so ? '<span class="so">' + mm.so + "</span>" : "") +
    (tu ? '<span class="tu">' + esc(tu.zh) + '</span><span class="py">' + esc(tu.py) + '</span><span class="nghia">' + esc(tu.vi) + "</span>" : "") + "</div>";
  var dem = mm.vang ? '<div class="dem">Thẻ có <b>' + demThe(m) + "</b> chữ Hán, " + tenGoc + " có <b>" + mm.tong + "</b>" +
    (mm.thieu ? " · thiếu " + mm.thieu + " chữ" : "") + (mm.thua ? " · thừa " + mm.thua + " chữ" : "") + '<button class="nut-nho" data-sua-the="' + m + '">Sửa tay</button></div>' : "";
  return '<div class="the-xem' + (mm.vang ? " vang" : "") + '">' + dau + dong + dem + "</div>";
}
function veCacThe() {
  var vang = [], du = [];
  ban.muc.forEach(function (mm, m) { if (mm.loai !== "tieu-de") (mm.vang ? vang : du).push(m); });
  var h = '<div class="so-lieu"><div><b>' + (vang.length + du.length) + '</b><span>thẻ</span></div><div class="tot"><b>' + du.length + '</b><span>đủ chữ</span></div>' +
    '<div class="' + (vang.length ? "canh-bao" : "tot") + '"><b>' + vang.length + "</b><span>cần anh xem</span></div></div>";
  if (ban._bao.length) h += '<div class="hop-bao"><b>Máy báo:</b><ul>' + ban._bao.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
  if (vang.length) h += '<div class="nhom">⚠️ Cần anh xem <small>(' + vang.length + ")</small></div>" + vang.map(veThe).join("");
  if (du.length) {
    h += '<div class="nhom">✅ Đủ chữ <small>(' + du.length + ")</small></div>" + du.slice(0, 2).map(veThe).join("");
    if (du.length > 2) h += '<div id="q-them-the" hidden>' + du.slice(2).map(veThe).join("") + '</div><button class="mo-them" id="q-mo-the">Xem hết ' + du.length + " thẻ ▾</button>";
  }
  return h;
}

/* màn sửa tay một thẻ: trái là dòng gốc trong file, phải là các phần của thẻ */
function hanDoan(s) {  // phần chữ Hán của một dòng gốc (bỏ emoji, chữ Việt dính ở hai đầu)
  var a = -1, b = -1, i = 0;
  for (var c of s) { if (X.hanCua(c).length) { if (a < 0) a = i; b = i + c.length; } i += c.length; }
  if (a < 0) return "";
  var sau = s.slice(b).match(/^[，。！？；：、」』）》…]+/);
  return s.slice(a, b) + (sau ? sau[0] : "");
}
function manSuaThe(m) {
  var mm = ban.muc[m], ks = phanCua(m), goc = mm.goc || [], tu = ks.length && ban.cau[ks[0]].l === "tu" ? ban.cau[ks[0]] : null;
  CS.className = "cs rat-rong";
  CS.innerHTML = '<div class="dau"><button class="lui" id="q-lui">‹ Xem lại</button><h2 id="pp-td">Sửa tay ' + (mm.so ? "mục " + mm.so : "thẻ") + (tu ? " · " + esc(tu.zh) : "") + '</h2><button class="x" aria-label="Đóng" title="Đóng">×</button></div>' +
    '<div class="hai-cot"><div class="cot goc"><h3>📄 Dòng gốc trong file</h3><ol class="dong-goc">' +
    goc.map(function (t, i) { var h = hanDoan(t); return '<li data-i="' + i + '"' + (h ? ' class="co-han"' : "") + "><div>" + '<span class="nhan-roi">AI làm rơi dòng này</span>' + (h ? '<span class="zh">' + esc(t) + "</span>" : esc(t)) + "</div></li>"; }).join("") +
    '</ol><button class="nut-dan" id="q-dan">Dán phần thiếu vào ' + (ks.length > 1 ? "ví dụ" : "thẻ") + ' →</button><div class="goi-y">Chạm vào dòng gốc để chọn hay bỏ chọn dòng cần dán. Hoặc anh tự chép, chỉ cần số chữ Hán khớp với ' + tenGoc + '.</div></div>' +
    '<div class="cot"><div class="dem-lon" id="q-dem"></div>' +
    ks.map(function (k, j) {
      var c = ban.cau[k], laTu = c.l === "tu";
      return '<div class="o-sua" data-j="' + j + '"><span class="nl">' + (laTu ? "TỪ" : NHAN[c.l] || "") + "</span>" +
        '<label for="q-zh-' + j + '">Chữ Hán</label>' + (laTu ? '<input type="text" class="zh" id="q-zh-' + j + '">' : '<textarea class="zh" rows="2" id="q-zh-' + j + '"></textarea>') +
        '<label for="q-vi-' + j + '">Tiếng Việt</label>' + (laTu ? '<input type="text" id="q-vi-' + j + '">' : '<textarea rows="2" id="q-vi-' + j + '"></textarea>') + "</div>";
    }).join("") + '<div class="goi-y">Bính âm và chú âm máy tự điền lại theo chữ Hán sau khi lưu. Lưu buổi học thì giọng đọc được thu lại cho đúng chữ mới.</div></div></div>' +
    '<div class="chan"><button class="nut-luu phu2" id="q-bo">Bỏ qua thẻ này</button><button class="nut-luu" id="q-luu-the">Lưu thẻ này</button></div>';
  P.classList.add("hien");
  ks.forEach(function (k, j) { $("#q-zh-" + j).value = ban.cau[k].zh; $("#q-vi-" + j).value = ban.cau[k].vi || ""; });
  var chon = {}, oDan = ks.length - 1;
  ks.forEach(function (k, j) { if (ban.cau[k].l === "vi-du") oDan = j; });
  function hanNhap() { var a = []; ks.forEach(function (k, j) { a = a.concat(X.hanCua($("#q-zh-" + j).value)); }); return a; }
  function demLai() {
    var k = X.soHan(goc, hanNhap()), el = $("#q-dem");
    el.className = "dem-lon" + (k.vang ? "" : " du");
    el.innerHTML = (k.vang ? "⚠️" : "✅") + " <span>Chữ Hán: <b>" + k.co + " / " + k.tong + "</b>" + (k.thieu ? " · còn thiếu " + k.thieu + " chữ" : "") + (k.thua ? " · thừa " + k.thua + " chữ" : "") +
      (!k.thieu && !k.thua ? " · khớp " + tenGoc : "") + '</span><button class="nut-nho dan-dt" id="q-dan2">Dán phần thiếu</button>';
    $("#q-dan2").onclick = dan;
    CS.querySelectorAll(".dong-goc li").forEach(function (li) { li.classList.toggle("roi", k.roi.indexOf(+li.dataset.i) >= 0); });
    CS.querySelectorAll(".o-sua").forEach(function (o) { o.classList.toggle("vang", k.vang && +o.dataset.j === oDan); });
  }
  function dan() {
    var ds = Object.keys(chon).length ? Object.keys(chon).map(Number) : [].slice.call(CS.querySelectorAll(".dong-goc li.roi")).map(function (li) { return +li.dataset.i; });
    var them = ds.sort(function (a, b) { return a - b; }).map(function (i) { return hanDoan(goc[i]); }).filter(Boolean).join("");
    if (!them) return;
    var o = $("#q-zh-" + oDan); o.value = o.value.replace(/\s+$/, "") + them;
    chon = {}; CS.querySelectorAll(".dong-goc li.chon").forEach(function (li) { li.classList.remove("chon"); });
    demLai(); o.focus();
  }
  CS.querySelectorAll(".dong-goc li.co-han").forEach(function (li) {
    li.onclick = function () { var i = +li.dataset.i; if (chon[i]) delete chon[i]; else chon[i] = 1; li.classList.toggle("chon", !!chon[i]); };
  });
  CS.querySelectorAll(".o-sua .zh").forEach(function (o) { o.oninput = demLai; });
  $("#q-dan").onclick = dan;
  demLai();
  $("#q-lui").onclick = $("#q-bo").onclick = manXem;
  CS.querySelector(".dau .x").onclick = dong;
  $("#q-luu-the").onclick = function () {
    var phan = ks.map(function (k, j) { return { zh: $("#q-zh-" + j).value, vi: $("#q-vi-" + j).value }; });
    if (phan.some(function (p) { return !X.hanCua(p.zh).length; })) { alert("Phần chữ Hán của thẻ không được để trống."); return; }
    var r = X.suaThe(ban, m, phan, TD);
    if (r.doi.length) {
      ban._duyet = ban._duyet.filter(function (d) { return d.phan === "tu" ? r.doiTu.indexOf(d.muc) < 0 : r.doi.indexOf(d.muc) < 0; }).concat(r.duyet);
      ban._doiChu = true;
    }
    manXem();
  };
}

function lyDo(d) {
  var c = '<span class="zhc">' + esc(d.chu) + "</span>";
  if (d.ly_do === "khac_thanh") return "Anh viết <b>" + esc(d.py_thay) + "</b>, sách Đài Loan đọc <b>" + esc(X.zyRaPy(d.zy)) + "</b>. Chú âm lấy theo cách nào?";
  if (d.ly_do === "lech") return "Anh viết <b>" + esc(d.py_thay) + "</b>, từ điển Đài Loan không có cách đọc này cho chữ " + c + ". Anh chọn giúp em.";
  if (d.ly_do === "khong_co") return "Từ điển Đài Loan không có chữ " + c + ", máy chưa điền được chú âm.";
  return "Chữ " + c + (d.tu ? " trong từ " + esc(d.tu) : "") + " có " + d.chon.length + " cách đọc, máy chọn <b>" + esc(X.zyRaPy(d.zy)) + "</b>.";
}
function cachChon(d) {
  var ra = [];
  function them(zy, nhan) { if (zy && !ra.some(function (x) { return x.zy === zy; })) ra.push({ zy: zy, nhan: nhan }); }
  if (d.ly_do === "khac_thanh") { them(d.zy, "sách Đài Loan"); them(X.pyRaZy(d.py_thay), "như anh viết"); }
  else if (d.ly_do === "lech") { (d.chon || []).forEach(function (z) { them(z, X.zyRaPy(z)); }); them(X.pyRaZy(d.py_thay), "như anh viết"); }
  else (d.chon || []).forEach(function (z) { them(z, X.zyRaPy(z)); });
  return ra;
}
// số thẻ của bài xếp theo mục (không đếm dòng tên phần)
function soThe(b) { return b.muc.filter(function (m) { return m.loai !== "tieu-de"; }).length; }
function mucCua(d) { return ban[d.phan === "tu" ? "tu" : "cau"][d.muc]; }
function veMotXem(d, k) {
  var m = mucCua(d), dang = m.chu[d.vi_tri][2];
  var zh = m.chu.map(function (x, i) { return i === d.vi_tri ? "<u>" + esc(x[0]) + "</u>" : esc(x[0]); }).join("");
  return '<div class="xem" data-k="' + k + '"><div class="zh">' + zh + '</div><div class="hoi">' + lyDo(d) + '</div><div class="chon-am">' +
    cachChon(d).map(function (o) { return '<button data-zy="' + esc(o.zy) + '"' + (o.zy === dang ? ' class="da"' : "") + ">" + esc(o.zy) + "<small>" + esc(o.nhan) + "</small></button>"; }).join("") + "</div></div>";
}
function manXem() {
  // cùng một chữ, cùng bính âm, cùng lý do (vd 踏實 ở bài đọc và ở từ vựng): chỉ hỏi một lần, chọn thì áp cho mọi chỗ
  var b = ban, nhom = {}, dsDuyet = [];
  b._duyet.forEach(function (d) {
    var m = mucCua(d), khoa = [d.chu, d.ly_do, m.chu[d.vi_tri][1], cachChon(d).map(function (o) { return o.zy; }).join(",")].join("|");
    if (!nhom[khoa]) { nhom[khoa] = []; dsDuyet.push(d); d._nhom = nhom[khoa]; }
    if (!nhom[khoa].some(function (x) { return mucCua(x) === m && x.vi_tri === d.vi_tri; })) nhom[khoa].push(d);
  });
  var thieuViet = b.cau.concat(b.tu).filter(function (m) { return !m.vi; }).length;
  var baoMay = b._bao.slice();
  var mayDich = b.cau.concat(b.tu).filter(function (m) { return m.vi_may && !m.may_chon; });
  if (thieuViet && !/chưa dịch được/.test(baoMay.join(" "))) baoMay.push(thieuViet + " câu hoặc từ chưa có tiếng Việt, tạm để trống.");
  // anh xem nhanh máy đã dịch gì (trùng chữ thì hiện một lần)
  var daHien = {}, dsDich = mayDich.filter(function (m) { if (daHien[m.zh]) return false; daHien[m.zh] = 1; return true; });
  var hopDich = dsDich.length ? '<details class="hop-dich"><summary>Máy dịch ' + dsDich.length + ' câu, từ (học viên thấy nhãn <span class="may">máy dịch</span>)</summary><ul>' +
    dsDich.map(function (m) { return '<li><span class="zh">' + esc(m.zh) + "</span>" + esc(m.vi) + "</li>"; }).join("") + "</ul></details>" : "";
  var laAi = b._ai && b.muc, coVang = laAi && b.muc.some(function (m) { return m.vang; });
  man("Xem lại trước khi lưu", (laAi ? veCacThe() :
    '<div class="so-lieu"><div><b>' + (b.muc ? soThe(b) : b.cau.length) + "</b><span>" + (b.muc ? "mục" : "câu") + "</span></div><div>" + '<b id="q-so-tu">' + b.tu.filter(function (m) { return !m._bo; }).length + "</b><span>từ vựng</span></div><div><b>" + Object.keys(b.am).length + "</b><span>giọng đọc</span></div></div>" +
    (baoMay.length ? '<div class="hop-bao"><b>Máy báo ' + baoMay.length + " điều:</b><ul>" + baoMay.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" : "")) +
    (laAi && thieuViet ? '<div class="goi-y" style="margin-top:10px">' + thieuViet + " đoạn chưa có tiếng Việt, tạm để trống.</div>" : "") + veHopTuMay(b) + hopDich +
    (dsDuyet.length ? '<div class="lb">Chữ cần xem lại (' + dsDuyet.length + ')</div><div class="goi-y">Chạm vào cách đọc đúng. Không chạm thì giữ như máy chọn (ô viền xanh).</div>' + dsDuyet.map(veMotXem).join("") : '<div class="lb">Không có chữ nào cần xem lại.</div>') +
    '<div class="hai"><button class="nut-luu phu2" id="q-huy">Huỷ</button><button class="nut-luu" id="q-luu">Lưu buổi học</button></div>' +
    '<div class="nho">' + (coVang ? "Còn thẻ vàng vẫn lưu được, học viên thấy thẻ như AI đã xếp. " : "") +
      (b._doiChu ? "Anh đã sửa chữ nên lúc lưu em thu lại giọng đọc (thêm 2 đến 4 phút). " : "") + "Lưu xong, học viên mở link lớp là thấy bài mới.</div>" +
    '<div class="pp-bao" id="q-bao"></div>', true, laAi ? "rong" : "");
  CS.querySelectorAll("[data-sua-the]").forEach(function (bt) { bt.onclick = function () { manSuaThe(+bt.dataset.suaThe); }; });
  if ($("#q-mo-the")) $("#q-mo-the").onclick = function () { $("#q-them-the").hidden = false; this.remove(); };
  CS.querySelectorAll(".xem").forEach(function (el) {
    var d = dsDuyet[+el.dataset.k];
    el.querySelectorAll(".chon-am button").forEach(function (bt) {
      bt.onclick = function () {
        var zy = bt.dataset.zy;
        d._nhom.forEach(function (dd) {
          var m = mucCua(dd);
          m.chu[dd.vi_tri][2] = zy;
          if (m.py_may) { m.chu[dd.vi_tri][1] = X.zyRaPy(zy) || m.chu[dd.vi_tri][1]; m.py = m.chu.filter(function (x) { return x[1]; }).map(function (x) { return x[1]; }).join(" "); }
        });
        el.querySelectorAll(".chon-am button").forEach(function (x) { x.classList.toggle("da", x === bt); });
      };
    });
  });
  CS.querySelectorAll("[data-tu-may]").forEach(function (o) {
    o.onchange = function () {
      var m = b.tu[+o.dataset.tuMay]; m._bo = !o.checked; o.closest("li").classList.toggle("bo", m._bo);
      var so = $("#q-so-tu"); if (so) so.textContent = b.tu.filter(function (x) { return !x._bo; }).length;
    };
  });
  $("#q-huy").onclick = function () { if (confirm("Bỏ bài vừa nạp? Phải nạp lại từ đầu nếu cần.")) { ban = null; manThem(); } };
  $("#q-luu").onclick = luu;
}
function luu() {
  var b = ban, nut = $("#q-luu"); nut.disabled = true; $("#q-huy").disabled = true; dangNap = true;
  // anh đã sửa chữ của thẻ: thu lại giọng đọc cho khớp chữ mới rồi mới lưu
  // anh bỏ bớt từ máy chọn: thu lại riêng phần từ vựng để tiếng đọc không còn từ đã bỏ
  var boTu = chotTuMay(b);
  var dau = b._doiChu ? thuGiong(b, function (ghi, p) { bao($("#q-bao"), "Đang thu lại giọng đọc " + Math.round(p * 100) + "%: " + ghi, true); })
    .then(function () { b._doiChu = false; })
    : boTu ? thuGiong(b, function (ghi, p) { bao($("#q-bao"), "Đang thu lại giọng đọc từ vựng " + Math.round(p * 100) + "%: " + ghi, true); }, "tu")
    : Promise.resolve();
  var ten = [], xong = 0;
  var viec = dau.then(function () {
    ten = Object.keys(b._tieng); bao($("#q-bao"), "Đang lưu tiếng đọc 0/" + ten.length + "...", true);
    var v = Promise.resolve();
    ten.forEach(function (k) {
      v = v.then(function () {
        var tenFile = b.ma + "-" + k;
        return goi("am/" + tenFile, { method: "PUT", headers: { "content-type": "audio/mpeg" }, body: b._tieng[k] }).then(function () {
          var g = k.slice(0, k.lastIndexOf("-")), p = k.slice(k.lastIndexOf("-") + 1);
          b.am[g][p].file = "api/am/" + tenFile;
          xong++; bao($("#q-bao"), "Đang lưu tiếng đọc " + xong + "/" + ten.length + "...", true);
        });
      });
    });
    return v;
  });
  viec.then(function () {
    var luuBai = { ma: b.ma, ngay: b.ngay, tieude: b.tieude, ghichu: b.ghichu, nguon: b.nguon, cau: b.cau, tu: b.tu, am: b.am };
    // thẻ đã đủ chữ thì không cần giữ dòng gốc nữa
    if (b.muc) luuBai.muc = b.muc.map(function (m) { if (m.vang || !m.goc) return m; var o = Object.assign({}, m); delete o.goc; delete o.thieu; delete o.thua; delete o.tong; return o; });
    if (b.an) luuBai.an = true;
    if (b.chu_dan) { luuBai.chu_dan = b.chu_dan; if (b.dan_ai) luuBai.dan_ai = true; }
    return goi("bai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(luuBai) }).then(function () { return luuBai; });
  }).then(function (luuBai) {
    // nạp lại: bài mới đã lưu xong mới bỏ bài cũ (kèm tiếng đọc cũ)
    if (!b._maCu || b._maCu === luuBai.ma) return { bai: luuBai };
    return goi("bai/" + encodeURIComponent(b._maCu), { method: "DELETE" }).then(function () { APP.xoa(b._maCu); return { bai: luuBai }; },
      function (e) { return { bai: luuBai, loiXoa: e.message }; });
  }).then(function (kq) {
    var luuBai = kq.bai, laNapLai = !!b._maCu;
    dangNap = false; ban = null; nhap = { tab: nhap.tab };
    APP.them(luuBai);
    man(laNapLai ? "Đã nạp lại buổi học" : "Đã lưu buổi học",
      '<div class="canh"><div class="to">✅</div><h3>' + (laNapLai ? "Đã nạp lại" : "Đã lưu") + " buổi " + esc(APP.ngayVN(luuBai.ngay)) + "</h3><p>" + esc(luuBai.tieude || "") + '</p><p class="goi-y">' +
        (luuBai.an ? "Buổi này đang ẩn với học viên." : "Học viên mở link lớp là thấy bài mới.") + "</p></div>" +
      (kq.loiXoa ? '<div class="pp-bao" style="display:block">Bài cũ chưa bỏ được (' + esc(kq.loiXoa) + "). Anh bấm ✏️ ở bài cũ rồi Xoá buổi này giúp em.</div>" : "") +
      '<div class="hai"><button class="nut-luu phu2" id="q-them">Thêm buổi khác</button><button class="nut-luu" id="q-xem">Xem bài</button></div>');
    $("#q-them").onclick = manThem; $("#q-xem").onclick = dong;
  }).catch(function (e) {
    dangNap = false; nut.disabled = false; $("#q-huy").disabled = false;
    bao($("#q-bao"), "Chưa lưu được: " + esc(e.message) + "<br>Anh bấm Lưu lại lần nữa.");
  });
}

/* ---------- 5, 6, 7. sửa, ẩn, xoá buổi học ---------- */
function rutGon(s) { s = String(s || ""); return s.length > 90 ? s.slice(0, 87) + "..." : s; }
function manSua(ma) {
  var t = APP.layBuoi(ma);
  if (!t) { dong(); return; }
  var x = t.x, nguon = x.nguon || (t.bai && t.bai.nguon) || "";
  man("Sửa buổi học",
    '<label for="q-ngay">Ngày buổi học</label><input id="q-ngay" type="date">' +
    '<label for="q-td">Tiêu đề buổi học</label><input id="q-td" type="text" placeholder="Ví dụ: Bài 2, luyện công buổi sáng">' +
    '<label for="q-gc">Ghi chú</label><textarea id="q-gc" rows="2"></textarea>' +
    '<label class="cong-tac"><span class="chu"><b>Ẩn với học viên</b><small>Học viên không thấy buổi này. Bật lại lúc nào cũng được.</small></span><input type="checkbox" id="q-an"><span class="nut-gat" aria-hidden="true"></span></label>' +
    '<div id="q-o-nguon"><label>File gốc</label><div class="file-goc" id="q-nguon">' + esc(rutGon(nguon) || "Đang xem...") + "</div>" +
    '<button class="nut-luu vien" id="q-nap-lai">Nạp lại từ file gốc</button><div class="goi-y">Dùng khi anh vừa sửa chữ trong file Word hay Google Doc.</div></div>' +
    '<button class="nut-luu" id="q-luu-sua">Lưu thay đổi</button><div class="pp-bao" id="q-bao"></div>' +
    '<button class="nut-xoa" id="q-xoa">Xoá buổi này</button>');
  $("#q-ngay").value = x.ngay || ""; $("#q-td").value = x.tieude || ""; $("#q-gc").value = x.ghichu || ""; $("#q-an").checked = !!x.an;
  // bài nạp bằng chữ dán: hiện lại chữ đã dán để sửa ngay rồi nạp lại
  var dan = null;
  var veDan = function (b) {
    if (!b || typeof b.chu_dan !== "string" || !$("#q-o-nguon")) return;
    dan = { ai: !!b.dan_ai };
    $("#q-o-nguon").innerHTML = '<label for="q-chu-sua">Nguồn bài</label><div class="file-goc">📋 Chữ anh dán · ' + demDan(b.chu_dan).han + " chữ Hán · " +
      (dan.ai ? "nhờ AI xếp" : "đọc theo cách thường") + "</div>" +
      '<textarea id="q-chu-sua" class="o-dan thap"></textarea>' +
      '<button class="nut-luu vien" id="q-nap-lai">Nạp lại từ chữ đã dán</button>' +
      '<div class="goi-y">Anh sửa chữ ngay trong ô trên rồi bấm nạp lại: em điền lại chú âm, thu lại giọng, cho anh xem lại trước khi lưu.</div>';
    $("#q-chu-sua").value = b.chu_dan;
    $("#q-nap-lai").onclick = napLai;
  };
  // bài trên máy chủ chưa mở lần nào: lấy đường file gốc (hay chữ đã dán) từ bài
  if (t.bai) veDan(t.bai);
  if (!t.bai && !t.goc) goi("bai/" + encodeURIComponent(ma)).then(function (r) { return r.json(); }).then(function (b) {
    nguon = b.nguon || ""; var el = $("#q-nguon"); if (el) el.textContent = rutGon(nguon) || "Không ghi file gốc.";
    veDan(b);
  }).catch(function () { var el = $("#q-nguon"); if (el) el.textContent = "Chưa xem được file gốc."; });
  else if (!nguon) $("#q-nguon").textContent = "Không ghi file gốc.";
  var doc = function () { return { ma: ma, ngay: $("#q-ngay").value, tieude: $("#q-td").value.trim(), ghichu: $("#q-gc").value.trim(), an: $("#q-an").checked }; };
  var napLai = function () {
    var v = doc(), laLink = /^https:\/\//i.test(nguon);
    if (dan) {
      var chu = $("#q-chu-sua").value, loi = kiemDan(chu);
      if (loi) return bao($("#q-bao"), loi);
      if (!v.ngay) return bao($("#q-bao"), "Anh chọn ngày buổi học giúp em.");
      nhap = { tab: "chu", link: "", chu: chu, ai: dan.ai, ngay: v.ngay, tieude: v.tieude, ghichu: v.ghichu, maCu: ma, an: v.an };
      return napBai({ tab: "chu", link: "", file: null, chu: chu, ai: dan.ai, ngay: v.ngay, tieude: v.tieude, ghichu: v.ghichu, maCu: ma, an: v.an });
    }
    nhap = { tab: laLink ? "link" : "file", link: laLink ? nguon : "", ngay: v.ngay || x.ngay, tieude: v.tieude, ghichu: v.ghichu, maCu: ma, an: v.an };
    manThem();
  };
  $("#q-nap-lai").onclick = napLai;
  $("#q-luu-sua").onclick = function () {
    var v = doc(), nut = this;
    if (!v.ngay) return bao($("#q-bao"), "Anh chọn ngày buổi học giúp em.");
    nut.disabled = true;
    goi("sua", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(v) }).then(function () {
      APP.capNhat(v); dong();
    }).catch(function (e) {
      nut.disabled = false;
      if (e.st === 401) { sauVao = function () { manSua(ma); }; return manMatKhau(true, "Sửa buổi học"); }
      bao($("#q-bao"), "Chưa lưu được: " + esc(e.message));
    });
  };
  $("#q-xoa").onclick = function () { manXoa(ma); };
}
function manXoa(ma) {
  var t = APP.layBuoi(ma); if (!t) { dong(); return; }
  var x = t.x, ten = x.tieude || x.ghichu || "";
  CS.className = "cs";
  CS.innerHTML = '<div class="hoi-xoa"><div class="to">🗑️</div><h3 id="pp-td">Xoá buổi ' + esc(APP.ngayVN(x.ngay)) + "?</h3>" +
    "<p>" + (ten ? "\"" + esc(ten) + "\" s" : "Buổi này s") + "ẽ mất khỏi danh sách của cả lớp, kèm giọng đọc đã thu và bài ghi âm của học viên.</p>" +
    '<div class="meo">Nếu chỉ muốn tạm cất đi, anh dùng <b>Ẩn với học viên</b> thì giữ được bài.</div>' +
    '<div class="hai"><button class="nut-luu phu2" id="q-khong">Không xoá</button><button class="nut-luu do" id="q-xoa-han">Xoá hẳn</button></div>' +
    '<div class="pp-bao" id="q-bao"></div></div>';
  P.classList.add("hien"); CS.scrollTop = 0;
  $("#q-khong").onclick = function () { manSua(ma); };
  $("#q-xoa-han").onclick = function () {
    var nut = this; nut.disabled = true; $("#q-khong").disabled = true;
    goi("bai/" + encodeURIComponent(ma), { method: "DELETE" }).then(function () {
      APP.xoa(ma); dong();
    }).catch(function (e) {
      nut.disabled = false; $("#q-khong").disabled = false;
      if (e.st === 401) { sauVao = function () { manXoa(ma); }; return manMatKhau(true, "Xoá buổi học"); }
      bao($("#q-bao"), "Chưa xoá được: " + esc(e.message));
    });
  };
}

/* ---------- thẻ tên của lớp ---------- */
// mỗi người một link riêng và một mã 6 số. Kho dữ liệu có khi trễ tới một phút, nên thẻ vừa tạo, vừa đổi, vừa xoá thì nhớ tạm ở đây
var theMoi = {};
function maCach(m) { return m.slice(0, 3) + " " + m.slice(3); }
function linkThe(t) { return location.origin + location.pathname + "?the=" + t.khoa; }
function theHet(e, f) { if (e.st === 401) { sauVao = f; manMatKhau(true, "Thẻ tên của lớp"); return true; } return false; }
function manThe() {
  man("Thẻ tên của lớp", '<div class="nho">Đang tải...</div><div class="pp-bao" id="q-bao"></div>', true, "rong");
  goi("the").then(function (r) { return r.json(); }).then(function (d) {
    var m = {}; d.ds.forEach(function (t) { m[t.id] = t; });
    Object.keys(theMoi).forEach(function (id) { var x = theMoi[id]; if (Date.now() - x.luc > 90000) delete theMoi[id]; else if (x.t) m[id] = Object.assign({}, x.t, { may: m[id] && m[id].khoa === x.t.khoa ? m[id].may : 0 }); else delete m[id]; });
    veThe2(Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return (a.vai === "thay" ? 0 : 1) - (b.vai === "thay" ? 0 : 1) || a.tao - b.tao; }));
  }).catch(function (e) { if (!theHet(e, manThe)) bao($("#q-bao"), esc(e.message)); });
}
function veThe2(ds, nhan) {
  man("Thẻ tên của lớp",
    '<div class="them-the"><input id="q-ten" type="text" maxlength="40" placeholder="Tên hoặc biệt danh" aria-label="Tên hoặc biệt danh"><button id="q-tao">Tạo thẻ</button></div>' +
    '<div class="vt"><label><input type="radio" name="q-vai" value="hv" checked>Học viên</label><label><input type="radio" name="q-vai" value="thay">Thầy giáo</label></div>' +
    '<div class="goi-y">Bấm Chép link rồi gửi riêng cho từng người. Mở link một lần là máy nhớ tên. Máy nào không mở được link thì nhập mã 6 số; bấm vào mã để chép.</div><div class="pp-bao" id="q-bao"></div>' +
    (ds.map(function (t) {
      return '<div class="the-ten' + (t.vai === "thay" ? " thay" : "") + '" data-id="' + esc(t.id) + '"><span class="tn"><b>' + esc(t.ten) + "</b><small>" + (t.vai === "thay" ? "Thầy giáo, góp ý cho cả lớp" : "Học viên") + " · " + (t.may ? "đã mở trên " + t.may + " máy" : "chưa mở link") + '</small></span><button class="ma" title="Bấm để chép mã 6 số">' + esc(maCach(t.ma)) + "</button>" +
        '<span class="nn"><button class="c">Chép link</button><button class="l">Đổi link mới</button><button class="d">Xoá</button></span></div>';
    }).join("") || '<div class="nho" style="padding:18px 0">Chưa có thẻ nào. Gõ tên người đầu tiên rồi bấm Tạo thẻ.</div>'), true, "rong");
  if (nhan) bao($("#q-bao"), nhan, true);
  var tao = function () {
    var ten = $("#q-ten").value.trim(), nut = $("#q-tao"); if (!ten) { $("#q-ten").focus(); return; }
    nut.disabled = true;
    goi("the", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ten: ten, vai: $("input[name=q-vai]:checked").value }) })
      .then(function (r) { return r.json(); }).then(function (d) {
        theMoi[d.the.id] = { t: d.the, luc: Date.now() }; veThe2(ds.concat(d.the), "Đã tạo thẻ cho <b>" + esc(d.the.ten) + "</b>. Bấm Chép link ở thẻ đó rồi gửi cho họ.");
        if (window.TAPDOC_GA) TAPDOC_GA.taiLop();
      }).catch(function (e) { nut.disabled = false; if (!theHet(e, manThe)) bao($("#q-bao"), esc(e.message)); });
  };
  $("#q-tao").onclick = tao;
  $("#q-ten").onkeydown = function (e) { if (e.key === "Enter") tao(); };
  ds.forEach(function (t) {
    var k = CS.querySelector('[data-id="' + t.id + '"]');
    // chỉ chép đúng link, không kèm chữ nào: có thêm chữ thì dán vào Safari thành tìm kiếm chứ không mở được trang
    k.querySelector(".c").onclick = function () { chep(linkThe(t), this); };
    k.querySelector(".ma").onclick = function () { chep(maCach(t.ma), this); };
    k.querySelector(".l").onclick = function () {
      hoiThe("🔑", "Đổi link mới cho " + esc(t.ten) + "?", "Link cũ và mã cũ hết dùng được, mọi máy của " + esc(t.ten) + " phải mở link mới. Bài đã ghi vẫn còn.", "Đổi link mới", function () {
        return goi("the/" + t.id, { method: "POST", headers: { "content-type": "application/json" }, body: '{"doi":true}' }).then(function (r) { return r.json(); }).then(function (d) {
          theMoi[t.id] = { t: d.the, luc: Date.now() }; veThe2(ds.map(function (x) { return x.id === t.id ? d.the : x; }), "Đã đổi link của <b>" + esc(t.ten) + "</b>. Chép link mới rồi gửi lại, có khi phải chờ khoảng 1 phút link mới dùng được.");
        });
      }, ds);
    };
    k.querySelector(".d").onclick = function () {
      hoiThe("🗑️", "Xoá thẻ " + esc(t.ten) + "?", t.vai === "thay" ? "Người này không vào nghe bài của lớp được nữa." : "Mọi bài ghi âm của " + esc(t.ten) + " cũng bị xoá theo, không lấy lại được.", "Xoá hẳn", function () {
        return goi("the/" + t.id, { method: "DELETE" }).then(function () {
          theMoi[t.id] = { t: null, luc: Date.now() }; veThe2(ds.filter(function (x) { return x.id !== t.id; }), "Đã xoá thẻ <b>" + esc(t.ten) + "</b>.");
          if (window.TAPDOC_GA) TAPDOC_GA.taiLop();
        });
      }, ds, true);
    };
  });
}
function hoiThe(hinh, td, chu, nut, lam, ds, doRed) {
  CS.className = "cs";
  CS.innerHTML = '<div class="hoi-xoa"><div class="to">' + hinh + '</div><h3 id="pp-td">' + td + "</h3><p>" + chu + '</p><div class="hai"><button class="nut-luu phu2" id="q-khong">Thôi</button><button class="nut-luu' + (doRed ? " do" : "") + '" id="q-lam">' + nut + '</button></div><div class="pp-bao" id="q-bao"></div></div>';
  $("#q-khong").onclick = function () { veThe2(ds); };
  $("#q-lam").onclick = function () { var n = this; n.disabled = true; lam().catch(function (e) { n.disabled = false; if (!theHet(e, manThe)) bao($("#q-bao"), esc(e.message)); }); };
}
function chep(chu, nut) {
  var cu = nut.dataset.chu || (nut.dataset.chu = nut.textContent);
  var xong = function () { nut.textContent = "Đã chép ✓"; setTimeout(function () { nut.textContent = cu; }, 2000); };
  // máy không cho chép tự động thì hiện chữ ra ô để bấm giữ chép tay
  var tay = function () {
    var the = nut.closest(".the-ten"), o = the.querySelector("textarea") || the.appendChild(document.createElement("textarea"));
    o.readOnly = true; o.rows = 3; o.value = chu; o.style.marginTop = "6px"; o.focus(); o.select();
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(chu).then(xong, tay); else tay();
}
function the() {
  if (dangNap) { P.classList.add("hien"); return; }
  kiemRoiMo(manThe, "Thẻ tên của lớp");
}

/* ---------- mở ---------- */
function kiemRoiMo(f, tieuDe) {
  man(tieuDe, '<div class="nho">Đang kiểm tra...</div><div class="pp-bao" id="q-bao"></div>');
  goi("trang-thai").then(function (r) { return r.json(); }).then(function (d) {
    if (d.quanLy) f(); else { if (layVe()) datVe(""); veTam = ""; sauVao = f; manMatKhau(d.coMatKhau, tieuDe); }
  }).catch(function (e) { bao($("#q-bao"), esc(e.message)); });
}
function mo() {
  if (dangNap) { P.classList.add("hien"); return; }
  if (ban) { manXem(); return; }
  if (nhap.maCu) nhap = { tab: "link" };  // nút + là thêm buổi mới, bỏ việc nạp lại đang dở
  kiemRoiMo(manThem, "Thêm buổi học");
}
function sua(ma) {
  if (dangNap) { P.classList.add("hien"); return; }
  kiemRoiMo(function () { manSua(ma); }, "Sửa buổi học");
}
P.addEventListener("click", function (e) { if (e.target === P) dong(); });
function khoa() { veTam = ""; datVe(""); P.classList.remove("hien"); }
window.TAPDOC_QL = { mo: mo, sua: sua, the: the, dong: dong, khoa: khoa, ve: ve, dangNap: function () { return dangNap; } };
})();
