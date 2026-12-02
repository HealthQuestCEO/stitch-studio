// On-screen captions from your script, timed to your voice.
// The script gives the words (spelling, punctuation, *stars* = yellow); the transcript only gives the timing.

const norm = (t) => t.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]/g, '');

function scriptTokens(script) {
  const body = script
    .split('\n').filter((l) => !/^\s*(ON SCREEN|VISUAL|STAMP|NOTE)/i.test(l)).join(' ')
    .replace(/\[[^\]]*\]/g, ' ');            // unfilled [brackets] can't be timed
  const out = []; let hl = false, sent = 0;
  for (const raw of body.split(/\s+/).filter(Boolean)) {
    const opens = raw.startsWith('*'), closes = raw.replace(/["'”’)]+$/, '').endsWith('*');
    if (opens) hl = true;
    const text = raw.replace(/\*/g, '');
    if (norm(text)) out.push({ text, n: norm(text), hl, sent });
    if (closes) hl = false;
    if (/[.!?]["'”’)]*$/.test(text)) sent++;
  }
  return out;
}

// words: transcript words in output time (from outWords). items: the clean items (for fixes).
export function scriptCaptionWords(script, words, items = []) {
  const S = scriptTokens(script || '');
  const Wd = words.filter((w) => norm(w.text));
  if (S.length < 3 || !Wd.length) return null;
  // longest common subsequence on normalized words
  const n = S.length, m = Wd.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let a = n - 1; a >= 0; a--) for (let b = m - 1; b >= 0; b--)
    L[a][b] = S[a].n === norm(Wd[b].text) ? L[a + 1][b + 1] + 1 : Math.max(L[a + 1][b], L[a][b + 1]);
  const pair = new Array(n).fill(-1), used = new Array(m).fill(false);
  for (let a = 0, b = 0; a < n && b < m;) {
    if (S[a].n === norm(Wd[b].text)) { pair[a] = b; used[b] = true; a++; b++; }
    else if (L[a + 1][b] >= L[a][b + 1]) a++; else b++;
  }
  // a sentence you mostly didn't say (or said differently) is left out
  const sents = {}; S.forEach((t, a) => { (sents[t.sent] = sents[t.sent] || []).push(a); });
  const missing = [], drop = new Set();
  for (const [k, idx] of Object.entries(sents)) {
    const hit = idx.filter((a) => pair[a] >= 0).length;
    if (hit / idx.length < 0.5) { drop.add(+k); missing.push(idx.map((a) => S[a].text).join(' ')); }
  }
  const out = [];
  for (let a = 0; a < n; a++) {
    const t = S[a]; if (drop.has(t.sent)) continue;
    let w = pair[a] >= 0 ? Wd[pair[a]] : null, s, e, i;
    if (w) { s = w.s; e = w.e; i = w.i; }
    else { // said a little differently: time it between its neighbours in the same sentence
      let p = a - 1; while (p >= 0 && (pair[p] < 0 || S[p].sent !== t.sent)) p--;
      let q = a + 1; while (q < n && (pair[q] < 0 || S[q].sent !== t.sent)) q++;
      if (p < 0 || q >= n || S[p].sent !== t.sent || S[q].sent !== t.sent) continue;
      const A = Wd[pair[p]], B = Wd[pair[q]];
      const span = Math.max(0.05, B.s - A.e), k = (a - p) / (q - p);
      s = A.e + span * k - 0.02; e = s + Math.min(0.3, span / (q - p)); i = A.i;
    }
    const it = items[i] || {};
    out.push({ i, s, e, text: it.fix && w ? it.fix : t.text, hl: t.hl || !!(w && w.hl), big: !!(w && w.big), brk: !!(w && w.brk), join: !!(w && w.join), hide: !!(w && w.hide), pause: !!(w && w.pause), fromScript: true });
  }
  // longer bits you ad-libbed (3+ words in a row not in the script) keep what it heard
  for (let b = 0; b < m;) {
    if (used[b]) { b++; continue; }
    let c = b; while (c < m && !used[c]) c++;
    const run = Wd.slice(b, c).filter((w) => !/^(um+|uh+|erm|hmm+)[,.]?$/i.test(w.text));
    if (run.length >= 3) for (const w of run) out.push({ ...w });
    b = c;
  }
  out.sort((x, y) => x.s - y.s);
  return { words: out, missing };
}
