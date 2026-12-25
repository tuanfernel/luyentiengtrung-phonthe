// Chạy bộ xử lý của app (app/xu-ly.js) trên một file Word (hay file chữ) bằng node, ra JSON cho nap-buoi.py --json.
// Dùng: node cong-cu/xu-ly-file.mjs <file.docx | file.txt> <ra.json>
import fs from "fs"; import path from "path"; import { createRequire } from "module";
const goc = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const X = createRequire(import.meta.url)(path.join(goc, "app", "xu-ly.js"));
const [vao, ra] = process.argv.slice(2);
const doc = f => fs.readFileSync(path.join(goc, "app", "tu-dien", f), "utf8");
const td = X.napGianPhon(X.TuDien(doc("tw.txt")), doc("gian-phon.txt"));
const buf = fs.readFileSync(vao);
const loai = X.loaiFile(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
if (loai && loai !== "docx") throw new Error("Công cụ này chỉ đọc file Word (.docx) và file chữ. PDF, ảnh thì nạp trong app.");
const khoi = loai === "docx" ? await X.docDocx(buf) : X.docChu(buf.toString("utf8"));
const kq = X.xuLy(khoi, td);
fs.writeFileSync(ra, JSON.stringify(kq, null, 1));
console.log(`${kq.cau.length} câu, ${kq.tu.length} từ, ${kq.duyet.length} chỗ cần xem lại, ${kq.bao.length} lời báo`);
kq.bao.forEach(b => console.log("  - " + b));
