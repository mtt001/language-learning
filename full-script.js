// 完整台詞：逐集瀏覽、朗讀使用者自己的字幕檔。字幕只存在這個瀏覽器的 IndexedDB，不上傳。
// 使用 index.html 主程式的 el、course、play、stopSpeech、repeats、speechRate 等。
(() => {
  const dialog = el('script'), list = el('scriptList'), pick = el('scriptEpisode');
  const file = el('scriptFile'), status = el('scriptStatus'), output = el('scriptProgress');
  const HAN = '[\\p{Script=Han}々ヶ〆]';
  const KANA = '[ぁ-ゖゔァ-ヺー]';
  const fullReading = new RegExp('(' + HAN + ')（(' + KANA + '+)）', 'gu');
  const halfReading = new RegExp('\\(' + KANA + '+\\)', 'gu');
  const rubyPattern = new RegExp('((?:[０-９0-9]*' + HAN + '+)|[Ａ-Ｚａ-ｚA-Za-z０-９Ⅰ-ⅿ]+)\\((' + KANA + '+)\\)', 'gu');
  // 全形括號是說話者或音效標示（裡面可能再包一層括號）。
  const labelPattern = /(（(?:[^（）]|（[^（）]*）)*）)/;
  const memory = new Map(); // 無法使用 IndexedDB 時，本次暫存
  let database = null, saved = true, episodes = [], lines = [], rows = [];
  let episode = '', at = 0, loading = 0, opened = false, before = null;

  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  const lineKey = id => 'drama-script-line-' + id;

  // ── 儲存 ──
  function openDatabase() {
    return database ||= new Promise((resolve, reject) => {
      const request = indexedDB.open('drama-script', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('episodes', {keyPath:'id'});
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function transact(mode, action) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('episodes', mode);
      const request = action(tx.objectStore('episodes'));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }
  async function allEpisodes() {
    try {
      for (const item of await transact('readonly', s => s.getAll())) if (!memory.has(item.id)) memory.set(item.id, item);
    } catch { saved = false; }
    return [...memory.values()].sort(episodeOrder);
  }
  async function putEpisode(item) {
    memory.set(item.id, item);
    try { await transact('readwrite', s => s.put(item)); } catch { saved = false; }
  }
  async function removeEpisode(id) {
    try { await transact('readwrite', s => s.delete(id)); } catch { if (saved) throw new Error('delete'); }
    memory.delete(id);
  }

  // ── 字幕解析 ──
  function episodeOf(name) {
    const m = name.match(/S0*(\d+)\s*E(?:P)?0*(\d+)/i);
    return m ? 'S' + m[1] + 'E' + m[2] : name.replace(/\.srt$/i, '');
  }
  function episodeOrder(a, b) {
    const x = a.id.match(/^S(\d+)E(\d+)$/), y = b.id.match(/^S(\d+)E(\d+)$/);
    if (x && y) return x[1] - y[1] || x[2] - y[2];
    return x ? -1 : y ? 1 : a.id.localeCompare(b.id, 'ja', {numeric:true});
  }
  const stamp = /^\s*(\d+):(\d\d):(\d\d)[,.](\d{1,3})\s*-->\s*(\d+):(\d\d):(\d\d)[,.](\d{1,3})/;
  const millis = (h, m, s, f) => (h * 3600 + m * 60 + Number(s)) * 1000 + Number(f.padEnd(3, '0'));
  function parseSrt(text) {
    const source = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/), cues = [];
    for (let i = 0; i < source.length; i++) {
      const m = source[i].match(stamp);
      if (!m) continue;
      const body = [];
      let j = i + 1;
      while (j < source.length && source[j].trim() && !stamp.test(source[j])) body.push(source[j++]);
      // 兩段字幕之間少了空行時，最後一行其實是下一段的序號。
      if (j < source.length && stamp.test(source[j]) && /^\s*\d+\s*$/.test(body.at(-1) || '')) body.pop();
      const clean = body.map(line => line.replace(/<[^>]*>|\{\\[^}]*\}|&lrm;|&rlm;|[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '').trim()).filter(Boolean);
      if (clean.length) cues.push({start:millis(m[1], m[2], m[3], m[4]), end:millis(m[5], m[6], m[7], m[8]), lines:clean});
      i = j - 1;
    }
    return cues.sort((a, b) => a.start - b.start);
  }
  function languageOf(cues) {
    const all = cues.flatMap(c => c.lines);
    if (!all.length) return '';
    if (all.filter(line => /[ぁ-ゖァ-ヺ]/.test(line)).length / all.length >= 0.2) return 'ja';
    return all.some(line => /\p{Script=Han}/u.test(line)) ? 'zh' : '';
  }
  const hasWords = text => /[\p{L}\p{N}]/u.test(text);
  function japaneseLines(text) {
    const found = [];
    for (const cue of parseSrt(text)) {
      const raw = cue.lines.join('　').replace(fullReading, '$1($2)');
      const parts = raw.split(labelPattern);
      const spoken = parts.filter((_, i) => !(i % 2)).join('').replace(halfReading, '').replace(/[♪♬～〜]/g, '').trim();
      if (hasWords(spoken)) found.push({start:cue.start, end:cue.end, parts, spoken, zh:[]});
    }
    return found;
  }
  // 每段中文只放在時間重疊最多的那一句；重疊需達兩者中較短者的 30%。
  function addChinese(target, text) {
    let low = 0;
    for (const cue of parseSrt(text)) {
      const zh = cue.lines.join(' ').replace(/[♪♬]/g, '').trim();
      if (!hasWords(zh.replace(/（[^）]*）|\([^)]*\)|【[^】]*】|［[^］]*］|\[[^\]]*\]/g, ''))) continue;
      while (low < target.length && target[low].end <= cue.start) low++;
      let best = null, most = 0;
      for (let i = low; i < target.length && target[i].start < cue.end; i++) {
        const line = target[i];
        const overlap = Math.min(line.end, cue.end) - Math.max(line.start, cue.start);
        if (overlap > most && overlap >= 0.3 * Math.min(line.end - line.start, cue.end - cue.start)) {
          best = line;
          most = overlap;
        }
      }
      best?.zh.push(zh);
    }
  }

  // ── 畫面 ──
  function node(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  // 漢字(かな) 轉成 <ruby>；字幕內容一律以文字節點放入。
  function addRuby(target, text) {
    let last = 0;
    for (const m of text.matchAll(rubyPattern)) {
      target.append(text.slice(last, m.index));
      const ruby = node('ruby', '', m[1]);
      ruby.append(node('rt', '', m[2]));
      target.append(ruby);
      last = m.index + m[0].length;
    }
    target.append(text.slice(last));
  }
  function clock(ms) {
    const s = Math.floor(ms / 1000), two = n => String(n).padStart(2, '0');
    return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
  }
  function row(line, i) {
    const b = node('button', 'script-line');
    b.type = 'button';
    b.dataset.i = i;
    const jp = node('span', 'script-jp');
    jp.lang = 'ja';
    line.parts.forEach((part, k) => {
      if (!part) return;
      if (!(k % 2)) { addRuby(jp, part); return; }
      const label = node('span', 'script-label');
      addRuby(label, part);
      jp.append(label);
    });
    b.append(node('small', 'script-time', clock(line.start)), jp);
    if (line.zh.length) b.append(node('span', 'script-zh', line.zh.join(' ')));
    return b;
  }
  // 選檔說明：沒有字幕時直接顯示，之後按「說明」查看。
  function guide() {
    const box = node('div', 'script-empty');
    const place = 'iCloud 雲碟 › 文件 › 語言日語學習 › Doctor-X 字幕 (.srt)';
    const steps = node('ol');
    steps.append(...[
      '按上方「匯入字幕檔」。iPad / iPhone 再選「選擇檔案」。',
      '到上面的 iCloud 資料夾。Mac App 會直接打開；iPad / iPhone 和瀏覽器第一次要自己點進去，之後通常會回到上次的資料夾。',
      '選同一集的日文檔和「中文」檔，可以一次選很多集，再按「打開」。']
      .map(text => node('li', '', text)));
    box.append(node('p', '', 'MacBook、iPad、iPhone 都一樣，字幕檔放在 iCloud：'), node('p', 'script-place', place), steps,
      node('p', '', '檔名 S05E02 就是第 5 季第 2 集。想用其他字幕，在選檔畫面換到別的資料夾，選你自己的 .srt 即可。'),
      node('p', '', '每台裝置各匯入一次。內容只存在這台裝置的瀏覽器，不會上傳。'));
    return box;
  }
  function fillMenu() {
    pick.replaceChildren(...episodes.map(e => new Option(e.id + (e.ja ? '' : '（只有中文）'), e.id)));
    if (!episodes.length) pick.append(new Option('尚無字幕', ''));
    pick.value = episode;
    pick.disabled = !episodes.length;
  }
  async function showEpisode(id, note = '') {
    const turn = ++loading;
    stopSpeech();
    const found = await allEpisodes();
    if (turn !== loading) return;
    episodes = found;
    const item = episodes.find(e => e.id === id) || episodes[0];
    episode = item?.id || '';
    fillMenu();
    lines = item?.ja ? japaneseLines(item.ja) : [];
    if (item?.zh) addChinese(lines, item.zh);
    rows = lines.map(row);
    const fragment = document.createDocumentFragment();
    fragment.append(...rows);
    list.replaceChildren(fragment);
    let message = '';
    if (!item) list.append(guide());
    else if (!item.ja) message = episode + '：尚未匯入這一集的日文字幕';
    else if (!lines.length) message = episode + '：日文字幕裡沒有可朗讀的台詞';
    else if (!item.zh) message = episode + ' · ' + lines.length + ' 句 · 尚未匯入中文字幕';
    else {
      const matched = lines.filter(line => line.zh.length).length;
      message = episode + ' · ' + lines.length + ' 句 · ' + matched + ' 句有中文' + (matched < lines.length / 2 ? '（偏少，中文字幕的時間軸可能不同）' : '');
    }
    status.textContent = [note, message, saved ? '' : '此瀏覽器無法儲存字幕，關閉網頁後需重新匯入'].filter(Boolean).join(' · ');
    el('scriptDelete').disabled = !item;
    el('scriptPlay').disabled = el('scriptNext').disabled = !lines.length;
    list.scrollTop = 0;
    if (item) write('drama-script-episode', episode);
    const time = Number(read(lineKey(episode)));
    const last = lines.findIndex(line => line.start >= time);
    at = 0;
    if (lines.length) mark(Math.max(0, last), false);
    paint();
  }

  async function importFiles(files) {
    const chosen = new Map(), notes = [], skipped = [];
    let twice = 0;
    for (const entry of files) {
      let text;
      try {
        const bytes = new Uint8Array(await entry.arrayBuffer());
        const encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8';
        text = new TextDecoder(encoding, {fatal:true}).decode(bytes);
      } catch { skipped.push(entry.name + '（需為 UTF-8）'); continue; }
      const language = languageOf(parseSrt(text));
      if (!language) { skipped.push(entry.name + '（不是日文或中文字幕）'); continue; }
      const id = episodeOf(entry.name), key = id + '\n' + language;
      if (chosen.has(key)) { twice++; notes.push(id + ' 有兩個' + (language === 'ja' ? '日' : '中') + '文檔，採用 ' + entry.name); }
      chosen.set(key, {id, language, text, name:entry.name});
    }
    await allEpisodes();
    const ids = new Set();
    for (const {id, language, text, name} of chosen.values()) {
      await putEpisode({...memory.get(id), id, [language]:text, [language + 'Name']:name});
      ids.add(id);
    }
    const summary = ['已匯入 ' + (files.length - skipped.length - twice) + ' 個檔案', ...notes];
    if (skipped.length) summary.push('略過：' + skipped.join('、'));
    const first = [...ids].map(id => ({id})).sort(episodeOrder)[0]?.id;
    await showEpisode(ids.has(episode) ? episode : first || episode, summary.join(' · '));
  }

  // ── 播放 ──
  function mark(i, scroll = true) {
    rows[at]?.removeAttribute('aria-current');
    at = i;
    rows[at].setAttribute('aria-current', 'true');
    write(lineKey(episode), lines[at].start);
    const target = rows[at];
    const show = () => target.scrollIntoView({block:'center'});
    show();
    // 畫面外的列高度是估計值，排版後再校正一次。
    if (scroll || at) requestAnimationFrame(show);
  }
  function item(i) {
    return {id:'script', script:true, index:i, plainJp:lines[i].spoken, next() {
      const next = i + 1 < lines.length ? i + 1 : loop ? 0 : -1;
      if (next < 0) return null;
      mark(next);
      return item(next);
    }};
  }
  function playFrom(i, keepGoing) {
    stopSpeech();
    if (!lines[i]) return;
    loop = keepGoing;
    mark(i);
    play(item(i));
  }
  function paint() {
    if (!opened) return;
    const speaking = Boolean(utterance && current?.script);
    el('scriptPlay').setAttribute('aria-pressed', String(loop));
    el('scriptPlay').textContent = loop ? '▶ 連播中' : '▶ 連續播放';
    el('scriptStop').disabled = !speaking;
    list.querySelector('.playing')?.classList.remove('playing');
    if (speaking) rows[current.index]?.classList.add('playing');
    output.textContent = !lines.length ? '' : (at + 1) + ' / ' + lines.length + (speaking ? ' · 第 ' + pass + ' / ' + repeats.value + ' 次' : '');
  }
  const previousPaint = onPlayerChange;
  onPlayerChange = () => { previousPaint?.(); paint(); };

  // ── 開關 ──
  function openScript() {
    stopSpeech();
    before = current;
    opened = true;
    el('scriptRate').value = speechRate.value;
    el('scriptRepeat').value = repeats.value;
    dialog.showModal();
    showEpisode(episode || read('drama-script-episode') || '');
  }
  function tidy() {
    if (!opened || dialog.open) return;
    opened = false;
    loading++;
    stopSpeech();
    if (current?.script) current = before;
    list.replaceChildren();
    rows = [];
    lines = [];
  }

  // 語速與重複次數和主畫面共用同一組設定。
  for (const [mine, main] of [[el('scriptRate'), speechRate], [el('scriptRepeat'), repeats]]) {
    mine.append(...[...main.options].map(o => new Option(o.text, o.value)));
    mine.onchange = () => { main.value = mine.value; main.onchange(); };
  }
  list.onclick = event => {
    const b = event.target.closest('.script-line');
    if (b) playFrom(Number(b.dataset.i), loop);
  };
  el('scriptPlay').onclick = () => {
    if (loop) { loop = false; updatePlayer(); return; } // 唸完這一句就停
    if (current?.script && utterance) { loop = true; updatePlayer(); return; }
    playFrom(at, true);
  };
  el('scriptStop').onclick = stopSpeech;
  el('scriptNext').onclick = () => playFrom((at + 1) % lines.length, loop);
  pick.onchange = () => showEpisode(pick.value);
  // Chrome 等瀏覽器可以從「文件」開始，並記住這裡上次用的資料夾；其他環境用一般選檔。
  el('scriptImport').onclick = async () => {
    if (!window.showOpenFilePicker) { file.click(); return; }
    let files;
    try {
      const picked = await showOpenFilePicker({id:'drama-subtitles', startIn:'documents', multiple:true});
      files = await Promise.all(picked.map(handle => handle.getFile()));
    } catch (error) {
      if (error.name !== 'AbortError') file.click();
      return;
    }
    importChosen(files);
  };
  el('scriptHelp').onclick = () => {
    const shown = list.querySelector('.script-empty');
    if (!shown) { list.prepend(guide()); list.scrollTop = 0; }
    else if (lines.length) shown.remove();
  };
  async function importChosen(files) {
    if (!files.length) return;
    stopSpeech();
    status.textContent = '匯入中…';
    try { await importFiles(files); } catch { status.textContent = '匯入失敗，請再試一次'; }
  }
  file.onchange = () => {
    const files = [...file.files];
    file.value = '';
    importChosen(files);
  };
  el('scriptDelete').onclick = async () => {
    if (!episode || !confirm('刪除 ' + episode + ' 的字幕？只刪除這台裝置瀏覽器裡的副本。')) return;
    stopSpeech();
    const gone = episode;
    try { await removeEpisode(gone); } catch { status.textContent = '刪除失敗，請再試一次'; return; }
    try { localStorage.removeItem(lineKey(gone)); } catch {}
    await showEpisode('', '已刪除 ' + gone);
  };
  el('closeScript').onclick = () => { dialog.close(); tidy(); };
  dialog.onclose = tidy; // 按 Esc 關閉時
  el('scriptButton').onclick = openScript;
  el('scriptButton').hidden = course.key !== 'dx';
})();
