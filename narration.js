// S4E7 日文 CC 的旁白，按語意合併字幕，保留原順序，不朗讀穿插的角色對話。
(() => {
  const lines = [
    ['これは 一匹狼(いっぴきおおかみ)の女医(じょい)の話(はなし)である','這是一位獨來獨往的女醫師的故事。'],
    ['2016年(ねん) 白(しろ)い巨塔(きょとう)の崩壊(ほうかい)は とどまるところを知(し)らず 命(いのち)のやり取(と)りをする 医療(いりょう)は 迷走(めいそう)を極(きわ)めていた','2016 年，白色巨塔的崩塌之勢仍未止息，攸關人命的醫療體系也徹底迷失了方向。'],
    ['有名(ゆうめい)大学病院(だいがくびょういん)は ブランド力(りょく)の強化(きょうか)に奔走(ほんそう)し 一方(いっぽう) 高(たか)いスキルを持(も)つ外科医(げかい)は 高額(こうがく)な金(かね)で海外(かいがい)へ流出(りゅうしゅつ)','知名大學醫院忙著提升品牌形象，另一方面，技術高超的外科醫師紛紛在高薪吸引下轉往海外。'],
    ['医学界(いがくかい)は さらなるグローバルな 弱肉強食(じゃくにくきょうしょく)の時代(じだい)に突入(とつにゅう)した','醫界邁入了弱肉強食的時代，競爭也愈來愈全球化。'],
    ['そんな中(なか) どこの組織(そしき)にも属(ぞく)さない フリーランス すなわち 一匹狼(いっぴきおおかみ)のドクターが現(あらわ)れた','就在這時，出現了不隸屬於任何組織的自由工作者，也就是獨來獨往的醫師。'],
    ['例(たと)えば この女(おんな)','比如說，這個女人。'],
    ['群(む)れを嫌(きら)い 権威(けんい)を嫌(きら)い 束縛(そくばく)を嫌(きら)い…','她討厭成群結隊，討厭權威，討厭束縛……'],
    ['専門医(せんもんい)のライセンスと たたき上(あ)げのスキルだけが 彼女(かのじょ)の武器(ぶき)だ','專科醫師執照和靠實戰磨練出來的本事，就是她僅有的武器。'],
    ['外科医(げかい) 大門(だいもん)未知子(みちこ) またの名(な)を ドクターＸ','外科醫師，大門未知子。人稱 Doctor-X。']
  ];
  const lessons = [
  ["N3","一匹狼（いっぴきおおかみ）・名詞・獨來獨往的人；女医（じょい）・名詞・女醫師；話（はなし）・名詞・故事","「これは～の話である」用來介紹故事主題。「である」相當於「です」的書面敘述形式，語氣莊重，適合旁白或文章。","「一匹狼」原指獨行的狼，比喻不依附團體、獨自做事的人。開場藉此勾勒女醫師的形象。","これは一人(ひとり)で店(みせ)を始(はじ)めた料理人(りょうりにん)の話(はなし)である。","這是一位獨自開店的廚師的故事。"],
  ["N1","崩壊（ほうかい）・名詞・崩塌；命（いのち）・名詞・生命；迷走（めいそう）・名詞・迷失方向","「とどまるところを知らず」表示某種變化持續發展，彷彿沒有盡頭。「知らず」是「知らない」較書面的連接形式。「～を極める」強調達到極高程度。","「命のやり取り」在此指攸關生死的工作。旁白以強烈的措辭描寫醫療體系持續崩解、陷入混亂的局面。","物価(ぶっか)の上昇(じょうしょう)はとどまるところを知(し)らず、家計(かけい)は厳(きび)しさを増(ま)していた。","物價漲勢始終未歇，家庭的經濟負擔也愈來愈重。"],
  ["N2","強化（きょうか）・名詞・強化；奔走（ほんそう）・名詞・四處奔忙；流出（りゅうしゅつ）・名詞・外流","「～に奔走する」表示為達成某個目的而忙著奔走。「一方」引出另一面的情況。「～を持つ」可放在名詞前，表示具備某種能力或特質。","醫院忙著提升品牌，外科醫師卻因高額報酬而流向海外。句尾省略述語的完整形式，讓旁白節奏更緊湊。","店長(てんちょう)は新店舗(しんてんぽ)の開店(かいてん)に奔走(ほんそう)し、一方(いっぽう)で古(ふる)い店(みせ)の改装(かいそう)も進(すす)めていた。","店長忙著籌備新店開張，同時也在進行老店的整修。"],
  ["N2","医学界（いがくかい）・名詞・醫學界；弱肉強食（じゃくにくきょうしょく）・名詞・弱肉強食；突入（とつにゅう）・名詞・進入","「～に突入する」表示進入某個階段，常帶有情勢突然變化或進入激烈階段的語感。「さらなる」放在名詞前，表示程度進一步加深。","「グローバルな」修飾競爭環境，指出醫界的弱肉強食已擴及全球。","準備(じゅんび)が終(お)わり、店(みせ)の開店(かいてん)に向(む)けた最終(さいしゅう)段階(だんかい)に突入(とつにゅう)した。","準備工作結束，店家進入了開幕前的最後階段。"],
  ["N2","組織（そしき）・名詞・組織；属する（ぞくする）・自動詞・隸屬；現れる（あらわれる）・自動詞・出現","「どこの～にも～ない」搭配否定，表示任何一處都不。「すなわち」用來換句話說，進一步說明前面的概念。","旁白先說這位醫師不隸屬任何組織，再用「一匹狼」點出她獨立行動的作風。","どこの会社(かいしゃ)にも属(ぞく)さない、つまり独立(どくりつ)した働(はたら)き方(かた)を選(えら)びました。","我選擇不隸屬任何公司，也就是以獨立的方式工作。"],
  ["N5","例えば（たとえば）・副詞・例如；女（おんな）・名詞・女人；この・連體詞・這個","「例えば」用來舉例，後面接具體的人或事物。此處省略了完整述語，讓聽者把注意力放在接著登場的人物上。","旁白說完獨立醫師的特徵後，以「この女」引出主角。日常談話稱呼他人時，宜依情境改用姓名或「この人」。","例(たと)えば、この店(みせ)なら朝(あさ)も焼(や)きたてのパンが買(か)えます。","例如，這家店早上也買得到剛烤好的麵包。"],
  ["N3","群れ（むれ）・名詞・群體；権威（けんい）・名詞・權威；束縛（そくばく）・名詞・束縛；嫌う（きらう）・他動詞・厭惡","「嫌い」在這裡是動詞「嫌う」的連用形，連接後面的敘述。反覆使用「～を嫌い」可以有節奏地列舉對象。","連續列出群體、權威與束縛，突出主角排斥受人支配的態度。口語通常會用「嫌って」或分成完整句子。","彼(かれ)は無駄(むだ)を嫌(きら)い、毎朝(まいあさ)の予定(よてい)を前日(ぜんじつ)に立(た)てる。","他討厭浪費，所以每天早上的行程都在前一天排好。"],
  ["N2","専門医（せんもんい）・名詞・專科醫師；たたき上げ（たたきあげ）・名詞・靠實務磨練出來的人或本領；武器（ぶき）・名詞・武器","「～と～だけが～だ」限定只有前述兩項具有某種作用。「たたき上げの」修飾名詞，強調本領是經由實際歷練累積而成。","這裡把執照和實戰磨練的技術比喻為武器，凸顯主角憑專業立足。","長年(ながねん)の経験(けいけん)と現場(げんば)で学(まな)んだ技術(ぎじゅつ)だけが、私(わたし)の武器(ぶき)だ。","多年的經驗和在現場學到的技術，就是我僅有的武器。"],
  ["N3","外科医（げかい）・名詞・外科醫師；またの名（またのな）・名詞・別名；未知子（みちこ）・固有名詞・未知子","「またの名を～」用來介紹別名，後面常省略「という」等述語。人物介紹中先說職業與姓名，再補上別名，語氣凝練。","旁白最後報出大門未知子的姓名與 Doctor-X 這個稱號，為人物介紹收尾。","彼女(かのじょ)は料理研究家(りょうりけんきゅうか)の山田(やまだ)さん、またの名(な)をお弁当(べんとう)先生(せんせい)という。","她是料理研究家山田，也被稱為便當老師。"]
];
  const tracks = [
    [[0,'06:03'],[1,'06:08'],[2,'06:31'],[3,'06:49'],[4,'06:59'],[5,'07:15'],[6,'07:18'],[7,'07:23'],[8,'07:33']],
    [[0,'43:43'],[6,'43:49'],[7,'43:54'],[8,'44:04']]
  ];
  const dialog=el('narration'), list=el('narList'), status=el('narStatus');
  const start=el('narStart'), stop=el('narStop'), count=el('narCount'), speed=el('narSpeed');
  const tabs=[...dialog.querySelectorAll('[data-track]')];
  count.innerHTML=repeats.innerHTML;
  speed.innerHTML=speechRate.innerHTML;
  let track, previous, active;
  const learnedKey=id=>'dx-narration-s4e7-'+id;
  const done=new Set();
  try {
    lines.forEach((_,id)=>{if(localStorage.getItem(learnedKey(id))==='1') done.add(id)});
  } catch {el('saveWarning').hidden=false}
  function paintRow(i) {
    const row=list.children[i], learned=done.has(track[i][0]);
    row.querySelector('.nar-book').textContent=learned?'📖 深入學習 ✓':'📖 深入學習';
  }
  function study(i) {
    cancel();
    stopSpeech();
    const [id,time]=track[i];
    const item=toQuote([1,'narrator',...lines[id],track===tracks[0]?'片頭長版':'片尾短版',lessons[id]]);
    item.source='S4E7 00:'+time;
    item.sourceNote='日文 CC 旁白，依語意合併字幕。';
    item.plainJp=spokenLine(id);
    item.rate=Number(speed.value);
    item.repeatCount=Number(count.value);
    const mark=el('mark');
    function paint() {
      mark.textContent=done.has(id)?'✓ 已學 · 取消':'標記已學';
      mark.setAttribute('aria-pressed',String(done.has(id)));
      paintRow(i);
    }
    mark.onclick=()=>{
      done.has(id)?done.delete(id):done.add(id);
      try {localStorage.setItem(learnedKey(id),done.has(id)?'1':'0')}
      catch {el('saveWarning').hidden=false}
      paint();
    };
    paint();
    renderLesson(item,'旁白 · '+time,i,track.length,study);
  }
  function finish(message) {
    active=false;
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    list.querySelectorAll('.nar-say').forEach(btn=>btn.setAttribute('aria-pressed','false'));
    start.disabled=false;
    stop.disabled=true;
    status.textContent=message;
  }
  function cancel() {
    if (active && current?.id==='narrator') stopSpeech();
    finish('已停止');
  }
  function select(i) {
    cancel();
    track=tracks[i];
    tabs.forEach((btn,k)=>btn.setAttribute('aria-pressed',String(i===k)));
    list.replaceChildren();
    for (const [i,[id,time]] of track.entries()) {
      const row=document.createElement('li');
      row.innerHTML='<time>'+time+'</time><div><div class="jp-line" lang="ja">'+convertToRuby(lines[id][0])+'</div><p></p></div>';
      row.querySelector('p').textContent=lines[id][1];
      const tools=document.createElement('div');
      tools.className='nar-tools';
      tools.innerHTML='<button class="nar-say" aria-pressed="false">🔊 單句朗讀</button><button class="nar-book" aria-haspopup="dialog"></button>';
      const [say,book]=tools.children;
      say.setAttribute('aria-label',time+' 單句朗讀');
      book.setAttribute('aria-label',time+' 深入學習');
      say.onclick=()=>begin(i);
      book.onclick=()=>study(i);
      row.append(tools);
      list.append(row);
      paintRow(i);
    }
    list.scrollTop=0;
    status.textContent='共 '+track.length+' 句 · 單句與整段共用重複次數';
  }
  function spokenLine(id) {
    const jp=getPlainJapanese(lines[id][0]);
    return jp.replace('やり取りをする 医療','やり取りをする医療').replace('属さない フリーランス','属さないフリーランス').replace('専門医の','せんもんいの').replaceAll('一匹狼','いっぴきおおかみ').replace('大門未知子','だいもんみちこ').replace('ドクターＸ','ドクターエックス').replace('高額な金','高額なかね').replace(/ /g,'、');
  }
  function begin(index=null) {
    cancel();
    active=true;
    start.disabled=index===null;
    stop.disabled=false;
    read(index??0,1,index!==null);
  }
  function read(i,round,single) {
    const row=list.children[i];
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    row.setAttribute('aria-current','true');
    if (single) row.querySelector('.nar-say').setAttribute('aria-pressed','true');
    row.scrollIntoView({block:i?'nearest':'start'});
    status.textContent=(single?'單句':'整段')+' · 第 '+round+' / '+count.value+' 遍 · 第 '+(i+1)+' / '+track.length+' 句';
    const plainJp=spokenLine(track[i][0]);
    play({id:'narrator', plainJp, rate:Number(speed.value), ended() {
      if (!active || !dialog.open) return;
      if (!single && i+1<track.length) read(i+1,round,false);
      else if (round<Number(count.value)) read(single?i:0,round+1,single);
      else {finish('已完成 '+round+' 遍');updatePlayer();}
    }, failed(){finish('無法朗讀，請檢查裝置的日文語音。')}});
  }
  tabs.forEach((btn,i)=>btn.onclick=()=>select(i));
  el('narOpen').onclick=()=>{
    previous=current;
    stopSpeech();
    count.value=repeats.value;
    speed.value=speechRate.value;
    dialog.showModal();
    select(0);
  };
  start.onclick=()=>begin();
  stop.onclick=cancel;
  el('narClose').onclick=()=>{dialog.close();tidy()};
  function tidy() {
    if (dialog.open) return;
    cancel();
    if (current?.id==='narrator') current=previous;
  }
  dialog.onclose=tidy;
  dialog.addEventListener('cancel',()=>cancel());
  dialog.onclick=e=>{if(e.target===dialog)el('narClose').click()};
  addEventListener('pagehide',cancel);
  el('narOpen').hidden=course.key!=='dx';
})();
