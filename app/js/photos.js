// Photos. A photo is drawn again, smaller, on a canvas: the copy holds the picture and nothing about where or when it was taken.
(RC => {
  // a canvas's picture as a JPEG no larger than max on its long side: { bytes, w, h }. toDataURL and not toBlob, because Chrome lets a
  // toBlob wait for a quiet moment, and a reading that starts right after it leaves none
  const copy = (src, max, quality) => {
    const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height, k = Math.min(1, max / Math.max(w0, h0)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    const s = atob(c.toDataURL('image/jpeg', quality).split(',')[1] || ''), bytes = new Uint8Array(s.length), o = { bytes, w: c.width, h: c.height }; for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    c.width = c.height = 0; return o;
  };
  const url = (src, max) => URL.createObjectURL(new Blob([copy(src, max, .85).bytes], { type: 'image/jpeg' }));

  RC.photos = { copy, url };
})(window.RC = window.RC || {});
