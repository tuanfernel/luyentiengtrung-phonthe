#!/usr/bin/env python3
"""Nạp một buổi học vào app tập đọc tiếng Trung (bản xem thử MVP, 20/12/2026).

Dùng:  python3 nap-buoi.py --nguon <link Google Doc hoặc đường dẫn .docx> --ngay 2026-12-20 --ghichu "..." [--ma b1]
Việc làm: tải file, tách câu (chữ Hán / bính âm / tiếng Việt) và bảng từ vựng, gắn bính âm cho từng chữ
(theo bính âm trong file, lệch mới dùng pypinyin), cho máy đọc bằng các giọng trong GIONG, ghi
app/data/<ma>.js, app/audio/<ma>-<giong>-<phan>.mp3, cập nhật app/data/danh-sach.js và dựng lại app/index.html.
Giọng: Azure Speech, khoá ở ~/.config/tapdoc/azure.env (AZURE_SPEECH_KEY, AZURE_SPEECH_REGION). Kịch bản đọc (nghỉ, tốc độ)
lấy từ app/xu-ly.js qua kich-ban.mjs nên công cụ và app đọc y như nhau.
Bản đã đọc được lưu kèm .moc.json nên lần sau không đọc lại.
Thu lại giọng cho bài đã có, giữ nguyên chữ:  python3 nap-buoi.py --thu-lai b1 b2
"""
import argparse, json, os, re, subprocess, sys, tempfile, time, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor
import docx
from pypinyin import pinyin, Style

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(GOC, "app")
GIONG = [  # ma, ten hien, vung, giong cu cung vung cung nam nu (bai chua thu lai thi app dung tam)
    ("zh-TW-HsiaoChen:DragonLatestNeural", "Hiểu Trân (nữ)", "Đài Loan", ["zh-TW-HsiaoChenNeural"]),
    ("zh-TW-YunJheNeural", "Vân Triết (nam)", "Đài Loan", []),
    ("zh-CN-Xiaoyue:DragonHDOmniLatestNeural", "Hiểu Duyệt (nữ)", "Bắc Kinh", ["zh-CN-XiaoxiaoNeural"]),
    ("zh-CN-Yunfan:DragonHDLatestNeural", "Vân Phàm (nam)", "Bắc Kinh", ["zh-CN-Yunqi:DragonHDOmniLatestNeural", "zh-CN-YunjianNeural"]),
]
HAN = lambda c: "\u3400" <= c <= "\u9fff" or "\uf900" <= c <= "\ufaff"
VIET = set("ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹđ")

def tai_docx(nguon):
    if os.path.exists(nguon):
        return nguon
    m = re.search(r"/document/d/([\w-]+)", nguon)
    if not m:
        sys.exit("Không nhận ra link Google Doc: " + nguon)
    url = f"https://docs.google.com/document/d/{m.group(1)}/export?format=docx"
    out = os.path.join(tempfile.mkdtemp(), "bai.docx")
    with urllib.request.urlopen(url, timeout=60) as r, open(out, "wb") as f:
        if "wordprocessingml" not in r.headers.get("Content-Type", ""):
            sys.exit("Google không cho tải file. Anh mở chia sẻ: Bất kỳ ai có đường liên kết đều xem được.")
        f.write(r.read())
    return out

def la_viet(s):
    return any(c in VIET for c in s.lower())

def tach_dong_gop(line):
    """Bính âm và tiếng Việt dính một dòng: cắt ở chữ tiếng Việt đầu tiên."""
    words = line.split(" ")
    for i, w in enumerate(words):
        if la_viet(w):
            return " ".join(words[:i]).strip(), " ".join(words[i:]).strip()
    return line, ""

