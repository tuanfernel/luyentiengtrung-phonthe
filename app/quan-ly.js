/* Chế độ quản lý của app tập đọc: nút + (thêm buổi học) và nút ✏️ (sửa, ẩn, xoá buổi học).
   Chỉ tải file này khi bấm + hay ✏️, học viên bình thường không tải.
   Luồng: mật khẩu quản lý -> link hoặc file Word/PDF + ngày, tiêu đề, ghi chú -> máy nạp bài
          (tải file, tách chữ, điền chú âm Đài Loan, thu 4 giọng đọc) -> xem lại -> lưu lên máy chủ. */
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
    X = window.TAPDOC_XL;
    return fetch("tu-dien/tw.txt?v=" + (APP.phienBan || "1")).then(function (r) { if (!r.ok) throw new Error("Không tải được bảng chú âm Đài Loan."); return r.text(); });
  }).then(function (t) { TD = X.TuDien(t); });
}

/* ---------- khung cửa sổ ---------- */
function man(tieuDe, than, coX) {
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
      (nhap.tab === "file" ? " Bài này nạp từ file trên máy, anh chọn lại file đã sửa." : "") + ' <button id="q-bo-nap-lai">Thôi, thêm buổi mới</button></div>' : "") +
    '<div class="tab" role="tablist"><button data-t="link">Dán link</button><button data-t="file">Chọn file Word, PDF</button></div>' +
    '<div id="q-o-link"><label for="q-link">Link bài học</label><input id="q-link" type="url" inputmode="url" placeholder="https://...">' +
    '<div class="nguon"><span>OneDrive</span><span>Google Drive</span><span>Google Doc</span><span>file .docx</span><span>file .pdf</span></div>' +
    '<div class="goi-y">Link phải để chế độ "ai có link đều xem được".</div></div>' +
    '<div id="q-o-file"><label for="q-file">File bài học</label><input id="q-file" type="file" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document">' +
    '<div class="goi-y">File Word (.docx) hoặc PDF có chữ (không phải PDF chụp ảnh).</div></div>' +
    '<label for="q-ngay">Ngày buổi học</label><input id="q-ngay" type="date">' +
    '<label for="q-td">Tiêu đề buổi học</label><input id="q-td" type="text" placeholder="Ví dụ: Bài 2, luyện công buổi sáng">' +
    '<label for="q-gc">Ghi chú (không bắt buộc)</label><textarea id="q-gc" rows="2"></textarea>' +
    '<button class="nut-luu" id="q-nap">Nạp bài</button><div class="pp-bao" id="q-bao"></div>' +
    '<div class="ql-dong">🔓 Đang ở chế độ quản lý · <button id="q-khoa">Khoá lại</button></div>');
  $("#q-link").value = nhap.link || ""; $("#q-ngay").value = nhap.ngay || homNay();
  $("#q-td").value = nhap.tieude || ""; $("#q-gc").value = nhap.ghichu || "";
  var veTab = function () {
    CS.querySelectorAll(".tab button").forEach(function (b) { b.classList.toggle("chon", b.dataset.t === nhap.tab); b.setAttribute("aria-selected", b.dataset.t === nhap.tab); });
    $("#q-o-link").style.display = nhap.tab === "link" ? "" : "none"; $("#q-o-file").style.display = nhap.tab === "file" ? "" : "none";
  };
  CS.querySelectorAll(".tab button").forEach(function (b) { b.onclick = function () { nhap.tab = b.dataset.t; veTab(); }; });
  veTab();
  $("#q-khoa").onclick = khoa;
  if (napLai) $("#q-bo-nap-lai").onclick = function () { nhap = { tab: nhap.tab }; manThem(); };
  $("#q-nap").onclick = function () {
    var f = { tab: nhap.tab, link: $("#q-link").value.trim(), file: $("#q-file").files[0], ngay: $("#q-ngay").value, tieude: $("#q-td").value.trim(), ghichu: $("#q-gc").value.trim(), maCu: nhap.maCu, an: nhap.an };
    nhap = { tab: f.tab, link: f.link, ngay: f.ngay, tieude: f.tieude, ghichu: f.ghichu, maCu: f.maCu, an: f.an };
    if (f.tab === "link" && !/^https:\/\/\S+$/i.test(f.link)) return bao($("#q-bao"), "Anh dán link bắt đầu bằng https:// giúp em.");
    if (f.tab === "file" && !f.file) return bao($("#q-bao"), "Anh chọn file Word hoặc PDF giúp em.");
    if (f.tab === "file" && !/\.(docx|pdf)$/i.test(f.file.name)) return bao($("#q-bao"), "Em chỉ đọc được file .docx hoặc .pdf.");
    if (!f.ngay) return bao($("#q-bao"), "Anh chọn ngày buổi học giúp em.");
    if (f.tab === "link") f.file = null; else f.link = "";
    napBai(f);
  };
}

