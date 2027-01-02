// 單字表與單字複習。單字取自每句教材的「重點單字」，點一下就能聽發音、看原句。
// 使用 index.html 主程式的 el、courses、course、play、stopSpeech、openLesson 等。
(() => {
  // 答對後依序隔 1、3、7、14、30 天再複習；答錯回到第一格。
  const STEPS = [0, 1, 3, 7, 14, 30];
  const dialog = el('words'), grid = el('wordGrid'), detail = el('wordDetail'), review = el('wordReview');
  const scope = el('wordScope'), status = el('wordStatus'), search = el('wordSearch');
  const lists = {}, saved = {}, cards = new Map();
  const level = el('wordLevel'), dx = el('wordDx');
  let commonList = null, dxOnly = false;
  // 這一回答錯過的字，同回再答對也不升級，下一回會再出現。
  const repeated = new Set();
  let shown = [], active = null, last = null, queue = [], total = 0, flipped = false;

  // 「見出し語（よみ）・詞性・意思」；分號後若是同樣格式就是另一個單字，否則是同一個字的其他意思。
  function parseWords(text) {
    const found = [];
    for (const piece of text.split(/[；;]/)) {
      const m = piece.trim().match(/^([^（）・]+)(?:（([ぁ-んァ-ヶー]+)）)?・([^・]+)・(.+)$/);
      if (m) found.push({word:m[1], reading:m[2] || '', kind:m[3], meaning:m[4]});
      else if (found.length) found.at(-1).meaning = mergeMeaning(found.at(-1).meaning, piece.trim());
    }
    return found;
  }

  // 合併釋義，已經有的意思不再重複（比對時忽略括號裡的說明）。
  function mergeMeaning(known, added) {
    const parts = text => text.split(/[、；／](?![^（]*）)/);
    const bare = text => text.replace(/（[^）]*）/g, '').trim();
    const have = new Set(parts(known).map(bare));
    const fresh = parts(added).filter(p => !have.has(bare(p)) && have.add(bare(p)));
    return fresh.length ? known + '；' + fresh.join('、') : known;
  }

  function wordsOf(c) {
    if (lists[c.key]) return lists[c.key];
    const byKey = new Map();
    for (const quote of c.quotes) for (const entry of parseWords(quote.lesson[1])) {
      const key = entry.word + '|' + entry.reading;
      const known = byKey.get(key);
      if (known) {
        known.quotes.push(quote);
        known.meaning = mergeMeaning(known.meaning, entry.meaning);
      }
      else byKey.set(key, {...entry, key, level:WORD_LEVELS[key] || '', quotes:[quote]});
    }
    return lists[c.key] = [...byKey.values()];
  }

  function commonWords() {
    if (!commonList) commonList = COMMON_WORDS.map(([word, reading, kind, meaning, level, rank, dx]) => ({
      word, reading, kind, meaning, level, rank, dx, key:word + '|' + reading,
      quotes:dx ? dx.q.map(id => courses.find(c => c.key === 'dx').quotes.find(q => q.id === id)).filter(Boolean) : []
    }));
    return commonList;
  }
  const commonScope = () => scope.value === 'common';
  const recordCourse = () => commonScope() ? {key:'common'} : course;
  const levelName = w => w.level || '未分級';

  function recordsOf(c) {
    if (!saved[c.key]) {
      let data = null;
      try { data = JSON.parse(localStorage.getItem('drama-words-' + c.key)); } catch {}
      saved[c.key] = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    }
    return saved[c.key];
  }
  const record = w => recordsOf(recordCourse())[w.key];
  const isDue = w => !record(w) || record(w).due <= Date.now();
  const stateOf = w => !record(w) ? 'new' : record(w).step >= 3 ? 'known' : 'learning';

  function grade(w, remembered) {
    const step = remembered ? Math.min((record(w)?.step || 0) + 1, STEPS.length - 1) : 0;
    // 以日期為單位，到期日當天任何時間打開都算到期。
    const due = new Date();
    due.setHours(0, 0, 0, 0);
    due.setDate(due.getDate() + STEPS[step]);
    const entry = {step, due:due.getTime()};
    recordsOf(recordCourse())[w.key] = entry;
    try {
      // 先讀回最新紀錄再更新，避免同時開兩個視窗時互相覆蓋。
      const key = 'drama-words-' + recordCourse().key;
      saved[recordCourse().key] = {...JSON.parse(localStorage.getItem(key) || '{}'), [w.key]:entry};
      localStorage.setItem(key, JSON.stringify(saved[recordCourse().key]));
    } catch { el('wordWarning').hidden = false; }
  }

  function speak(text) {
    stopSpeech();
    play({id:'word', plainJp:text}, Number(repeats.value));
  }
  // 單字直接唸假名，讀音才會和標示一致。
  const speakWord = w => speak(w.reading || w.word);

  // 連續播放：依目前篩選的順序，每個字唸完設定的次數再換下一個。
  function nextWord(w) {
    const order = inScope().slice();
    if (commonScope()) order.sort(commonOrder);
    const i = order.indexOf(w);
    return [...order.slice(i + 1), ...order.slice(0, i + 1)].find(x => shown.includes(x)) || shown[0];
  }
  // 按「記得」後那個字可能已離開篩選清單，仍從它的下一個字接著播。
  const following = () => last && inScope().includes(last) ? nextWord(last) : shown[0];
  function wordItem(w) {
    return {id:'word', word:w, plainJp:w.reading || w.word, next:() => {
      const next = nextWord(w);
      if (!next) return null;
      focusWord(next);
      return wordItem(next);
    }};
  }
  function focusWord(w) {
    showDetail(w);
    cards.get(w)?.scrollIntoView({block:'nearest'});
  }
  function playFrom(w, keepGoing) {
    stopSpeech();
    if (!w) return;
    loop = keepGoing;
    focusWord(w);
    play(wordItem(w));
  }
  function paintPlayer() {
    if (!opened) return;
    const speaking = Boolean(utterance);
    el('wordsPlay').setAttribute('aria-pressed', String(loop));
    el('wordsPlay').textContent = loop ? '▶ 連播中' : '▶ 連續播放';
    el('wordsStop').disabled = !speaking;
    // 連播時不讓報讀軟體跟著唸每一張說明。
    detail.setAttribute('aria-live', loop ? 'off' : 'polite');
    const at = shown.indexOf(current?.word);
    el('wordsProgress').textContent = speaking ? (at < 0 ? '' : (at + 1) + ' / ' + shown.length + ' · ') + '第 ' + pass + ' / ' + repeats.value + ' 次' : '';
  }

  function node(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function button(text, action, className) {
    const b = node('button', className, text);
    b.type = 'button';
    b.onclick = action;
    return b;
  }
  function japanese(w) {
    const n = node('span', 'word-jp');
    n.lang = 'ja';
    if (!w.reading) { n.textContent = w.word; return n; }
    const ruby = node('ruby', '', w.word);
    ruby.append(node('rt', '', w.reading));
    n.append(ruby);
    return n;
  }

  function sourceLine(w) {
    const box = node('div', 'word-source');
    for (const quote of w.quotes) {
      const line = node('div');
      const jp = node('div', 'jp-line');
      jp.lang = 'ja';
      jp.innerHTML = quote.rubyHtml;
      line.append(jp, node('p', '', quote.zh),
        button('🔊 聽原句', () => speak(quote.plainJp)));
      if (!commonScope() || course.key === 'dx') line.append(button('📖 #' + quote.no + ' 深入學習', () => { closeWords(); openLesson(quote); }));
      box.append(line);
    }
    return box;
  }

  function showDetail(w) {
    active = last = w;
    grid.querySelectorAll('[aria-pressed=true]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    cards.get(w)?.setAttribute('aria-pressed', 'true');
    const head = node('div', 'word-detail-head');
    const remember = button('記得', () => { grade(w, true); refresh(); });
    head.append(japanese(w), node('span', 'word-kind', levelName(w) + ' · ' + w.kind), node('b', '', w.meaning),
      button('🔊 發音', () => speakWord(w)),
      remember,
      button('再練', () => { grade(w, false); refresh(); }),
      button('×', closeDetail, 'word-close'));
    head.lastChild.setAttribute('aria-label', '關閉單字說明');
    detail.replaceChildren(head);
    if (commonScope() && w.rank > 0) detail.append(node('p', 'word-kind', '常用排名 第 ' + w.rank));
    if (commonScope() && w.dx) detail.append(node('p', 'word-kind', 'Doctor-X 首次出現 ' + w.dx.ep + ' ' + w.dx.t));
    detail.append(sourceLine(w));
    detail.hidden = false;
    detail.scrollTop = 0;
    paintRemember();
  }
  // 還沒到期就不能再按「記得」，免得連按幾下就變成已熟。
  function paintRemember() {
    if (!active) return;
    const b = detail.querySelectorAll('.word-detail-head button')[1];
    b.disabled = !isDue(active);
    b.textContent = b.disabled ? '✓ 已記得' : '記得';
  }
  function closeDetail() {
    active = null;
    detail.hidden = true;
    grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
  }

  function inScope() {
    const part = scope.value;
    if (part === 'common') return commonWords();
    return wordsOf(course).filter(w => part === 'all' || w.quotes.some(q => String(q.part) === part));
  }
  const levels = ['N5', 'N4', 'N3', 'N2', 'N1', ''];
  const commonOrder = (a, b) => levels.indexOf(a.level) - levels.indexOf(b.level) ||
    (a.rank || Infinity) - (b.rank || Infinity) || 0;
  function refresh() {
    const query = search.value.trim().toLowerCase();
    const all = inScope();
    dx.hidden = !commonScope();
    shown = all.filter(w => (!commonScope() || !dxOnly || w.quotes.length) &&
      (level.value === 'all' || w.level === (level.value === 'none' ? '' : level.value)) &&
      (status.value === 'all' || (status.value === 'due' ? isDue(w) : stateOf(w) === status.value)) &&
      (!query || (w.word + w.reading + w.meaning + w.kind + levelName(w)).toLowerCase().includes(query)));
    if (commonScope()) shown.sort(commonOrder);
    cards.clear();
    grid.replaceChildren();
    for (const w of shown) {
      if (commonScope() && (!cards.size || [...cards.keys()].at(-1).level !== w.level)) {
        const count = shown.filter(x => x.level === w.level).length;
        grid.append(node('h3', 'word-section', levelName(w) + ' · ' + count + ' 字'));
      }
      const b = button('', () => playFrom(w, loop), 'word ' + stateOf(w));
      b.setAttribute('aria-pressed', String(w === active));
      const top = node('span', 'word-top');
      top.append(japanese(w), node('small', 'word-level', levelName(w)));
      b.append(top, node('span', 'word-zh', w.meaning));
      cards.set(w, b);
      grid.append(b);
    }
    if (!shown.length) grid.append(node('p', 'word-empty', '沒有符合的單字'));
    if (commonScope()) grid.append(node('p', 'word-note', '常用單字取自 Language Reactor 常用字排行（前 314 名）、收藏字幕與 Doctor-X 字幕選字（300 個）；N 級參考 open-anki-jlpt-decks（源自 tanos.co.uk），表外詞由編輯估計，JLPT 沒有公布官方單字表。'));
    if (active && !shown.includes(active)) closeDetail();
    paintRemember();
    const known = all.filter(w => stateOf(w) === 'known').length;
    el('wordCount').textContent = shown.length + ' 字 · 已熟 ' + known + ' / ' + all.length;
    el('startReview').textContent = '開始複習（' + Math.min(20, shown.filter(isDue).length) + '）';
    el('startReview').disabled = !shown.some(isDue);
    el('wordsPlay').disabled = el('wordsNext').disabled = !shown.length;
    paintPlayer();
  }

  // 複習：先出現目前篩選中到期的字，每回最多 20 個；不熟的字本回會再出現。
  function startReview() {
    const due = shown.filter(isDue);
    const seen = due.filter(record), fresh = due.filter(w => !record(w));
    queue = [...seen, ...fresh].slice(0, 20);
    total = queue.length;
    dialog.classList.add('reviewing');
    review.hidden = false;
    nextCard();
  }
  function nextCard() {
    flipped = false;
    stopSpeech();
    const w = queue[0];
    if (!w) {
      review.replaceChildren(node('p', 'review-done', '這一回完成了，共 ' + total + ' 個字。'),
        button('回到單字表', endReview, 'review-main'));
      review.lastChild.focus();
      return;
    }
    const reverse = el('wordDirection').value === 'zh';
    const card = button('', () => flip(w, reverse), 'review-card');
    card.append(reverse ? node('span', 'review-zh', w.meaning) : Object.assign(node('span', 'word-jp', w.word), {lang:'ja'}),
      node('small', '', '點一下看答案'));
    review.replaceChildren(node('p', 'review-left', '還剩 ' + queue.length + ' 個'), card, button('結束複習', endReview));
    card.focus();
  }
  function flip(w) {
    if (flipped) { speakWord(w); return; }
    flipped = true;
    speakWord(w);
    const card = review.querySelector('.review-card');
    card.replaceChildren(japanese(w), node('span', 'review-zh', w.meaning), node('small', '', w.kind + ' · 點一下再聽'));
    const answers = node('div', 'review-answers');
    answers.append(
      button('不熟，再來一次', () => { repeated.add(w); grade(w, false); queue.push(queue.shift()); nextCard(); }, 'again'),
      button('記得', () => { if (!repeated.has(w)) grade(w, true); queue.shift(); nextCard(); }, 'review-main'));
    card.after(answers, sourceLine(w));
  }
  function endReview() {
    stopSpeech();
    repeated.clear();
    queue = [];
    review.hidden = true;
    dialog.classList.remove('reviewing');
    refresh();
    if (dialog.open) (el('startReview').disabled ? el('wordsTitle') : el('startReview')).focus();
  }

  function setView(open) {
    const url = new URL(location.href);
    if (open) url.searchParams.set('view', 'words'); else url.searchParams.delete('view');
    history.replaceState(null, '', url);
    shareUrl.value = url.href;
  }
  let before = null, opened = false;
  function openWords() {
    stopSpeech();
    before = current;
    el('wordsRate').value = speechRate.value;
    el('wordsRepeat').value = repeats.value;
    opened = true;
    el('wordsTitle').textContent = course.title + ' 單字表';
    scope.replaceChildren(new Option('全部', 'all'), new Option('常用單字', 'common'), ...partOptions(p => '第 ' + p.part + (course.key === 'dx' ? ' 篇' : course.key === 'travel' ? ' 天' : course.key === 'unit02' ? ' 節' : ' 幕') + '（' + (p.short || p.range) + '）'));
    scope.value = activeTab;
    search.value = '';
    status.value = 'all';
    closeDetail();
    last = null;
    endReview();
    if (!dialog.open) dialog.showModal();
    grid.scrollTop = 0;
    setView(true);
  }

  // close 事件可能晚到（例如已經開始播放教材），所以關閉時立即整理，且只整理一次。
  function tidy() {
    if (!opened || dialog.open) return;
    opened = false;
    stopSpeech();
    if (current?.id === 'word') current = before;
    setView(false);
  }
  function closeWords() { dialog.close(); tidy(); }

  // 語速與重複次數和主畫面共用同一組設定。
  for (const [mine, main] of [[el('wordsRate'), speechRate], [el('wordsRepeat'), repeats]]) {
    mine.append(...[...main.options].map(o => new Option(o.text, o.value)));
    mine.onchange = () => { main.value = mine.value; main.onchange(); };
  }
  el('wordsPlay').onclick = () => {
    if (loop) { loop = false; updatePlayer(); return; } // 唸完這個字就停
    if (current?.word && utterance) { loop = true; updatePlayer(); return; }
    playFrom(shown.includes(active) ? active : following(), true);
  };
  el('wordsStop').onclick = stopSpeech;
  el('wordsNext').onclick = () => playFrom(following(), loop);
  onPlayerChange = paintPlayer;

  el('wordsButton').onclick = openWords;
  el('startReview').onclick = startReview;
  scope.onchange = status.onchange = search.oninput = level.onchange = refresh;
  dx.onclick = () => {
    dxOnly = !dxOnly;
    dx.setAttribute('aria-pressed', String(dxOnly));
    refresh();
  };
  el('closeWords').onclick = closeWords;
  dialog.onclose = tidy; // 按 Esc 關閉時
  if (new URL(location.href).searchParams.get('view') === 'words') openWords();
})();
