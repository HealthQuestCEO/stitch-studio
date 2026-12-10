// Post cards: one per platform, with the post time, a ready caption and the rules.
// You post by hand. Nothing connects to your accounts.

export const PLATFORMS = [
  { key: 'ig', name: 'Instagram', icon: '📸', time: 'meta' },
  { key: 'fbPage', name: 'Facebook Page', icon: '📘', time: 'meta' },
  { key: 'fbMe', name: 'Facebook personal', icon: '👤', time: 'fbMe' },
  { key: 'tt', name: 'TikTok', icon: '🎵', time: 'tt' },
  { key: 'yt', name: 'YouTube Shorts', icon: '▶️', time: 'yt' },
];

export const RULES = {
  ig: ['Links don\'t click here, so it ends with "Link in bio."', 'About 5 hashtags.'],
  fbPage: ['Links are clickable, so the full link is in the caption.'],
  fbMe: ['Links are clickable, so the full link is in the caption.', 'Post at 6:00 pm on reel days.'],
  tt: ['Shorter caption.', 'No sign-off line.'],
  yt: ['Title plus a short description.', 'No sign-off line.'],
};

export function defaultSettings() {
  return {
    times: { // Central time, per weekday (2 = Tue, 3 = Wed, 4 = Thu)
      2: { yt: '12:00', meta: '13:30', tt: '15:30' },
      3: { yt: '12:00', meta: '12:30', tt: '15:00' },
      4: { yt: '12:00', meta: '12:30', tt: '15:00' },
    },
    fbMe: '18:00',
    logo: { on: false, corner: 'tr', size: 0.16, opacity: 0.9 }, // logo on every reel
    mainLink: 'https://discoverhealthquest.com',
    testerOn: true,
    testerEnd: '2026-12-31',
    testerLine: 'Texas parents, I need 50 families to test HealthQuest. Link in bio.',
    testerLink: 'https://app.discoverhealthquest.com/auth/signup?code=HQTESTER&ref=hqtester',
    signoff: 'Be kind to others, and love yourself. Until next time!',
    closers: [
      "I'm April, just a girl trying to save healthcare up to $19 billion. Follow along.",
      "I'm April, a pediatric nurse practitioner, mom, and the creator of HealthQuest.",
    ],
    hashtags: '#PediatricNursePractitioner #HealthQuest #HealthDecoder',
    alwaysTags: '#PreventionIsBetterThanCure', // added to every caption, on every platform
    collab: '@healthquestapp',            // Instagram Collab partner
    igTag: '@eau103psu',                  // personal Instagram to tag
    fbTag: 'April Uy',                    // personal Facebook to tag
    fbTagLink: 'https://www.facebook.com/april.uy.37',
  };
}