/* ---------- 3. nạp bài ---------- */
var BUOC = [["tai", "Tải file về"], ["doc", "Đọc chữ Hán phồn thể"], ["am", "Điền chú âm và bính âm"], ["giong", "Thu giọng đọc"], ["xem", "Chờ xem lại rồi lưu"]];
function manNap() {
  man("Đang nạp bài",
    '<div class="thanh"><i id="q-thanh"></i></div><div class="goi-y" style="margin-bottom:8px">Khoảng 2 đến 4 phút. Anh để nguyên màn hình này, đừng đóng.</div>' +
    '<ul class="buoc">' + BUOC.map(function (b, i) { return '<li class="doi" id="q-b-' + b[0] + '"><span class="dot">' + (i + 1) + '</span><div>' + b[1] + '<small></small></div></li>'; }).join("") + "</ul>" +
    '<div class="pp-bao" id="q-bao"></div>', false);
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

var ban = null;  // bài đang nạp
function napBai(f) {
  dangNap = true; manNap(); thanh(0.03);
  buoc("tai", "dang", f.file ? esc(f.file.name) : "từ link");
  var nguon;
  napXuLy().then(function () { return taiNguon(f); }).then(function (kq) {
    nguon = kq;
    buoc("tai", "xong", esc(nguon.ten) + " · " + Math.max(1, Math.round(nguon.buf.byteLength / 1024)) + " KB"); thanh(0.1);
    buoc("doc", "dang");
    if (nguon.loai === "pdf") return docPdf(nguon.buf).then(function (chu) { return X.laTuDien && X.laTuDien(chu) ? { tuDien: chu } : X.docChu(chu); });
    return X.docDocx(nguon.buf);
  }).then(function (khoi) {
    var kq = khoi && khoi.tuDien ? X.xuLyTuDien(khoi.tuDien, TD) : X.xuLy(khoi, TD);
    if (!kq.cau.length && !kq.tu.length) throw new Error("Không thấy câu tiếng Trung nào trong file. File cần có chữ Hán phồn thể.");
    // chưa có máy dịch: câu thiếu tiếng Việt để trống, không gắn nhãn
    kq.cau.concat(kq.tu).forEach(function (m) { if (m.vi_may) { delete m.vi_may; m.vi = m.vi || ""; } });
    ban = { ma: f.ngay.replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6), ngay: f.ngay, tieude: f.tieude, ghichu: f.ghichu,
            nguon: f.link || nguon.ten, cau: kq.cau, tu: kq.tu, muc: kq.muc, am: {}, _duyet: kq.duyet, _bao: kq.bao, _tieng: {},
            _maCu: f.maCu || null, an: !!f.an };
    buoc("doc", "xong", kq.muc ? kq.cau.length + " mục" : kq.cau.length + " câu, " + kq.tu.length + " từ vựng");
    buoc("am", "xong", "theo sách Đài Loan, bính âm giữ đúng như anh viết" + (kq.duyet.length ? " · " + kq.duyet.length + " chữ cần xem lại" : ""));
    thanh(0.18);
    buoc("giong", "dang", "đang chuẩn bị...");
    return Promise.all([window.SpeechSDK ? null : napScript(SDK), veGiong()]);
  }).then(function () {
    var phan = [["cau", ban.cau.map(function (c) { return c.zh; }), "\n"], ["tu", ban.tu.map(function (w) { return w.zh; }), "。\n"]].filter(function (p) { return p[1].length; });
    var viec = Promise.resolve(), tong = GIONG.length * phan.length, xong = 0, ghi = {};
    GIONG.forEach(function (g) {
      var ten = g.vung + " " + (/\(nam\)/.test(g.ten) ? "nam" : "nữ");
      phan.forEach(function (p) {
        viec = viec.then(function () {
          ghi[g.ma] = ten + " ...";
          buoc("giong", "dang", GIONG.map(function (x) { return ghi[x.ma] || ""; }).filter(Boolean).join(" · "));
          return docPhan(p[1], p[2], g.ma).then(function (r) {
            ban.am[g.ma] = ban.am[g.ma] || {};
            ban.am[g.ma][p[0]] = { doan: r.doan };
            ban._tieng[g.ma + "-" + p[0]] = r.tieng;
            xong++; thanh(0.18 + 0.8 * xong / tong);
            if (Object.keys(ban.am[g.ma]).length === phan.length) ghi[g.ma] = ten + " ✓";
          });
        });
      });
    });
    return viec;
  }).then(function () {
    buoc("giong", "xong", GIONG.length + " giọng: Đài Loan nữ, nam; Bắc Kinh nữ, nam");
    thanh(1); dangNap = false;
    manXem();
  }).catch(hong);
}