def doc_file(path):
    d = docx.Document(path)
    body = d.element.body
    cau, tu, nhom = [], [], []
    def chot():
        if not nhom:
            return
        zh = [l for l in nhom if any(HAN(c) for c in l)]
        khac = [l for l in nhom if not any(HAN(c) for c in l)]
        if zh:
            py = vi = ""
            for l in khac:
                if la_viet(l) and not py:
                    p, v = tach_dong_gop(l)
                    if p and not la_viet(p):
                        py, vi = p, v
                    else:
                        vi = (vi + " " + l).strip()
                elif la_viet(l):
                    vi = (vi + " " + l).strip()
                else:
                    py = (py + " " + l).strip()
            cau.append({"zh": " ".join(zh), "py": py, "vi": vi})
        nhom.clear()
    for el in body.iterchildren():
        tag = el.tag.split("}")[1]
        if tag == "p":
            t = "".join(x.text or "" for x in el.iter() if x.tag.endswith("}t")).strip()
            if not t:
                chot()
                continue
            if any(HAN(c) for c in t) and any(not any(HAN(c) for c in l) for l in nhom):
                chot()  # gặp dòng chữ Hán mới sau bính âm/tiếng Việt: sang câu mới
            nhom.append(t)
            if any(x.tag.endswith("}br") for x in el.iter()):
                chot()  # xuống dòng mềm cuối đoạn: hết một câu
        elif tag == "tbl":
            chot()
            tbl = docx.table.Table(el, d)
            for row in tbl.rows:
                o = [c.text.strip() for c in row.cells]
                if o and any(HAN(c) for c in o[0]):
                    tu.append({"zh": o[0], "py": o[1] if len(o) > 1 else "", "vi": (o[2] if len(o) > 2 else "") or "(file chưa ghi nghĩa)"})
    chot()
    return cau, tu

def norm(s):
    s = unicodedata.normalize("NFC", s.lower())
    return re.sub(r"[^a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]", "", s)

def bo_dau(s):
    return unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode()

def gan_pinyin(zh, py_doc):
    han = "".join(c for c in zh if HAN(c))
    ngu_canh = iter([p[0] for p in pinyin(han, style=Style.TONE)]) if han else iter([])
    doc, pos, out, khop = norm(py_doc), 0, [], True
    for c in zh:
        if not HAN(c):
            out.append([c, ""])
            continue
        cp = next(ngu_canh)
        cands = [cp] + [x for x in pinyin(c, style=Style.TONE, heteronym=True)[0] if x != cp]
        if c in "兒儿":
            cands = ["r"] + cands
        hit = next((x for x in cands if x and doc.startswith(norm(x), pos)), None)
        if hit is None:
            for x in cands:
                b = bo_dau(x)
                if b and bo_dau(doc[pos:pos + len(b)]) == b:
                    hit = doc[pos:pos + len(b)]
                    break
        if hit is None:
            khop = False
            out.append([c, cp])
            continue
        out.append([c, hit])
        pos += len(norm(hit))
    return out, khop and pos == len(doc)

def kich_ban(ds, giong, loai, bai, cham=False):
    """Kịch bản đọc của app (hàm kichBan trong app/xu-ly.js): các khúc { ds, noi, ssml } và nhịp đọc."""
    vao = json.dumps({"ds": ds, "giong": giong, "loai": loai, "bai": bai, "cham": cham}, ensure_ascii=False)
    r = subprocess.run(["node", os.path.join(GOC, "cong-cu", "kich-ban.mjs")], input=vao, capture_output=True, text=True, check=True)
    return json.loads(r.stdout)

