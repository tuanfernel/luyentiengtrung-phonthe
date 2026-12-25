// Bài kiểm tra nhỏ cho bộ xử lý của app (app/xu-ly.js). Chạy: node cong-cu/thu-xu-ly.mjs
import fs from "fs"; import path from "path"; import { createRequire } from "module";
const goc = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const X = createRequire(import.meta.url)(path.join(goc, "app", "xu-ly.js"));
const td = X.TuDien(fs.readFileSync(path.join(goc, "app", "tu-dien", "tw.txt"), "utf8"));
let hong = 0;
function thu(ten, dung) { if (dung) console.log("  đúng:", ten); else { hong++; console.log("  SAI: ", ten); } }

// 1. File không có bính âm: 不是 phải đọc bù shì (không phải thanh nhẹ), và chữ máy tự chọn giữa nhiều cách đọc phải vào danh sách xem lại
{
  const kq = X.xuLy(X.docChu("我不是老師。\nTôi không phải giáo viên."), td);
  const chu = kq.cau[0].chu, shi = chu.find(x => x[0] === "是");
  thu("是 trong 不是 đọc shì / ㄕˋ (đang ra " + shi[1] + " / " + shi[2] + ")", shi[1] === "shì" && shi[2] === "ㄕˋ");
  thu("是 trong 不是 có trong danh sách chữ cần xem lại", kq.duyet.some(d => d.chu === "是"));
}
// 2. Từ thường gặp vẫn giữ cách đọc đầu tiên của từ điển Đài Loan
{
  const kq = X.xuLy(X.docChu("這是什麼東西？"), td);
  const xi = kq.cau[0].chu.find(x => x[0] === "西");
  thu("西 trong 東西 giữ ˙ㄒㄧ như từ điển (đang ra " + xi[2] + ")", xi[2] === "˙ㄒㄧ");
}
// 3. Bính âm anh viết thì giữ nguyên
{
  const kq = X.xuLy(X.docChu("我不是老師。\nWǒ bú shì lǎoshī.\nTôi không phải giáo viên."), td);
  thu("bính âm anh viết giữ nguyên: " + kq.cau[0].py, kq.cau[0].py.replace(/\s/g, "") === "Wǒbúshìlǎoshī");
  thu("不 ghi chú âm thanh gốc ㄅㄨˋ", kq.cau[0].chu.find(x => x[0] === "不")[2] === "ㄅㄨˋ");
}
// 4. đổi bính âm ra chú âm (dùng khi anh chọn "như anh viết")
thu("pyRaZy('tā') = ㄊㄚ", X.pyRaZy && X.pyRaZy("tā") === "ㄊㄚ");
thu("pyRaZy('me') = ˙ㄇㄜ", X.pyRaZy && X.pyRaZy("me") === "˙ㄇㄜ");
thu("pyRaZy('lǜ') = ㄌㄩˋ", X.pyRaZy && X.pyRaZy("lǜ") === "ㄌㄩˋ");

// 5. File lạ qua AI: chia khúc, đếm lại chữ Hán để bắt chỗ AI làm rơi, xếp thành thẻ, sửa tay
{
  const vao = fs.readFileSync(path.join(goc, "cong-cu", "mau-ai", "vao-10-12.txt"), "utf8");
  const ra = JSON.parse(fs.readFileSync(path.join(goc, "cong-cu", "mau-ai", "ra-10-12.json"), "utf8"));
  const khuc = X.chiaKhuc(vao, 2);
  thu("chia khúc theo số mục: 3 mục, mỗi khúc 2 mục ra 2 khúc (đang ra " + khuc.length + ")", khuc.length === 2 && khuc[1].dong[0].trim() === "12");
  thu("chia khúc không mất dòng nào", khuc.reduce((a, k) => a + k.dong.length, 0) === vao.split("\n").length);
  thu("nhãn 【解釋 / Giải nghĩa】 và dòng 例 không tính là chữ bài", X.hanCua("【解釋 / Giải nghĩa】\n例\n私心").join("") === "私心");
  const ds = JSON.parse(JSON.stringify(ra.the)), rac = X.khopThe(ds, { tu: 0, dong: vao.split("\n") });
  const [a, b, c] = ds.map(t => t._k);
  thu("thẻ 怨恨心 đủ chữ, không vàng (thiếu " + a.thieu + ", thừa " + a.thua + ")", !a.vang && a.thieu === 0);
  thu("thẻ 著急心 đủ chữ, không vàng", !b.vang && b.thieu === 0);
  thu("thẻ 私心 bị AI cắt nửa ví dụ thì tô vàng, thiếu 20 chữ (đang thiếu " + c.thieu + ")", c.vang && c.thieu === 20);
  thu("dòng AI làm rơi được chỉ ra: " + c.roi.map(i => c.dong[i]).join(" | "), c.roi.length === 1 && c.dong[c.roi[0]].startsWith("方便"));
  thu("không có chữ Hán nào nằm ngoài thẻ", rac.length === 0);
  const bai = X.xepAi(ds, td);
  thu("xếp ra 3 thẻ mục đánh số 1-3", bai.muc.length === 3 && bai.muc.map(m => m.so).join() === "1,2,3");
  thu("mỗi thẻ có 3 đoạn đọc: từ, giải nghĩa, ví dụ (" + bai.cau.map(x => x.l).join(",") + ")", bai.cau.length === 9 && bai.cau.slice(0, 3).map(x => x.l).join() === "tu,giai-nghia,vi-du");
  thu("từ của thẻ vào danh sách từ: " + bai.tu.map(x => x.zh).join(" "), bai.tu.map(x => x.zh).join() === "怨恨心,著急心,私心");
  thu("bính âm có trong file giữ nguyên: " + bai.cau[0].py, bai.cau[0].py === "yuàn hèn xīn" || bai.cau[0].py.replace(/\s/g, "") === "yuànhènxīn");
  thu("đoạn đọc nào cũng đủ chú âm cho từng chữ", bai.cau.every(x => x.chu.every(ch => !/\p{Script=Han}/u.test(ch[0]) || ch[2])));
  thu("bỏ emoji 📖 ở đầu ví dụ", !bai.cau[2].zh.includes("📖") && bai.cau[2].zh.startsWith("父母"));
  thu("thẻ 私心 giữ dòng gốc để sửa tay", bai.muc[2].vang && bai.muc[2].goc.length > 0 && !bai.muc[0].vang);
  const vd = bai.cau.findIndex(x => x.m === 2 && x.l === "vi-du");
  const phan = bai.cau.filter(x => x.m === 2).map(x => ({ zh: x.zh, vi: x.vi }));
  phan[2].zh += "方便，不願意為同修或眾生付出，私心便是一堵牆。";
  const sua = X.suaThe(bai, 2, phan, td);
  thu("báo đúng đoạn đã đổi chữ: " + sua.doi, sua.doi.join() === String(vd) && sua.doiTu.length === 0);
  thu("dán phần thiếu vào ví dụ thì hết vàng (còn thiếu " + bai.muc[2].thieu + ")", !bai.muc[2].vang && bai.muc[2].thieu === 0);
  thu("đoạn đã sửa có đánh dấu sửa và đủ chú âm", bai.cau[vd].sua && bai.cau[vd].chu.filter(ch => /\p{Script=Han}/u.test(ch[0])).every(ch => ch[2]));
  thu("đoạn không sửa giữ nguyên", !bai.cau[vd - 1].sua);
  // sửa chữ của từ: danh sách từ vựng đổi theo
  const p2 = bai.cau.filter(x => x.m === 1).map(x => ({ zh: x.zh, vi: x.vi }));
  p2[0].zh = "著急"; p2[0].vi = "Nóng vội";
  const s2 = X.suaThe(bai, 1, p2, td);
  thu("sửa chữ của từ thì từ vựng đổi theo: " + bai.tu[1].zh + " / " + bai.tu[1].vi, bai.tu[1].zh === "著急" && bai.tu[1].vi === "Nóng vội" && s2.doiTu.join() === "1");
  thu("thẻ vốn đủ chữ, sửa xong vẫn không tô vàng", !bai.muc[1].vang);
}