/* ---------- 4. xem lại rồi lưu ---------- */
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
  if (thieuViet) baoMay.push(thieuViet + " câu hoặc từ chưa có tiếng Việt (máy dịch sẽ làm ở bản sau, tạm để trống).");
  man("Xem lại trước khi lưu",
    '<div class="so-lieu"><div><b>' + b.cau.length + "</b><span>" + (b.muc ? "mục" : "câu") + "</span></div><div><b>" + b.tu.length + "</b><span>từ vựng</span></div><div><b>" + Object.keys(b.am).length + "</b><span>giọng đọc</span></div></div>" +
    (baoMay.length ? '<div class="hop-bao"><b>Máy báo ' + baoMay.length + " điều:</b><ul>" + baoMay.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" : "") +
    (dsDuyet.length ? '<div class="lb">Chữ cần xem lại (' + dsDuyet.length + ')</div><div class="goi-y">Chạm vào cách đọc đúng. Không chạm thì giữ như máy chọn (ô viền xanh).</div>' + dsDuyet.map(veMotXem).join("") : '<div class="lb">Không có chữ nào cần xem lại.</div>') +
    '<div class="hai"><button class="nut-luu phu2" id="q-huy">Huỷ</button><button class="nut-luu" id="q-luu">Lưu buổi học</button></div>' +
    '<div class="nho">Lưu xong, học viên mở link lớp là thấy bài mới.</div><div class="pp-bao" id="q-bao"></div>');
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
  $("#q-huy").onclick = function () { if (confirm("Bỏ bài vừa nạp? Phải nạp lại từ đầu nếu cần.")) { ban = null; manThem(); } };
  $("#q-luu").onclick = luu;
}
function luu() {
  var b = ban, nut = $("#q-luu"); nut.disabled = true; $("#q-huy").disabled = true; dangNap = true;
  var ten = Object.keys(b._tieng), xong = 0;
  bao($("#q-bao"), "Đang lưu tiếng đọc 0/" + ten.length + "...", true);
  var viec = Promise.resolve();
  ten.forEach(function (k) {
    viec = viec.then(function () {
      var tenFile = b.ma + "-" + k;
      return goi("am/" + tenFile, { method: "PUT", headers: { "content-type": "audio/mpeg" }, body: b._tieng[k] }).then(function () {
        var g = k.slice(0, k.lastIndexOf("-")), p = k.slice(k.lastIndexOf("-") + 1);
        b.am[g][p].file = "api/am/" + tenFile;
        xong++; bao($("#q-bao"), "Đang lưu tiếng đọc " + xong + "/" + ten.length + "...", true);
      });
    });
  });
  viec.then(function () {
    var luuBai = { ma: b.ma, ngay: b.ngay, tieude: b.tieude, ghichu: b.ghichu, nguon: b.nguon, cau: b.cau, tu: b.tu, am: b.am };
    if (b.muc) luuBai.muc = b.muc;
    if (b.an) luuBai.an = true;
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
    '<label>File gốc</label><div class="file-goc" id="q-nguon">' + esc(rutGon(nguon) || "Đang xem...") + "</div>" +
    '<button class="nut-luu vien" id="q-nap-lai">Nạp lại từ file gốc</button><div class="goi-y">Dùng khi anh vừa sửa chữ trong file Word hay Google Doc.</div>' +
    '<button class="nut-luu" id="q-luu-sua">Lưu thay đổi</button><div class="pp-bao" id="q-bao"></div>' +
    '<button class="nut-xoa" id="q-xoa">Xoá buổi này</button>');
  $("#q-ngay").value = x.ngay || ""; $("#q-td").value = x.tieude || ""; $("#q-gc").value = x.ghichu || ""; $("#q-an").checked = !!x.an;
  // bài trên máy chủ chưa mở lần nào: lấy đường file gốc từ bài
  if (!nguon && !t.goc) goi("bai/" + encodeURIComponent(ma)).then(function (r) { return r.json(); }).then(function (b) {
    nguon = b.nguon || ""; var el = $("#q-nguon"); if (el) el.textContent = rutGon(nguon) || "Không ghi file gốc.";
  }).catch(function () { var el = $("#q-nguon"); if (el) el.textContent = "Chưa xem được file gốc."; });
  else if (!nguon) $("#q-nguon").textContent = "Không ghi file gốc.";
  var doc = function () { return { ma: ma, ngay: $("#q-ngay").value, tieude: $("#q-td").value.trim(), ghichu: $("#q-gc").value.trim(), an: $("#q-an").checked }; };
  $("#q-nap-lai").onclick = function () {
    var v = doc(), laLink = /^https:\/\//i.test(nguon);
    nhap = { tab: laLink ? "link" : "file", link: laLink ? nguon : "", ngay: v.ngay || x.ngay, tieude: v.tieude, ghichu: v.ghichu, maCu: ma, an: v.an };
    manThem();
  };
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
  CS.innerHTML = '<div class="hoi-xoa"><div class="to">🗑️</div><h3 id="pp-td">Xoá buổi ' + esc(APP.ngayVN(x.ngay)) + "?</h3>" +
    "<p>" + (ten ? "\"" + esc(ten) + "\" s" : "Buổi này s") + "ẽ mất khỏi danh sách của cả lớp, kèm giọng đọc đã thu.</p>" +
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
window.TAPDOC_QL = { mo: mo, sua: sua, dong: dong, khoa: khoa, ve: ve, dangNap: function () { return dangNap; } };
})();