def doc_phan(ds, giong, loai, bai, mp3, cham=False):
    """Đọc một phần (câu hay từ vựng): thu từng khúc, nối lại, trả mốc thời gian từng chữ của từng dòng."""
    kb = kich_ban(ds, giong, loai, bai, cham)
    luu = mp3 + ".moc.json"
    dau = [k["ssml"] for k in kb["khuc"]]
    cu = json.load(open(luu, encoding="utf-8")) if os.path.exists(mp3) and os.path.exists(luu) else {}
    if cu.get("ssml") == dau:
        print("  dùng lại", os.path.basename(mp3))
        return cu["doan"], kb["nhip"]
    doan, tieng, bu = [], b"", 0.0
    for k in kb["khuc"]:
        for lan in range(5):
            try:
                audio, moc = _doc_azure(k["ssml"])
                break
            except Exception as e:
                if lan == 4:
                    raise
                print(f"  {giong}: Azure lỗi ({e}), thử lại...")
                time.sleep(20 if re.search("429|too many|throttl", str(e), re.I) else 3)
        t, start = tinh_moc(k["noi"], moc), 0
        for i in k["ds"]:
            tt = [None if x is None else round(x + bu, 3) for x in t[start:start + len(ds[i])]]
            doan.append({"s": next((x for x in tt if x is not None), None), "t": tt})
            start += len(ds[i]) + 1
        tieng += audio
        bu += len(audio) / 6000  # mp3 48 kbit/giây
    for i, r in enumerate(doan):  # điểm kết thúc câu = đầu câu sau
        r["e"] = next((x["s"] for x in doan[i + 1:] if x["s"] is not None), None)
    tho = mp3 + ".tho.mp3"
    open(tho, "wb").write(tieng)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tho, "-ac", "1", "-b:a", "40k", mp3], check=True)
    os.remove(tho)
    json.dump({"ssml": dau, "doan": doan}, open(luu, "w", encoding="utf-8"), ensure_ascii=False)
    print("  đọc xong", os.path.basename(mp3), round(bu), "giây")
    return doan, kb["nhip"]

def thu_giong(ma, cau, tu, muc=None):
    def mot(g):  # 4 giọng thu cùng lúc
        ra = {}
        for p, ds in (("cau", [c["zh"] for c in cau]), ("tu", [w["zh"] for w in tu])):
            if ds:
                ten = f"{ma}-{g.replace(':', '-')}-{p}.mp3"
                doan, nhip = doc_phan(ds, g, p, {"cau": cau, "muc": muc, "tu": tu}, os.path.join(APP, "audio", ten))
                ten2 = ten.replace(".mp3", "-cham.mp3")  # bản riêng cho nút Chậm
                doan2, _ = doc_phan(ds, g, p, {"cau": cau, "muc": muc, "tu": tu}, os.path.join(APP, "audio", ten2), True)
                ra[p] = {"file": "audio/" + ten, "nhip": nhip, "cum": 1, "doan": doan, "cham": {"file": "audio/" + ten2, "doan": doan2}}
        return ra
    ma_giong = [g for g, *_ in GIONG]
    with ThreadPoolExecutor(len(ma_giong)) as ex:
        return dict(zip(ma_giong, ex.map(mot, ma_giong)))

def ghi_bai(buoi):
    with open(os.path.join(APP, "data", f"{buoi['ma']}.js"), "w", encoding="utf-8") as f:
        f.write("window.TAPDOC=window.TAPDOC||{};TAPDOC[" + json.dumps(buoi["ma"]) + "]=" + json.dumps(buoi, ensure_ascii=False) + ";\n")

def doc_bai(ma):
    s = open(os.path.join(APP, "data", f"{ma}.js"), encoding="utf-8").read()
    return json.loads(s[s.index("=", s.index("TAPDOC[")) + 1:].strip().rstrip(";"))

def khoa_azure():
    """Đọc khoá Azure Speech từ ~/.config/tapdoc/azure.env (NGOÀI repo, không bao giờ đưa vào app)."""
    f = os.path.expanduser("~/.config/tapdoc/azure.env")
    if not os.path.exists(f):
        return None
    d = {}
    for dong in open(f, encoding="utf-8"):
        if "=" in dong and not dong.lstrip().startswith("#"):
            k, v = dong.strip().split("=", 1)
            d[k.strip()] = v.strip().strip('"').strip("'")
    if d.get("AZURE_SPEECH_KEY") and d.get("AZURE_SPEECH_REGION"):
        return d["AZURE_SPEECH_KEY"], d["AZURE_SPEECH_REGION"]
    return None

