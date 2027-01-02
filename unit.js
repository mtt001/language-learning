// Read only the embedded data block. Never render the uploaded document.
const unitKey = 'travel-u02-v1';
const unitSections = ['報到與選位','地勤與廣播','機上需求','機艙廣播'];
function unitTrack(i) {
  const page = [10,22,26,37,41,53,58,69,73].findIndex(end => i < end);
  const n = i - [0,10,22,26,37,41,53,58,69][page] + 1;
  return '0'+(25+page)+'-'+String(n).padStart(2,'0');
}
function unitPart(i) { return i<26?1:i<41?2:i<58?3:4; }
function readUnit(data) {
  const line = (a,n) => Array.isArray(a) && a.length===n &&
    a.every(s=>typeof s==='string' && s.trim() && s.length<=300 && !/[<>&]/.test(s));
  if(data?.version!==unitKey || !Array.isArray(data.rows) || data.rows.length!==73 ||
    !data.rows.every(a=>line(a,6)) || !Array.isArray(data.quiz) || data.quiz.length!==18 ||
    !data.quiz.every(a=>line(a,3) && /^[1-9]\d?$/.test(a[0]) && Number(a[0])<=73))
    throw Error('Invalid Unit 02');
  return {version:unitKey,rows:data.rows,quiz:data.quiz};
}
function privateCourses() {
  const picker = document.getElementById('unitFile');
  const notice = document.getElementById('unitNotice');
  if(!picker) return [];
  picker.onchange = async () => {
    const file = picker.files[0];
    if(!file) return;
    try {
      if(file.size>500000) throw Error();
      const raw = (await file.text()).split('<script type="application/json" id="unit02">')[1];
      const data = readUnit(JSON.parse(raw.split('</script>')[0]));
      localStorage.setItem(unitKey,JSON.stringify(data));
    } catch {
      notice.textContent='未匯入。請選擇 Unit02 互動教材 HTML，並確認瀏覽器允許儲存。';
      picker.value='';
      return;
    }
    const url=new URL(location.href);
    url.searchParams.set('drama','unit02');
    url.searchParams.delete('view');
    url.hash='';
    if(location.href===url.href) location.reload();
    else location.replace(url.href);
  };
  let data;
  try {
    const stored=localStorage.getItem(unitKey);
    if(!stored) return [];
    data=readUnit(JSON.parse(stored));
  } catch { notice.textContent='無法讀取本機教材，請重新匯入。'; return []; }
  notice.textContent='已載入 73 句 · 深入學習可做改寫題';
  return [{
    key:'unit02', title:'Unit 02', subtitle:'登機手續、在飛機上', image:'plane.svg',
    parts:unitSections.map((short,i)=>({part:i+1,short,themeClass:'theme-part-'+(i+1),
      title:short,subtitle:'旅遊日語 · 本機教材',footerRight:short})),
    quotes:data.rows.map(([jp,zh,word,kana,meaning,tip],i)=>{
      const track=unitTrack(i), part=unitPart(i);
      const other=data.rows[unitPart(i+1)===part && i<72?i+1:i-1];
      const q=toQuote([part,'u'+track,jp,zh,track+' · '+unitSections[part-1],
        ['',word+'（'+kana+'）・重點詞・'+meaning,tip,unitSections[part-1],other[0],other[1]]]);
      q.exercises=data.quiz.flatMap(([n,prompt,answer],j)=>Number(n)===i+1?[{no:j+1,prompt,answer}]:[]);
      return q;
    })
  }];
}