// 7. Chữ dán (copy từ Zalo, Messenger): xuống dòng kiểu Windows, dòng trống, dấu cách thừa vẫn đọc ra đúng câu, giữ bính âm và tiếng Việt
{
  const dan = "你好！我叫小明。\r\nNǐ hǎo! Wǒ jiào Xiǎo Míng.\r\nXin chào! Tôi tên là Tiểu Minh.\r\n\r\n  我最近開始練功。 \r\n\u00a0Gần đây tôi bắt đầu luyện công.\r\n每天早上我都去公園。";
  const kq = X.xuLy(X.docChu(dan), td);
  thu("chữ dán ra 3 câu (đang ra " + kq.cau.length + ")", kq.cau.length === 3);
  thu("câu 1 giữ bính âm anh viết: " + kq.cau[0].py, kq.cau[0].py.replace(/\s/g, "").startsWith("NǐhǎoWǒjiào"));
  thu("câu 2 bỏ dấu cách thừa, giữ tiếng Việt: " + kq.cau[1].zh + " / " + kq.cau[1].vi, kq.cau[1].zh === "我最近開始練功。" && kq.cau[1].vi === "Gần đây tôi bắt đầu luyện công.");
  thu("câu 3 thiếu bính âm thì máy điền: " + kq.cau[2].py, /měi/.test(kq.cau[2].py));
}
// 8. Chữ dán từ khung chat (21/12/2026): dòng giờ nhắn "19:08", chữ gõ nhầm "da'fada3fa" không được coi là tiếng Việt,
//    mỗi dòng chữ Hán là một câu và còn trống tiếng Việt để máy dịch
{
  const dan = "19:05\n張怡君是我的同修\n19:08\n最近北部非常冷，氣溫降到零下 10 度。   張怡君還保持出去練功點\n19:25\n人身難得\n中土難生\n19:28\n我家人都支持da'fada3fa\n我家人都支持大法\n20:03\n請問ni'shinis中國人嗎？hi\n你是中國人嗎？\n20:14\n很幸運得到了大法\nGần đây tôi bắt đầu luyện công.\n21/12/2026 20:15\n請坐\nMoi ngoi";
  const kq = X.xuLy(X.docChu(dan), td);
  const zh = kq.cau.map(c => c.zh);
  thu("mỗi dòng chữ Hán là một câu, dòng gõ dở đã bỏ (cần 8, đang " + kq.cau.length + ": " + zh.join(" | ") + ")", kq.cau.length === 8);
  const rac = kq.cau.filter(c => /\d{1,2}[:\/]\d{2}|da'fada|ni'shinis|^hi$/.test(c.vi));
  thu("không câu nào lấy giờ nhắn hay chữ gõ nhầm làm tiếng Việt: " + rac.map(c => c.zh + "=" + c.vi).join("; "), rac.length === 0);
  thu("dòng gõ dở có câu viết lại đúng ngay sau thì bỏ", !zh.includes("我家人都支持") && !zh.includes("請問中國人嗎？") && zh.includes("我家人都支持大法") && zh.includes("你是中國人嗎？"));
  thu("báo đã bỏ 2 dòng gõ dở: " + kq.bao.filter(b => /gõ dở/.test(b)).join(" / "), kq.bao.some(b => /2 dòng gõ dở/.test(b)));
  thu("câu chưa có tiếng Việt thì để trống cho máy dịch", kq.cau.filter(c => !c.vi).length === 6);
  thu("tiếng Việt thật vẫn giữ: " + kq.cau[6].vi, kq.cau[6].vi === "Gần đây tôi bắt đầu luyện công.");
  thu("tiếng Việt không dấu nhiều chữ vẫn giữ: " + kq.cau[7].vi, kq.cau[7].vi === "Moi ngoi");
  thu("báo đã bỏ dòng giờ nhắn: " + kq.bao.filter(b => /giờ/.test(b)).join(" / "), kq.bao.some(b => /7 dòng giờ/.test(b)));
  thu("thẻ câu không mang dấu nội bộ", kq.cau.every(c => !("go" in c)));
  // dòng gõ nhầm mà dòng sau là câu khác hẳn thì vẫn giữ (bỏ chữ gõ nhầm, giữ đủ chữ Hán)
  const k2 = X.xuLy(X.docChu("請問ni'shinis中國人嗎？hi\n今天很冷"), td);
  thu("gõ nhầm nhưng không có câu viết lại thì giữ: " + k2.cau.map(c => c.zh).join(" | "), k2.cau.length === 2 && k2.cau[0].zh === "請問中國人嗎？" && !k2.cau[0].vi);
}
// 5c. Bảng kiểu từ điển trong Word (số thứ tự | từ | bính âm | nghĩa | câu giải nghĩa): mỗi hàng thành một thẻ, không rơi câu giải nghĩa,
// không lấy số thứ tự làm nghĩa (anh Tuấn báo 25/12/2026: file 84 từ mà bài đọc chỉ ra 2 câu)
{
  const khoi = [
    { k: "bang", hang: [["STT", "生詞", "拼音", "Nghĩa", "解釋"],
      ["1", "妒嫉心", "Dù jí xīn", "Tâm đố kỵ", "心生嫉妒、見不得別人好。\nTâm ghen ghét, đố kỵ."],
      ["8", "恐懼心", "Kǒng jù xīn", "Tâm sợ hãi", "擔憂、害怕。 qù diào \n\n(Tâm lo lắng, khiếp sợ.)"],
      ["9", "貪心", "Tān xīn", "Tâm tham", "貪婪、欲求不滿。\nyù qiú bù mǎn\n(Tâm tham lam.)"],
      ["12", "私心", "Sī xīn , ,z c, s, zh, ch, sh, r +i", "Tư tâm", "自私自利。\nTâm ích kỷ."],
      ["14", "放縱", "Fàng zòng", "Phóng túng", "不克制自己的欲望, Không kiềm chế dục vọng."],
      ["15", "狡辯心", "Jiǎo biàn xīn", "Tâm giảo biện", "找藉口推脫、不願認錯Tâm hay tìm cớ bao biện."]] },
    { k: "dong", t: "第二部分：需要培養的心  xū yào péi yǎng de xīn :  (Phần 2: Những tâm cần vun bồi), j, q, x, y, nü lü  uy ,  nǔ lì , zǒu lù" },
    { k: "bang", hang: [["磨難 /", "Mó nàn", "Ma nạn", "修煉中的考驗。\nKhảo nghiệm trong tu luyện."], ["慈悲", "Cí bēi", "Từ bi", "廣大無私的愛。\nLòng thương yêu rộng lớn.)"], ["同修", "Tóng xiū", "Đồng tu", ""]] },
    { k: "dong", t: "第三部分：例句中補充詞彙 (Phần 3: Từ vựng bổ sung)" }];
  const kq = X.xuLy(khoi, td), muc = kq.muc || [], the = muc.filter(m => m.loai === "muc");
  thu("bảng từ điển: mỗi hàng một thẻ, bỏ hàng tên cột (đang ra " + the.length + ")", the.length === 9 && the[8].so === 9);
  const w = z => kq.tu.find(x => x.zh === z) || {}, giai = z => { const i = kq.cau.findIndex(c => c.zh === z && c.l === "tu"); return i >= 0 && (kq.cau[i + 1] || {}).l === "giai-nghia" ? kq.cau[i + 1] : {}; };
  thu("nghĩa không phải số thứ tự: " + w("妒嫉心").vi, w("妒嫉心").vi === "Tâm đố kỵ" && kq.tu.every(x => !/^\d+$/.test(x.vi)));
  thu("câu giải nghĩa có đủ chữ Hán và tiếng Việt: " + giai("妒嫉心").zh, giai("妒嫉心").zh === "心生嫉妒、見不得別人好。" && giai("妒嫉心").vi === "Tâm ghen ghét, đố kỵ.");
  thu("bính âm viết dở trong ô giải nghĩa không lẫn vào tiếng Việt: " + giai("恐懼心").vi + " | " + giai("貪心").vi, giai("恐懼心").vi === "Tâm lo lắng, khiếp sợ." && giai("貪心").vi === "Tâm tham lam." && giai("貪心").py.split(" ").length === 6);
  thu("ô bính âm có ghi chú thêm vẫn lấy đúng nghĩa: " + w("私心").py + " | " + w("私心").vi, /^sī xīn$/i.test(w("私心").py) && w("私心").vi === "Tư tâm");
  thu("chữ Hán dính liền tiếng Việt vẫn tách được: " + giai("狡辯心").zh, giai("狡辯心").zh === "找藉口推脫、不願認錯" && giai("放縱").zh === "不克制自己的欲望");
  thu("dấu / và ngoặc thừa được dọn: " + (kq.tu[6] || {}).zh + " | " + giai("慈悲").vi, (kq.tu[6] || {}).zh === "磨難" && giai("慈悲").vi === "Lòng thương yêu rộng lớn.");
  const td2 = kq.cau.filter(c => c.l === "tieu-de");
  thu("dòng 第二部分 thành tiêu đề, nghĩa sạch: " + td2.map(c => c.zh + " = " + c.vi).join(" | "), td2.length === 2 && td2[0].zh === "第二部分：需要培養的心" && td2[0].vi === "Phần 2: Những tâm cần vun bồi" && td2[1].zh === "第三部分：例句中補充詞彙" && td2[1].vi === "Phần 3: Từ vựng bổ sung");
  thu("thứ tự như trong file: tiêu đề phần 2 đứng ngay trước 磨難", (kq.cau[kq.cau.indexOf(td2[0]) + 1] || {}).zh === "磨難");
  thu("chỗ bỏ đi thì có báo", kq.bao.some(b => /nǔ lì/.test(b)));
  // chữ Hán trong file phải có đủ trong thẻ (trừ hàng tên cột)
  const goc = khoi.map(b => b.k === "dong" ? b.t : b.hang.filter(h => h[0] !== "STT").flat().join("\n")).join("\n");
  thu("không rơi chữ Hán nào", X.hanCua(goc).sort().join("") === X.hanCua(kq.cau.map(c => c.zh).join("")).sort().join(""));
  // bảng 3 cột quen thuộc giữ nguyên cách cũ
  const k3 = X.xuLy([{ k: "dong", t: "你好。Nǐ hǎo. Xin chào." }, { k: "bang", hang: [["大家", "dàjiā", "mọi người"], ["感謝", "gǎnxiè", "cảm ơn, trang trọng hơn 謝謝"]] }], td);
  thu("bảng 3 cột vẫn là từ vựng như cũ", !k3.muc && k3.cau.length === 1 && k3.tu.length === 2 && k3.tu[1].vi === "cảm ơn, trang trọng hơn 謝謝");
}
// 5d. Câu không có bính âm: từ cổ trong từ điển (中的, 的信) không được chen vào câu thường
for (const [zh, py] of [
  ["修煉中的考驗。", "xiū liàn zhōng de kǎo yàn"], ["堅定的信仰。", "jiān dìng de xìn yǎng"], ["他的目的的確好。", "tā de mù dì dí què hǎo"],
  ["不再執著。", "bù zài zhí zhuó"], ["為他人犧牲。", "wèi tā rén xī shēng"], ["只為自己。", "zhǐ wèi zì jǐ"], ["我認為他好。", "wǒ rèn wéi tā hǎo"], ["成為大家。", "chéng wéi dà jiā"],
  ["得到大法。", "dé dào dà fǎ"], ["我看得到。", "wǒ kàn de dào"],
  ["大家好。", "dà jiā hǎo"], ["那個很便宜。", "nà ge hěn pián yi"], ["他在那裡。", "tā zài nà lǐ"], ["那些人那樣好。", "nà xiē rén nà yàng hǎo"]]) {
  const ra = X.xuLy(X.docChu(zh), td).cau[0].chu.map(x => x[1]).filter(Boolean).join(" ");
  thu(zh + " đọc " + py + (ra === py ? "" : " (đang ra " + ra + ")"), ra === py);
}