def _doc_azure(ssml):
    import azure.cognitiveservices.speech as sdk
    khoa = khoa_azure()
    if not khoa:
        sys.exit("Chưa có khoá Azure Speech ở ~/.config/tapdoc/azure.env")
    cfg = sdk.SpeechConfig(subscription=khoa[0], region=khoa[1])
    cfg.set_speech_synthesis_output_format(sdk.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3)
    may = sdk.SpeechSynthesizer(speech_config=cfg, audio_config=None)
    moc = []

    def ranh_gioi(evt):
        if evt.boundary_type == sdk.SpeechSynthesisBoundaryType.Word:
            a = evt.audio_offset / 1e7
            moc.append((a, a + evt.duration.total_seconds(), evt.text))
    may.synthesis_word_boundary.connect(ranh_gioi)
    kq = may.speak_ssml_async(ssml).get()
    if kq.reason != sdk.ResultReason.SynthesizingAudioCompleted:
        raise RuntimeError(str(kq.cancellation_details.error_details if kq.cancellation_details else kq.reason))
    if not moc:
        raise RuntimeError("không có mốc thời gian từng chữ")
    return kq.audio_data, moc

def tinh_moc(text, moc):
    """Gán thời điểm bắt đầu cho từng ký tự của text theo mốc từng từ."""
    t = [None] * len(text)
    cur = truoc = 0
    for x, (a, b, w) in enumerate(moc):
        sau = moc[x + 1][2] if x + 1 < len(moc) else ""
        # giọng đời cũ báo từ đứng trước chỗ nghỉ thành cả phần chữ còn lại: cắt ở đầu từ kế tiếp (giống tinhMoc trong app/xu-ly.js)
        if w and sau and (len(w) > 4 or not all(HAN(c) for c in w)):
            c = len(w) - len(sau) if len(w) > len(sau) and w.endswith(sau) else w.find(sau, 1)
            if c > 0:
                w = re.sub(r"[^\u3400-\u9fff]+$", "", w[:c]) or w[:c]
        i = text.find(w, cur)
        if i < 0:  # dấu chấm do máy thêm, chữ gốc không có
            w = re.sub(r"[^\u3400-\u9fff]+$", "", w)
            i = text.find(w, cur) if w else -1
        if i < 0:
            continue
        n = len(w)
        for k in range(n):
            t[i + k] = truoc = max(truoc, round(a + (b - a) * k / n, 3))  # có lúc dịch vụ báo mốc lùi lại
        cur = i + n
    return t

