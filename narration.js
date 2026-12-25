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
  function finish(message) {
    active=false;
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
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
    for (const [id,time] of track) {
      const row=document.createElement('li');
      row.innerHTML='<time>'+time+'</time><div><div class="jp-line" lang="ja">'+convertToRuby(lines[id][0])+'</div><p></p></div>';
      row.querySelector('p').textContent=lines[id][1];
      list.append(row);
    }
    list.scrollTop=0;
    status.textContent='共 '+track.length+' 句，整段讀完算 1 遍';
  }
  function read(i,round) {
    const row=list.children[i];
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    row.setAttribute('aria-current','true');
    row.scrollIntoView({block:i?'nearest':'start'});
    status.textContent='第 '+round+' / '+count.value+' 遍 · 第 '+(i+1)+' / '+track.length+' 句';
    const jp=getPlainJapanese(lines[track[i][0]][0]);
    const plainJp=jp.replace('やり取りをする 医療','やり取りをする医療').replace('属さない フリーランス','属さないフリーランス').replace('専門医の','せんもんいの').replaceAll('一匹狼','いっぴきおおかみ').replace('大門未知子','だいもんみちこ').replace('ドクターＸ','ドクターエックス').replace('高額な金','高額なかね').replace(/ /g,'、');
    play({id:'narrator', plainJp, rate:Number(speed.value), ended() {
      if (!active || !dialog.open) return;
      if (i+1<track.length) read(i+1,round);
      else if (round<Number(count.value)) read(0,round+1);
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
  start.onclick=()=>{active=true;start.disabled=true;stop.disabled=false;read(0,1)};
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
