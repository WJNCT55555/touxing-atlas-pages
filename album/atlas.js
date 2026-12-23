// 图册编号独立于人物图鉴。角色及身份按来源顺序索引，避免同名或待核名图片被自动合并。
const atlas = (() => {
  const phases = ['1–33', '34–66', '67–100', '101–140', '141–180', '181–220'];
  const scopes = [['all','全部 1–220 话'],['old','第 1–100 话'],['new','第 101–220 话']];
  const modes = [['all','不限完整度'],['complete','三阶段已齐'],['missing','有阶段待补']];
  const entries = albumEntries.map(({name,person,frames},i) => {
    const shots = frames.map(([id,phase,ch,page,aux,note,w,h,source]) => ({
      id,phase,ch,page,aux,note,w,h,source:source||'https://www.doubaomanhua.com/detail/nKedxlaeYP/'+ch+'.html'
    }));
    const periods = ['old','new'].map((scope,j) => {
      const stages = [0,1,2].map(k => {
        const phase = j*3+k, all=shots.filter(s=>s.phase===phase);
        return {phase, clear:all.filter(s=>!s.aux), aux:all.filter(s=>s.aux)};
      });
      return {scope,stages,complete:stages.every(s=>s.clear.length>=3)};
    }).filter(p=>p.stages.some(s=>s.clear.length+s.aux.length));
    return {name,person,shots,periods,id:i+1};
  });
  const count = entries.reduce((n,e)=>n+e.shots.length,0);
  let visibleShots=[], activeEntry, focusCard=0;
  const byPerson = new Map();
  for(const e of entries) if(e.person){
    if(!byPerson.has(e.person))byPerson.set(e.person,[]);
    byPerson.get(e.person).push(e);
  }
  function asset(path) {
    const embedded=document.getElementById(path);
    return embedded ? embedded.textContent : path;
  }
  function photo(s,size='thumb'){
    return asset('album/'+size+'/'+String(s.id).padStart(3,'0')+'.webp');
  }
  const label = s => '第'+s.ch+'话 · 第'+s.page+'页';
  function type(s){return s.aux?'辅助造型':'发色瞳色参考'}
  function matching(e,query){
    const p=B.get(e.person);
    return clean([e.name,e.person,p?.a].join(' ')).includes(query);
  }
  function profileLinks(z){
    const albums=byPerson.get(z.n);
    if(!albums)return '';
    return '<div class="album-links">'+albums.map(e=>{
      const sample=e.shots.filter(s=>!s.aux);
      const shots=sample.length>=3?sample:e.shots;
      const preview=[...new Set([shots[0],shots[Math.floor(shots.length/2)],shots[shots.length-1]])];
      const title=albums.length===1?'角色图册':e.name;
      return '<a href="#album-'+e.id+'" class="album-jump" aria-label="查看'+esc(e.name)+'的角色图册，'+shotsCount(e)+'"><span aria-hidden="true">'+
        preview.map(s=>'<img alt="" src="'+photo(s)+'">').join('')+'</span><b>'+esc(title)+' · '+shotsCount(e)+'</b></a>';
    }).join('')+'</div>';
  }
  function shotsCount(e){return e.shots.length+' 张'}
  function extraMatches(k){
    if(!k)return '';
    const hits=entries.filter(e=>!e.person && matching(e,k));
    return hits.length?'<h4>角色图册 · '+hits.length+'</h4>'+hits.map(e=>
      '<a href="#album-'+e.id+'"><img class="ava" loading="lazy" src="'+photo(e.shots[0])+'" alt=""><b>'+esc(e.name)+'</b><small>'+shotsCount(e)+'</small></a>').join(''):'';
  }
  function albumAliases(z){return (byPerson.get(z.n)||[]).map(e=>e.name).join(' ')}
  function options(list,selected){
    return list.map(([value,name])=>'<option value="'+value+'"'+(selected===value?' selected':'')+'>'+name+'</option>').join('');
  }
  function periodsFor(e,part,mode){
    return e.periods.filter(p=>(part==='all'||part===p.scope) &&
      (mode==='all'||p.complete===(mode==='complete')));
  }
  function parts(p){return p.stages.flatMap(s=>s.clear.concat(s.aux))}
  function queryString(query,part,mode) {
    const params=new URLSearchParams();
    if(query)params.set('q',query);
    if(part!=='all')params.set('part',part);
    if(mode!=='all')params.set('mode',mode);
    return params.size?'?'+params:'';
  }
  function info(){
    modal('<h2>图册说明与下载</h2><p>按漫画网站的目录编号与网页页序整理，页序包含封面与广告。截图保留原作像素与配色，点开可查看原尺寸。</p>'+
      '<p>第 1–100 话和第 101–220 话各分为三个阶段。每阶段以 3 张发色瞳色参考为目标。辅助图可用于服饰、动作或特殊形态参考，单独计数。缺图只表示尚未收齐。</p>'+
      '<p>原目录第 1–4 项对应正文第 2–5 回，第 5、6 项均为第 6 回。原作第 1 回正文尚未补齐。身份存疑的图片已在图下注明。</p>'+
      '<div class="flex">'+[['index.csv','截图索引'],['missing.csv','缺图清单'],['guide.txt','阅读说明']].map(([file,title])=>'<a class="pill" download="'+title+'.'+file.split('.')[1]+'" href="'+asset('album/'+file)+'">'+title+'</a>').join('')+'</div>'+
      '<p class="mut">原作《偷星九月天》 · 周洪滨、小松<br>配图及注释整理自 <a class="subtle" target="_blank" rel="noopener noreferrer" href="https://touxing-character-atlas.happyalder15.chatgpt.site/">角色参考图册</a></p>');
  }
  function index(query,part,mode){
    main.innerHTML='<div class="album-main"><div class="fit"><div><h1>角色图册</h1><p class="mut">第 1–220 话　·　'+entries.length+' 个角色及身份　·　'+count+' 张原图</p></div>'+
      '<button class="pill" id="album-info">说明与下载</button></div>'+
      '<div class="album-tools"><input type="search" id="aq" aria-label="搜索图册中的角色和身份" placeholder="搜角色、别名或身份" value="'+esc(query)+'">'+
      '<select id="ascope" aria-label="话数范围">'+options(scopes,part)+'</select><select id="amode" aria-label="图册完整度">'+options(modes,mode)+'</select></div>'+
      '<div class="fit album-stat"><span id="album-count" aria-live="polite"></span><button class="subtle" id="areset">清除筛选</button></div><div class="album-grid" id="albums"></div></div>';
    const aq=$('aq'), scope=$('ascope'), amode=$('amode');
    $('album-info').onclick=info;
    function filter(){
      const key=clean(aq.value), qs=queryString(aq.value,scope.value,amode.value);
      const link='#album'+qs;
      if(location.hash!==link)history.replaceState(null,'',link);
      let n=0,total=0;
      const result=entries.map(e=>{
        if(!matching(e,key))return '';
        const periods=periodsFor(e,scope.value,amode.value);
        if(!periods.length)return '';
        const shots=periods.flatMap(parts);
        n++;
        total+=shots.length;
        const first=shots.find(s=>!s.aux)||shots[0];
        return '<a class="album-card" id="ac'+e.id+'" href="#album-'+e.id+esc(qs)+'"><div class="album-cover"><img loading="lazy" decoding="async" alt="" src="'+photo(first)+'"><span>'+shots.length+' 张</span></div>'+
          '<b>'+esc(e.name)+'</b><small>'+(periods.length===2?'1–220':periods[0].scope==='old'?'1–100':'101–220')+' 话'+(periods.every(p=>p.complete)?' · 已齐':'')+'</small></a>';
      }).join('');
      $('albums').innerHTML=result||'<p class="album-none">没有匹配的角色，试试其他名字或清除筛选。</p>';
      $('album-count').textContent=n+' 个条目 · '+total+' 张图';
      $('areset').hidden=!qs;
    }
    aq.oninput=scope.onchange=amode.onchange=filter;
    aq.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('albums').querySelector('a')?.click()};
    $('areset').onclick=()=>{aq.value='';scope.value=amode.value='all';filter();aq.focus()};
    filter();
  }
  function tile(s){
    const i=visibleShots.push(s)-1;
    return '<figure><button class="album-img" data-frame="'+i+'" aria-label="放大'+label(s)+'，'+esc(s.note)+'"><img loading="lazy" decoding="async" alt="'+esc(s.note)+'" src="'+photo(s)+'"></button>'+
      '<figcaption><a class="album-source" href="'+esc(s.source)+'" target="_blank" rel="noopener noreferrer">'+label(s)+'</a><p>'+esc(s.note)+'</p></figcaption></figure>';
  }
  function stage(st){
    const n=st.clear.length,a=st.aux.length,missing=Math.max(0,3-n);
    const row=images=>'<div class="album-row">'+images.map(tile).join('')+'</div>';
    return '<section class="album-stage"><div class="fit"><h3>第 '+phases[st.phase]+' 话</h3><small>清晰 '+n+' · 辅助 '+a+'</small></div>'+
      (n?row(st.clear.slice(0,3)):'')+
      (missing?'<p class="album-missing">尚缺 '+missing+' 张发色瞳色参考</p>':'')+
      (n>3?'<details><summary>更多清晰参考（'+(n-3)+'）</summary>'+row(st.clear.slice(3))+'</details>':'')+
      (a?'<details open><summary>辅助造型（'+a+'）</summary>'+row(st.aux)+'</details>':'')+'</section>';
  }
  function detail(entry,query,part,mode){
    const qs=queryString(query,part,mode);
    const z=B.get(entry.person);
    let periods=periodsFor(entry,part,mode);
    if(!periods.length)periods=entry.periods;
    visibleShots=[];
    activeEntry=entry;
    focusCard=entry.id;
    const clear=entry.shots.filter(s=>!s.aux).length;
    main.innerHTML='<div class="album-main"><div class="fit"><div class="flex"><a class="subtle" href="#album'+esc(qs)+'">返回图册</a>'+
      (z?'<a class="pill" href="#'+z.id+'">人物图鉴 · '+z.n+'</a>':'')+'</div>'+shareBtn+'</div>'+
      '<div class="fit"><h1>'+esc(entry.name)+'</h1><button class="subtle" id="album-info">说明与下载</button></div>'+
      '<div class="fit album-meta"><span>共 '+shotsCount(entry)+' · 发色瞳色参考 '+clear+' 张 · 辅助造型 '+(entry.shots.length-clear)+' 张</span>'+
      (periods.length<entry.periods.length?'<a href="#album-'+entry.id+'" class="pill">查看全部阶段</a>':'')+'</div>'+
      periods.map(p=>'<section class="album-period"><div class="flex"><h2>'+(p.scope==='old'?'第 1–100 话':'第 101–220 话')+'</h2><span class="tag">'+(p.complete?'三阶段已齐':'部分阶段待补')+'</span></div><div class="album-phases">'+p.stages.map(stage).join('')+'</div></section>').join('')+
      '<p class="mut">点击图片放大，点击话数查看来源。页序包含封面和广告，目录编号可能与原作回目不同。</p></div>';
    $('album-info').onclick=info;
    main.querySelector('.album-main').onclick=event=>{
      const button=event.target.closest('[data-frame]');
      if(button)view(+button.dataset.frame);
    };
  }
  let position=0;
  function view(i){
    position=(i+visibleShots.length)%visibleShots.length;
    const s=visibleShots[position],src=photo(s,'full');
    pop.classList.add('album-viewer');
    modal('<div class="album-view-title"><b>'+esc(activeEntry.name)+'</b><small aria-live="polite">'+(position+1)+' / '+visibleShots.length+'</small></div>'+
      '<a class="album-full" href="'+src+'" target="_blank" rel="noopener"><img alt="'+esc(s.note)+'" src="'+src+'"></a>'+
      '<div class="fit album-caption"><a class="subtle" href="'+esc(s.source)+'" target="_blank" rel="noopener noreferrer">'+label(s)+'</a><small>'+type(s)+' · '+s.w+' × '+s.h+'</small></div>'+
      '<p>'+esc(s.note)+'</p><div class="fit"><div class="flex">'+(visibleShots.length>1?'<button class="pill" id="aprev">上一张</button><button class="pill" id="anext">下一张</button>':'')+'</div>'+
      '<a href="'+src+'" download="'+esc(activeEntry.name)+'-'+s.ch+'-'+s.page+'-'+s.id+'.webp" class="pill primary">保存原图</a></div>');
    if($('aprev')){
      $('aprev').onclick=()=>view(position-1);
      $('anext').onclick=()=>view(position+1);
    }
  }
  function init(){
    pop.addEventListener('close',()=>pop.classList.remove('album-viewer'));
    pop.addEventListener('keydown',e=>{
      if(!pop.classList.contains('album-viewer'))return;
      if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();
        view(position+(e.key==='ArrowLeft'?-1:1));
      }
    });
  }
  function renderAlbum(id){
    const params=new URLSearchParams(location.hash.split('?')[1]||'');
    const part=scopes.find(([k])=>k===params.get('part'))?.[0]||'all';
    const mode=modes.find(([k])=>k===params.get('mode'))?.[0]||'all';
    const query=params.get('q')||'', entry=entries[Number(id)-1];
    if(entry)detail(entry,query,part,mode);
    else index(query,part,mode);
    document.title=(entry?entry.name+' · ':'')+'角色图册 | 偷星九月天';
    return entry;
  }
  function restore(id){
    const card=!id&&focusCard&&$('ac'+focusCard);
    window.scrollTo(0,0);
    if(card && card.offsetTop>$('albums').firstElementChild.offsetTop){
      card.scrollIntoView({block:'center'});
      card.focus({preventScroll:true});
    }
    if(!id)focusCard=0;
  }
  return {init,profileLinks,albumAliases,extraMatches,renderAlbum,restore};
})();
