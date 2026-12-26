/* Bộ xử lý bài học của app tập đọc: chạy NGAY TRONG APP (trình duyệt của thầy), cũng chạy được bằng node để thử.
   Việc làm:
   1. Đọc file Word (.docx) thành các dòng và các bảng.
   2. Tách ra câu đọc và từ vựng. Mỗi mục có chữ Hán phồn thể (bắt buộc), bính âm, tiếng Việt (có thể thiếu).
      Nhận được các kiểu viết: chữ Hán + bính âm + tiếng Việt dính liền một dòng; mỗi thứ một dòng;
      cả đoạn chữ Hán rồi cả đoạn bính âm rồi cả đoạn tiếng Việt; từ vựng dạng "同修 tóngxiū: đồng tu"; bảng 3 cột;
      bảng kiểu từ điển (từ, bính âm, nghĩa, câu giải nghĩa, ví dụ): mỗi hàng thành một thẻ như file PDF từ điển.
   3. Điền chú âm theo cách đọc chuẩn Đài Loan (từ điển Bộ Giáo dục Đài Loan), thanh gốc như sách.
      Bính âm của thầy giữ nguyên; thiếu bính âm thì suy từ chú âm. Chữ nhiều cách đọc mà máy phải tự chọn thì đưa vào danh sách thầy duyệt.
   Không dùng thư viện ngoài. */
