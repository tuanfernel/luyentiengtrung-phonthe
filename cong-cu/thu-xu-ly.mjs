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
// 6. Dấu phiên bản trong app/index.html phải khớp các file phần quản lý, không thì iPad dùng bản cũ đang giữ trong bộ nhớ đệm
{
  const { createHash } = await import("crypto");
  const dau = f => createHash("md5").update(fs.readFileSync(path.join(goc, "app", f))).digest("hex").slice(0, 4);
  const can = ["quan-ly.js", "xu-ly.js", "tu-dien/tw.txt", "ghi-am.js", "ghi-mp3.js", "thu-vien/lame.min.js"].map(dau).join("");
  const co = (fs.readFileSync(path.join(goc, "app", "index.html"), "utf8").match(/TAPDOC_PB="([^"]*)"/) || [])[1];
  thu("dấu phiên bản trong index.html khớp file (cần " + can + ", đang " + co + "; chạy: python3 cong-cu/nap-buoi.py --chi-index)", co === can);
}

console.log(hong ? `${hong} chỗ SAI` : "Tất cả đúng");
process.exit(hong ? 1 : 0);
