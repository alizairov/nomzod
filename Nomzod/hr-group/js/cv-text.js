/* Rezyume faylidan matn olish (brauzerning o'zida, hech qayerga yuborilmaydi).
   window.NomzodCvText.extract(blob, name) -> Promise<{ state: 'matn' | 'fayl', text }>
   'fayl' — matn o'qilmadi (rasm, .doc, skaner-PDF, buzuq fayl): faylni chatga biriktirish kerak.
   PDF — hr-group/vendor/ ichidagi pdf.js (faqat kerak bo'lganda yuklanadi), DOCX — zip'dan word/document.xml. */
(function () {
  'use strict';
  var BASE = (document.currentScript && document.currentScript.src) || new URL('js/cv-text.js', location.href).href;
  var MIN_CHARS = 200, MAX_CHARS = 60000, MAX_PAGES = 30, MAX_XML = 20 * 1024 * 1024, TIMEOUT = 30000;
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

  function tidy(s) {
    return String(s).replace(/\u0000/g, '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---------- PDF ---------- */
  var pdfLib = null;
  function loadPdf() {
    if (!pdfLib) {
      pdfLib = import(new URL('../vendor/pdf.min.mjs', BASE).href).then(function (m) {
        m.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', BASE).href;
        return m;
      });
      pdfLib.catch(function () { pdfLib = null; }); // tarmoq xatosidan keyin qayta urinish mumkin
    }
    return pdfLib;
  }
  function pageText(items) {
    var out = '', y = null;
    items.forEach(function (it) {
      if (typeof it.str !== 'string') return;
      var iy = it.transform[5];
      // y sezilarli o'zgarsa — yangi qator
      if (it.str && y !== null && Math.abs(iy - y) > Math.max(2, (it.height || 0) * 0.5) && out && out.slice(-1) !== '\n') out += '\n';
      out += it.str;
      if (it.str) y = iy;
      if (it.hasEOL && out.slice(-1) !== '\n') out += '\n';
    });
    return out.trim();
  }
  function fromPdf(buf) {
    return loadPdf().then(function (lib) {
      var task = lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false });
      var pages = [], len = 0, timer;
      var work = task.promise.then(function (pdf) {
        var n = Math.min(pdf.numPages, MAX_PAGES);
        function next(i) {
          if (i > n || len > MAX_CHARS) return pages.join('\n\n');
          return pdf.getPage(i).then(function (p) { return p.getTextContent(); }).then(function (tc) {
            var t = pageText(tc.items); pages.push(t); len += t.length;
            return next(i + 1);
          });
        }
        return next(1);
      });
      var late = new Promise(function (res, rej) { timer = setTimeout(function () { rej(new Error('timeout')); }, TIMEOUT); });
      function done() { clearTimeout(timer); task.destroy(); }
      return Promise.race([work, late]).then(function (t) { done(); return t; }, function (e) { done(); throw e; });
    });
  }

  /* ---------- DOCX ---------- */
  function inflate(bytes) {
    var reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    var parts = [], size = 0;
    function pump() {
      return reader.read().then(function (r) {
        if (r.done) return new Blob(parts).arrayBuffer();
        size += r.value.length;
        if (size > MAX_XML) { reader.cancel(); throw new Error('too big'); }
        parts.push(r.value);
        return pump();
      });
    }
    return pump();
  }
  // zip markaziy katalogidan bitta faylni topib ochadi
  function zipEntry(buf, want) {
    var v = new DataView(buf), u8 = new Uint8Array(buf), end = -1;
    for (var i = buf.byteLength - 22; i >= 0 && i >= buf.byteLength - 22 - 65535; i--) {
      if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) throw new Error('zip');
    var count = v.getUint16(end + 10, true), p = v.getUint32(end + 16, true), dec = new TextDecoder();
    for (var n = 0; n < count; n++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
      var method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true);
      var nlen = v.getUint16(p + 28, true), elen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), local = v.getUint32(p + 42, true);
      if (dec.decode(u8.subarray(p + 46, p + 46 + nlen)) === want) {
        var start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
        var data = u8.subarray(start, start + csize);
        if (method === 0) return Promise.resolve(data);
        if (method === 8) return inflate(data);
        throw new Error('zip method');
      }
      p += 46 + nlen + elen + clen;
    }
    throw new Error('no entry');
  }
  function docText(xml) {
    var d = new DOMParser().parseFromString(xml, 'application/xml'); // entity'larni parser o'zi ochadi
    if (d.getElementsByTagName('parsererror').length) throw new Error('xml');
    var out = '';
    (function walk(node) {
      for (var c = node.firstElementChild; c; c = c.nextElementSibling) {
        var name = c.localName;
        if (name === 'Fallback') continue; // matn bloklari ikki marta yozilgan bo'ladi
        if (c.namespaceURI === W) {
          if (name === 't') { out += c.textContent; continue; }
          var inRun = node.localName === 'r'; // pPr ichidagi <w:tab> — sozlama, matn emas
          if (name === 'tab' && inRun) out += '\t';
          else if ((name === 'br' || name === 'cr') && inRun) out += '\n';
        }
        walk(c);
        if (name === 'p' && c.namespaceURI === W) out += '\n';
      }
    })(d.documentElement);
    return out;
  }
  function fromDocx(buf) {
    return Promise.resolve().then(function () { return zipEntry(buf, 'word/document.xml'); }).then(function (x) { return docText(new TextDecoder().decode(x)); });
  }

  /* ---------- umumiy ---------- */
  var NONE = function () { return { state: 'fayl', text: '' }; };
  function extract(blob, name) {
    return Promise.resolve().then(function () { return blob.arrayBuffer(); }).then(function (buf) {
      var head = String.fromCharCode.apply(null, new Uint8Array(buf.slice(0, 4)));
      var ext = String(name || '').split('.').pop().toLowerCase();
      // fayl turi mazmunidan aniqlanadi; nom faqat yordamchi (PDF boshida ortiqcha baytlar bo'lishi mumkin)
      var job = head === '%PDF' || ext === 'pdf' ? fromPdf(buf) : head.slice(0, 2) === 'PK' ? fromDocx(buf) : null;
      if (!job) return NONE();
      return job.then(function (raw) {
        var text = tidy(raw);
        if (text.replace(/\s/g, '').length < MIN_CHARS) return NONE();
        return { state: 'matn', text: text.slice(0, MAX_CHARS) };
      });
    }).catch(NONE);
  }
  window.NomzodCvText = { extract: extract };
})();