(function (goc) {
"use strict";

/* ---------- bảng âm tiết bính âm <-> chú âm ---------- */
var ZYB = {};
"a:ㄚ,ai:ㄞ,an:ㄢ,ang:ㄤ,ao:ㄠ,ba:ㄅㄚ,bai:ㄅㄞ,ban:ㄅㄢ,bang:ㄅㄤ,bao:ㄅㄠ,bei:ㄅㄟ,ben:ㄅㄣ,beng:ㄅㄥ,bi:ㄅㄧ,bian:ㄅㄧㄢ,biao:ㄅㄧㄠ,bie:ㄅㄧㄝ,bin:ㄅㄧㄣ,bing:ㄅㄧㄥ,bo:ㄅㄛ,bu:ㄅㄨ,ca:ㄘㄚ,cai:ㄘㄞ,can:ㄘㄢ,cang:ㄘㄤ,cao:ㄘㄠ,ce:ㄘㄜ,cen:ㄘㄣ,ceng:ㄘㄥ,cha:ㄔㄚ,chai:ㄔㄞ,chan:ㄔㄢ,chang:ㄔㄤ,chao:ㄔㄠ,che:ㄔㄜ,chen:ㄔㄣ,cheng:ㄔㄥ,chi:ㄔ,chong:ㄔㄨㄥ,chou:ㄔㄡ,chu:ㄔㄨ,chua:ㄔㄨㄚ,chuai:ㄔㄨㄞ,chuan:ㄔㄨㄢ,chuang:ㄔㄨㄤ,chui:ㄔㄨㄟ,chun:ㄔㄨㄣ,chuo:ㄔㄨㄛ,ci:ㄘ,cong:ㄘㄨㄥ,cou:ㄘㄡ,cu:ㄘㄨ,cuan:ㄘㄨㄢ,cui:ㄘㄨㄟ,cun:ㄘㄨㄣ,cuo:ㄘㄨㄛ,da:ㄉㄚ,dai:ㄉㄞ,dan:ㄉㄢ,dang:ㄉㄤ,dao:ㄉㄠ,de:ㄉㄜ,dei:ㄉㄟ,den:ㄉㄣ,deng:ㄉㄥ,di:ㄉㄧ,dia:ㄉㄧㄚ,dian:ㄉㄧㄢ,diao:ㄉㄧㄠ,die:ㄉㄧㄝ,ding:ㄉㄧㄥ,diu:ㄉㄧㄡ,dong:ㄉㄨㄥ,dou:ㄉㄡ,du:ㄉㄨ,duan:ㄉㄨㄢ,dui:ㄉㄨㄟ,dun:ㄉㄨㄣ,duo:ㄉㄨㄛ,e:ㄜ,ei:ㄟ,en:ㄣ,eng:ㄥ,er:ㄦ,fa:ㄈㄚ,fan:ㄈㄢ,fang:ㄈㄤ,fei:ㄈㄟ,fen:ㄈㄣ,feng:ㄈㄥ,fo:ㄈㄛ,fou:ㄈㄡ,fu:ㄈㄨ,ga:ㄍㄚ,gai:ㄍㄞ,gan:ㄍㄢ,gang:ㄍㄤ,gao:ㄍㄠ,ge:ㄍㄜ,gei:ㄍㄟ,gen:ㄍㄣ,geng:ㄍㄥ,gong:ㄍㄨㄥ,gou:ㄍㄡ,gu:ㄍㄨ,gua:ㄍㄨㄚ,guai:ㄍㄨㄞ,guan:ㄍㄨㄢ,guang:ㄍㄨㄤ,gui:ㄍㄨㄟ,gun:ㄍㄨㄣ,guo:ㄍㄨㄛ,ha:ㄏㄚ,hai:ㄏㄞ,han:ㄏㄢ,hang:ㄏㄤ,hao:ㄏㄠ,he:ㄏㄜ,hei:ㄏㄟ,hen:ㄏㄣ,heng:ㄏㄥ,hong:ㄏㄨㄥ,hou:ㄏㄡ,hu:ㄏㄨ,hua:ㄏㄨㄚ,huai:ㄏㄨㄞ,huan:ㄏㄨㄢ,huang:ㄏㄨㄤ,hui:ㄏㄨㄟ,hun:ㄏㄨㄣ,huo:ㄏㄨㄛ,ji:ㄐㄧ,jia:ㄐㄧㄚ,jian:ㄐㄧㄢ,jiang:ㄐㄧㄤ,jiao:ㄐㄧㄠ,jie:ㄐㄧㄝ,jin:ㄐㄧㄣ,jing:ㄐㄧㄥ,jiong:ㄐㄩㄥ,jiu:ㄐㄧㄡ,ju:ㄐㄩ,juan:ㄐㄩㄢ,jue:ㄐㄩㄝ,jun:ㄐㄩㄣ,ka:ㄎㄚ,kai:ㄎㄞ,kan:ㄎㄢ,kang:ㄎㄤ,kao:ㄎㄠ,ke:ㄎㄜ,kei:ㄎㄟ,ken:ㄎㄣ,keng:ㄎㄥ,kong:ㄎㄨㄥ,kou:ㄎㄡ,ku:ㄎㄨ,kua:ㄎㄨㄚ,kuai:ㄎㄨㄞ,kuan:ㄎㄨㄢ,kuang:ㄎㄨㄤ,kui:ㄎㄨㄟ,kun:ㄎㄨㄣ,kuo:ㄎㄨㄛ,la:ㄌㄚ,lai:ㄌㄞ,lan:ㄌㄢ,lang:ㄌㄤ,lao:ㄌㄠ,le:ㄌㄜ,lei:ㄌㄟ,leng:ㄌㄥ,li:ㄌㄧ,lia:ㄌㄧㄚ,lian:ㄌㄧㄢ,liang:ㄌㄧㄤ,liao:ㄌㄧㄠ,lie:ㄌㄧㄝ,lin:ㄌㄧㄣ,ling:ㄌㄧㄥ,liu:ㄌㄧㄡ,lo:ㄌㄛ,long:ㄌㄨㄥ,lou:ㄌㄡ,lu:ㄌㄨ,luan:ㄌㄨㄢ,lun:ㄌㄨㄣ,luo:ㄌㄨㄛ,lv:ㄌㄩ,lve:ㄌㄩㄝ,m:ㄇ,ma:ㄇㄚ,mai:ㄇㄞ,man:ㄇㄢ,mang:ㄇㄤ,mao:ㄇㄠ,me:ㄇㄜ,mei:ㄇㄟ,men:ㄇㄣ,meng:ㄇㄥ,mi:ㄇㄧ,mian:ㄇㄧㄢ,miao:ㄇㄧㄠ,mie:ㄇㄧㄝ,min:ㄇㄧㄣ,ming:ㄇㄧㄥ,miu:ㄇㄧㄡ,mo:ㄇㄛ,mou:ㄇㄡ,mu:ㄇㄨ,n:ㄋ,na:ㄋㄚ,nai:ㄋㄞ,nan:ㄋㄢ,nang:ㄋㄤ,nao:ㄋㄠ,ne:ㄋㄜ,nei:ㄋㄟ,nen:ㄋㄣ,neng:ㄋㄥ,ng:ㄫ,ni:ㄋㄧ,nian:ㄋㄧㄢ,niang:ㄋㄧㄤ,niao:ㄋㄧㄠ,nie:ㄋㄧㄝ,nin:ㄋㄧㄣ,ning:ㄋㄧㄥ,niu:ㄋㄧㄡ,nong:ㄋㄨㄥ,nou:ㄋㄡ,nu:ㄋㄨ,nuan:ㄋㄨㄢ,nun:ㄋㄨㄣ,nuo:ㄋㄨㄛ,nv:ㄋㄩ,nve:ㄋㄩㄝ,o:ㄛ,ou:ㄡ,pa:ㄆㄚ,pai:ㄆㄞ,pan:ㄆㄢ,pang:ㄆㄤ,pao:ㄆㄠ,pei:ㄆㄟ,pen:ㄆㄣ,peng:ㄆㄥ,pi:ㄆㄧ,pian:ㄆㄧㄢ,piao:ㄆㄧㄠ,pie:ㄆㄧㄝ,pin:ㄆㄧㄣ,ping:ㄆㄧㄥ,po:ㄆㄛ,pou:ㄆㄡ,pu:ㄆㄨ,qi:ㄑㄧ,qia:ㄑㄧㄚ,qian:ㄑㄧㄢ,qiang:ㄑㄧㄤ,qiao:ㄑㄧㄠ,qie:ㄑㄧㄝ,qin:ㄑㄧㄣ,qing:ㄑㄧㄥ,qiong:ㄑㄩㄥ,qiu:ㄑㄧㄡ,qu:ㄑㄩ,quan:ㄑㄩㄢ,que:ㄑㄩㄝ,qun:ㄑㄩㄣ,ran:ㄖㄢ,rang:ㄖㄤ,rao:ㄖㄠ,re:ㄖㄜ,ren:ㄖㄣ,reng:ㄖㄥ,ri:ㄖ,rong:ㄖㄨㄥ,rou:ㄖㄡ,ru:ㄖㄨ,rua:ㄖㄨㄚ,ruan:ㄖㄨㄢ,rui:ㄖㄨㄟ,run:ㄖㄨㄣ,ruo:ㄖㄨㄛ,sa:ㄙㄚ,sai:ㄙㄞ,san:ㄙㄢ,sang:ㄙㄤ,sao:ㄙㄠ,se:ㄙㄜ,sen:ㄙㄣ,seng:ㄙㄥ,sha:ㄕㄚ,shai:ㄕㄞ,shan:ㄕㄢ,shang:ㄕㄤ,shao:ㄕㄠ,she:ㄕㄜ,shei:ㄕㄟ,shen:ㄕㄣ,sheng:ㄕㄥ,shi:ㄕ,shou:ㄕㄡ,shu:ㄕㄨ,shua:ㄕㄨㄚ,shuai:ㄕㄨㄞ,shuan:ㄕㄨㄢ,shuang:ㄕㄨㄤ,shui:ㄕㄨㄟ,shun:ㄕㄨㄣ,shuo:ㄕㄨㄛ,si:ㄙ,song:ㄙㄨㄥ,sou:ㄙㄡ,su:ㄙㄨ,suan:ㄙㄨㄢ,sui:ㄙㄨㄟ,sun:ㄙㄨㄣ,suo:ㄙㄨㄛ,ta:ㄊㄚ,tai:ㄊㄞ,tan:ㄊㄢ,tang:ㄊㄤ,tao:ㄊㄠ,te:ㄊㄜ,teng:ㄊㄥ,ti:ㄊㄧ,tian:ㄊㄧㄢ,tiao:ㄊㄧㄠ,tie:ㄊㄧㄝ,ting:ㄊㄧㄥ,tong:ㄊㄨㄥ,tou:ㄊㄡ,tu:ㄊㄨ,tuan:ㄊㄨㄢ,tui:ㄊㄨㄟ,tun:ㄊㄨㄣ,tuo:ㄊㄨㄛ,wa:ㄨㄚ,wai:ㄨㄞ,wan:ㄨㄢ,wang:ㄨㄤ,wei:ㄨㄟ,wen:ㄨㄣ,weng:ㄨㄥ,wo:ㄨㄛ,wu:ㄨ,xi:ㄒㄧ,xia:ㄒㄧㄚ,xian:ㄒㄧㄢ,xiang:ㄒㄧㄤ,xiao:ㄒㄧㄠ,xie:ㄒㄧㄝ,xin:ㄒㄧㄣ,xing:ㄒㄧㄥ,xiong:ㄒㄩㄥ,xiu:ㄒㄧㄡ,xu:ㄒㄩ,xuan:ㄒㄩㄢ,xue:ㄒㄩㄝ,xun:ㄒㄩㄣ,ya:ㄧㄚ,yai:ㄧㄞ,yan:ㄧㄢ,yang:ㄧㄤ,yao:ㄧㄠ,ye:ㄧㄝ,yi:ㄧ,yin:ㄧㄣ,ying:ㄧㄥ,yo:ㄧㄛ,yong:ㄩㄥ,you:ㄧㄡ,yu:ㄩ,yuan:ㄩㄢ,yue:ㄩㄝ,yun:ㄩㄣ,za:ㄗㄚ,zai:ㄗㄞ,zan:ㄗㄢ,zang:ㄗㄤ,zao:ㄗㄠ,ze:ㄗㄜ,zei:ㄗㄟ,zen:ㄗㄣ,zeng:ㄗㄥ,zha:ㄓㄚ,zhai:ㄓㄞ,zhan:ㄓㄢ,zhang:ㄓㄤ,zhao:ㄓㄠ,zhe:ㄓㄜ,zhei:ㄓㄟ,zhen:ㄓㄣ,zheng:ㄓㄥ,zhi:ㄓ,zhong:ㄓㄨㄥ,zhou:ㄓㄡ,zhu:ㄓㄨ,zhua:ㄓㄨㄚ,zhuai:ㄓㄨㄞ,zhuan:ㄓㄨㄢ,zhuang:ㄓㄨㄤ,zhui:ㄓㄨㄟ,zhun:ㄓㄨㄣ,zhuo:ㄓㄨㄛ,zi:ㄗ,zong:ㄗㄨㄥ,zou:ㄗㄡ,zu:ㄗㄨ,zuan:ㄗㄨㄢ,zui:ㄗㄨㄟ,zun:ㄗㄨㄣ,zuo:ㄗㄨㄛ"
  .split(",").forEach(function (x) { var k = x.split(":"); ZYB[k[0]] = k[1]; });
var BZY = {};  // chú âm (không dấu thanh) -> âm tiết bính âm; giữ cách viết chuẩn (yi chứ không phải i)
Object.keys(ZYB).forEach(function (k) { if (!(ZYB[k] in BZY)) BZY[ZYB[k]] = k; });
var DAU = { "\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4 };
var THANH_ZY = { "ˊ": 2, "ˇ": 3, "ˋ": 4, "˙": 5 };
var NGUYEN_AM = { a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", v: "ǖǘǚǜ" };

// "Nǐ" -> {s:"ni", t:3}; "lǜ" -> {s:"lv", t:4}; không dấu -> thanh nhẹ (5)
function boDau(py) {
  var d = String(py || "").normalize("NFD").toLowerCase(), t = 5;
  for (var c in DAU) if (d.indexOf(c) >= 0) t = DAU[c];
  d = d.replace(/u\u0308|\u0308/g, "v").replace(/[\u0300-\u036f]/g, "").replace(/ü/g, "v");
  return { s: d, t: t };
}
// "ㄋㄧˇ" -> {s:"ni", t:3, k:"ㄋㄧ"}
function tachZy(z) {
  var t = 1, k = String(z || "");
  if (k.charAt(0) === "˙") { t = 5; k = k.slice(1); }
  var cuoi = k.charAt(k.length - 1);
  if (THANH_ZY[cuoi]) { t = THANH_ZY[cuoi]; k = k.slice(0, -1); }
  var r = /ㄦ$/.test(k) && k.length > 1 && !BZY[k] ? BZY[k.slice(0, -1)] + "r" : BZY[k];
  return { s: r || "", t: t, k: k };
}
// âm tiết không dấu + thanh -> bính âm có dấu: "hao",3 -> "hǎo"
function datDau(s, t) {
  var hien = s.replace(/v/g, "ü");
  if (t < 1 || t > 4) return hien;
  var i = s.indexOf("a"); if (i < 0) i = s.indexOf("e"); if (i < 0 && s.indexOf("ou") >= 0) i = s.indexOf("o");
  if (i < 0) for (var j = s.length - 1; j >= 0; j--) if ("iouv".indexOf(s[j]) >= 0) { i = j; break; }
  if (i < 0) return hien;
  var c = s[i], co = NGUYEN_AM[c] ? NGUYEN_AM[c].charAt(t - 1) : c;
  return (s.slice(0, i) + co + s.slice(i + 1)).replace(/v/g, "ü");
}
function zyRaPy(z) { var a = tachZy(z); return a.s ? datDau(a.s, a.t) : ""; }
// bính âm có dấu -> chú âm: "tā" -> "ㄊㄚ", "me" -> "˙ㄇㄜ" (dùng khi anh chọn lấy chú âm theo bính âm anh viết)
function pyRaZy(py) {
  var b = boDau(py), k = ZYB[b.s];
  if (!k) return "";
  return (b.t === 5 ? "˙" : "") + k + (b.t > 1 && b.t < 5 ? " ˊˇˋ".charAt(b.t - 1) : "");
}

/* ---------- loại chữ ---------- */
function laHan(c) { var n = c.codePointAt(0); return (n >= 0x4e00 && n <= 0x9fff) || (n >= 0x3400 && n <= 0x4dbf) || (n >= 0xf900 && n <= 0xfaff) || (n >= 0x20000 && n <= 0x2ffff); }
var CHU_VIET = /[đĐ\u0302\u0306\u031b\u0323\u0309\u0303]/;  // chữ chỉ tiếng Việt mới có (đ, dấu mũ, trăng, móc, nặng, hỏi, ngã); dùng trên chuỗi NFD
var GIAN_THE = "们这说时们个来过还没对见问门开关长东车马鸟书买卖钱让认识谁读写语词话请谢课师学习发电脑视听觉习惯欢乐国际经济体务业产员务头题颜热应该层现实际飞机场爱亲边边边边";

/* ---------- từ điển Đài Loan ---------- */
var BIEN = { "台": "臺", "着": "著", "裏": "裡", "綫": "線", "爲": "為", "衆": "眾", "啓": "啟", "峯": "峰", "麪": "麵", "污": "汙", "敎": "教", "眞": "真", "淸": "清" };
function chuan(w) { var r = ""; for (var c of w) r += BIEN[c] || c; return r; }
function TuDien(txt) {
  var C = {}, W = {}, dai = 1;
  String(txt).split("\n").forEach(function (d) {
    var p = d.split("\t"); if (p.length < 3) return;
    var r = p[2].split("|");
    if (p[0] === "C") C[p[1]] = r; else { W[p[1]] = r; if (p[1].length > dai) dai = p[1].length; }
  });
  // chữ dị thể hay gặp mà từ điển chỉ ghi ở chữ chuẩn (台 -> 臺): gộp cách đọc của chữ chuẩn lên trước
  Object.keys(BIEN).forEach(function (v) {
    var g = C[BIEN[v]] || []; C[v] = g.concat((C[v] || []).filter(function (x) { return g.indexOf(x) < 0; }));
  });
  // chữ hư hay gặp trong câu: âm mặc định theo cách dùng trong câu, không theo từ ghép
  var MD = { "了": "˙ㄌㄜ", "著": "˙ㄓㄜ", "得": "˙ㄉㄜ", "還": "ㄏㄞˊ", "都": "ㄉㄡ", "的": "˙ㄉㄜ", "們": "˙ㄇㄣ", "麼": "˙ㄇㄜ", "嗎": "˙ㄇㄚ", "吧": "˙ㄅㄚ", "呢": "˙ㄋㄜ", "啊": "˙ㄚ", "喔": "ㄛ" };
  Object.keys(MD).forEach(function (c) { var r = C[c] || []; C[c] = [MD[c]].concat(r.filter(function (x) { return x !== MD[c]; })); });
  // từ mà cách đọc đầu tiên của từ điển là nghĩa ít gặp (不是 ˙ㄕ là "lỗi lầm"): đưa cách đọc hay dùng trong câu lên trước
  var MDW = { "不是": "ㄅㄨˋ ㄕˋ", "執著": "ㄓˊ ㄓㄨㄛˊ", "大家": "ㄉㄚˋ ㄐㄧㄚ", "那個": "ㄋㄚˋ ˙ㄍㄜ", "那裡": "ㄋㄚˋ ㄌㄧˇ", "那些": "ㄋㄚˋ ㄒㄧㄝ", "那樣": "ㄋㄚˋ ㄧㄤˋ", "便宜": "ㄆㄧㄢˊ ˙ㄧ" };
  Object.keys(MDW).forEach(function (w) { var r = W[w] || []; W[w] = [MDW[w]].concat(r.filter(function (x) { return x !== MDW[w]; })); });
  // từ cổ có chữ 的 đọc ㄉㄧˋ, ㄉㄧˊ (中的, 的信) hay chen nhầm vào "修煉中的考驗", "堅定的信仰": không dùng, chỉ giữ từ còn gặp
  Object.keys(W).forEach(function (w) {
    var k = w.indexOf("的"); if (k < 0 || w.length > 3 || /目的|標的|鵠的|的確|的士/.test(w)) return;
    if (W[w].some(function (r) { return r.split(" ")[k] !== "˙ㄉㄜ"; })) delete W[w];
  });
  return { C: C, W: W, dai: dai };
}

/* ---------- 1. đọc file Word ---------- */
async function moZip(buf) {
  var u = new Uint8Array(buf), dv = new DataView(u.buffer, u.byteOffset, u.byteLength), ra = {};
  var e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("File không phải file Word (.docx)");
  var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true);
  for (var i = 0; i < n; i++) {
    var pp = dv.getUint16(p + 10, true), nen = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true),
        xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    var ten = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
    ra[ten] = { pp: pp, nen: nen, off: off };
    p += 46 + nl + xl + cl;
  }
  return async function (ten) {
    var m = ra[ten]; if (!m) return null;
    var s = m.off + 30 + dv.getUint16(m.off + 26, true) + dv.getUint16(m.off + 28, true);
    var data = u.subarray(s, s + m.nen);
    if (m.pp === 0) return new TextDecoder().decode(data);
    var ds = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return await new Response(ds).text();
  };
}
function giaiXml(s) { return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&"); }
function chuCuaDoan(p) {  // chữ trong một đoạn Word; xuống dòng mềm thành "\n"
  var out = "", re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:(?:br|cr)\b[^>]*\/>|<w:tab\/>/g, m;
  while ((m = re.exec(p))) out += m[1] != null ? giaiXml(m[1]) : (m[0].indexOf("tab") > 0 ? " " : "\n");
  return out;
}
// -> [{k:"dong", t:"..."}, {k:"bang", hang:[["ô","ô","ô"],...]}]
async function docDocx(buf) {
  var lay = await moZip(buf), x = await lay("word/document.xml");
  if (!x) throw new Error("Không thấy nội dung trong file Word");
  var than = x.slice(x.indexOf("<w:body>")), ra = [];
  var re = /<w:tbl>[\s\S]*?<\/w:tbl>|<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g, m;
  while ((m = re.exec(than))) {
    var b = m[0];
    if (b.indexOf("<w:tbl>") === 0) {
      var hang = (b.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) || []).map(function (r) {
        return (r.match(/<w:tc>[\s\S]*?<\/w:tc>/g) || []).map(function (c) {
          return (c.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).map(chuCuaDoan).join("\n").trim();
        });
      });
      ra.push({ k: "bang", hang: hang });
    } else chuCuaDoan(b).split("\n").forEach(function (t) { ra.push({ k: "dong", t: t }); });
  }
  return ra;
}
// file chữ thường (Google Doc tải về dạng txt, hoặc dán chữ) cũng dùng được
// các dòng liền nhau có dấu | ("學法 | học Pháp") là một bảng; hai nửa bảng nằm chung dòng thì lấy hết nửa trái rồi tới nửa phải
function docChu(s) {
  var ra = [], o = [];
  function dongBang() {
    if (!o.length) return;
    var trai = [], phai = [];
    o.forEach(function (h) {
      var n = h.length / 2, haiNua = h.length >= 4 && h.length % 2 === 0 && h.every(function (x, j) { return j % n ? !laHan(x[0] || "") : laHan(x[0] || ""); });
      if (haiNua) { trai.push(h.slice(0, n)); phai.push(h.slice(n)); } else trai.push(h);
    });
    ra.push({ k: "bang", hang: trai.concat(phai) }); o = [];
  }
  String(s).split(/\r?\n/).forEach(function (t) {
    if (/\|/.test(t) && /^[\s|:-]+$/.test(t)) return;  // dòng kẻ |---|---|
    var h = /\|/.test(t) ? t.trim().replace(/^\||\|$/g, "").split("|").map(function (x) { return x.trim(); }) : [];
    if (h.length > 1 && h.some(function (x) { return laHan(x[0] || ""); })) { o.push(h); return; }
    dongBang(); ra.push({ k: "dong", t: t });
  });
  dongBang();
  return ra;
}

/* ---------- 2. tách câu, bính âm, tiếng Việt ---------- */
function demHan(s) { var n = 0; for (var c of s) if (laHan(c)) n++; return n; }
// tách một chuỗi Latin thành các âm tiết bính âm; trả null nếu có từ không phải bính âm
function tachAmTiet(tu) {
  var w = boDau(tu.replace(/[’']/g, "")).s, ra = [], i = 0;
  // giữ dấu thanh: cắt trên chuỗi gốc theo độ dài âm tiết không dấu
  var goc = tu.replace(/[’']/g, "").normalize("NFC"), viTri = 0;
  // chọn cách cắt ít âm tiết nhất; sau âm tiết đầu không có âm tiết bắt đầu bằng a/o/e (luật dấu cách âm '),
  // và bỏ m/n/ng đứng riêng: "liangong" = lian gong, không phải liang o ng
  // một âm tiết chỉ có một dấu thanh; từ có từ hai dấu thanh trở lên mà thiếu dấu cách âm (tiānhūndìàn) thì cho cắt trước a/o/e
  var soThanh = function (x) { return (x.normalize("NFD").match(/[\u0300\u0301\u0304\u030c]/g) || []).length; };
  var nho = {}, long = false;
  function thu(pos) {
    if (pos === w.length) return [];
    if (pos in nho) return nho[pos];
    var tot = null;
    for (var L = Math.min(6, w.length - pos); L >= 1; L--) {
      var s = w.substr(pos, L);
      var duoc = s === "r" ? pos > 0 : ZYB[s] && !/^(m|n|ng)$/.test(s) && (long || !(pos > 0 && /^[aoe]/.test(s)));
      if (!duoc || soThanh(goc.substr(pos, L)) > 1) continue;
      var sau = thu(pos + L);
      if (sau && (!tot || sau.length + 1 < tot.length)) tot = [L].concat(sau);
    }
    return (nho[pos] = tot);
  }
  if (!/^[a-zv]+$/.test(w)) return null;
  var cat = thu(0);
  if (!cat && soThanh(goc) > 1) { nho = {}; long = true; cat = thu(0); }
  if (!cat) return null;
  // chuỗi gốc NFC: mỗi chữ cái (kể cả có dấu) là 1 ký tự, ü là 1 ký tự -> cùng độ dài với w
  cat.forEach(function (L) { ra.push(goc.substr(viTri, L)); viTri += L; });
  return ra;
}
// lấy đúng n âm tiết bính âm ở đầu chuỗi s; trả {py:[...], con:phần còn lại} hoặc null
function layBinhAm(s, n) {
  var re = /[A-Za-zÀ-ɏ\u0300-\u036füÜ’']+/g, m, py = [], het = 0;
  while (py.length < n && (m = re.exec(s))) {
    var giua = s.slice(het, m.index);
    if (/[A-Za-z0-9\u4e00-\u9fff]/.test(giua)) break;
    if (CHU_VIET.test(m[0].normalize("NFD")) && !/[ǎěǐǒǔǚ]/.test(m[0])) break;
    var a = tachAmTiet(m[0]); if (!a) break;
    if (py.length + a.length > n) { a = a.slice(0, n - py.length); }
    py = py.concat(a); het = m.index + m[0].length;
  }
  if (!py.length) return null;
  var con = s.slice(het).replace(/^[\s.,!?;:。，！？；：…"'”’)）]+/, "");
  return { py: py, con: con, du: py.length === n };
}
// cách đọc một số viết bằng chữ số (không dấu): "6" -> liu, "25" -> er shi wu, "2026" -> er ling er liu hoặc er qian ling er shi liu
var TEN_SO = "ling yi er san si wu liu qi ba jiu".split(" ");
function docSo(d) {
  var tung = d.split("").map(function (x) { return TEN_SO[+x]; }), ra = [tung], n = +d;
  if (d.length > 1 && d.length < 5 && d[0] !== "0") {
    var don = ["qian", "bai", "shi", ""], so = ("000" + d).slice(-4), a = [], khong = false;
    for (var i = 0; i < 4; i++) {
      if (so[i] === "0") { if (a.length) khong = true; continue; }
      if (khong) { a.push("ling"); khong = false; }
      if (!(n < 20 && i === 2)) a.push(TEN_SO[+so[i]]);
      if (don[i]) a.push(don[i]);
    }
    ra.unshift(a);
  }
  return ra;
}
// như layBinhAm nhưng theo câu chữ Hán: câu có chữ số ("有 6 個學生") thì âm của số (liù) được bỏ ra, để các chữ sau không bị lệch.
// rieng: s là ô chỉ có bính âm (không lẫn tiếng Việt)
function layBinhAmCau(s, zh, rieng) {
  var n = demHan(zh), cacSo = [], k = 0, re = /\d+|[^\d]/gu, m;
  while ((m = re.exec(zh))) { if (/\d/.test(m[0])) cacSo.push({ d: m[0], k: k }); else if (laHan(m[0])) k++; }
  if (!cacSo.length) return layBinhAm(s, n);
  cacSo.forEach(function (x) {  // bính âm cũng ghi bằng chữ số: "yǒu 6 gè"
    var lan = s.split(x.d).length - 1;
    if (lan > 1 || (lan && rieng)) { s = s.replace(x.d, " "); x.xong = true; }
  });
  var dai = layBinhAm(s, n + 8 * cacSo.length), am = dai ? dai.py.map(function (x) { return boDau(x).s.replace(/^liang$/, "er").replace(/^yao$/, "yi"); }) : [], bo = [], them = 0;
  cacSo.forEach(function (x) {
    if (x.xong) return;
    var c = docSo(x.d).filter(function (a) { return am.slice(x.k + them, x.k + them + a.length).join(" ") === a.join(" "); })[0];
    if (c) { for (var i = 0; i < c.length; i++) bo.push(x.k + them + i); them += c.length; }
  });
  var p = layBinhAm(s, n + them);
  if (p) p.py = p.py.filter(function (x, i) { return bo.indexOf(i) < 0; });
  return p;
}
// ghép chữ Hán với bính âm: [["你","nǐ"],["？",""]...]; 兒 đọc dính (nhi hoá) nhận "r"
function ghepChu(zh, py) {
  var ra = [], k = 0;
  for (var c of zh) {
    if (!laHan(c)) { ra.push([c, ""]); continue; }
    var p = py ? py[k] || "" : "";
    if (py && c === "兒" && p && boDau(p).s !== "er" && k > 0 && /r$/.test(py[k - 1] || "") && ra.length) {
      // "diǎnr" đã gán cho 點: tách "r" ra cho 兒
      var tr = ra[ra.length - 1]; tr[1] = tr[1].replace(/r$/, ""); ra.push([c, "r"]); continue;
    }
    ra.push([c, p.toLowerCase()]); k++;
  }
  return ra;
}
function catCauHan(zh) { return zh.match(/[^。！？；!?]+[。！？；!?」』”]*/g) || [zh]; }
function catCauViet(vi) { return (vi.match(/[^.!?;]+[.!?;]*["”’)]*/g) || [vi]).map(function (x) { return x.trim(); }).filter(Boolean); }
function catCauPy(py, zhCau) {  // chia mảng âm tiết theo số chữ Hán từng câu
  var ra = [], k = 0;
  zhCau.forEach(function (c) { var n = demHan(c); ra.push(py.slice(k, k + n)); k += n; });
  return ra;
}

var NHAN_BO = /^(中文\s*[（(]\s*[繁正]體\s*[）)]|(?:繁體|中文)(?=\s|[:：]|$)|tiếng việt|tiếng trung|pinyin|bính âm|phiên âm|chú âm|dịch|nghĩa|chữ hán|từ vựng|từ mới)\s*[:：]?\s*/i;
// dòng chỉ có giờ hoặc ngày nhắn tin (copy từ Zalo, Messenger): "19:08", "8:05 PM", "21/12/2026 20:15"
var GIO_NHAN = /^(\d{1,2}[:h]\d{2}(\s*(am|pm|sa|ch))?|\d{1,2}[\/.-]\d{1,2}([\/.-]\d{2,4})?)(\s+(\d{1,2}[:h]\d{2}(\s*(am|pm|sa|ch))?|\d{1,2}[\/.-]\d{1,2}([\/.-]\d{2,4})?))*$/i;
// chữ La-tinh có giống tiếng Việt (hay câu dịch) không, hay chỉ là chữ gõ nhầm "da'fada3fa", "hi"
function laCauViet(x) {
  x = String(x || "").trim();
  if (!x || /[\u3400-\u9fff\uf900-\ufaff]/.test(x)) return false;
  if (CHU_VIET.test(x.normalize("NFD"))) return true;
  var tu = x.split(/\s+/).filter(function (w) { return /[A-Za-zÀ-ɏ]/.test(w); });
  if (tu.length < 2) return false;
  return !tu.some(function (w) { return /[A-Za-z][0-9]|[0-9][A-Za-z]|[A-Za-z]'[A-Za-z]/.test(w); });
}
function laDauMuc(t) { return /^(đoạn|bài|phần|câu)\s*\d+\s*[:.]?$/i.test(t) || /^phần từ vựng/i.test(t) || /^từ vựng\s*:?$/i.test(t); }

/* ---------- bảng kiểu từ điển ---------- */
// tên cột ở hàng đầu bảng, không phải từ vựng
var TEN_COT = /^(stt|số|số thứ tự|序號?|編號|生詞|詞語|詞彙|單詞|漢字|中文|繁體(字)?|拼音|注音|越文|越南[文語]|意思|解釋|說明|例句|例|chữ hán|tiếng trung|từ|từ vựng|từ mới|bính âm|phiên âm|pinyin|chú âm|nghĩa|tiếng việt|dịch|dịch nghĩa|nghĩa tiếng việt|giải nghĩa|giải thích|ví dụ|câu ví dụ|ghi chú)$/i;
var COT_VI_DU = /^(例句|例|ví dụ|câu ví dụ)$/i;
function coDauViet(x) { return CHU_VIET.test(String(x || "").normalize("NFD")); }
function donVi(x) {  // dọn nghĩa tiếng Việt: "(Tâm lo lắng.)" -> "Tâm lo lắng.", ngoặc hay dấu phẩy thừa ở hai đầu
  x = String(x || "").replace(/\s+/g, " ").replace(/^[\s,，;；:：]+|[\s,，;；:：]+$/g, "");
  if (/^[（(][^()（）]*[)）]$/.test(x)) x = x.slice(1, -1).trim();
  var mo = (x.match(/[（(]/g) || []).length, dong = (x.match(/[)）]/g) || []).length;
  if (dong > mo) x = x.replace(/[)）]\s*$/, ""); else if (mo > dong) x = x.replace(/^[（(]\s*/, "");
  return x.trim();
}
// ô "心生嫉妒。\nTâm ghen ghét." -> {zh, py|null, vi, doDang: bính âm viết dở đã bỏ}
function tachGiai(x) {
  x = String(x || "").trim();
  var m = /[（(]?\s*[A-Za-zÀ-ɏḀ-ỿ]/.exec(x), zh = (m ? x.slice(0, m.index) : x).replace(/\s+/g, " ").replace(/[\s,，(（/]+$/, "").trim(), con = m ? x.slice(m.index).trim() : "";
  var p = con && con[0] !== "(" && con[0] !== "（" ? layBinhAmCau(con, zh) : null, py = null, doDang = "";
  if (p && p.du) { py = p.py; con = p.con; }
  // bính âm chỉ viết cho vài chữ rồi tới "(nghĩa": bỏ phần dở, máy điền đủ cả câu
  else if (p && p.py.length >= 2 && /^[（(]/.test(p.con)) { doDang = p.py.join(" "); con = p.con; }
  return { zh: zh, py: py, vi: donVi(con), doDang: doDang };
}
// ô chỉ là dạng chữ khác (giản thể) của từ: cùng số chữ, trùng từ nửa số chữ trở lên
function laDangKhac(a, b) {
  var x = hanCua(a), y = hanCua(b);
  return x.length === y.length && !/[A-Za-z]/.test(b) && x.filter(function (c, i) { return c === y[i]; }).length * 2 >= x.length;
}
// hàng của bảng là câu (không phải từ): hết bằng dấu câu, hoặc có dấu phẩy mà dài, hoặc từ 7 chữ Hán trở lên
function laHangCau(zh) {
  var n = demHan(zh);
  return n >= 7 || (n >= 3 && /[。！？!?…]$/.test(zh)) || (n >= 5 && /[，,、；;]$/.test(zh));
}
// trong bảng câu, hàng nào là từ đáng ghi vào Từ vựng: mỗi vế tối đa 4 chữ, không phải câu nói (我..., 你...)
function laTuNgan(zh) {
  return !laHangCau(zh) && !/[，,、；;]$/.test(zh) && !/^[我你您他她它]/.test(zh) && !/了$/.test(zh) && zh.split(/[，,、／/]/).every(function (x) { return demHan(x) <= 4; });
}
var COT_TU = /^(生詞|詞語|詞彙|單詞|từ|từ vựng|từ mới)$/i;
// dòng tên phần: "第二部分：需要培養的心", "第一課"
var TEN_PHAN = /^第\s*[一二三四五六七八九十百\d]+\s*(部分|課|章|節|單元|篇)/;

/* tachBai(khoi) -> {cau:[{zh,py:[..]|null,vi}], tu:[...], bao:[lời báo]} */
function tachBai(khoi) {
  var cau = [], tu = [], bao = [], cuoi = null, cheDoTu = false, soGio = 0, viDuGio = "", racBo = [], thuTu = 0, pyDo = [], ghiChuBo = [], pyThieu = [], cauBang = 0, tuBang = 0;
  function mucMoi(zh, py, vi, laTu) {
    var m = { zh: zh, py: py || null, vi: vi || "", tt: thuTu++ };
    (laTu ? tu : cau).push(m); cuoi = m; return m;
  }
  function xuLyDong(t) {
    t = t.replace(/\u00a0/g, " ").trim();
    if (!t) return;
    if (laDauMuc(t)) { if (/từ vựng/i.test(t)) cheDoTu = true; else cheDoTu = false; cuoi = null; return; }
    t = t.replace(NHAN_BO, "").trim(); if (!t) return;
    if (GIO_NHAN.test(t)) { soGio++; if (!viDuGio) viDuGio = t; return; }
    var dau = 0; while (dau < t.length && !laHan(t[dau]) && t[dau] !== "（" && /[\s]/.test(t[dau])) dau++;
    if (laHan(t.codePointAt(0) > 0xffff ? String.fromCodePoint(t.codePointAt(0)) : t[0])) {
      // từ vựng viết trong dòng: "同修 tóngxiū: đồng tu,講真相 jiǎng zhēnxiàng: giảng chân tướng,"
      var reTu = /([\u3400-\u9fff\uf900-\ufaff]{1,8})\s*([A-Za-zÀ-ɏ\u0300-\u036füÜ' ]+?)\s*[:：]\s*([^\u3400-\u9fff]*)/g, mt, cacTu = [];
      while ((mt = reTu.exec(t))) cacTu.push(mt);
      if (cacTu.length && cacTu[0].index === 0 && cacTu.reduce(function (n, x) { return n + x[0].length; }, 0) >= t.length * 0.9) {
        cacTu.forEach(function (x) {
          var p = layBinhAm(x[2], demHan(x[1]));
          mucMoi(x[1], p && p.du ? p.py : null, x[3].replace(/[,，;；.。\s]+$/, "").trim(), true);
        });
        cuoi = null; return;
      }
      // phần chữ Hán: tới chữ Latin đầu tiên
      var i = 0, zh = "";
      while (i < t.length && !/[A-Za-zÀ-ɏ]/.test(t[i])) { zh += t[i]; i++; }
      zh = zh.trim();
      if (i < t.length) zh = zh.replace(/\s*[\/／→|]+$/, "");  // "實用句型 / MẪU CÂU", "一定要…… → nhất định phải"
      zh = zh.replace(/^例\s*[:：]\s*(?=\S)/, "");
      var con = t.slice(i).trim(), py = null, vi = "", goNham = false;
      // "第三部分：補充詞彙 (Phần 3: ...)": dấu ngoặc mở là của phần nghĩa
      if (/[（(]$/.test(zh) && con) { zh = zh.slice(0, -1).trim(); con = "(" + con; }
      if (con) {
        var p = layBinhAmCau(con, zh), ng = TEN_PHAN.test(zh) && !(p && p.du) && /^([^()（）]*)[（(]([^()（）]*)[)）](.*)$/.exec(con);
        if (ng && !coDauViet(ng[3]) && coDauViet(ng[2]) && (!/[A-Za-z]/.test(ng[1]) || (p && !/[A-Za-z]/.test(p.con.split(/[（(]/)[0])))) {
          // tên phần có nghĩa trong ngoặc, sau ngoặc là ghi chú phát âm của thầy: chỉ lấy nghĩa
          vi = donVi(ng[2]); if (/[A-Za-z]/.test(ng[3])) ghiChuBo.push(ng[3].replace(/^[\s,，]+/, "").replace(/\s+/g, " ").trim());
        }
        else if (p && p.du) { py = p.py; vi = p.con.trim(); }
        else if (/[\u3400-\u9fff\uf900-\ufaff]/.test(con) && !CHU_VIET.test(con.normalize("NFD"))) {
          // chữ gõ nhầm chen giữa câu chữ Hán "請問ni'shinis中國人嗎？hi": bỏ chữ La-tinh, giữ đủ chữ Hán
          var gonLai = t.replace(/[A-Za-zÀ-ɏ'’0-9]*[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ'’0-9]*/g, "").replace(/\s+/g, " ").trim();
          goNham = true; zh = gonLai;
        }
        else if (laCauViet(con)) vi = donVi(con) === con.replace(/^[（(]|[)）]$/g, "").trim() ? donVi(con) : con;
        else goNham = true;
      }
      var mm = mucMoi(zh, py, vi, cheDoTu);
      if (goNham) mm.go = t;
      return;
    }
    // dòng không có chữ Hán ở đầu: bính âm hoặc tiếng Việt của mục trước
    if (!cuoi) {
      // "2. Hai thành ngữ", "3. Từ vựng mới": tên mục, phần dưới là từ vựng
      if (t.length < 40 && /^(\d+\s*[.)、]\s*)?(\S+\s+){0,2}(thành ngữ|từ vựng|từ mới)(\s+\S+){0,3}\s*:?$/i.test(t)) { cheDoTu = true; return; }
      var gon = function (x) { return boDau(x).s.replace(/[^a-z\u00c0-\u1ef9]/g, ""); }, g = gon(t);
      var lap = cau.concat(tu).some(function (m) { return (m.py && gon(m.py.join("")) === g) || (m.vi && gon(m.vi) === g); });
      bao.push((lap ? "Bỏ qua dòng lặp lại: " : "Bỏ qua dòng không gắn được với câu nào: ") + (t.length > 60 ? t.slice(0, 60) + "…" : t)); return;
    }
    if (!cuoi.py) {
      var can = demHan(cuoi.zh), p2 = layBinhAmCau(t, cuoi.zh);
      if (p2 && p2.du) { cuoi.py = p2.py; if (p2.con) cuoi.vi = (cuoi.vi ? cuoi.vi + " " : "") + p2.con; return; }
      // bính âm chỉ viết được một phần câu rồi sang tiếng Việt: giữ phần thầy viết, phần thiếu máy điền
      if (p2 && p2.py.length >= Math.max(2, can / 3) && CHU_VIET.test(p2.con.normalize("NFD"))) {
        cuoi.py = p2.py; cuoi.vi = (cuoi.vi ? cuoi.vi + " " : "") + p2.con;
        bao.push("Câu \"" + cuoi.zh + "\": bính âm trong file thiếu " + (can - p2.py.length) + " chữ cuối, máy điền thêm. Tiếng Việt có thể cũng thiếu.");
        return;
      }
    }
    if (cuoi.py && !cuoi.vi && layBinhAm(t, 3) && layBinhAm(t, 3).du && !CHU_VIET.test(t.normalize("NFD"))) {
      bao.push("Bỏ qua dòng bính âm lặp lại: " + (t.length > 60 ? t.slice(0, 60) + "…" : t)); return;
    }
    if (cuoi.vi && cuoi.py) { bao.push("Bỏ qua dòng thừa (câu đã đủ bính âm và tiếng Việt): " + (t.length > 60 ? t.slice(0, 60) + "…" : t)); return; }
    if (!laCauViet(t)) { racBo.push(t); return; }
    cuoi.vi = (cuoi.vi ? cuoi.vi + " " : "") + t;
  }
  khoi.forEach(function (b) {
    if (b.k === "dong") return xuLyDong(b.t);
    // bảng: hàng có ô đầu là chữ Hán -> từ vựng (Chữ Hán | Bính âm | Nghĩa)
    var viDu = [], cacMuc = [], laTuDien = false, bangTu = cheDoTu;
    b.hang.forEach(function (h) {
      var o = h.map(function (x) { return String(x || "").replace(/\s+/g, " ").trim(); }), coChu = o.filter(Boolean);
      if (!cacMuc.length && !coChu.some(function (x) { return laHan(x[0]) && !TEN_COT.test(x); }) && coChu.some(function (x) { return COT_TU.test(x); })) bangTu = true;
      if (coChu.length > 1 && coChu.every(function (x) { return TEN_COT.test(x); })) { viDu = o.map(function (x) { return COT_VI_DU.test(x); }); return; }
      var iz = o.findIndex(function (x) { return x && laHan(x[0]); });
      if (iz < 0) return;
      var zh = o[iz].replace(/[，,。\s/／]+$/, ""), py = null, vi = "", them = [];
      o.forEach(function (x, j) {
        if (j === iz || !x || /^\d+\s*[.、)）]?$/.test(x)) return;  // cột số thứ tự không phải nghĩa
        // ô khác cũng mở đầu bằng chữ Hán: câu giải nghĩa hay câu ví dụ của từ
        if (laHan(x[0])) { if (!laDangKhac(zh, x)) them.push({ l: viDu[j] || (them.length && !viDu.some(Boolean)) ? "vi-du" : "giai-nghia", o: h[j] }); return; }
        var p = layBinhAmCau(x.replace(/[，。]/g, " "), zh, true);
        // "Sī xīn , ,z c, s, zh": bính âm đủ rồi, phần sau là ghi chú phát âm
        if (!py && p && p.du && (!p.con || (!coDauViet(p.con) && boDau(p.py.join("")).s !== p.py.join("").toLowerCase()))) { py = p.py; if (/[A-Za-z]/.test(p.con || "")) ghiChuBo.push(p.con); }
        else if (!vi) {
          // bính âm thiếu hay thừa chữ so với chữ Hán mà cột sau còn chữ: không phải nghĩa, bỏ ra để máy điền lại
          var q = py ? null : layBinhAm(x, 200);
          if (q && !q.con && q.py.length > 1 && o.slice(j + 1).some(function (y) { return /[A-Za-zÀ-ỹ]/.test(y); })) pyThieu.push(x);
          else vi = x;
        }
      });
      var muc = mucMoi(zh, py, vi.replace(/^[,，\s]+/, ""), true);
      muc.day = o[iz]; cacMuc.push(muc);
      if (!vi) muc.thieuVi = true;
      if (them.length) {
        laTuDien = true;
        muc.them = them.map(function (x) { var g = tachGiai(x.o); g.l = x.l; if (g.doDang) pyDo.push(g.doDang); return g; });
      }
    });
    if (laTuDien) cacMuc.forEach(function (m) { m.the = true; });
    // bảng mà các hàng là câu: xếp cả bảng vào Bài đọc theo đúng thứ tự, từ ngắn thì có thêm ở Từ vựng
    else if (!bangTu && cacMuc.filter(function (m) { return laHangCau(m.day); }).length >= Math.max(1, cacMuc.length * 0.2)) {
      cacMuc.forEach(function (m) {
        cau.push({ zh: m.day, py: m.py, vi: m.vi, tt: m.tt, hang: true }); cauBang++;
        if (laTuNgan(m.day)) tuBang++; else tu.splice(tu.indexOf(m), 1);
      });
    }
    cacMuc.forEach(function (m) { delete m.day; });
    cuoi = null;
  });
  // dòng gõ dở (lẫn chữ gõ nhầm) mà dòng ngay sau là câu viết lại đúng thì bỏ dòng gõ dở:
  // "我家人都支持da'fada3fa" rồi "我家人都支持大法"; "請問ni'shinis中國人嗎？hi" rồi "你是中國人嗎？"
  var goDo = [];
  cau = cau.filter(function (c, j) {
    if (!c.go) return true;
    var go = c.go; delete c.go;
    var sau = cau[j + 1], han = Array.from(c.zh).filter(laHan);
    if (sau && !c.vi && han.length) {
      var hs = Array.from(sau.zh).filter(laHan), trung = han.filter(function (x) { return hs.indexOf(x) >= 0; }).length;
      if (trung / han.length >= 0.5) { goDo.push(go); return false; }
    }
    racBo.push(go); return true;
  });
  tu.forEach(function (w) { if (w.go) { racBo.push(w.go); delete w.go; } });
  // câu dài nhiều câu nhỏ: cắt thành từng câu nếu bính âm và tiếng Việt khớp số câu
  var cauRa = [];
  cau.forEach(function (c) {
    var zc = catCauHan(c.zh);
    if (zc.length > 1 && demHan(c.zh) > 30 && !c.hang) {
      var vc = catCauViet(c.vi);
      if (!c.vi || vc.length === zc.length) {
        var pc = c.py ? catCauPy(c.py, zc) : null;
        zc.forEach(function (z, i) { cauRa.push({ zh: z.trim(), py: pc ? pc[i] : null, vi: c.vi ? vc[i] : "", tt: c.tt }); });
        return;
      }
    }
    cauRa.push(c);
  });
  if (cauBang) bao.push("Bảng trong file có câu, nên em xếp " + cauBang + " hàng vào Bài đọc" + (tuBang ? ", trong đó " + tuBang + " từ ngắn có thêm ở Từ vựng" : "") + ".");
  if (pyThieu.length) bao.push("Có " + pyThieu.length + " ô bính âm không khớp số chữ Hán, máy điền lại (vd " + pyThieu[0].slice(0, 40) + ").");
  if (pyDo.length) bao.push("Có " + pyDo.length + " câu giải nghĩa chỉ có bính âm cho vài chữ, máy điền lại đủ cả câu (vd " + pyDo[0] + ").");
  if (ghiChuBo.length) bao.push("Bỏ qua ghi chú phát âm: " + ghiChuBo.slice(0, 3).join(" · ") + (ghiChuBo.length > 3 ? " …" : "") + ".");
  if (soGio) bao.push("Bỏ qua " + soGio + " dòng giờ nhắn tin (vd " + viDuGio + ").");
  var catNgan = function (x) { return x.length > 40 ? x.slice(0, 40) + "…" : x; };
  if (goDo.length) bao.push("Bỏ " + goDo.length + " dòng gõ dở vì dòng ngay sau là câu viết lại đúng: " + goDo.slice(0, 3).map(catNgan).join(" · ") + (goDo.length > 3 ? " …" : "") + ".");
  if (racBo.length) bao.push("Bỏ " + racBo.length + " chỗ chữ La-tinh không phải bính âm hay tiếng Việt (có thể gõ nhầm): " + racBo.slice(0, 3).map(function (x) { return x.length > 40 ? x.slice(0, 40) + "…" : x; }).join(" · ") + (racBo.length > 3 ? " …" : "") + ". Câu đó máy sẽ dịch.");
  return { cau: cauRa, tu: tu, bao: bao };
}

/* ---------- cách đọc chỉ Trung Quốc có, từ điển Đài Loan không có (垃 lā, 圾 jī): bính âm trong file viết vậy là đúng, không phải viết nhầm.
   Rút từ dữ liệu Unihan 16.0 của Unicode (kMandarin, kHanyuPinlu, kXHC1983, kTGHZ2013), không ghi thanh, v = ü ---------- */
var DOC_TQ = {};
"㓦bai 㕷hua 㖪huo 㭘ge 㲯ran 万wan 么me/ma 乣jiu 仡ge 价jia 似shi 伽ga 佁yi 佝gou 佴nai 俇guang 俶ti 偢qiao 偲cai 傖chen 僂lv 價jie 僿sai 儜ning 儿r/er 兒r 冼xian 凊qing 凵qian 划huai 券xuan 剋kei 剖po 剿chao 劃huai 勑chi 匼ke 卜bo 厂chang/an 厎di 厓ya 厜zui 参can/shen/cen 吁yu 吋ying 听ting 吱zi 吶ne 呎ying 呔dai 呫tie 呲zi 呵a/ke 呶nu 呷ga 咀zui 咋za 咖ga 咼guo 哩ying 哪ne/nai 哱bo 哷lie 哼hng 唇chun 唔n/ng 唫jin 唬xia 啀ai 啁zhao 啜chuai 啢ying 喎wai 喲yo 嗀hu 嗍suo 嗨hei 嗯n/ng 嗲dia 嘚dei 嘸fu/m 噢o 囋za 囝nan 囷qun 圌chuan 圩xu 坏huai/pi 坷jiong 垃la 垸yuan 埒lie 堆zui 堐ya 堡bu 塔da 墆zhi 壑he 夯ben 夾ga 奰bi 妎hai 妳nai 姺shen 娭ai 婐wo 婑rui 媐yi 媞shi 孖ma 宁ning 家jie 尢you 尿sui 屹ge 岈ya 岝zuo 峙shi 崖ya 崤xiao 崴wai 嵷song 嶠qiao 已si 巷hang 市fu 帗bo 帴san 广guang/an 廞xin 彉guo 彊jiang 忒tui/tei 怐ju 怙tie 怬xi 恁nen 恔jiao 悁yuan 悝li 愓dang 慴she 憁cong 戌qu 戛ga 扎za 扞gan 扢gu 抹ma 拆ca 拎lin 拚pin 挐na 挼rua/ruo 掫zhou 掱pa 揊pi 揲die 摑guai 摲chan 摴chu 撏xian 撖han 撾wo 擉chuo 擘bai 擭wo 攣luan 斮cuo 无mo 暠hao 曝bao 朘zui 末me 朮shu 朹gui 朾cheng 柁tuo 柈ban 柜gui 柞zha 栝kuo 栟ben 栵lie 核hu 桲po 梡hun 梢sao 梣qin 棓bei 棱ling 棽chen 楎hui 楖zhi 楗jian 楯dun 楱zou 楷jie 榜peng 槭qi 樅zong 樗chu 橈rao 橑liao 橙chen 檜hui 櫛zhi 櫟yue 欥yi 欭yi 欹qi 殖shi 殜die 殟wen 殽xiao 毣mu 氉sao 氿jiu 汏da 汸fang 沌zhuan 沓da 沕mi 沷fa 泙ping 泜zhi 泬jue 洟ti 派pa 浚xun 浬hai 涌chong 涴yuan 淆xiao 渢fan 湞cheng 湫qiu 溈wei 溚ta 溰ai 溱qin 滀xu 漦chi 漷huo 潀cong 潏yu 潚su 潬shan 澠mian 澮hui 濞bi 濬xun 瀄zhi 烋xiu 烕mie 焌qu 焞tun 焯chao 燂tan 爿pan 牁ke 牟mu 犉chun 犦bo 犮ba 犵ge 犿huan 獏mo 玢fen 珩hang 琊ya 琢zuo 瑊jian 瑱zhen 瓿bu 甽zhen 畷zhui 畽tun 疒ne 疧qi 疸da 痁shan 痃xuan 痡fu 痳ma 痶tian 瘈chi 瘧yao 癹ba 皀ji 皽zhao 盟ming 盳wang 睃suo 睄shao 睥pi 瞤run 矱yue 矼gang 砉hua/xu 硪wo 碌liu 碡zhou 磈wei 磏qian 禔zhi 禫dan 种zhong 稜ling 穈mei 穜zhong 竘qu 笅jiao 笐hang 笮zuo 笴gan 筈kuo 筊xiao 筠jun 筴jia 箄bi 箐qing 篸can 簬lu 籺he 粘zhan 糝shen 系ji 絎hang 絻mian 綅qin 緝ji 縝chen 縰xi 縳juan 纕rang 纚li/xi 罞mao 羰tang 翨chi 耏nai 聒guo 肮ang 育yo 胉bo 胣chi 胳ga 脀cheng 脧juan 腊la 舡chuan 舺xia 艟chong 艴bo 芏du 芒wang 芣fu 芥gai 芫yan 芺ao 苕shao 苣qu 苧ning 茜xi 荂fu 菹zu 萴ce 萷xiao 葅zu 葰suo 蓂mi 蓫chu 蓲qiu 蓿xu 蔈piao 蔓wan 蕁qian 蕃bo 蕹weng 薁ao 藃xiao 藍la 蘉meng 蘪mei 虹jiang 蚵he 蛣qi 蛬qiong 蜄shen 蜡la 蜼wei 蝆yang 蝎xie 蝐mao 蝡ru 蝤you 蝸wo 螲zhi 蟫yin 蟯nao 蠠min 蠰nang 蠼qu 行heng 袜wa 袷qia 褚zhu 襂sen 襆fu 襢tan 覘chan 覛mi 詄die 詶zhou 誃yi 誒ei 諕hao 謅zhou 謔xue 謚shi 謞he 譕wu 譨nang 讘nie 豸zhai 赶gan 趠chuo 跕dian 踔chuo 蹊qi 蹍nian 蹴jiu 躦cuo 輘leng 轇jiao 轉zhuai 辴chan 迫pai 适shi 逤suo 那nai/ne 邳pi 郗xi 鄚mao 鄩xun 鄫zeng 酘dou 醊zhui 醱fa 釃shai/shi 釿jin 鈆qian 鈒sa 鉈shi 鉭tan 鉿jia 鋙yu 錁guo 鍩tian 鍶song 鎝da 鐔xin 鐭yu 閡ai 陂bei 隃shu 隄di 隗kui 隶li 隼sun 雺wu 霢mai 霰san 鞈ge 鞙xuan 鞪mu 頜he 頵yun 飂liu 饡zan 駍pei 駴hai 驃biao 驟zhou 骲bao 骳bei 髂qia 鬄di 鬌tuo 鬵qin 魄bo 魭yuan 鮆ci 鮨yi 鯈tiao 鯽zei 鰂zei 鰜qian 鰫yong 鳽jian 鴐ge 鵧pi 鶤kun 鸔bu 黦yue 黭yan 黮dan 黽mian 齜chai 齹ci"
  .split(" ").forEach(function (x) { var c = Array.from(x)[0]; DOC_TQ[c] = x.slice(c.length).split("/"); });
// bính âm này có chắc là viết nhầm không: cả hai nơi đều không đọc chữ c như thế ("zhèr" cho 這 thì vẫn là zhè)
function docNham(c, py, cacAm) {
  var s = boDau(py).s, le = s.replace(/r$/, "");
  return (DOC_TQ[c] || []).indexOf(s) < 0 && !(le !== s && cacAm.some(function (z) { return tachZy(z).s === le; }));
}
// thay bính âm của chữ thứ vi trong dãy âm tiết của câu (兒 đọc dính "r" có khi không đứng riêng trong dãy), giữ chữ hoa đầu câu
function thayPy(ds, chu, vi, py) {
  var co = function (x) { return x[1]; }, het = chu.filter(co).length === ds.length, k = chu.slice(0, vi).filter(function (x) { return x[1] && (het || x[1] !== "r"); }).length;
  var cu = (ds[k] || "").charAt(0);
  ds = ds.slice(); ds[k] = cu !== cu.toLowerCase() ? py.charAt(0).toUpperCase() + py.slice(1) : py; return ds;
}
// anh chọn cách đọc zy cho chữ của câu hỏi d. Chữ máy đã sửa vì file viết nhầm thì bính âm đi theo; bính âm của file thì giữ nguyên
function chonAm(m, d, zy) {
  var o = m.chu[d.vi_tri]; o[2] = zy;
  if (m.py_may) { o[1] = zyRaPy(zy) || o[1]; m.py = m.chu.filter(function (x) { return x[1]; }).map(function (x) { return x[1]; }).join(" "); }
  else if (d.sua) { o[1] = zy === pyRaZy(d.py_thay) ? d.py_thay : zyRaPy(zy) || o[1]; m.py = thayPy(m.py.split(" "), m.chu, d.vi_tri, o[1]).join(" "); }
}
// báo một dòng: những chữ máy đã sửa bính âm theo chữ Hán
function baoSua(duyet) {
  var ds = []; duyet.forEach(function (d) { var x = d.chu + " " + d.py_thay + " → " + d.sua; if (d.sua && ds.indexOf(x) < 0) ds.push(x); });
  return ds.length ? ["Bính âm trong file viết nhầm, máy sửa theo chữ Hán: " + ds.slice(0, 8).join(" · ") + (ds.length > 8 ? " …" : "") + ". Muốn giữ như file thì chọn lại ở \"Chữ cần xem lại\"."] : [];
}

/* ---------- 3. điền chú âm Đài Loan, bính âm, danh sách thầy duyệt ---------- */
// chọn âm cho từng chữ của một câu; tra từ dài nhất trước
function dienAm(muc, td) {
  // muc.chu có sẵn (bài nạp từ trước, đã ghép chữ với bính âm) thì dùng luôn, chỉ điền thêm chú âm
  var chu = muc.chu ? muc.chu.map(function (x) { return [x[0], x[1] || ""]; }) : ghepChu(muc.zh, muc.py), han = [], duyet = [];
  chu.forEach(function (x, i) { if (laHan(x[0])) han.push(i); });
  var tuPhu = {};  // vị trí chữ Hán -> các âm của từ đang phủ chữ đó
  for (var a = 0; a < han.length;) {
    var trung = 0;
    for (var L = Math.min(td.dai, han.length - a); L >= 2; L--) {
      if (han[a + L - 1] - han[a] !== L - 1) continue;  // từ không được cắt ngang dấu câu
      var w = ""; for (var j = 0; j < L; j++) w += chu[han[a + j]][0];
      var amW = td.W[w] || td.W[chuan(w)];
      if (amW) { for (j = 0; j < L; j++) tuPhu[han[a + j]] = { w: w, am: amW.map(function (r) { return r.split(" ")[j]; }) }; trung = L; break; }
    }
    a += trung || 1;
  }
  han.forEach(function (i) {
    var c = chu[i][0], pyThay = chu[i][1], cacAm = (td.C[c] || []).slice(), tp = tuPhu[i];
    if (tp) tp.am.slice().reverse().forEach(function (r) { cacAm = [r].concat(cacAm.filter(function (x) { return x !== r; })); });
    var canh = !tp && !pyThay ? amTheoCanh(c, i ? chu[i - 1][0] : "", chu.slice(i + 1, i + 3).map(function (x) { return x[0]; }).join("")) : "";
    if (canh) cacAm = [canh].concat(cacAm.filter(function (x) { return x !== canh; }));
    var chon = null, can = false, sua = "";
    if (pyThay && pyThay !== "r") {
      var b = boDau(pyThay), khop = cacAm.filter(function (z) { return tachZy(z).s === b.s; });
      chon = khop.filter(function (z) { return tachZy(z).t === b.t; })[0] || khop[0] || null;
      // thanh khác bính âm thầy viết (trừ 一 不 biến thanh và thanh nhẹ): sách Đài Loan đọc khác, ghi lại để thầy biết
      if (chon && tachZy(chon).t !== b.t && b.t !== 5 && c !== "一" && c !== "不")
        duyet.push({ chu: c, vi_tri: i, ly_do: "khac_thanh", py_thay: pyThay, zy: chon, tu: tp && tp.w });
      if (!chon && cacAm.length) {
        chon = cacAm[0]; if (!muc.chu && docNham(c, pyThay, cacAm)) sua = zyRaPy(chon);
        duyet.push({ chu: c, vi_tri: i, ly_do: "lech", py_thay: pyThay, zy: chon, chon: cacAm, tu: tp && tp.w, sua: sua || undefined });
      }
      if (!chon) chon = ZYB[b.s] ? (b.t === 5 ? "˙" : "") + ZYB[b.s] + (b.t > 1 && b.t < 5 ? " ˊˇˋ".charAt(b.t - 1) : "") : "";
    } else if (pyThay === "r") {
      chon = "ㄦ";
    } else {
      chon = cacAm[0] || "";
      // máy tự chọn giữa nhiều cách đọc thì đưa vào danh sách xem lại:
      // chữ đứng riêng có cách đọc khác vần; hoặc từ ghép có nhiều cách đọc khác nhau ở chữ này (東西 ˙ㄒㄧ hay ㄒㄧ)
      var amTu = tp ? tp.am.filter(function (z, k) { return z && tp.am.indexOf(z) === k; }) : [];
      var khac = (td.C[c] || []).filter(function (z) { return tachZy(z).s !== tachZy(chon).s; });
      can = (tp ? amTu.length > 1 : khac.length > 0) && !/^[了著得還都的們麼嗎吧呢啊]$/.test(c);
      if (can) duyet.push({ chu: c, vi_tri: i, ly_do: "nhieu_am", zy: chon, chon: tp ? amTu : td.C[c], tu: tp && tp.w });
      if (!cacAm.length) duyet.push({ chu: c, vi_tri: i, ly_do: "khong_co", zy: "" });
    }
    chu[i] = [c, sua || pyThay || zyRaPy(chon), chon];
  });
  // bính âm trong file viết cho một câu khác (thừa hay thiếu chữ nên lệch cả hàng): bỏ, điền lại theo chữ Hán
  var lech = duyet.filter(function (d) { return d.ly_do === "lech"; }).length;
  if (!muc.chu && muc.py && lech >= 4 && lech >= han.length * 0.25) { var lai = dienAm({ zh: muc.zh }, td); lai.boPy = true; return lai; }
  return { chu: chu, duyet: duyet };
}
// bính âm có đủ cho mọi chữ không; 兒 đọc dính có khi tính là một âm "r", có khi nằm chung trong "nǎr"
function duPy(py, r) {
  if (!py || r.boPy) return false;
  var co = r.chu.filter(function (x) { return x[1]; });
  return py.length === co.length || py.length === co.filter(function (x) { return x[1] !== "r"; }).length;
}

// chữ đứng riêng mà âm tuỳ chữ bên cạnh: 為他人 (vì) đọc ㄨㄟˋ, còn 認為他 giữ ㄨㄟˊ; 得到 đọc ㄉㄜˊ, còn 看得到 giữ ˙ㄉㄜ
function amTheoCanh(c, truoc, sau) {
  if (c === "為" && /^(他|她|你|您|我|自己|別人|人民|大家|眾生|了|誰)/.test(sau) && !/[認以成作稱視變改化分轉淪列譽尊]$/.test(truoc)) return "ㄨㄟˋ";
  if (c === "得" && sau[0] === "到" && !/[看聽找做買見感覺吃拿辦達碰遇摸收學趕料等用]$/.test(truoc)) return "ㄉㄜˊ";
  return "";
}

/* ---------- đổi chữ giản thể sang phồn thể ---------- */
// bảng đổi chữ (tu-dien/gian-phon.txt, dựng từ OpenCC): td.G = {C: chữ -> các chữ phồn, W: từ -> từ, g: chữ chỉ giản thể mới có, n: chữ dễ nhầm, p: chữ chỉ phồn thể mới có}
function napGianPhon(td, txt) {
  var G = { C: {}, W: {}, g: {}, n: {}, p: {}, dai: 1 };
  String(txt).split("\n").forEach(function (d) {
    var p = d.split("\t");
    if (p[0] === "C") { G.C[p[1]] = Array.from(p[2]); if (/g/.test(p[3])) G.g[p[1]] = 1; if (/n/.test(p[3])) G.n[p[1]] = 1; }
    else if (p[0] === "W") { G.W[p[1]] = p[2]; if (p[1].length > G.dai) G.dai = p[1].length; }
  });
  Object.keys(G.g).forEach(function (s) { G.C[s].forEach(function (t) { if (!G.C[t]) G.p[t] = 1; }); });
  td.G = G; return td;
}
function demGian(zh, G) { var g = 0, p = 0; for (var c of zh) { if (G.g[c]) g++; else if (G.p[c]) p++; } return { g: g, p: p }; }
// cả bài nghiêng về giản thể hay không (dùng cho câu chỉ toàn chữ hai bên viết giống nhau, như 在那里)
function baiGian(ds, td) {
  if (!td.G) return false;
  var g = 0, p = 0; ds.forEach(function (z) { var d = demGian(z || "", td.G); g += d.g; p += d.p; });
  return g > p;
}
// đổi một câu; py = các âm tiết trong file (nếu đủ), giúp phân biệt 发 fā 發 / fà 髮. Trả null nếu không có gì để đổi,
// không thì {zh, ngo: [{vi_tri, goc, chon}]} (ngo = chữ chưa chắc, để hỏi lại)
function doiPhon(zh, td, laBaiGian, py) {
  var G = td.G; if (!G || !zh) return null;
  var d = demGian(zh, G);
  if (!d.g && (d.p || !laBaiGian)) return null;
  var het = !d.p, ch = Array.from(zh), ra = [], ngo = [], han = 0;
  if (!py || py.length !== demHan(zh)) py = null;
  for (var i = 0; i < ch.length;) {
    var w = "", L = Math.min(G.dai, ch.length - i);
    for (; L >= 2; L--) { w = ch.slice(i, i + L).join(""); if (G.W[w]) break; }
    if (L >= 2) {
      var t = Array.from(G.W[w]);
      for (var j = 0; j < L; j++) { ra.push(het || G.g[ch[i + j]] ? t[j] : ch[i + j]); if (laHan(ch[i + j])) han++; }
      i += L; continue;
    }
    var c = ch[i], ds = G.C[c] || [c], truoc = ch[i - 1] || "", nhoAm = false;
    if (ds.length > 1 && py) {
      var b = boDau(py[han] || ""), hop = ds.filter(function (x) { return (td.C[x] || []).some(function (z) { var y = tachZy(z); return y.s === b.s && (y.t === b.t || b.t === 5); }); });
      if (hop.length) { nhoAm = hop.length < ds.length; ds = hop; }
    }
    var ngoNay = !!G.n[c];
    // 里 sau con số có thể là dặm (二里), 只 sau con số có thể là con, cái (兩隻), 面 sau 吃 煮 là mì
    if (c === "里" && /[一二三四五六七八九十百千万萬几幾两兩0-9]/.test(truoc)) ngoNay = true;
    if (c === "只" && !nhoAm && /[一二三四五六七八九十百千万萬几幾两兩0-9]/.test(truoc)) { ngoNay = true; ds = ["隻", "只"]; }
    if (c === "面" && /[吃煮炒碗]/.test(truoc)) { ngoNay = true; ds = ["麵", "面"]; }
    if (!het && !G.g[c]) { ds = [c]; ngoNay = false; }
    if (ngoNay && ds.length > 1) ngo.push({ vi_tri: i, goc: c, chon: ds });
    ra.push(ds[0]); if (laHan(c)) han++; i++;
  }
  return { zh: ra.join(""), ngo: ngo };
}
// đổi tại chỗ các mục {zh, py}; ghi câu gốc vào _gian, chữ chưa chắc vào _ngo. Trả lời báo (chuỗi rỗng nếu không đổi gì)
function doiMuc(ds, td) {
  if (!td.G) return "";
  var la = baiGian(ds.map(function (m) { return m.zh; }), td), n = 0, le = [], ngo = 0;
  ds.forEach(function (m) {
    var py = Array.isArray(m.py) ? m.py : m.py ? (layBinhAmCau(gon(m.py), m.zh, true) || {}).py : null, r = doiPhon(m.zh, td, la, py);
    if (!r) return;
    if (r.ngo.length) { m._ngo = r.ngo; ngo += r.ngo.length; }
    if (r.zh === m.zh) return;
    for (var c of m.zh) if (td.G.g[c] && le.indexOf(c) < 0) le.push(c);
    m._gian = m.zh; m.zh = r.zh; n++;
  });
  if (!n) return "";
  return (la ? "File viết bằng chữ giản thể, máy đổi " + n + " câu, từ sang phồn thể." : "Có chữ giản thể: " + le.join(" ") + ". Máy đổi sang phồn thể (" + n + " câu, từ).") +
    (ngo ? " Chữ nào máy chưa chắc thì có trong phần \"Chữ cần xem lại\"." : "");
}
function duyetDoi(m) { return (m._ngo || []).map(function (x) { return { chu: Array.from(m.zh)[x.vi_tri], vi_tri: x.vi_tri, ly_do: "doi_chu", goc: x.goc, chon: x.chon }; }); }
// anh chọn chữ khác cho một chữ máy đổi: thay chữ, tính lại chú âm. Trả true nếu cách đọc đổi (phải thu lại giọng)
function chonChu(m, vi, c, td) {
  var o = m.chu[vi], cac = td.C[c] || [], cu = o[2], b = o[1] ? boDau(o[1]) : null;
  o[0] = c; m.zh = m.chu.map(function (x) { return x[0]; }).join("");
  if (!cac.length || cac.indexOf(cu) >= 0) return false;
  var khop = !m.py_may && b ? cac.filter(function (z) { var y = tachZy(z); return y.s === b.s && y.t === b.t; })[0] : null;
  o[2] = khop || cac[0];
  if (m.py_may) { o[1] = zyRaPy(o[2]) || o[1]; m.py = m.chu.filter(function (x) { return x[1]; }).map(function (x) { return x[1]; }).join(" "); }
  return true;
}

/* ---------- PDF: nhận loại file, lấy chữ và nét kẻ, đọc bảng theo ô ---------- */
// nhìn mấy byte đầu của file, không nhìn tên ("28.10" vẫn là PDF)
function loaiFile(buf) {
  var u = new Uint8Array(buf, 0, Math.min(1024, buf.byteLength)), s = ""; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  if (/^(\xff\xd8\xff|\x89PNG|GIF8|RIFF[^]{4}WEBP|[^]{4}ftyp(hei|hev|mif1|msf1|avif))/.test(s)) return "anh";
  return s.indexOf("%PDF-") >= 0 ? "pdf" : s.slice(0, 4) === "PK\x03\x04" ? "docx" : s.slice(0, 4) === "\xd0\xcf\x11\xe0" ? "doc" : "";
}
// pdf = tài liệu của pdf.js, OPS = bảng mã lệnh của pdf.js. Trả {chu: chữ thô từng dòng (cho đường AI), khoi: các khối như file Word nếu PDF có kẻ bảng, không thì null}
function docPdf(pdf, OPS) {
  var trangs = [], dong = [], viec = Promise.resolve();
  for (var i = 1; i <= pdf.numPages; i++) (function (i) {
    viec = viec.then(function () { return pdf.getPage(i); }).then(function (tr) {
      return tr.getTextContent().then(function (nd) {
        var hang = [], cuoi = null, chu = [];
        nd.items.forEach(function (it) {
          if (!("str" in it)) return;
          var y = it.transform[5], h = Math.abs(it.transform[3]) || 10;
          if (it.str.trim()) chu.push({ t: it.str, x: it.transform[4], y: y, w: it.width || 0, h: h });
          if (cuoi && Math.abs(cuoi.y - y) < h * 0.5 && !it.hasEOL) { cuoi.t += it.str; }
          else if (cuoi && Math.abs(cuoi.y - y) < h * 0.5) { cuoi.t += it.str; cuoi = null; }
          else { cuoi = { y: y, t: it.str }; hang.push(cuoi); if (it.hasEOL) cuoi = null; }
        });
        hang.forEach(function (h) { dong.push(h.t); });
        return tr.getOperatorList().then(function (ol) { return { chu: chu, ke: netKe(ol, OPS) }; }, function () { return { chu: chu, ke: [] }; });
      });
    }).then(function (t) { trangs.push(t); });
  })(i);
  return viec.then(function () { return { chu: dong.join("\n"), khoi: bangPdf(trangs) }; });
}
// các nét kẻ ngang, dọc của một trang: [x1, y1, x2, y2]. Word vẽ khung bằng ô chữ nhật rất mảnh, nơi khác vẽ bằng đường thẳng
function netKe(ol, OPS) {
  var m = [1, 0, 0, 1, 0, 0], kho = [], cho = [], ra = [];
  function nhan(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; }
  function d(x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function xong(to, vien) {
    cho.forEach(function (n) {
      if (n.o) {
        var a = d(n.o[0], n.o[1]), b = d(n.o[0] + n.o[2], n.o[1] + n.o[3]), w = Math.abs(a[0] - b[0]), h = Math.abs(a[1] - b[1]);
        if (h < 3 && w > h) ra.push([Math.min(a[0], b[0]), (a[1] + b[1]) / 2, Math.max(a[0], b[0]), (a[1] + b[1]) / 2]);
        else if (w < 3 && h > w) ra.push([(a[0] + b[0]) / 2, Math.min(a[1], b[1]), (a[0] + b[0]) / 2, Math.max(a[1], b[1])]);
        else if (vien) ra.push([a[0], a[1], b[0], a[1]], [a[0], b[1], b[0], b[1]], [a[0], a[1], a[0], b[1]], [b[0], a[1], b[0], b[1]]);
      } else if (vien) { var p = d(n.d[0], n.d[1]), q = d(n.d[2], n.d[3]); if (Math.abs(p[0] - q[0]) < 1 || Math.abs(p[1] - q[1]) < 1) ra.push([p[0], p[1], q[0], q[1]]); }
    });
    cho = [];
  }
  ol.fnArray.forEach(function (f, i) {
    var a = ol.argsArray[i];
    if (f === OPS.save) kho.push(m);
    else if (f === OPS.restore) m = kho.pop() || m;
    else if (f === OPS.transform) m = nhan(m, a);
    else if (f === OPS.paintFormXObjectBegin) { kho.push(m); if (a && a[0]) m = nhan(m, a[0]); }
    else if (f === OPS.paintFormXObjectEnd) m = kho.pop() || m;
    else if (f === OPS.constructPath) {
      var k = 0, c = a[1], x = 0, y = 0, dx = 0, dy = 0;
      a[0].forEach(function (o) {
        if (o === OPS.rectangle) { cho.push({ o: [c[k], c[k + 1], c[k + 2], c[k + 3]] }); k += 4; }
        else if (o === OPS.moveTo) { x = dx = c[k]; y = dy = c[k + 1]; k += 2; }
        else if (o === OPS.lineTo) { cho.push({ d: [x, y, c[k], c[k + 1]] }); x = c[k]; y = c[k + 1]; k += 2; }
        else if (o === OPS.curveTo) { x = c[k + 4]; y = c[k + 5]; k += 6; }
        else if (o === OPS.curveTo2 || o === OPS.curveTo3) { x = c[k + 2]; y = c[k + 3]; k += 4; }
        else if (o === OPS.closePath) { cho.push({ d: [x, y, dx, dy] }); x = dx; y = dy; }
      });
    }
    else if (f === OPS.stroke || f === OPS.closeStroke || f === OPS.fillStroke || f === OPS.eoFillStroke || f === OPS.closeFillStroke || f === OPS.closeEOFillStroke) xong(true, true);
    else if (f === OPS.fill || f === OPS.eoFill) xong(true, false);
    else if (f === OPS.endPath) cho = [];
  });
  return ra;
}
// gom các số gần nhau (cách không quá 3) thành một mốc
function gomMoc(ds) { var ra = []; ds.slice().sort(function (a, b) { return a - b; }).forEach(function (x) { var c = ra[ra.length - 1]; if (c && x - c[c.length - 1] <= 3) c.push(x); else ra.push([x]); }); return ra.map(function (c) { return c.reduce(function (a, b) { return a + b; }, 0) / c.length; }); }
// ghép các mảnh chữ của một ô (hay một dòng ngoài bảng): trên xuống, trái sang; hai dòng chữ Hán nối liền, hai dòng chữ La-tinh cách một dấu cách, số thứ tự bị bẻ dòng ("14", "7") nối liền
function ghepO(ds) {
  var dong = [];
  ds.slice().sort(function (a, b) { return b.y - a.y || a.x - b.x; }).forEach(function (c) { var d = dong[dong.length - 1]; if (d && Math.abs(d[0].y - c.y) < Math.max(c.h, d[0].h) * 0.5) d.push(c); else dong.push([c]); });
  dong = dong.map(function (d) {
    d.sort(function (a, b) { return a.x - b.x; });
    return d.reduce(function (s, c, i) { var tr = d[i - 1]; return s + (tr && c.x - tr.x - tr.w > c.h * 0.2 && !/\s$/.test(s) ? " " : "") + c.t; }, "").trim();
  }).filter(Boolean);
  if (dong.length > 1 && dong.every(function (d) { return /^\d+$/.test(d); })) return dong.join("");
  return dong.reduce(noiChu, "");
}
function noiChu(a, b) { return !a ? b : !b ? a : a + (/[\u2e80-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef“”‘’…]$/.test(a) && /^[\u2e80-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef“”‘’…]/.test(b) ? "" : " ") + b; }
// trangs = [{chu: [{t, x, y, w, h}], ke: [[x1, y1, x2, y2]]}] -> khối như docDocx, hoặc null nếu phần lớn chữ Hán không nằm trong bảng kẻ nhiều cột
function bangPdf(trangs) {
  var khoi = [], trong = 0, tong = 0, soHang = 0;
  trangs.forEach(function (tr) {
    tr.chu.forEach(function (c) { tong += demHan(c.t); });
    var doc = tr.ke.filter(function (k) { return Math.abs(k[0] - k[2]) < 1 && Math.abs(k[1] - k[3]) > 3; }), ngang = tr.ke.filter(function (k) { return Math.abs(k[1] - k[3]) < 1 && Math.abs(k[0] - k[2]) > 3; });
    var xs = gomMoc(doc.map(function (k) { return k[0]; })), gan = function (x) { return xs.some(function (v) { return Math.abs(v - x) <= 4; }); };
    var ys = gomMoc(ngang.filter(function (k) { return gan(k[0]) && gan(k[2]); }).map(function (k) { return k[1]; })).reverse(), con = tr.chu.slice(), hang = [];
    for (var i = 0; i + 1 < ys.length; i++) {
      var tren = ys[i], duoi = ys[i + 1], giua = (tren + duoi) / 2;
      var cot = xs.filter(function (x) { return doc.some(function (k) { return Math.abs(k[0] - x) <= 3 && Math.min(k[1], k[3]) <= giua && Math.max(k[1], k[3]) >= giua; }); });
      if (cot.length < 3) continue;  // ít nhất hai cột mới là bảng
      var o = cot.slice(1).map(function () { return []; });
      con = con.filter(function (c) {
        var y = c.y + c.h * 0.3, x = c.x + Math.min(c.w, c.h) / 2;
        if (y > tren || y < duoi || x < cot[0] || x > cot[cot.length - 1]) return true;
        for (var j = 0; j + 1 < cot.length; j++) if (x >= cot[j] && x < cot[j + 1]) { o[j].push(c); return false; }
        return true;
      });
      o = o.map(ghepO); if (!o.some(Boolean)) continue;
      trong += demHan(o.join("")); soHang++;
      hang.push({ y: tren, o: o });
    }
    // chữ ngoài bảng: từng dòng theo độ cao, bỏ số trang
    var ngoai = [];
    con.sort(function (a, b) { return b.y - a.y || a.x - b.x; }).forEach(function (c) { var d = ngoai[ngoai.length - 1]; if (d && Math.abs(d.y - c.y) < c.h * 0.5) d.ds.push(c); else ngoai.push({ y: c.y, ds: [c] }); });
    ngoai = ngoai.map(function (d) { return { y: d.y, t: ghepO(d.ds) }; }).filter(function (d) { return d.t && !/^[\d\s\/|.-]+$/.test(d.t); });
    hang.concat(ngoai).sort(function (a, b) { return b.y - a.y; }).forEach(function (m) {
      if (m.t) { khoi.push({ k: "dong", t: m.t }); return; }
      var cuoi = khoi[khoi.length - 1];
      if (!cuoi || cuoi.k !== "bang" || cuoi.hang[0].length !== m.o.length) { khoi.push({ k: "bang", hang: [m.o], _tr: tr }); return; }
      // hàng đầu trang là phần còn lại của hàng cuối trang trước (cột số trống, hay không có chữ Hán nào)
      var tr0 = cuoi.hang[cuoi.hang.length - 1], coSo = cuoi.hang.filter(function (h) { return /^\d+[.)]?$/.test(h[0]); }).length > cuoi.hang.length / 2;
      if (cuoi._tr !== tr && (coSo ? !m.o[0] : !demHan(m.o.join("")))) m.o.forEach(function (x, j) { tr0[j] = noiChu(tr0[j], x); });
      else cuoi.hang.push(m.o);
      cuoi._tr = tr;
    });
  });
  khoi.forEach(function (k) { delete k._tr; });
  return soHang >= 3 && trong >= tong * 0.8 ? khoi : null;
}

/* xuLy(khoi, td) -> bài đủ 4 thứ + danh sách thầy duyệt + lời báo; file có bảng kiểu từ điển thì thêm muc (các thẻ) */
function xuLy(khoi, td) {
  var bai = tachBai(khoi), nghia = {};
  // từ vựng bỏ trống nghĩa mà chỗ khác trong bài đã có nghĩa thì lấy nghĩa đó (vẫn là chữ của thầy, không phải máy dịch)
  bai.tu.forEach(function (m) { if (m.vi && !nghia[m.zh]) nghia[m.zh] = m.vi; });
  bai.tu.forEach(function (m) { if (!m.vi && nghia[m.zh]) m.vi = nghia[m.zh]; });
  // chữ giản thể: đổi sang phồn thể trước khi điền chú âm
  var muc = bai.cau.concat(bai.tu); bai.tu.forEach(function (m) { muc = muc.concat(m.them || []); });
  var doi = doiMuc(muc, td); if (doi) bai.bao.unshift(doi);
  // có bảng kiểu từ điển: xếp thành thẻ (từ, giải nghĩa, ví dụ) theo đúng thứ tự trong file
  if (bai.tu.some(function (m) { return m.the; })) return xuLyThe(bai, td);
  var kq = lamPhanBai(bai, td);
  if (kq.gian.length) bai.bao.push(baoGian(kq.gian));
  if (kq.lech.length) bai.bao.push("Bính âm trong file không khớp chữ Hán ở " + kq.lech.length + " câu, máy điền lại theo chữ Hán: " + kq.lech.slice(0, 3).join(" · ") + (kq.lech.length > 3 ? " …" : ""));
  return { cau: kq.cau, tu: kq.tu, duyet: kq.duyet, bao: bai.bao.concat(baoSua(kq.duyet)) };
}
function baoGian(gian) { return "Có chữ giản thể: " + gian.join(" ") + ". Anh xem lại file gốc."; }
function lamPhanBai(bai, td) {
  var duyet = [], gian = [], lech = [];
  function lam(ds, phan) {
    return ds.map(function (m, k) {
      var r = dienAm(m, td);
      duyetDoi(m).concat(r.duyet).forEach(function (d) { d.phan = phan; d.muc = k; d.cau = m.zh; duyet.push(d); });
      for (var c of m.zh) if (!td.G && GIAN_THE.indexOf(c) >= 0 && gian.indexOf(c) < 0) gian.push(c);
      var du = duPy(m.py, r); if (r.boPy) lech.push(m.zh);
      var pyFile = du ? m.py : []; if (du) r.duyet.forEach(function (d) { if (d.sua) pyFile = thayPy(pyFile, r.chu, d.vi_tri, d.sua); });
      return { zh: m.zh, py: du ? pyFile.join(" ") : r.chu.filter(function (x) { return x[1]; }).map(function (x) { return x[1]; }).join(" "),
               vi: m.vi, vi_may: !m.vi || undefined, py_may: !du || undefined, chu: r.chu, _gian: m._gian };
    });
  }
  var cau = lam(bai.cau, "cau"), tu = lam(bai.tu, "tu");
  return { cau: cau, tu: tu, duyet: duyet, gian: gian, lech: lech };
}
function xuLyThe(bai, td) {
  var gon1 = function (m, l) { return { loai: l, zh: m.zh, py: m.py ? m.py.join(" ") : "", vi: m.vi, _gian: m._gian, _ngo: m._ngo }; };
  var ds = bai.cau.concat(bai.tu.filter(function (m) { return m.the; })).sort(function (a, b) { return a.tt - b.tt; }).map(function (m) {
    if (!m.the) return { loai: TEN_PHAN.test(m.zh) ? "tieu-de" : "cau", phan: [gon1(m, "cau")] };
    return { loai: "muc", phan: [gon1(m, "tu")].concat((m.them || []).map(function (g) { return gon1(g, g.l); })) };
  });
  var kq = xepAi(ds, td), gian = [];
  // từ vựng ở bảng thường hay dòng thường trong cùng file: vẫn chỉ nằm ở mục Từ vựng
  var khac = lamPhanBai({ cau: [], tu: bai.tu.filter(function (m) { return !m.the; }) }, td), n = kq.tu.length;
  khac.duyet.forEach(function (d) { d.muc += n; }); kq.tu = kq.tu.concat(khac.tu); kq.duyet = kq.duyet.concat(khac.duyet);
  kq.cau.concat(kq.tu).forEach(function (m) { for (var c of m.zh) if (!td.G && GIAN_THE.indexOf(c) >= 0 && gian.indexOf(c) < 0) gian.push(c); });
  if (gian.length) bai.bao.push(baoGian(gian));
  kq.bao = bai.bao.concat(baoSua(kq.duyet)); return kq;
}

/* ---------- 4. file lạ: AI xếp thành thẻ, máy đếm lại chữ Hán để bắt chỗ AI làm rơi ---------- */
// nhãn trang trí của file, không phải chữ bài học: 【解釋 / Giải nghĩa】, dòng chỉ có chữ 例
function boNhan(s) { return String(s || "").replace(/【[^】]*】/g, "").replace(/^\s*例\s*[:：]?\s*$/gm, ""); }
function hanCua(s) { var r = []; for (var c of boNhan(s)) if (laHan(c)) r.push(c); return r; }
// chia chữ của file thành nhiều khúc để AI xếp từng khúc: mỗi khúc khoảng n mục (mục mở đầu bằng dòng chỉ có số "01", "12."),
// file không đánh số mục thì cắt theo độ dài. Trả [{tu: số dòng đầu, dong: [các dòng]}]
function chiaKhuc(chu, n, toiDa) {
  n = n || 7; toiDa = toiDa || 5500;
  var dong = String(chu || "").split(/\r?\n/), laMoc = function (t) { return /^\s*\d{1,3}\s*[.、．)]?\s*$/.test(t); };
  var coSo = dong.filter(laMoc).length >= 3, ra = [], dau = 0, soMuc = 0, dai = 0;
  dong.forEach(function (t, i) {
    var cat = i > dau && (coSo ? laMoc(t) && (soMuc >= n || dai > toiDa) : dai > toiDa && (!t.trim() || laHan(t.trim()[0] || "a")));
    if (cat) { ra.push({ tu: dau, dong: dong.slice(dau, i) }); dau = i; soMuc = 0; dai = 0; }
    if (laMoc(t)) soMuc++;
    dai += t.length + 1;
  });
  ra.push({ tu: dau, dong: dong.slice(dau) });
  return ra.filter(function (k) { return k.dong.some(function (t) { return t.trim(); }); });
}
function hanThe(t) { return (t.phan || []).reduce(function (a, p) { return a.concat(hanCua(p.zh)); }, []); }
// so chữ Hán của thẻ với các dòng gốc: thiếu = chữ trong file mà thẻ không có, thừa = chữ thẻ có mà file không có;
// roi = các dòng gốc bị thiếu từ 2 chữ trở lên (AI làm rơi dòng đó)
function soHan(dong, han) {
  var tui = {}, tong = 0, thieu = 0, roi = [];
  han.forEach(function (c) { tui[c] = (tui[c] || 0) + 1; });
  dong.forEach(function (t, i) {
    var mat = 0;
    hanCua(t).forEach(function (c) { tong++; if (tui[c]) tui[c]--; else mat++; });
    thieu += mat; if (mat >= 2) roi.push(i);
  });
  var thua = 0; for (var c in tui) thua += tui[c];
  return { tong: tong, co: han.length, thieu: thieu, thua: thua, roi: roi, vang: thieu >= 3 || thua >= 3 };
}
// tìm dòng gốc của từng thẻ AI trả về trong một khúc: dòng mở đầu thẻ là dòng có mấy chữ Hán đầu tiên của thẻ;
// thẻ kéo dài tới dòng mở đầu của thẻ kế tiếp. Gắn the._k = {dong, tong, co, thieu, thua, roi, vang}; trả các dòng có chữ Hán không thuộc thẻ nào
function khopThe(ds, khuc) {
  var dong = khuc.dong, hanDong = dong.map(function (t) { return hanCua(t).join(""); }), tro = 0;
  function tim(khoa, tu) {
    var i;
    if (khoa.length <= 8) for (i = tu; i < dong.length; i++) if (hanDong[i] === khoa) return i;
    for (i = tu; i < dong.length; i++) if (hanDong[i].indexOf(khoa) >= 0) return i;
    return -1;
  }
  var neo = ds.map(function (t) {
    // khoá là mấy chữ đầu của phần đầu tiên có chữ Hán (từ của thẻ thường đứng riêng một dòng)
    var p0 = (t.phan || []).find(function (p) { return hanCua(p.zh).length; }), han = p0 ? hanCua(p0.zh).join("") : "";
    if (!han) return -1;
    var j = -1;
    [8, 3].some(function (L) {
      var khoa = han.slice(0, L);
      j = tim(khoa, tro); if (j < 0) j = tim(khoa, 0);
      return j >= 0;
    });
    if (j >= 0) tro = j + 1;
    return j;
  });
  var moc = neo.filter(function (j, k) { return j >= 0 && neo.indexOf(j) === k; }).sort(function (a, b) { return a - b; });
  // nhiều thẻ cùng mở đầu ở một dòng (một dòng có mấy câu) thì so chung cả nhóm với đoạn đó, để không báo thiếu oan
  moc.forEach(function (j, x) {
    var doan = dong.slice(j, x + 1 < moc.length ? moc[x + 1] : dong.length);
    var nhom = ds.filter(function (t, k) { return neo[k] === j; });
    var kq = soHan(doan, nhom.reduce(function (a, t) { return a.concat(hanThe(t)); }, []));
    nhom.forEach(function (t) { t._k = Object.assign({}, kq, { dong: doan, tu: khuc.tu + j }); });
  });
  // thẻ không tìm thấy trong file gốc: tô vàng để anh xem
  ds.forEach(function (t, k) { if (neo[k] < 0) { t._k = soHan([], hanThe(t)); t._k.dong = []; t._k.tu = -1; t._k.vang = t._k.co > 0; } });
  var dau = moc.length ? moc[0] : dong.length;
  return dong.slice(0, dau).filter(function (t) { return hanCua(t).length; });
}
var BO_TRANG_TRI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D\u2B50\u2B55\u274C\u2705]/gu;
function gon(s) { return String(s || "").replace(BO_TRANG_TRI, "").replace(/\s+/g, " ").replace(/^[\s,，;；]+|[\s,，;；]+$/g, ""); }
var SO_DAU = /^\d{1,3}\s*[.、．)]?\s*/;
// một phần của thẻ -> câu có chú âm (bính âm trong file giữ nguyên, thiếu chữ nào máy điền chữ đó)
function lamPhan(p, td) {
  var zh = gon(boNhan(p.zh)).replace(SO_DAU, ""), n = demHan(zh);
  var lp = p.py ? layBinhAm(gon(p.py), n) : null, py = lp ? lp.py : null;
  var r = dienAm({ zh: zh, py: py }, td), du = !!py && !r.boPy && py.length === n;
  return { zh: zh, py: r.chu.filter(function (x) { return x[1]; }).map(function (x) { return x[1]; }).join(" "), vi: gon(p.vi), py_may: !du || undefined, chu: r.chu, _duyet: duyetDoi({ zh: zh, _ngo: p._ngo }).concat(r.duyet), _gian: p._gian };
}
// thẻ AI (đã khớp) -> bài: cau là các đoạn đọc (m = số thứ tự thẻ trong muc, l = loại phần), muc là các thẻ, tu là các từ của thẻ từ điển
function xepAi(ds, td) {
  var cau = [], tu = [], muc = [], duyet = [], so = 0, cac = [];
  // chữ giản thể: đổi sang phồn thể (dòng gốc giữ lại để đếm chữ cũng đổi theo cho khớp)
  ds.forEach(function (t) { (t.phan || []).forEach(function (p) { if (!p || p._gian || !demHan(boNhan(p.zh))) return; p.zh = gon(boNhan(p.zh)).replace(SO_DAU, ""); cac.push(p); }); });
  var la = baiGian(cac.map(function (p) { return p.zh; }), td), doi = doiMuc(cac, td);
  function doiDong(d) { var r = doiPhon(d, td, la); return r ? r.zh : d; }
  function ghiDuyet(c, phan, k) { c._duyet.forEach(function (d) { d.phan = phan; d.muc = k; d.cau = c.zh; duyet.push(d); }); }
  ds.forEach(function (t) {
    var loai = t.loai === "muc" || t.loai === "tieu-de" ? t.loai : "cau";
    var phan = (t.phan || []).filter(function (p) { return p && demHan(boNhan(p.zh)); });
    if (!phan.length) return;
    var mm = { loai: loai }, m = muc.length;
    if (loai === "muc") mm.so = ++so;
    if (t._k && t._k.vang) { mm.vang = true; mm.thieu = t._k.thieu; mm.thua = t._k.thua; mm.tong = t._k.tong; mm.goc = doi ? t._k.dong.map(doiDong) : t._k.dong; }
    muc.push(mm);
    phan.forEach(function (p) {
      var c = lamPhan(p, td), l = loai === "muc" ? (p.loai === "tu" || p.loai === "giai-nghia" ? p.loai : "vi-du") : loai;
      ghiDuyet(c, "cau", cau.length);
      cau.push({ zh: c.zh, py: c.py, vi: c.vi, py_may: c.py_may, chu: c.chu, m: m, l: l, _gian: c._gian });
      if (l === "tu") { var w = lamPhan(p, td); ghiDuyet(w, "tu", tu.length); tu.push({ zh: w.zh, py: w.py, vi: w.vi, py_may: w.py_may, chu: w.chu, _gian: w._gian }); }
    });
  });
  return { cau: cau, tu: tu, muc: muc, duyet: duyet, doi: doi };
}
// gộp các bài đọc từ nhiều nguồn (link, file, chữ dán) thành một buổi, theo đúng thứ tự nguồn
function gopBai(ds) {
  if (ds.length < 2) return ds[0];
  var coThe = ds.some(function (b) { return b.muc; }), ra = { cau: [], tu: [], duyet: [], bao: [] }, coTu = {}, so = 0;
  if (coThe) ra.muc = [];
  ds.forEach(function (b) {
    var dauCau = ra.cau.length, dauMuc = coThe ? ra.muc.length : 0, viTriTu = [];
    b.cau.forEach(function (c) {
      if (coThe && b.muc) c.m += dauMuc;
      else if (coThe) { c.m = ra.muc.length; c.l = "cau"; ra.muc.push({ loai: "cau" }); }
      ra.cau.push(c);
    });
    if (b.muc) b.muc.forEach(function (m) { if (m.so) m.so = ++so; ra.muc.push(m); });
    b.tu.forEach(function (w, j) {
      var cu = coTu[w.zh];
      if (cu != null) { if (!ra.tu[cu].vi) ra.tu[cu].vi = w.vi; return; }  // từ trùng: giữ từ của nguồn trước
      viTriTu[j] = coTu[w.zh] = ra.tu.length; ra.tu.push(w);
    });
    (b.duyet || []).forEach(function (d) {
      if (d.phan === "tu") { if (viTriTu[d.muc] == null) return; d.muc = viTriTu[d.muc]; } else d.muc += dauCau;
      ra.duyet.push(d);
    });
    ra.bao = ra.bao.concat(b.bao || []); if (b.ai) ra.ai = true;
  });
  return ra;
}
// sửa tay một thẻ: tính lại chú âm các phần đã đổi chữ Hán, đếm lại chữ với dòng gốc.
// Trả {duyet: chữ cần xem lại mới, doi: số thứ tự các đoạn đọc đã đổi chữ, doiTu: số thứ tự các từ đã đổi chữ}
function suaThe(bai, m, phanMoi, td) {
  var cu = [];
  bai.cau.forEach(function (c, k) { if (c.m === m) cu.push(k); });
  var duyet = [], doi = [], doiTu = [];
  function soTu(k) { return bai.cau.slice(0, k).filter(function (c) { return c.l === "tu"; }).length; }
  phanMoi.forEach(function (p, j) {
    var k = cu[j]; if (k == null) return;
    var cauCu = bai.cau[k], zh = gon(boNhan(p.zh)), vi = gon(p.vi);
    if (zh === cauCu.zh) {
      cauCu.vi = vi;
      if (cauCu.l === "tu" && bai.tu[soTu(k)]) bai.tu[soTu(k)].vi = vi;
      return;
    }
    var c = lamPhan({ zh: zh, py: "", vi: vi }, td);
    c._duyet.forEach(function (d) { d.phan = "cau"; d.muc = k; d.cau = c.zh; duyet.push(d); });
    bai.cau[k] = { zh: c.zh, py: c.py, vi: c.vi, py_may: c.py_may, chu: c.chu, m: m, l: cauCu.l, sua: true };
    doi.push(k);
    if (cauCu.l === "tu") {
      var ti = soTu(k), w = lamPhan({ zh: zh, py: "", vi: vi }, td);
      w._duyet.forEach(function (d) { d.phan = "tu"; d.muc = ti; d.cau = w.zh; duyet.push(d); });
      bai.tu[ti] = { zh: w.zh, py: w.py, vi: w.vi, py_may: w.py_may, chu: w.chu };
      doiTu.push(ti);
    }
  });
  var mm = bai.muc[m];
  if (mm.goc) {
    var k = soHan(mm.goc, cu.reduce(function (a, i) { return a.concat(hanCua(bai.cau[i].zh)); }, []));
    mm.thieu = k.thieu; mm.thua = k.thua; mm.tong = k.tong;
    if (k.vang) mm.vang = true; else delete mm.vang;
  }
  return { duyet: duyet, doi: doi, doiTu: doiTu };
}

/* ---------- chia câu thành cụm từ để giọng đọc có chỗ nghỉ (anh Tuấn chốt 26/12/2026: cả Chậm và Vừa, nghỉ linh hoạt 0,5 tới 1 giây) ----------
   Trình duyệt tách từ (Intl.Segmenter), các bảng dưới cho biết từ nào hay dính với từ sau hay từ trước, rồi chọn cách chia ít gượng nhất,
   mỗi cụm khoảng 2 tới 6 chữ. Chỉ thêm chỗ nghỉ, không đổi chữ nào. */
function tapTu(s) { var o = Object.create(null); s.split(" ").forEach(function (x) { o[x] = 1; }); return o; }
// không nghỉ ngay trước các từ này
var DINH_TRUOC = tapTu("了 著 過 的 地 得 們 嗎 呢 吧 啊 呀 後 時 前 裡 裏 上 下 中 內 外 之 之後 之前 以後 以前 起來 出來 下來 下去 過去 過來 出 到 完 好 掉 住 來 去 個 些 點 次 天 年 人 等 多 一下 一些 自己 不了 不到 等等 時候 的時候 歲 套 塊 位 件 本 張 句 種 隻 條 遍 號 月 日 分 元");
// không nghỉ ngay sau các từ này
var DINH_SAU = tapTu("在 從 對 給 跟 和 與 及 或 把 被 讓 使 令 叫 向 往 以 為 為了 由 當 將 很 太 不太 最 更 真 好 挺 非常 十分 特別 越 不 沒 沒有 別 也 都 就 才 還 又 再 只 只是 只有 一 兩 三 四 五 六 七 八 九 十 幾 每 第 這 那 某 各 個 這個 那個 這些 那些 一個 所 可 能 會 要 想 該 應該 可以 必須 剛 剛剛 已 已經 正在 一直 常 比 如 有 用 去 來 得 地 之 而 且 並 但 卻 則 若 因 小 大 老 新 舊 她在 他在 我在 也能 越來越");
// nghỉ trước, nghỉ sau các từ này nghe tự nhiên
var TOT_TRUOC = tapTu("在 從 對 給 跟 和 與 及 或 把 被 讓 使 向 以 為了 但 但是 而 而且 並 並且 因為 所以 如果 雖然 就 都 也 才 卻 還 又 再 能 會 要 可以 應該 必須 已經 已 正在 一直 是 就是 不是 只是 只有 其實 真的 非常 很 太 剛 剛剛 也能 她在 他在 我在 越來越 一起 心中 昨天 今天 明天 現在 目前 每天 想要 不能 不要 沒有 有 說 是否 然後 當 一句 很多 許多");
var TOT_SAU = tapTu("昨天 今天 明天 現在 目前 每天 以前 以後 後來 後 時 時候 上 中 裡 其實 所以 因為 但是 如果 雖然 然後 大家 我們 你們 他們 她們 了");
var DAU_VE = tapTu("昨天 今天 明天 現在 目前 每天 今年 去年 明年 早上 晚上 下午 但是 所以 因為 如果 雖然 而是");  // hay mở đầu một vế mới, đừng để kẹt giữa cụm
var LIEN = "講真相 法輪功 法輪大法 慈悲救度 以惡報惡 以牙還牙 發正念 學大法 真善忍 向內找 善惡是非 執著心 修煉人 師父 同修 救度 反思 大法弟子 第一反應 說實話 看得見 看不見 聽得懂 聽不懂 想不出來 認識不到 來不及 喝酒 喝咖啡 打電話 我們家 你們家 他們家 她們家".split(" ");
var GIA_DAI = [0, 5, 1.2, .4, 0, .1, .7, 3, 6, 10, 15];  // cụm dài bằng này chữ thì gượng tới đâu
function tachTu(may, s, them) {
  var bien = Object.create(null), i = 0, t = Array.from(may.segment(s), function (x) { return x.segment; });
  t.forEach(function (x) { i += x.length; bien[i] = 1; });
  // chữ hư dính trong từ máy tách (我的, 她在): tách ra để xét
  i = 0;
  t.forEach(function (x) {
    if (x.length === 2 && "的在是讓有能會要就都也".indexOf(x[1]) >= 0 && /[我你他她它也誰都]/.test(x[0])) bien[i + 1] = 1;
    if (x.length >= 2 && /^[讓不][人讓]/.test(x)) bien[i + 1] = 1;
    i += x.length;
  });
  LIEN.concat(them || []).forEach(function (w) {
    for (var k = w.length > 1 ? s.indexOf(w) : -1; k >= 0; k = s.indexOf(w, k + 1)) {
      for (var j = k + 1; j < k + w.length; j++) delete bien[j];
      bien[k] = bien[k + w.length] = 1;
    }
  });
  var p = 0;
  return Object.keys(bien).map(Number).filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; }).map(function (x) { var r = s.slice(p, x); p = x; return r; });
}
// nghỉ giữa từ a và từ b (sau b là c) gượng tới đâu, càng thấp càng nên nghỉ
function giaNghi(a, b, c) {
  if (DINH_TRUOC[b]) return 50;
  if (/^[我你他她它您這那]?們?是$/.test(a)) return 1.2;
  if (a === "說") return 1;
  if (DINH_SAU[a]) return 50;
  if (a === "的") return 1.6;
  var g = 1.5, tt = TOT_TRUOC[b], ts = TOT_SAU[a];
  if (tt) g -= 1.1;
  if (ts) g -= 1;
  if (a.length === 1 && !tt && !ts) g += b.length === 1 ? 4 : 1.2;  // động từ một chữ đi liền tân ngữ
  if (b.length === 1 && !tt && !/[我你他她它您]/.test(b)) g += .6;
  if (/^[我你他她它您]們?$/.test(b)) g -= .2;
  if (c === "的" && a.length > 1 && b.length > 1 && !tt && !ts) g += 1.8;  // 燕窩加工廠的: cả cụm đứng trước 的 đi liền
  return Math.max(0, g);
}
// trả [{ i: nghỉ trước ký tự thứ i, ms: nên lặng bao lâu }]. Chỗ ngắt ý rõ và cụm vừa đọc dài thì nghỉ lâu hơn
function chiaCum(s, them) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return [];
  var may = new Intl.Segmenter("zh-Hant", { granularity: "word" }), ra = [], re = /[\u3400-\u9fff]{6,}/g, v;
  while ((v = re.exec(s))) {
    var t = tachTu(may, v[0], them), n = t.length, gia = [0], tu = [-1], i, j;
    for (j = 1; j <= n; j++) {
      gia[j] = Infinity;
      for (var dai = 0, ket = 0, k = j - 1; k >= 0; k--) {
        dai += t[k].length;
        var g = gia[k] + (dai < GIA_DAI.length ? GIA_DAI[dai] : dai * 2) + (ket ? 1.5 * ket : 0) + (k ? giaNghi(t[k - 1], t[k], t[k + 1]) : 0);
        if (g < gia[j]) { gia[j] = g; tu[j] = k; }
        if (DAU_VE[t[k]]) ket = 1;
      }
    }
    var cho = []; for (j = tu[n]; j > 0; j = tu[j]) cho.unshift(j);
    cho.forEach(function (c, x) {
      var truoc = t.slice(x ? cho[x - 1] : 0, c).join("").length, vt = t.slice(0, c).join("").length;
      var ms = 500 + 60 * Math.min(4, Math.max(0, truoc - 2)) + 90 * Math.max(0, 1.6 - giaNghi(t[c - 1], t[c], t[c + 1]));
      ra.push({ i: v.index + vt, ms: Math.min(850, Math.round(ms / 50) * 50) });
    });
  }
  return ra;
}

/* ---------- kịch bản đọc: gửi dịch vụ giọng đọc Azure dạng SSML (nap-buoi.py cũng dùng hàm này qua kich-ban.mjs) ----------
   Đọc chậm thật 15% thay cho kéo giãn bản thu. Chêm chỗ nghỉ giữa cụm từ, ở dấu câu và cuối dòng; chỗ chêm cuối dòng còn giữ mốc từng chữ khỏi lệch
   (không chêm thì giọng Bắc Kinh có lúc báo mốc sớm gần 1 giây). Giọng nam Đài Loan đời cũ thì ấn định luôn khoảng lặng ở dấu chấm.
   ds: các câu hay từ; loai "cau" hoặc "tu"; dai[k] = true: sau dòng k nghỉ dài (hết tiêu đề, hết thẻ).
   cham = true: bản thu riêng cho nút Chậm, đọc chậm hơn và câu nào cũng nghỉ dài. Không ép quá 30%: đo thử thì chậm hơn nữa là tiếng bắt đầu méo như kéo giãn.
   Trả các khúc { ds: số thứ tự dòng, noi: chữ gốc để gán mốc, ssml }. */
var NHIP = 0.85, NHIP_CHAM = 0.7, KHUC_DOC = 600;
// chỗ nghỉ dài chêm vào sau một dòng: [hết tiêu đề, hết thẻ, hết một từ vựng; hết câu của bản Chậm]. Vân Phàm vốn nghỉ ngắn hơn nên chêm nhiều hơn (đo ở bài mẫu 2).
var NGHI = { "zh-CN-Yunfan": [1000, 1100] };
function ngat(ms) { return ms ? '<break time="' + ms + 'ms"/>' : "<break/>"; }
// nghỉ giữa cụm từ: ngoài phần chêm, giọng nào cũng tự lặng thêm một khoản gần như cố định, nên chêm ít hơn số mong muốn.
// Nhịp theo thứ tự: giữa cụm từ 0,5 tới 0,85 giây, dấu 、 0,65, dấu phẩy 0,95, hết câu 1,1 (bản Chậm hết câu khoảng 1,4), hết thẻ dài nhất
var NGHI_DAU = { "、": 650, "。": 1100, "？": 1100, "！": 1100, "?": 1100, "!": 1100 }, NGHI_PHAY = 950, NGHI_CAU = 1100;
// khoản tự lặng [bản Vừa, bản Chậm] tính bằng mili giây, đo thật 26/12/2026 với các mức chêm 50, 200, 400, 600
var LANG_SAN = { "zh-TW-HsiaoChen": [530, 660], "zh-TW-YunJheNeural": [500, 600], "zh-CN-Xiaoyue": [600, 800], "zh-CN-Yunfan": [430, 520] };
function kichBan(ds, giong, loai, dai, cham, them) {
  var tuBai = (them || []).filter(function (w) { return /^[\u3400-\u9fff]{2,4}$/.test(w); }), san = (LANG_SAN[giong.split(":")[0]] || [500, 600])[cham ? 1 : 0];
  var sach = function (x) { return x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
  var moi = /:/.test(giong), ng = NGHI[giong.split(":")[0]] || [0, 0], khuc = [], cu = null, dem = 0;
  ds.forEach(function (s, k) {
    if (!cu || (dem + s.length > KHUC_DOC && cu.ds.length)) { cu = { ds: [], noi: "", than: "" }; khuc.push(cu); dem = 0; }
    // bính âm ghi trong ngoặc là để nhìn, không đọc thành tiếng; "a / b" đọc thành hai vế
    var t = s.replace(/[(（][^()（）\u3400-\u9fff]*[)）]/g, function (n) { return /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(n) ? "" : n; }).replace(/[／/]/g, "、").trim();
    if (!/[。？！；，、：…?!.,;:]["”’」』）)]*$/.test(t)) t += "。";
    var p = 0;
    if (loai === "cau") {
      var cho = chiaCum(t, tuBai);
      // dấu câu nằm giữa dòng: giọng đọc chỉ lặng 0 tới 0,5 giây, ngắn hơn chỗ nghỉ giữa cụm, nên cũng phải chêm. Giọng đời cũ đã có mức nghỉ riêng ở dấu chấm
      t.replace(/([，,、；;：:。！？!?])["”’」』）)]*(?=\s*["“‘「『（(]*[\u3400-\u9fff])/g, function (n, d, i) {
        if (moi || !/[。！？!?]/.test(d)) cho.push({ i: i + n.length, ms: NGHI_DAU[d] || NGHI_PHAY });
      });
      cho.sort(function (a, b) { return a.i - b.i; }).forEach(function (c) { cu.than += sach(t.slice(p, c.i)) + ngat(Math.max(20, c.ms - san)); p = c.i; });
    }
    var hetY = /[。！？!?…]["”’」』）)]*$/.test(t);
    cu.than += sach(t.slice(p)) + (cham ? (moi || (loai === "cau" && !hetY) ? ngat(ng[1]) : "") : loai === "tu" ? (moi ? ngat(ng[0]) : "") : dai && dai[k] ? ngat(ng[0]) : moi || !hetY ? ngat(NGHI_CAU - san) : "");
    cu.noi += (cu.ds.length ? "\n" : "") + s; cu.ds.push(k); dem += s.length + 1;
  });
  return khuc.map(function (c) {
    return { ds: c.ds, noi: c.noi, ssml: '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="' + giong.slice(0, 5) + '"><voice name="' + giong + '">' +
      (moi ? "" : '<mstts:silence type="Sentenceboundary-exact" value="' + (loai === "tu" ? (cham ? 1000 : 700) : 600) + 'ms"/>') + '<prosody rate="-' + Math.round((1 - (cham ? NHIP_CHAM : NHIP)) * 100) + '%">' + c.than + "</prosody></voice></speak>" };
  });
}
// chỗ nghỉ dài trong bài có thẻ: câu cuối của mỗi thẻ, mỗi tiêu đề
function nghiDai(b) { return b.muc ? b.cau.map(function (c, k) { return k + 1 < b.cau.length && b.cau[k + 1].m !== c.m; }) : null; }

// gán thời điểm bắt đầu cho từng ký tự của text theo mốc từng từ [đầu, cuối, từ] (giống tinh_moc của nap-buoi.py)
function tinhMoc(text, moc) {
  var t = new Array(text.length).fill(null), cur = 0, truoc = 0;
  moc.forEach(function (m, x) {
    var w = m[2], sau = moc[x + 1] ? moc[x + 1][2] : ""; if (!w) return;
    // giọng đời cũ báo từ đứng trước chỗ nghỉ thành cả phần chữ còn lại: cắt ở đầu từ kế tiếp
    if (sau && (w.length > 4 || /[^\u3400-\u9fff]/.test(w))) {
      var c = w.length > sau.length && w.slice(-sau.length) === sau ? w.length - sau.length : w.indexOf(sau, 1);
      if (c > 0) w = w.slice(0, c).replace(/[^\u3400-\u9fff]+$/, "") || w.slice(0, c);
    }
    var i = text.indexOf(w, cur);
    if (i < 0) { w = w.replace(/[^\u3400-\u9fff]+$/, ""); i = w ? text.indexOf(w, cur) : -1; }  // dấu chấm do máy thêm, chữ gốc không có
    var n = w.length; if (i < 0) return;
    // dịch vụ đôi khi báo một từ sớm hơn từ đứng trước: không cho mốc lùi lại
    for (var k = 0; k < n; k++) t[i + k] = truoc = Math.max(truoc, Math.round((m[0] + (m[1] - m[0]) * k / n) * 1000) / 1000);
    cur = i + n;
  });
  return t;
}

var API = { tinhMoc: tinhMoc, kichBan: kichBan, chiaCum: chiaCum, nghiDai: nghiDai, NHIP: NHIP, TuDien: TuDien, docDocx: docDocx, docChu: docChu, tachBai: tachBai, dienAm: dienAm, xuLy: xuLy,
            boDau: boDau, tachZy: tachZy, zyRaPy: zyRaPy, pyRaZy: pyRaZy, datDau: datDau, layBinhAm: layBinhAm, tachAmTiet: tachAmTiet,
            demHan: demHan, hanCua: hanCua, chiaKhuc: chiaKhuc, soHan: soHan, khopThe: khopThe, napGianPhon: napGianPhon, chonChu: chonChu, chonAm: chonAm, gopBai: gopBai, loaiFile: loaiFile, docPdf: docPdf, bangPdf: bangPdf, xepAi: xepAi, suaThe: suaThe };
if (typeof module !== "undefined" && module.exports) module.exports = API; else goc.TAPDOC_XL = API;
})(typeof window !== "undefined" ? window : globalThis);