// 5e. Bảng 3 cột mà các hàng là câu (Google Doc 25/12/2026): phải vào Bài đọc, không chỉ nằm ở Từ vựng
{
  const am = c => c.chu.map(x => x[1]).filter(Boolean).join(" ");
  const b1 = { k: "bang", hang: [["Tiếng Trung", "Pinyin", "Tiếng Việt"], ["你們吃晚飯了嗎？", "Nǐmen chī wǎnfàn le ma?", "Mọi người ăn cơm tối chưa?"], ["同修", "tóngxiū", "Đồng tu"],
    ["我們都是大法弟子", "Wǒmen dōu shì dàfǎ dìzǐ", "Chúng ta đều là đệ tử Đại Pháp"], ["一共，總共", "yīgòng, zǒnggòng", "Tổng cộng"],
    ["這裡一共有 6 個學生和一個老師", "Zhèlǐ yīgòng yǒu liù gè xuéshēng hé yīgè lǎoshī", "Ở đây tổng cộng có 6 học sinh và một giáo viên"], ["我寫好了", "Wǒ xiě hǎo le", "Tôi viết xong rồi"],
    ["今天上學遲到，是因為我沒有把握時間。", "Jīntiān shàngxué chídào, shì yīnwèi wǒ méiyǒu bǎwò shíjiān.", "Hôm nay đi học muộn là vì tôi không nắm bắt tốt thời gian."]] };
  const k1 = X.xuLy([{ k: "dong", t: "" }, b1], td);
  thu("bảng câu: đủ 7 hàng vào Bài đọc, đúng thứ tự (đang ra " + k1.cau.length + ")", k1.cau.map(c => c.zh).join("|") === b1.hang.slice(1).map(h => h[0]).join("|"));
  thu("bảng câu: từ ngắn có thêm trong Từ vựng, câu thì không (" + k1.tu.map(c => c.zh).join("|") + ")", k1.tu.map(c => c.zh).join("|") === "同修|一共，總共");
  thu("bảng câu: không thành thẻ từ điển, nghĩa giữ nguyên", !k1.muc && k1.cau[0] && k1.cau[0].vi === "Mọi người ăn cơm tối chưa?");
  const so = k1.cau.concat(k1.tu).find(c => /6/.test(c.zh));
  thu("số 6 trong câu không làm lệch bính âm (" + am(so) + ")", am(so) === "zhè lǐ yī gòng yǒu gè xué shēng hé yī gè lǎo shī" && so.vi.startsWith("Ở đây"));

  const b2 = [{ k: "bang", hang: [["Tiếng Trung", "Pinyin", "Dịch nghĩa tiếng Việt"], ["修煉真的不容易。", "Xiūliàn zhēn de bù róngyì.", "Tu luyện thực sự không dễ dàng."],
    ["沒注意到，", "méi zhùyì dào,", "không chú ý tới,"], ["最近實在忙得天昏地暗，", "Zuìjìn shízài máng de tiānhūndìàn,", "Dạo này thực sự bận rộn,"]] },
    { k: "dong", t: "2. Hai thành ngữ" }, { k: "bang", hang: [["Tiếng Trung", "Pinyin", "Dịch nghĩa tiếng Việt"], ["順其自然", "shùn qí zìrán", "Thuận theo tự nhiên"], ["飲水思源", "yǐn shuǐ sī yuán", "Uống nước nhớ nguồn"]] }];
  const k2 = X.xuLy(b2, td);
  thu("bảng câu giữ dấu câu của thầy (" + k2.cau.map(c => c.zh).join("|") + ")", k2.cau.map(c => c.zh).join("|") === "修煉真的不容易。|沒注意到，|最近實在忙得天昏地暗，");
  thu("bảng thành ngữ vào Từ vựng (" + k2.tu.map(c => c.zh).join("|") + ")", k2.tu.map(c => c.zh).join("|") === "順其自然|飲水思源");
  thu("dòng \"2. Hai thành ngữ\" là tên mục, không báo là dòng thừa", !k2.bao.some(x => /không gắn được/.test(x)));
  const tt = k2.cau.concat(k2.tu).find(c => /天昏地暗/.test(c.zh));
  thu("tiānhūndìàn thiếu dấu cách âm vẫn đọc được (" + am(tt) + " | " + tt.vi + ")", am(tt) === "zuì jìn shí zài máng de tiān hūn dì àn" && !tt.py_may && tt.vi === "Dạo này thực sự bận rộn,");
  // bính âm trong ô thiếu chữ: không được lấy làm nghĩa
  const k3 = X.xuLy([{ k: "bang", hang: [["同修們好", "tóngxiū hǎo", "Chào các đồng tu"]] }], td).tu[0];
  thu("bính âm thiếu chữ không bị lấy làm nghĩa (" + k3.vi + ")", k3.vi === "Chào các đồng tu");
  // bảng toàn từ: vẫn chỉ là từ vựng
  const k4 = X.xuLy([{ k: "dong", t: "我是學生。" }, { k: "bang", hang: [["同修", "tóngxiū", "Đồng tu"], ["大法弟子，", "dàfǎ dìzǐ", "Đệ tử Đại Pháp"], ["越南人", "Yuènán rén", "Người Việt"]] }], td);
  thu("bảng toàn từ vẫn chỉ ở Từ vựng", k4.cau.length === 1 && k4.tu.length === 3);
}

