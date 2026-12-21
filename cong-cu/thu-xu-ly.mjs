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

console.log(hong ? `${hong} chỗ SAI` : "Tất cả đúng");
process.exit(hong ? 1 : 0);
