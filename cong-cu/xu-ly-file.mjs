// Chạy bộ xử lý của app (app/xu-ly.js) trên một file Word bằng node, ra JSON cho nap-buoi.py --json.
// Dùng: node cong-cu/xu-ly-file.mjs <file.docx | file.txt> <ra.json>
import fs from "fs"; import path from "path"; import { createRequire } from "module";
const goc = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const X = createRequire(import.meta.url)(path.join(goc, "app", "xu-ly.js"));
const [vao, ra] = process.argv.slice(2);
const td = X.TuDien(fs.readFileSync(path.join(goc, "app", "tu-dien", "tw.txt"), "utf8"));
const buf = fs.readFileSync(vao);
const khoi = /\.docx$/i.test(vao) ? await X.docDocx(buf) : X.docChu(buf.toString("utf8"));
const kq = X.xuLy(khoi, td);
fs.writeFileSync(ra, JSON.stringify(kq, null, 1));
console.log(`${kq.cau.length} câu, ${kq.tu.length} từ, ${kq.duyet.length} chỗ thầy xem lại, ${kq.bao.length} lời báo`);
kq.bao.forEach(b => console.log("  - " + b));