// 5g. Bài chữ giản thể: máy đổi sang phồn thể, chỗ chưa chắc thì hỏi lại; bài phồn thể không bị đụng tới
{
  const tg = X.TuDien(fs.readFileSync(path.join(goc, "app", "tu-dien", "tw.txt"), "utf8"));
  if (X.napGianPhon) X.napGianPhon(tg, fs.readFileSync(path.join(goc, "app", "tu-dien", "gian-phon.txt"), "utf8"));
  const bang = h => X.xuLy([{ k: "bang", hang: h.map((r, i) => [String(i + 1), ...r]) }], tg);
  const doi = q => q.duyet.filter(d => d.ly_do === "doi_chu");
  const g1 = bang([["Bạn khỏe không?", "你好吗？", "Nǐ hǎo ma?"], ["Chị ấy ở trong nhà.", "她在家里。", "Tā zài jiā lǐ."], ["Tóc cô giáo dài.", "老师的头发很长。", "Lǎoshī de tóufa hěn cháng."],
    ["Ngày kia tôi gửi thư.", "后天我发一封信。", "Hòutiān wǒ fā yì fēng xìn."], ["Tôi muốn ăn mì.", "我想吃面条。", "Wǒ xiǎng chī miàntiáo."], ["Có một con mèo.", "这里有一只猫。", "Zhèlǐ yǒu yì zhī māo."], ["Bây giờ 8 giờ.", "现在八点钟。", "Xiànzài bā diǎn zhōng."]]);
  thu("bài giản thể đổi sang phồn thể đúng chữ (đang ra " + g1.cau.map(c => c.zh).join("|") + ")", g1.cau.map(c => c.zh).join("|") === "你好嗎？|她在家裡。|老師的頭髮很長。|後天我發一封信。|我想吃麵條。|這裡有一隻貓。|現在八點鐘。");
  thu("đổi chữ rồi vẫn giữ bính âm trong file, chú âm theo chữ mới", g1.cau[0].py === "Nǐ hǎo ma" && g1.cau[0].chu[2][0] === "嗎" && g1.cau[0].chu[2][2] === "˙ㄇㄚ" && !g1.cau[0].py_may);
  thu("giữ lại câu gốc để anh so, có lời báo máy đổi", g1.cau[0]._gian === "你好吗？" && g1.bao.some(b => /máy đổi/.test(b)) && !g1.bao.some(b => /xem lại file gốc/.test(b)));
  thu("bính âm hay từ quen đã rõ thì không hỏi", doi(g1).length === 0);
  // hai chữ đứng cạnh nhau nhưng thuộc hai từ khác nhau: không được ghép nhầm (一家|什么 không phải 傢什, 外面|人 không phải 麵人)
  const g3 = X.xuLy(X.docChu("你们的是一家什么公司？\n外面人很多。\n里面条件很好。\n那只能这样。\n学校规定制度。\n他拿着书。\n中文系有很多学生。"), tg);
  thu("không ghép nhầm chữ qua hai từ (" + g3.cau.map(c => c.zh).join("") + ")", g3.cau.map(c => c.zh).join("") === "你們的是一家什麼公司？外面人很多。裡面條件很好。那只能這樣。學校規定制度。他拿著書。中文系有很多學生。");
  // 兒 đọc dính: "nǎr" là hai chữ 哪兒, vẫn là bính âm của file
  const g4 = bang([["Đi đâu?", "昨天你的姐姐去哪儿？", "Zuótiān nǐ de jiějie qù nǎr?"], ["Uống trà", "我要喝点儿热茶。", "Wǒ yào hē diǎnr rè chá."], ["Ở đâu", "你住在哪儿/你住哪儿/", "Nǐ zhù zài nǎr/nǐ zhù nǎr/"]]);
  thu("nǎr, diǎnr vẫn là bính âm của file (" + g4.cau.map(c => c.py + (c.py_may ? " [máy]" : "")).join(" | ") + ")", g4.cau.every(c => !c.py_may && c.chu.some(x => x[0] === "兒" && x[1] === "r")) && !g4.bao.some(b => /phát âm/.test(b)));
  // bính âm trong file viết cho câu khác: báo một lần, không hỏi từng chữ
  const g5 = bang([["Rẽ phải", "到第一个红绿灯就往右拐，走路大概五分钟就到。", "Dào dì yí ge shízì lùkǒu jiù wǎng yòu guǎi, zǒulù dàgài wǔ fēnzhōng jiù dào."], ["Mệt", "今天我的工作很忙。", "Jīntiān wǒ de gōngzuò hěn lèi."]]);
  thu("bính âm lệch cả câu: máy điền lại, báo một dòng; lệch một chữ thì vẫn hỏi", g5.duyet.filter(d => d.ly_do === "lech").length === 1 && g5.cau[0].py_may && g5.bao.some(b => /bính âm.*không khớp/i.test(b) && /紅綠燈/.test(b)));
  // bính âm viết nhầm hẳn sang chữ khác (忙 mà ghi lèi): sửa theo chữ Hán, báo lại, vẫn cho chọn về như file
  thu("忙 ghi nhầm lèi: bính âm sửa thành máng theo chữ Hán (" + g5.cau[1].py + ")", g5.cau[1].py === "Jīn tiān wǒ de gōng zuò hěn máng" && g5.cau[1].chu[7].join() === "忙,máng,ㄇㄤˊ" && !g5.cau[1].py_may);
  thu("có báo một dòng nói rõ đã sửa chữ nào", g5.bao.some(b => /忙 lèi → máng/.test(b)));
  const g6 = bang([["Rác", "这里有垃圾。", "Zhèlǐ yǒu lājī."], ["Bận", "忙吗？", "Lèi ma?"], ["Đi đâu", "你去哪儿很忙？", "Nǐ qù nǎr hěn lèi?"]]);
  thu("垃圾 đọc lājī (cách đọc của Trung Quốc) thì giữ như file, chú âm theo Đài Loan", g6.cau[0].py === "Zhè lǐ yǒu lā jī" && g6.cau[0].chu[3][2] === "ㄌㄜˋ" && !g6.duyet.some(d => d.sua && /[垃圾]/.test(d.chu)));
  thu("sửa bính âm giữ chữ hoa đầu câu; câu có nǎr sửa đúng chỗ (" + g6.cau.slice(1).map(c => c.py).join(" | ") + ")", g6.cau.slice(1).map(c => c.py).join("|") === "Máng ma|Nǐ qù nǎ r hěn máng");
  if (X.chonAm) {
    const d = g6.duyet.find(d => d.sua && d.muc === 2), m = JSON.parse(JSON.stringify(g6.cau[2]));
    X.chonAm(m, d, X.pyRaZy("lèi")); const ve = m.py + "," + m.chu[d.vi_tri][2]; X.chonAm(m, d, "ㄇㄤˊ");
    thu("chọn lại như file rồi chọn theo chữ Hán: bính âm và chú âm đi cùng nhau", ve === "Nǐ qù nǎ r hěn lèi,ㄌㄟˋ" && m.py === "Nǐ qù nǎ r hěn máng" && m.chu[d.vi_tri][1] === "máng");
    const l = g6.duyet.find(d => d.ly_do === "lech" && d.muc === 0), n = JSON.parse(JSON.stringify(g6.cau[0])); X.chonAm(n, l, X.pyRaZy(l.py_thay));
    thu("垃圾: đổi chú âm thì bính âm trong file không bị đụng", n.py === "Zhè lǐ yǒu lā jī");
  } else thu("có hàm chọn lại cách đọc", false);
  // không có bính âm: chữ 发 đứng riêng không biết là 發 hay 髮
  const g2 = X.xuLy(X.docChu("妈妈说他要发。\n你们学习汉语吗？"), tg), h2 = doi(g2);
  thu("chữ chưa chắc thì vào danh sách xem lại, có cả hai chữ để chọn", h2.length === 1 && h2[0].goc === "发" && h2[0].chon.slice(0, 2).join("") === "發髮" && g2.cau[0].zh === "媽媽說他要發。");
  if (X.chonChu) {
    const m = g2.cau[0], khac = X.chonChu(m, h2[0].vi_tri, "髮", tg);
    thu("anh chọn chữ khác: đổi cả chữ, chú âm, bính âm và báo phải thu lại giọng", khac && m.zh === "媽媽說他要髮。" && m.chu[5][2] === "ㄈㄚˇ" && m.chu[5][1] === "fǎ");
  }
  const cu = [["Đồng tu", "同修", "tóngxiū"], ["Sau hoàng hậu", "皇后在那里說話。", "Huánghòu zài nàlǐ shuōhuà."], ["Hai dặm", "他走了二里路，很高興。", "Tā zǒule èr lǐ lù, hěn gāoxìng."], ["Đài Loan", "我在台灣學中文，朋友都是同修。", "Wǒ zài Táiwān xué Zhōngwén, péngyou dōu shì tóngxiū."]];
  thu("bài phồn thể giữ nguyên từng chữ", bang(cu).cau.map(c => c.zh).join("|") === cu.map(r => r[1]).join("|") && !bang(cu).bao.some(b => /đổi/.test(b)));
  const le = bang(cu.concat([["Họ nói", "他们在皇后那里說話。", ""], ["a", "我們都在這裡學習中文。", ""], ["b", "今天天氣很好。", ""]]));
  thu("bài phồn thể lẫn một chữ giản thể: chỉ đổi đúng chữ đó", le.cau.some(c => c.zh === "他們在皇后那里說話。") && le.bao.some(b => /们/.test(b) && /đổi/.test(b)));
  // đường AI
  const ai = X.xepAi([{ loai: "muc", phan: [{ loai: "tu", zh: "学习", py: "xuéxí", vi: "Học" }, { loai: "vi-du", zh: "我们学习汉语。", py: "", vi: "" }] }], tg);
  thu("thẻ AI cũng đổi sang phồn thể", ai.cau.map(c => c.zh).join("|") === "學習|我們學習漢語。" && ai.tu[0].zh === "學習");
}
// 5h. PDF có kẻ bảng: đọc thẳng theo ô, hàng bị ngắt sang trang sau thì nối lại; nhận loại file theo ruột, không theo tên
{
  const loai = X.loaiFile || (() => "");
  const b = s => new Uint8Array([...s].map(c => c.charCodeAt(0))).buffer;
  thu("nhận ra PDF, Word, Word đời cũ theo ruột file", loai(b("%PDF-1.7 abc")) === "pdf" && loai(b("PK\x03\x04abcd")) === "docx" && loai(b("\xd0\xcf\x11\xe0abcd")) === "doc" && !loai(b("xin chao cac ban")));
  // trang giả: 4 cột tại x = 40, 80, 260, 430, 610; mỗi hàng cao 40
  const X4 = [40, 80, 260, 430, 610];
  const trang = (hang, ngoai) => {
    const chu = [], ke = [];
    hang.forEach((r, i) => {
      const y = 800 - i * 40;
      X4.slice(0, 4).forEach((x, j) => { ke.push([x, y, X4[j + 1], y], [x, y - 40, X4[j + 1], y - 40]); r[j].split("\n").forEach((t, k) => t && chu.push({ t, x: x + 4, y: y - 14 - k * 15, w: 30, h: 12 })); });
      X4.forEach(x => ke.push([x, y, x, y - 40]));
    });
    (ngoai || []).forEach(o => chu.push(o));
    return { chu, ke };
  };
  const t1 = trang([["1", "Bạn khỏe\nkhông?", "你爸爸媽媽身體\n好嗎？", "Nǐ bàba māma\nshēntǐ hǎo ma?"], ["2", "Tôi rất tốt.", "我很好。", "Wǒ hěn hǎo."], ["1\n0", "Ở nhà xem", "我們都在家看電視。", "Wǒmen dōu"]], [{ t: "Bài đọc số 5", x: 40, y: 820, w: 60, h: 12 }]);
  const t2 = trang([["", "tivi.", "", "zàijiā kàn diànshì."], ["11", "Hôm nay thứ hai.", "今天星期一。", "Jīntiān xīngqī yī."]]);
  const k = X.bangPdf ? X.bangPdf([t1, t2]) : null, h = k ? k.filter(x => x.k === "bang").flatMap(x => x.hang) : [];
  thu("PDF có bảng ra đúng từng hàng, nối hàng ngắt trang", JSON.stringify(h) === JSON.stringify([["1", "Bạn khỏe không?", "你爸爸媽媽身體好嗎？", "Nǐ bàba māma shēntǐ hǎo ma?"], ["2", "Tôi rất tốt.", "我很好。", "Wǒ hěn hǎo."], ["10", "Ở nhà xem tivi.", "我們都在家看電視。", "Wǒmen dōu zàijiā kàn diànshì."], ["11", "Hôm nay thứ hai.", "今天星期一。", "Jīntiān xīngqī yī."]]));
  thu("PDF không kẻ bảng thì trả rỗng để đi đường AI như trước", !!X.bangPdf && X.bangPdf([{ chu: t1.chu, ke: [] }]) === null);
}

