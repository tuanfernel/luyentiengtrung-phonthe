"""Dựng bảng cách đọc chuẩn Đài Loan (chú âm) cho app từ Từ điển Quốc ngữ bản sửa đổi của Bộ Giáo dục Đài Loan (moedict, g0v).
Ra 1 file: dòng "C<TAB>chữ<TAB>âm1|âm2..." (âm đầu là âm hay gặp nhất) và "W<TAB>từ<TAB>âm|âm" (chỉ từ đọc khác cách ghép âm mặc định từng chữ)."""
import lzma, json, re, sys, collections
src, out = sys.argv[1], sys.argv[2]
d = json.load(lzma.open(src))
def clean(b): return re.sub(r"（[^）]*）", "", b or "").replace("\u3000", " ").strip()
def han(t): return all('\u4e00' <= c <= '\u9fff' or '\u3400' <= c <= '\u4dbf' or '\uf900' <= c <= '\ufaff' for c in t)
ch, wd = {}, {}
for e in d:
    t = e.get("title", "")
    if "{" in t or not han(t): continue
    rs = []
    for h in e.get("heteronyms", []):
        b = clean(h.get("bopomofo", ""))
        if b and b not in rs: rs.append(b)
    if not rs: continue
    if len(t) == 1: ch[t] = rs
    elif len(t) <= 4:
        rs = [r for r in rs if len(r.split()) == len(t)]
        if rs: wd[t] = rs
dem = collections.defaultdict(collections.Counter)
for t, rs in wd.items():
    for c, s in zip(t, rs[0].split()): dem[c][s] += 1
for c, rs in ch.items():
    rs.sort(key=lambda s: -dem[c][s])  # âm hay gặp trong từ ghép lên đầu; sort giữ thứ tự gốc khi bằng nhau
lines = []
for c, rs in ch.items(): lines.append(f"C\t{c}\t{'|'.join(rs)}")
n = 0
for t, rs in wd.items():
    mac = [ch[c][0] if c in ch else None for c in t]
    if len(rs) == 1 and rs[0].split() == mac: continue
    lines.append(f"W\t{t}\t{'|'.join(rs)}"); n += 1
open(out, "w", encoding="utf-8").write("\n".join(lines) + "\n")
print("chu", len(ch), "tu doc khac", n, "byte", len("\n".join(lines).encode()))
