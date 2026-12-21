// Điền chú âm Đài Loan (tra từ điển, thanh gốc như sách) vào một bài đã nạp: app/data/<ma>.js.
// Không đổi chữ, bính âm, tiếng Việt hay tiếng đọc; chỉ thêm ô thứ 3 vào mỗi chữ: ["字","zì","ㄗˋ"].
// Dùng: node cong-cu/them-chu-am.mjs b1
import fs from "fs"; import path from "path"; import vm from "vm"; import { createRequire } from "module";
const goc = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const X = createRequire(import.meta.url)(path.join(goc, "app", "xu-ly.js"));
const td = X.TuDien(fs.readFileSync(path.join(goc, "app", "tu-dien", "tw.txt"), "utf8"));
const ma = process.argv[2], f = path.join(goc, "app", "data", ma + ".js");
const ctx = {}; ctx.window = ctx; vm.runInNewContext(fs.readFileSync(f, "utf8"), ctx);
const bai = ctx.TAPDOC[ma]; let duyet = 0;
for (const phan of ["cau", "tu"]) for (const m of bai[phan] || []) {
  const r = X.dienAm({ zh: m.zh, chu: m.chu }, td);
  m.chu = r.chu; duyet += r.duyet.length;
  r.duyet.forEach(d => console.log(`  ${phan} ${d.chu} ${d.py_thay || ""} -> ${d.zy} (${d.ly_do})`));
}
fs.writeFileSync(f, "window.TAPDOC=window.TAPDOC||{};TAPDOC[" + JSON.stringify(ma) + "]=" + JSON.stringify(bai) + ";\n");
console.log(`Xong ${ma}: ${duyet} chỗ thầy nên xem lại`);
