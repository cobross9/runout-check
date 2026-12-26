// Lessons for training the plate reader. When what goes in isn't what it read, the line it read is kept on the device as a picture, next to
// the words the technician put there. The same records and the same export file as the live app's (src/label/03-lessons.js, v205), so
// tools/lesson-unpack.py on the laptop reads both. Nothing goes anywhere until Export is tapped.
(RC => {
  const S = RC.store, tidy = t => String(t || '').toUpperCase().replace(/\s+/g, ' ').trim();
  const at = { n: 0, says: '' };
  const cut = (c, x, w) => { const o = document.createElement('canvas'); o.width = w; o.height = c.height; o.getContext('2d').drawImage(c, x, 0, w, c.height, 0, 0, w, c.height); const s = o.toDataURL('image/png').split(',')[1] || ''; o.width = o.height = 0; return s; };
  // taken at the tap, while the picture of the line is still there. rep: the reading, as: how it read them, used: what goes in.
  // line is the value by itself, cut where its words start and end; strip is all of what was read for it
  const from = (rep, as, used) => rep ? ['model', 'serial'].map(k => {
    const f = rep[k] || (rep.near || {})[k], text = tidy(used[k]); if (!f || !f.strip || !f.cut || !f.strip.width || !text || text === tidy(as[k])) return null;
    const c = f.strip, pad = Math.round(c.height * .25), a = Math.max(0, Math.floor(f.cut.a - pad)), b = Math.min(c.width, Math.ceil(f.cut.b + pad));
    return { id: 'ls-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), at: Date.now(), field: k, text, read: tidy(f.v), saw: tidy(f.cut.read), changed: true, practice: false, line: cut(c, a, Math.max(4, b - a)), strip: cut(c, 0, c.width) };
  }).filter(Boolean) : [];
  const count = async () => { try { at.n = await S.lessons.count(); } catch (e) { at.n = 0; } };
  const keep = async list => { if (!list.length) return; try { await RC.photos.room(list.reduce((n, l) => n + l.line.length + l.strip.length, 0)); await S.lessons.put(list); at.says = ''; } catch (e) { at.says = 'The last one didn’t save.'; } await count(); };
  const out = async () => {
    const all = (await S.lessons.all()).sort((a, b) => a.at - b.at); if (!all.length) return null;
    const made = new Date().toISOString(), lessons = all.map(l => ({ ...l, at: new Date(l.at).toISOString() }));
    return RC.send(new File([JSON.stringify({ kind: 'runout-lessons', v: 1, made, lessons })], `runout-lessons-${made.slice(0, 10)}-${all.length}.json`, { type: 'application/json' }));
  };
  RC.lessons = { at, from, keep, count, out, clear: async () => { await S.lessons.clear(); await count(); } };
})(window.RC = window.RC || {});
