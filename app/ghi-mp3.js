/* Chạy ở luồng riêng: đổi tiếng vừa ghi thành MP3 để máy nào trong lớp cũng nghe được (iPhone không mở được file ghi của Chrome đời cũ
   và ngược lại). Dùng LAME (lame.sourceforge.net) qua lamejs 1.2.1, giấy phép LGPL, file nguyên bản trong thu-vien/. */
importScripts("thu-vien/lame.min.js");
onmessage = function (e) {
  var f = e.data.pcm, bo = new lamejs.Mp3Encoder(1, e.data.hz, 48), ra = [], K = 1152 * 40;
  for (var i = 0; i < f.length; i += K) {
    var n = Math.min(K, f.length - i), s = new Int16Array(n);
    for (var j = 0; j < n; j++) { var v = f[i + j]; s[j] = v > 1 ? 32767 : v < -1 ? -32768 : v * 32767; }
    var b = bo.encodeBuffer(s); if (b.length) ra.push(new Uint8Array(b));
    postMessage({ tien: (i + n) / f.length });
  }
  var c = bo.flush(); if (c.length) ra.push(new Uint8Array(c));
  postMessage({ mp3: new Blob(ra, { type: "audio/mpeg" }) });
};
