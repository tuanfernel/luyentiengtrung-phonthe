// In kịch bản đọc (JSON) cho nap-buoi.py, để công cụ và app đọc y như nhau.
// stdin: { ds, giong, loai: "cau" | "tu", bai: { cau, muc, tu }, cham }  ->  stdout: { nhip, khuc: [{ ds, noi, ssml }] }
import fs from "node:fs";
import { createRequire } from "node:module";
const X = createRequire(import.meta.url)("../app/xu-ly.js"), v = JSON.parse(fs.readFileSync(0, "utf8"));
process.stdout.write(JSON.stringify({ nhip: X.NHIP, khuc: X.kichBan(v.ds, v.giong, v.loai, v.loai === "cau" ? X.nghiDai(v.bai) : null, v.cham, (v.bai.tu || []).map(w => w.zh)) }));