export const fmtTime = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`;
};

export function timesFor(S, dateStr) {
  const day = dateStr ? new Date(dateStr + 'T12:00:00').getDay() : 4;
  const t = S.times[day] || S.times[4];
  return { yt: t.yt, meta: t.meta, tt: t.tt, fbMe: S.fbMe, usual: !!S.times[day] };
}

const testerActive = (S, dateStr) => S.testerOn && (!dateStr || dateStr <= S.testerEnd);
// Split into sentences, but never inside a quote ("I love you. I want you to be well." stays one).
const sentencesOf = (txt) => {
  const out = []; let cur = '', q = false;
  const end = (k) => k + 1 >= txt.length || /\s/.test(txt[k + 1]);
  for (let k = 0; k < txt.length; k++) {
    const c = txt[k]; cur += c;
    if (c === '"' || c === '“' || c === '”') {
      q = c === '“' ? true : c === '”' ? false : !q;
      if (!q && /[.!?]/.test(txt[k - 1] || '') && end(k)) { out.push(cur.trim()); cur = ''; }
    } else if (/[.!?]/.test(c) && !q && !/["”’')]/.test(txt[k + 1] || '') && end(k)) { out.push(cur.trim()); cur = ''; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
};
const firstSentences = (txt, n) => sentencesOf(txt).slice(0, n).join(' ');
const clean = (t) => (t || '').replace(/\*/g, '').replace(/\[([^\]]+)\]/g, '[$1]').trim();

// Pull the pieces the calendar's Caption notes give.
export function parseNotes(notes = '') {
  let pin = '';
  const pm = notes.match(/PIN A COMMENT:\s*/i);
  if (pm) {
    const rest = notes.slice(pm.index + pm[0].length);
    const cut = rest.search(/\s(?=[A-Z][A-Z -]{2,}:|Hashtags\b|Source line|·)/);
    pin = (cut >= 0 ? rest.slice(0, cut) : rest).trim().replace(/^['‘"“]/, '').replace(/['’"”]\.?$/, '').trim();
  }
  const tags = [...new Set((notes.match(/#[A-Za-z][\w]*/g) || []))];
  let source = '';
  const m = notes.match(/source line:\s*/i);
  if (m) { // up to the first full stop outside brackets
    let d = 0, k = m.index + m[0].length, out = '';
    for (; k < notes.length; k++) {
      const c = notes[k]; if (c === '(') d++; if (c === ')') d--;
      if (c === '.' && d <= 0 && (k + 1 >= notes.length || /\s/.test(notes[k + 1]))) break;
      out += c;
    }
    source = out.trim();
  }
  return { pin, tags, source };
}

// The story for Instagram/Facebook: your Long caption if the calendar has one, else hook + script in short paragraphs.
export function storyFrom({ longCap, hook, script }) {
  if (longCap && longCap.trim()) return clean(longCap);
  // *starred* lines are the moments you stress: each gets its own paragraph
  const paras = []; let cur = '';
  const flush = () => { if (cur.trim()) paras.push(cur.trim()); cur = ''; };
  const parts = [hook || '', ...(script || '').split(/(\*[^*]+\*)/)];
  for (const part of parts) {
    if (!part.trim()) continue;
    if (/^\*[^*]+\*$/.test(part.trim())) { flush(); paras.push(clean(part)); continue; }
    for (const x of sentencesOf(clean(part))) { cur += (cur ? ' ' : '') + x; if (cur.length >= 90) flush(); }
    if (part === hook) flush();
  }
  flush();
  return paras.join('\n\n');
}

// Words that break your rules. Flags only; nothing is changed for you.
export function captionFlags(txt, tagStr = '') {
  const f = [];
  const t = txt.replace(/https?:\/\/\S+/g, '');
  if (/\bapps?\b/i.test(t)) f.push('says "app" (HealthQuest is a platform, not an app)');
  if (/\b(download|install)/i.test(t)) f.push('says download or install');
  if (/\b(good|bad|junk) foods?\b|\bfoods? (is|are) (good|bad)\b/i.test(t)) f.push('calls a food good or bad');
  if (/#\w*(weight|obes|fat|diet|bmi|skinny|slim|calorie)/i.test(txt + ' ' + tagStr)) f.push('a hashtag uses a weight word');
  return f;
}

// Build each platform's caption from the calendar row (or your own caption) plus your settings.
export function buildCaptions(S, { body, closer, title, hook, date, notes = '', script = '', longCap = '' }) {
  const N = parseNotes(notes);
  const story = (body || '').trim() || storyFrom({ longCap, hook, script });
  const tester = testerActive(S, date);
  const tl = (S.testerLine || '').trim();
  const tlFb = tl.replace(/link in bio\.?/i, '').trim() + ' ' + S.testerLink;
  const tlYt = tl.replace(/link in bio\.?/i, '').replace(/[.\s]+$/, '') + ': discoverhealthquest.com';
  const always = (S.alwaysTags ?? '#PreventionIsBetterThanCure').split(/\s+/).filter((t) => t.startsWith('#'));
  const base = (N.tags.length ? N.tags : S.hashtags.split(/\s+/).filter((t) => t.startsWith('#')));
  const seen = new Set(); const tagArr = [...base, ...always].filter((t) => { const k = t.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  const tagList = tagArr.join(' ');
  const src = N.source ? `Source: ${N.source}` : '';
  const pin = N.pin ? N.pin : '';
  const lines = (...xs) => xs.filter(Boolean).join('\n\n');
  const short = firstSentences(story.replace(/\n+/g, ' '), 3);
  return {
    ig: lines(story, pin, [tester ? tl : 'Link in bio.', closer, S.signoff].filter(Boolean).join('\n'), src, tagList),
    fbPage: lines(story, pin, [tester ? tlFb : `Play HealthQuest: ${S.mainLink}`, closer, S.signoff].filter(Boolean).join('\n'), src, tagList),
    fbMe: lines(story, pin, [tester ? tlFb : `Play HealthQuest: ${S.mainLink}`, closer, S.signoff].filter(Boolean).join('\n'), src, always.join(' ')),
    tt: lines(short, tester ? tl : 'Link in bio.', src, tagList),
    yt: lines(firstSentences(story.replace(/\n+/g, ' '), 3), [closer, tester ? tlYt : `Play HealthQuest: ${S.mainLink}`].filter(Boolean).join('\n'), src, '#Shorts ' + tagList),
    ytTitle: clean(title || hook || '').slice(0, 100),
    flags: captionFlags([story, pin, closer].join(' '), tagList),
  };
}

// Next Tue/Wed/Thu from today, as YYYY-MM-DD.
export function nextReelDay(from = new Date()) {
  const d = new Date(from);
  for (let i = 0; i < 8; i++) {
    if ([2, 3, 4].includes(d.getDay())) break;
    d.setDate(d.getDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

// Rules plus the collab/tag steps for each platform, from your settings.
export function rulesFor(key, S) {
  const r = [...RULES[key]];
  if (key === 'ig') {
    if (S.collab) r.push(`Before you share: Tag people → Invite collaborator → ${S.collab}.`);
    if (S.igTag) r.push(`Tag people → ${S.igTag}.`);
  }
  if (key === 'fbPage' && S.fbTag) r.push(`Tag ${S.fbTag} (type @${S.fbTag.split(' ')[0]} in the post), then share it to your personal profile.`);
  return r;
}
