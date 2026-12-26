function knowledgePage(){
  const view=$('#secondary-view');
  view.innerHTML=`<section class="knowledge-map" data-no-translate>
    <div class="map-tools">
      <div class="map-zoom" role="group" aria-label="${tr('Масштаб карты','Map zoom')}">
        <button data-zoom="out" aria-label="${tr('Отдалить','Zoom out')}">−</button>
        <button data-zoom="reset" title="${tr('Вернуть исходный вид','Reset view')}" aria-label="${tr('Вернуть исходный вид','Reset view')}"><span>100%</span><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg></button>
        <button data-zoom="in" aria-label="${tr('Приблизить','Zoom in')}">+</button>
      </div>
      <a class="button dark" href="assets/Slovo.xmind" download="Slovo.xmind"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>${tr('Скачать XMind','Download XMind')}</a>
      <a class="button light" id="map-svg" download="Slovo.svg">${tr('Скачать SVG','Download SVG')}</a>
    </div>
    <div class="map-stage" tabindex="0" role="region" aria-label="${tr('Карта. Стрелки перемещают карту, плюс и минус меняют масштаб, ноль возвращает исходный вид.','Map. Arrow keys move the map, plus and minus zoom, zero resets the view.')}"></div>
  </section>`;
  const stage=view.querySelector('.map-stage');
  const collapsed=new Set();
  const labels={grammar:'Grammar',vocabulary:'Vocabulary',skills:tr('Конкретные навыки','Specific skills'),english:tr('Навыки в английском','English skills'),exam:tr('Навыки для ОГЭ','Exam skills')};
  function draw(small,exporting=false){
    const w=small?360:940,h=small?550:624;
    const a=small?89:235,b=w-a,c=w/2;
    const top=small?66:76,first=small?172:192,mid=small?270:300,second=small?370:415,last=small?480:548;
    const wide=small?164:288,main=small?152:246;
    const expanded=id=>exporting||!collapsed.has(id);
    const line=d=>`<path d="${d}" stroke="#91bdf0" stroke-width="${small?2:2.6}" fill="none" stroke-linecap="round"/>`;
    function node(id,x,y,width,lines,kind){
      const center=kind==='center',leaf=kind==='leaf',big=kind==='big';
      const height=small?(leaf?78:big?52:58):(leaf?84:big?70:62);
      const size=small?(leaf?13:big?18:center?17:14):(leaf?17:big?26:center?23:19);
      const gap=size*1.25;
      const button=!exporting&&!leaf;
      const attrs=button?`class="map-node" role="button" aria-expanded="${expanded(id)}" aria-label="${labels[id]}" tabindex="0" data-branch="${id}"`:'';
      const bg=center?'#066ad9':leaf?'#fff':'#edf5ff';
      const ink=center?'#fff':leaf?'#485e77':'#12365e';
      return `<g transform="translate(${x} ${y})" ${attrs}>
        <rect x="${-width/2}" y="${-height/2}" width="${width}" height="${height}" rx="${leaf?20:height/2}" fill="${bg}" stroke="${center?'#066ad9':leaf?'#d7e3ef':'#c3dcfb'}" stroke-width="1.4"/>
        <text text-anchor="middle" fill="${ink}" font-size="${size}" font-weight="${leaf?450:650}">${lines.map((s,i)=>`<tspan x="0" y="${(i-(lines.length-1)/2)*gap+size*.34}">${esc(s)}</tspan>`).join('')}</text>
        ${button&&!expanded(id)?`<circle cx="${width/2-5}" cy="-18" r="11" fill="#066ad9" stroke="white" stroke-width="2"/><path d="M${width/2-10} -18h10m-5 -5v10" stroke="white" stroke-width="2"/>`:''}
      </g>`;
    }
    const note=small?tr(['Материалы','будут добавлены','позже'],['Materials will','be added later']):tr(['Материалы будут','добавлены позже'],['Materials will be','added later']);
    let paths=line(`M${a} ${first}H${b}`);
    let nodes='';
    for(const [x,id,skill] of [[a,'grammar','english'],[b,'vocabulary','exam']]){
      paths+=line(`M${x} ${first}C${x} ${mid} ${c} ${first} ${c} ${mid}`);
      nodes+=node(id,x,first,main,[labels[id]],'big');
      if(expanded(id)){
        paths+=line(`M${x} ${first}V${top}`);
        nodes+=node(null,x,top,wide,note,'leaf');
      }
      if(expanded('skills')){
        paths+=line(`M${c} ${mid}C${c} ${second} ${x} ${mid} ${x} ${second}`);
        const title=small&&preferences.language!=='en'?(skill==='english'?['Навыки','в английском']:['Навыки','для ОГЭ']):[labels[skill]];
        nodes+=node(skill,x,second,wide,title,'skill');
        if(expanded(skill)){
          paths+=line(`M${x} ${second}V${last}`);
          nodes+=node(null,x,last,wide,note,'leaf');
        }
      }
    }
    nodes+=node('skills',c,mid,small?232:324,[labels.skills],'center');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="-apple-system, BlinkMacSystemFont, Arial, sans-serif"><rect width="100%" height="100%" fill="white"/>${paths}${nodes}</svg>`;
  }
  view.querySelector('#map-svg').href='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(draw(false,true));
  const camera=knowledgeCamera(stage,view,toggle);
  function paint(){
    stage.innerHTML=draw(stage.clientWidth<660);
    camera.update();
  }
  function toggle(control){
    if(!control)return;
    const id=control.dataset.branch;
    if(collapsed.has(id))collapsed.delete(id);else collapsed.add(id);
    paint();
    stage.querySelector(`[data-branch="${id}"]`).focus({preventScroll:true});
  }

  paint();
  let narrow=stage.clientWidth<660;
  const observer=new ResizeObserver(()=>{
    if(!stage.isConnected){observer.disconnect();return}
    const next=stage.clientWidth<660;
    if(next!==narrow){narrow=next;paint();camera.reset()}else camera.update();
  });
  observer.observe(stage);
}

// Only the view moves. The SVG used for downloads stays in its original coordinates.
function knowledgeCamera(stage,view,toggle){
  const button=id=>view.querySelector('[data-zoom="'+id+'"]');
  const percent=button('reset').querySelector('span');
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  let scale=1,x=0,y=0;
  function update(){
    const svg=stage.firstElementChild;
    const limitX=(stage.clientWidth+svg.clientWidth*scale)/2-90;
    const limitY=(stage.clientHeight+svg.clientHeight*scale)/2-90;
    x=clamp(x,-limitX,limitX);
    y=clamp(y,-limitY,limitY);
    svg.style.transform=`translate(${x}px,${y}px) scale(${scale})`;
    percent.textContent=Math.round(scale*100)+'%';
    button('in').disabled=scale>=4;
    button('out').disabled=scale<=0.4;
  }
  function reset(){x=y=0;scale=1;update()}
  function zoom(factor,px=0,py=0){
    const next=clamp(scale*factor,0.4,4);
    x=px+(x-px)*next/scale;
    y=py+(y-py)*next/scale;
    scale=next;
    update();
  }
  button('in').onclick=()=>zoom(1.25);
  button('out').onclick=()=>zoom(0.8);
  button('reset').onclick=reset;
  function point(e){
    const box=stage.getBoundingClientRect();
    return {x:e.clientX-box.left-box.width/2,y:e.clientY-box.top-box.height/2};
  }
  stage.addEventListener('wheel',e=>{
    e.preventDefault();
    const p=point(e);
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1);
    zoom(Math.exp(-clamp(delta*(e.ctrlKey?0.01:0.002),-0.45,0.45)),p.x,p.y);
  },{passive:false});

  const pointers=new Map();
  let tap=null,dragging=false;
  function pair(){
    const [a,b]=pointers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  stage.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2)return;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,point(e));
    tap=pointers.size===1?e.target.closest('[data-branch]'):null;
    dragging=pointers.size===2;
  };
  stage.onpointermove=e=>{
    const old=pointers.get(e.pointerId);
    if(!old)return;
    const p=point(e);
    if(!dragging&&Math.hypot(p.x-old.x,p.y-old.y)<5)return;
    dragging=true;
    tap=null;
    stage.classList.add('panning');
    const before=pointers.size===2?pair():old;
    pointers.set(e.pointerId,p);
    const after=pointers.size===2?pair():p;
    x+=after.x-before.x;
    y+=after.y-before.y;
    if(pointers.size===2)zoom(after.d/before.d,after.x,after.y);
    else update();
  };
  function finish(e){
    if(!pointers.delete(e.pointerId))return;
    if(!pointers.size)stage.classList.remove('panning');
    if(e.type==='pointerup'&&tap&&!dragging)toggle(tap);
    tap=null;
  }
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=finish;
  stage.onclick=e=>{if(e.detail===0)toggle(e.target.closest('[data-branch]'))};
  stage.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    switch(e.key){
      case 'Enter':case ' ':toggle(e.target.closest('[data-branch]'));break;
      case '+':case '=':zoom(1.25);break;
      case '-':zoom(0.8);break;
      case '0':reset();break;
      case 'ArrowLeft':x-=40;update();break;
      case 'ArrowRight':x+=40;update();break;
      case 'ArrowUp':y-=40;update();break;
      case 'ArrowDown':y+=40;update();break;
      default:return;
    }
    e.preventDefault();
  };
  return {update,reset};
}