// 5i. Chữ đọc từ ảnh: dòng "chữ Hán | nghĩa" là bảng từ vựng (có khi hai nửa bảng nằm chung một dòng), không lẫn dấu / → 例： vào câu
{
  const anh = `學法時注意的幾個事項
MỘT SỐ ĐIỀU CẦN CHÚ Ý KHI HỌC PHÁP
學法時一定要端正姿勢，靜心學法。
Khi học Pháp nhất định phải giữ tư thế ngay ngắn, tĩnh tâm học Pháp.
盡量不要遲到，手機關閉或設置震動。
Cố gắng đừng đến muộn, điện thoại tắt hoặc để chế độ rung.
不要讀得太快，不要搶字，也不要漏字。
Không đọc quá nhanh, không đọc chen chữ, cũng không bỏ sót chữ.
提前調好話筒音量，讀法時聲音要明亮。
Điều chỉnh micro trước, khi đọc Pháp giọng phải rõ ràng.
精力集中，不要老犯困，突破這個狀態。
Tập trung tinh thần, đừng hay buồn ngủ, đột phá trạng thái này.
珍惜當地的學法交流環境。
Trân quý môi trường học Pháp giao lưu tại địa phương.
核心詞彙 / TỪ VỰNG TRỌNG ĐIỂM
學法 | học Pháp | 話筒 | micro
端正姿勢 | giữ tư thế ngay ngắn | 音量 | âm lượng
靜心 | tĩnh tâm | 明亮 | rõ ràng
敬師敬法 | kính Sư, kính Pháp | 精力集中 | tập trung tinh thần
遲到 | đến muộn | 犯困 | buồn ngủ
震動 / 靜音 | chế độ rung / im lặng | 突破 | đột phá
搶字 | đọc chen / chạy chữ | 交流環境 | môi trường giao lưu
漏字 | bỏ sót chữ | 共同精進 | cùng nhau tinh tấn
實用句型 / MẪU CÂU
學法時，一定要…… → Khi học Pháp, nhất định phải...
例：學法時，一定要端正姿勢。
盡量不要…… → Cố gắng đừng...
例：學法時盡量不要遲到。
不要……也不要…… → Đừng... cũng đừng...
例：不要搶字，也不要漏字。
靜心學法・共同精進
Tĩnh tâm học Pháp · Cùng nhau tinh tấn`;
  const q = X.xuLy(X.docChu(anh), td);
  thu("trang ảnh: 16 từ vựng, nửa trái trước nửa phải sau (" + q.tu.map(w => w.zh).join(" ") + ")", q.tu.map(w => w.zh).join(" ") === "學法 端正姿勢 靜心 敬師敬法 遲到 震動 / 靜音 搶字 漏字 話筒 音量 明亮 精力集中 犯困 突破 交流環境 共同精進");
  thu("trang ảnh: từ nào cũng có nghĩa đúng", q.tu.every(w => w.vi) && q.tu[8].vi === "micro" && q.tu[3].vi === "kính Sư, kính Pháp" && q.tu[5].vi === "chế độ rung / im lặng" && q.tu[15].vi === "cùng nhau tinh tấn");
  thu("trang ảnh: câu giữ đủ, có nghĩa, không dính dấu / → 例：", q.cau.length === 16 && q.cau[1].zh === "學法時一定要端正姿勢，靜心學法。" && /^Khi học Pháp nhất định/.test(q.cau[1].vi) && !q.cau.some(c => /[\/→|]|^例/.test(c.zh)) && !q.bao.some(b => /gõ dở|gõ nhầm/.test(b)));
  const b3 = X.xuLy(X.docChu("| 漢字 | 拼音 | 越文 |\n|---|---|---|\n| 學法 | xuéfǎ | học Pháp |\n| 靜心 | jìngxīn | tĩnh tâm |"), td);
  thu("bảng có cột bính âm (cả kiểu dán từ nơi khác) cũng đọc được", b3.tu.map(w => w.zh + "=" + w.py + "=" + w.vi).join(";") === "學法=xué fǎ=học Pháp;靜心=jìng xīn=tĩnh tâm" && !b3.tu.some(w => w.py_may) && b3.cau.length === 0);
}

