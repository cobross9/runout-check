// A file out of the app. Where there's a share menu the file goes there, else it's saved to Downloads.
// Android's share menu only takes some kinds of files, and nothing over 50 MB. A call is a PDF, which it takes. The lessons are a .json, which
// it doesn't, so there the same contents go as a .txt. An iPad takes both as they are.
// Only the file goes in, with no title and no words. With a title beside it, Quick Share sent the title as a text and dropped the file.
(RC => {
  const MOST = 50 * 1048576, android = () => /Android/i.test(navigator.userAgent || '') || !!navigator.userAgentData;
  const form = f => android() && /\.json$/i.test(f.name) ? new File([f], f.name.replace(/\.json$/i, '') + '.txt', { type: 'text/plain' }) : f;
  const can = f => { try { return navigator.maxTouchPoints > 0 && !!navigator.share && !!navigator.canShare && navigator.canShare({ files: [f] }); } catch (e) { return false; } };
  const save = f => { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  // hands back { how, name }: shared, cancelled (nothing went out), saved to Downloads, or late. A share menu only opens right at a tap, so when
  // making the file took too long it takes another one. That's only for a file that's kept until then (kept), else it's saved to Downloads
  RC.send = async (f, kept) => {
    const s = form(f);
    if (can(s) && !(android() && f.size > MOST)) {
      if (kept && navigator.userActivation && !navigator.userActivation.isActive) return { how: 'late', name: s.name };
      try { await navigator.share({ files: [s] }); return { how: 'shared', name: s.name }; } catch (e) { if (e && e.name === 'AbortError') return { how: 'cancelled', name: s.name }; }
    }
    save(f); return { how: 'saved', name: f.name };
  };
})(window.RC = window.RC || {});