def nap(a):
    lech, muc = [], None
    if a.json:
        # bài đã được bộ xử lý của app (app/xu-ly.js) tách sẵn: có đủ chữ, bính âm, chú âm Đài Loan, tiếng Việt
        kq = json.load(open(a.json, encoding="utf-8"))
        cau, tu, muc = kq["cau"], kq["tu"], kq.get("muc")
    else:
        path = tai_docx(a.nguon)
        cau, tu = doc_file(path)
        for i, c in enumerate(cau):
            c["chu"], ok = gan_pinyin(c["zh"], c["py"])
            if not ok:
                lech.append(i + 1)
        for w in tu:
            w["chu"], _ = gan_pinyin(w["zh"], w["py"])
    if not cau:
        sys.exit("Không tìm thấy câu tiếng Trung nào trong file.")
    os.makedirs(os.path.join(APP, "audio"), exist_ok=True)
    os.makedirs(os.path.join(APP, "data"), exist_ok=True)
    am = thu_giong(a.ma, cau, tu, muc)
    buoi = {"ma": a.ma, "ngay": a.ngay, "ghichu": a.ghichu, "nguon": a.nguon, "cau": cau, "tu": tu, "am": am}
    if muc: buoi["muc"] = muc  # bài có bảng kiểu từ điển: các thẻ
    ghi_bai(buoi)
    dsf = os.path.join(APP, "data", "danh-sach.json")
    ds = json.load(open(dsf, encoding="utf-8")) if os.path.exists(dsf) else []
    ds = [x for x in ds if x["ma"] != a.ma] + [{"ma": a.ma, "ngay": a.ngay, "ghichu": a.ghichu, "nguon": a.nguon}]
    ds.sort(key=lambda x: x["ngay"])
    json.dump(ds, open(dsf, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    dung_index(ds)
    print(f"Xong buổi {a.ma}: {len(cau)} câu, {len(tu)} từ. Câu bính âm lệch file: {lech or 'không có'}")

def dau_van(duong):
    """Dấu vân tay ngắn của file: gắn vào link (?v=...) để máy học viên lấy bản mới ngay khi file đổi,
    vì Cloudflare bảo trình duyệt giữ file .js và .mp3 tới 4 tiếng."""
    import hashlib
    return hashlib.md5(open(os.path.join(APP, duong), "rb").read()).hexdigest()[:10]

def dung_index(ds):
    mau = open(os.path.join(GOC, "cong-cu", "mau-index.html"), encoding="utf-8").read()
    gi = [{"ma": g, "ten": t, "vung": v, **({"cu": cu} if cu else {})} for g, t, v, cu in GIONG]
    # một dấu chung cho các file tải thêm: phần quản lý (quan-ly.js, xu-ly.js, bảng chú âm) và phần ghi âm
    pb = "".join(dau_van(f)[:4] for f in ("quan-ly.js", "xu-ly.js", "tu-dien/tw.txt", "tu-dien/gian-phon.txt", "ghi-am.js", "ghi-mp3.js", "thu-vien/lame.min.js") if os.path.exists(os.path.join(APP, f)))
    the = ["<script>window.TAPDOC_DS=" + json.dumps(ds, ensure_ascii=False) + ";window.TAPDOC_GIONG=" + json.dumps(gi, ensure_ascii=False) + ";window.TAPDOC_PB=" + json.dumps(pb) + ";</script>"]
    for b in ds:
        js = f'data/{b["ma"]}.js'
        the.append(f'<script src="{js}?v={dau_van(js)}"></script>')
        for g, *_ in GIONG:
            for p in ("cau", "tu", "cau-cham", "tu-cham"):
                am = f'audio/{b["ma"]}-{g.replace(":", "-")}-{p}.mp3'
                if os.path.exists(os.path.join(APP, am)):
                    the.append(f'<audio id="au-{b["ma"]}-{g}-{p}" src="{am}?v={dau_van(am)}" preload="none"></audio>')
    open(os.path.join(APP, "index.html"), "w", encoding="utf-8").write(mau.replace("<!--DU-LIEU-->", "\n".join(the)))

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--chi-index", action="store_true", help="chỉ dựng lại app/index.html (dấu phiên bản mới) sau khi sửa quan-ly.js, xu-ly.js, ghi-am.js, ghi-mp3.js, mau-index.html")
    ap.add_argument("--nguon")
    ap.add_argument("--ngay")
    ap.add_argument("--ghichu", default="")
    ap.add_argument("--ma", default=None)
    ap.add_argument("--json", default=None, help="file JSON do cong-cu/xu-ly-file.mjs tạo ra")
    ap.add_argument("--thu-lai", nargs="+", metavar="MA", help="thu lại giọng cho bài đã có trong app/data, giữ nguyên chữ")
    a = ap.parse_args()
    if a.thu_lai:
        for ma in a.thu_lai:
            bai = doc_bai(ma)
            bai["am"] = thu_giong(ma, bai["cau"], bai["tu"], bai.get("muc"))
            ghi_bai(bai)
        a.chi_index = True
    if a.chi_index:
        dung_index(json.load(open(os.path.join(APP, "data", "danh-sach.json"), encoding="utf-8")))
        print("Đã dựng lại app/index.html")
        sys.exit(0)
    if not a.nguon or not a.ngay:
        ap.error("cần --nguon và --ngay (hoặc --chi-index)")
    a.ma = a.ma or "b" + a.ngay.replace("-", "")
    nap(a)
