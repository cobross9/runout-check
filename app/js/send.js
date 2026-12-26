// A file out of the app. Where there's a share menu the file goes there, else it's saved to Downloads. The same way out as the live app's
// (src/job/01-names-and-files.js, v205). Android's share menu takes no .json, so there the same contents go as a .txt, and nothing over
// 50 MB; an iPad takes the .json as it is.
(RC => {
  const MOST = 50 * 1048576, android = () => /Android/i.test(navigator.userAgent || '') || !!navigator.userAgentData;
  const form = f => android() ? new File([f], f.name.replace(/\.json$/i, '') + '.txt', { type: 'text/plain' }) : f;
  const can = f => { try { return navigator.maxTouchPoints > 0 && !!navigator.share && !!navigator.canShare && navigator.canShare({ files: [f] }); } catch (e) { return false; } };
  const save = f => { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  // hands back { how, name }: shared, cancelled (nothing went out), or saved to Downloads
  RC.send = async f => {
    const s = form(f);
    if (can(s) && !(android() && f.size > MOST)) {
      try { await navigator.share({ files: [s], title: s.name }); return { how: 'shared', name: s.name }; } catch (e) { if (e && e.name === 'AbortError') return { how: 'cancelled', name: s.name }; }
    }
    save(f); return { how: 'saved', name: f.name };
  };
})(window.RC = window.RC || {});