// 5k. Gộp nhiều nguồn (link, file, chữ dán) vào một buổi: nối theo thứ tự, số thứ tự các chỗ cần xem vẫn trỏ đúng, từ trùng chỉ giữ một
{
  const n1 = X.xuLy(X.docChu("我們在這裡學法。\n學法 | học Pháp\n靜心 | tĩnh tâm"), td);
  const n2 = X.xuLy([{ k: "bang", hang: [["同修", "tóngxiū", "Đồng tu", "我們都是同修。 Wǒmen dōu shì tóngxiū. Chúng tôi đều là đồng tu."], ["精進", "jīngjìn", "Tinh tấn", "大家要精進。 Dàjiā yào jīngjìn. Mọi người phải tinh tấn."]] }], td);
  const n3 = X.xuLy(X.docChu("他長得很高。\n靜心 | tĩnh tâm\n長 | dài"), td);
  const g = X.gopBai ? X.gopBai([n1, n2, n3]) : { cau: [], tu: [], duyet: [], bao: [] };
  thu("gộp: đủ câu theo thứ tự nguồn (" + g.cau.length + ")", g.cau.length === n1.cau.length + n2.cau.length + n3.cau.length && g.cau[0].zh === "我們在這裡學法。" && g.cau[g.cau.length - 1].zh === "他長得很高。");
  thu("gộp: từ trùng chỉ giữ một (" + g.tu.map(w => w.zh).join(" ") + ")", g.tu.map(w => w.zh).join(" ") === "學法 靜心 同修 精進 長");
  const tro = d => (d.phan === "tu" ? g.tu : g.cau)[d.muc];
  thu("gộp: chỗ cần xem lại vẫn trỏ đúng chữ", g.duyet.length > 0 && g.duyet.every(d => tro(d) && tro(d).chu[d.vi_tri][0] === d.chu) && g.duyet.some(d => d.chu === "長" && d.phan === "tu"));
  thu("gộp bài có thẻ với bài thường: câu thường thành thẻ câu, số thẻ đếm liền", !!g.muc && g.cau.every(c => g.muc[c.m]) && g.muc[0].loai === "cau" && g.muc.filter(m => m.so).map(m => m.so).join() === "1,2");
  const h = X.gopBai ? X.gopBai([n1, n3]) : {};
  thu("gộp bài thường với nhau thì không sinh thẻ; một nguồn thì giữ nguyên", h.cau && !h.muc && X.gopBai([n1]) === n1);
}

