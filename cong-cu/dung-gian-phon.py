"""Dựng bảng đổi chữ giản thể sang phồn thể (theo cách viết Đài Loan) từ dữ liệu OpenCC 1.1.9 (Apache License 2.0).
Dùng: python3 cong-cu/dung-gian-phon.py <thư mục có STCharacters.txt, STPhrases.txt, TWVariants.txt> app/tu-dien/gian-phon.txt
(chạy ở thư mục gốc của repo: có đọc thêm app/tu-dien/tw.txt để biết các từ thường gặp)
Ra: "C<TAB>chữ giản<TAB>các chữ phồn, chữ hay dùng nhất đứng đầu<TAB>cờ" và "W<TAB>từ giản<TAB>từ phồn" (chỉ từ nào đổi khác cách đổi từng chữ, hoặc chứa chữ dễ nhầm).
Cờ: g = chỉ có trong chữ giản thể (dùng để nhận ra bài giản thể), n = dễ nhầm, đứng ngoài từ quen thì phải hỏi lại."""
import sys
vao, ra = sys.argv[1], sys.argv[2]
def doc(f): return [l.rstrip("\n").split("\t") for l in open(f"{vao}/{f}", encoding="utf-8") if "\t" in l and not l.startswith("#")]
TW = {a: b.split()[0] for a, b in doc("TWVariants.txt")}
TW["臺"] = "台"; TW.pop("污", None)      # 台灣, 污染: cách viết hay gặp ở Đài Loan, và là cách các bài của lớp đang dùng
def tw(s): return "".join(TW.get(c, c) for c in s)
# chữ một giản nhiều phồn mà dễ nhầm khi đứng riêng
NHAM = set("发干系复卷松谷斗须脏获尽制历丑征舍冲范余困钟表")
DAU = {"钟": "鐘", "占": "占"}           # chữ đứng đầu khác thứ tự của OpenCC
C = {}
for s, t in doc("STCharacters.txt"):
    ds = list(dict.fromkeys(tw(x) for x in t.split()))
    if s in DAU: ds = [DAU[s]] + [x for x in ds if x != DAU[s]]
    if ds != [s]: C[s] = ds
C["着"] = ["著"]                       # sách Đài Loan viết 著 (拿著, 看著)
# mục của OpenCC mà hai chữ đứng cạnh nhau trong câu thường KHÔNG phải là từ đó (一家|什麼 thành 傢什), hoặc là tiếng Quảng Đông: bỏ
BO = set("""定制 家什 家私 家俱 我系 就系 你系 已系 系个 系了 系有 出儿 几出 合儿 合中 合家 合着 着儿 个中 别着 别只 实时 当当 面人 面点 发面 发长 发量 发间 发式 发指
表王 表行 表带 表现时间 是只 只日 只立 只眼 只手 回天 回心 回文 回带 克日 克期 克意 克死 对表 小几 长几 里人 里长 里民 干了 干的 干过 干着 干得 干出 不干""".split())
# từ cần thêm: để câu không bị cắt nhầm, và từ hay gặp trong bài của lớp
THEM = {"家具": "家具", "看表演": "看表演", "看表现": "看表現", "看表示": "看表示", "城里": "城裡", "家里": "家裡", "村里": "村裡", "班里": "班裡", "屋里": "屋裡", "手里": "手裡", "心里": "心裡", "这里": "這裡", "那里": "那裡", "哪里": "哪裡",
        "中文系": "中文系", "发正念": "發正念", "很困": "很困", "犯困": "犯困", "一家": "一家", "不想干": "不想幹", "学会": "學會", "学校": "學校", "规定": "規定"}
for truoc in "那这几一两三每有": # 那|只能: chữ 只 ở đây là "chỉ", không phải "con, cái"
    for sau in "能是好有要会想怕得": THEM[truoc + "只" + sau] = {"这": "這", "几": "幾", "两": "兩"}.get(truoc, truoc) + "只" + {"会": "會"}.get(sau, sau)
W, dai = {}, 1
def doi(s):
    """đổi như app (từ dài nhất trước), trả (kết quả, còn chữ dễ nhầm chưa có từ nào phủ)"""
    r, i, ngo = "", 0, False
    while i < len(s):
        for L in range(min(dai, len(s) - i), 1, -1):
            if s[i:i+L] in W: r += W[s[i:i+L]]; i += L; break
        else:
            r += C.get(s[i], [s[i]])[0]; ngo |= s[i] in NHAM; i += 1
    return r, ngo
tu = [(s, tw(t.split()[0])) for s, t in doc("STPhrases.txt")]
for s, t in sorted((x for x in tu if len(x[0]) == len(x[1])), key=lambda x: len(x[0])):
    r, ngo = doi(s)
    if s not in BO and s not in THEM and (r != t or ngo): W[s] = t; dai = max(dai, len(s))
W.update(THEM)
# từ thường gặp mà đuôi của nó là đầu của một từ trong bảng (外面|人 với 面人): thêm vào để chặn việc cắt nhầm
nguoc = {}
for s, ds in C.items():
    for x in ds: nguoc.setdefault(x, s)
hay = ["".join(nguoc.get(c, c) for c in l.split("\t")[1]) for l in open("app/tu-dien/tw.txt", encoding="utf-8") if l.startswith("W\t")]
dau = {k[:i] for k in W for i in range(1, len(k))}
chan = 0
for s in dict.fromkeys(hay + [s for s, t in tu if len(s) == 2 and any(s[i:] in dau for i in range(1, len(s)))]):
    if s in W or s in BO or not 2 <= len(s) <= 4: continue
    r, ngo = doi(s)
    if not ngo: W[s] = r; chan += 1
print("từ để chặn:", chan)
with open(ra, "w", encoding="utf-8") as f:
    f.write("# Bảng đổi giản thể sang phồn thể, rút gọn từ OpenCC 1.1.9 (https://github.com/BYVoid/OpenCC), Apache License 2.0, xem opencc-LICENSE.txt\n")
    for s, ds in C.items():
        co = ("g" if s not in ds and s not in TW else "") + ("n" if s in NHAM else "")
        f.write(f"C\t{s}\t{''.join(ds)}\t{co}\n")
    for s, t in W.items(): f.write(f"W\t{s}\t{t}\n")
print(len(C), "chữ,", len(W), "từ, dài nhất", dai)