// 5l. Nhận ảnh theo ruột file
{
  const b = (...x) => new Uint8Array([...x.flatMap(y => typeof y === "string" ? [...y].map(c => c.charCodeAt(0)) : y), ...new Array(20).fill(0)]).buffer;
  thu("nhận ảnh JPG, PNG, WEBP, HEIC theo ruột file", [b(0xff, 0xd8, 0xff), b(0x89, "PNG"), b("RIFF", 1, 10, 13, 4, "WEBP"), b(0, 0, 0, 24, "ftypheic")].every(x => X.loaiFile(x) === "anh"));
  thu("PDF, Word, file lạ không nhầm thành ảnh", X.loaiFile(b("%PDF-1.7")) === "pdf" && X.loaiFile(b("PK", 3, 4)) === "docx" && X.loaiFile(b("hello")) === "");
}

// 6. Dấu phiên bản trong app/index.html phải khớp các file phần quản lý, không thì iPad dùng bản cũ đang giữ trong bộ nhớ đệm
{
  const { createHash } = await import("crypto");
  const dau = f => createHash("md5").update(fs.readFileSync(path.join(goc, "app", f))).digest("hex").slice(0, 4);
  const can = ["quan-ly.js", "xu-ly.js", "tu-dien/tw.txt", "tu-dien/gian-phon.txt", "ghi-am.js", "ghi-mp3.js", "thu-vien/lame.min.js"].map(dau).join("");
  const co = (fs.readFileSync(path.join(goc, "app", "index.html"), "utf8").match(/TAPDOC_PB="([^"]*)"/) || [])[1];
  thu("dấu phiên bản trong index.html khớp file (cần " + can + ", đang " + co + "; chạy: python3 cong-cu/nap-buoi.py --chi-index)", co === can);
}

console.log(hong ? `${hong} chỗ SAI` : "Tất cả đúng");
process.exit(hong ? 1 : 0);
