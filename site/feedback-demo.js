// The local demo never sends an answer or a recording to a model.
const demoThemes=[
 ['family traditions','visit my grandparents','family','relative'],
 ['personal qualities','help a shy classmate','kind','friendly'],
 ['hobbies','play the guitar','hobby','guitar'],
 ['healthy habits','walk to school','healthy','exercise'],
 ['shopping','compare prices','price','shop'],
 ['school life','study English','school','lesson'],
 ['future careers','read about different jobs','career','job'],
 ['holidays','travel by train','holiday','trip'],
 ['life in town','visit the local park','town','park'],
 ['the environment','recycle paper','recycle','nature'],
 ['the media','watch the news','news','media'],
 ['my country','explore Russian cities','country','city'],
 ['famous people','read about scientists','scientist','famous']
];
const demoRules={
 past:['Past Simple','После yesterday нужна прошедшая форма. У правильных глаголов добавь -ed, у неправильных вспомни вторую форму.'],
 verb:['Present Simple','С he, she и it к глаголу добавляется -s или -es. После does глагол остаётся в начальной форме.'],
 word:['Лексика по теме','Вспомни значение слова в контексте. Введи английское слово из подсказки по смыслу.'],
 mail:['Электронное письмо','Начни с обращения к другу. Перед подписью добавь завершающую фразу, например Best wishes.'],
 length:['Объём письма','Планируй 100–120 слов. Ответь на три вопроса и добавь детали к каждому ответу.'],
 detail:['Развёрнутый ответ','Добавь причину и пример. Связка because вводит объяснение, а for example помогает привести пример.']
};
const demoForms=['Грамматика','Лексика','Письмо','Устная часть'];
function demoName(i){return trainerTopicLabel(String(vocabulary[i].topicNumber))}
function demoOpen(i=0,mode=0){
 const view=$('#secondary-view');
 view.innerHTML=`<section class="ai-practice"><div class="ai-head"><button class="text-button" id="ai-back">← К заданиям</button><small>Демо AI-проверки (без подключения к Яндекс GPT)</small></div>
 <div class="ai-head"><label>Тема<select id="ai-topic">${vocabulary.map((c,j)=>`<option value="${j}" ${j===i?'selected':''}>${esc(demoName(j))}</option>`).join('')}</select></label>
 <label>Формат<select id="ai-format">${demoForms.map((v,j)=>`<option value="${j}" ${j===mode?'selected':''}>${v}</option>`).join('')}</select></label></div><div id="ai-work"></div></section>`;
 $('#ai-back').onclick=taskTrainerPage;
 $('#ai-topic').onchange=$('#ai-format').onchange=()=>demoOpen(+$('#ai-topic').value,+$('#ai-format').value);
 const [theme,action,word,other]=demoThemes[i];
 const prompt=[
  'Yesterday I ___ (decide) to '+action+'.',
  'Write the English word for “'+demoGloss(word)+'”.',
  'Write an email to Alex (100–120 words). What do you think about '+theme+'? How often do you discuss this topic with friends? What would you like to learn about it?',
  'Give a short talk about '+theme+'. Explain why this topic matters to you, give an example, describe your experience and share your opinion.'
 ][mode];
 $('#ai-work').innerHTML=`<form class="ai-practice"><strong lang="en">${esc(prompt)}</strong>
 <label>${mode===3?'Расшифровка устного ответа (без оценки произношения)':'Ответ'}<textarea id="ai-answer" required maxlength="3500" rows="${mode<2?2:6}" placeholder="Напиши по-английски"></textarea></label>
 <div class="ai-head"><button class="button dark">Проверить ответ</button><button type="button" class="button light" id="ai-example">Подставить пример</button></div></form>`;
 const input=$('#ai-answer');
 $('#ai-example').onclick=()=>input.value=['decide',word+'s','Hi Alex,\nThanks for your email! Yesterday I decide to '+action+'. I often discuss '+theme+' with my friends.\nBest wishes,\nSam','I want to talk about '+theme+'. Yesterday I decide to '+action+'.'][mode];
 $('#ai-work form').onsubmit=e=>{
  e.preventDefault();
  const raw=input.value.trim(),answer=raw.toLowerCase().replace(/[.!?]+$/,'');
  if(!raw){input.focus();return}
  const issues=new Map();
  if(mode===0&&answer!=='decided')issues.set('past','Yesterday указывает на прошлое. Правильный ответ — decided.');
  if(mode===1&&answer!==word)issues.set('word','Нужное слово — '+word+' ('+demoGloss(word)+').');
  if(mode>=2){
   const count=(raw.match(/[a-z]+(?:['’-][a-z]+)*/gi)||[]).length;
   if(!count){input.value='';input.reportValidity();return}
   const forms={decide:'decided',go:'went',see:'saw',visit:'visited',play:'played',watch:'watched',have:'had',do:'did',buy:'bought',meet:'met',study:'studied'};
   const past=answer.match(/\byesterday,?\s+(?:i|we|they|he|she|you)\s+(\w+)\b/);
   if(past&&Object.hasOwn(forms,past[1]))issues.set('past','Вместо «'+past[1]+'» после yesterday используй «'+forms[past[1]]+'».');
   const present=answer.match(/\b(he|she|it) (go|like|play|work|have|do|want|live)\b/);
   if(present)issues.set('verb','Исправь «'+present[0]+'» на «'+present[1]+' '+({go:'goes',do:'does',have:'has'}[present[2]]||present[2]+'s')+'».');
   if(mode===2){
    if(!/^(hi|hello|dear|hey)\b/i.test(raw)||!/(best wishes|all the best|love|yours|take care|best regards|good luck|cheers)\b/i.test(raw))issues.set('mail','Проверь обращение и завершение письма.');
    if(count<100||count>120)issues.set('length','В письме '+count+' сл. Требуется 100–120.');
   }else if(count<25)issues.set('detail','Для монолога ответ пока короткий. Объясни своё мнение и приведи пример.');
  }
  demoVerdict(i,mode,raw,issues);
 };
}
function demoGloss(word){
 return {family:'семья',relative:'родственник',kind:'добрый',friendly:'дружелюбный',hobby:'хобби',guitar:'гитара',healthy:'здоровый',exercise:'упражнение',price:'цена',shop:'магазин',school:'школа',lesson:'урок',career:'карьера',job:'работа (место работы)',holiday:'каникулы',trip:'поездка',town:'небольшой город',park:'парк',recycle:'перерабатывать отходы',nature:'природа',news:'новости',media:'СМИ',country:'страна',city:'крупный город',scientist:'учёный',famous:'знаменитый'}[word];
}
function demoVerdict(i,mode,raw,issues){
 const [,action,a,b]=demoThemes[i],box=$('#ai-work');
 box.innerHTML=`<div class="ai-practice" tabindex="-1"><h2>${issues.size?'Что стоит исправить':mode<2?'Верно':'В проверенных фрагментах ошибок не найдено'}</h2>
 <p class="ai-quote">${esc(raw)}</p>
 ${[...issues].map(([key,message])=>`<p><b>${demoRules[key][0]}</b><br>${esc(message)}</p>`).join('')}
 <p><b>Лексика для повторения (${esc(demoName(i))})</b><br>${a} (${demoGloss(a)}), ${b} (${demoGloss(b)})</p>
 ${mode>=2?'<small>Демо проверяет отдельные конструкции и объём. Содержание и балл ОГЭ не оцениваются.</small>':''}
 <div class="ai-head"><button class="button light" id="ai-exit">Выйти</button>${issues.size?'<button class="button dark" id="ai-fix">Исправить ошибку</button>':''}</div></div>`;
 $('#ai-exit').onclick=taskTrainerPage;
 if(issues.size)$('#ai-fix').onclick=()=>{
  state.corrections=[...new Set([...(state.corrections||[]),...[...issues.keys()].map(k=>i+'-'+k)])];
  save();showPage('today');
 };
 box.firstChild.focus();
}
function showCorrections(){
 if(!state.corrections?.length)return;
 const wrap=document.createElement('section');
 wrap.className='ai-practice ai-queue';
 wrap.innerHTML='<h2>Работа над ошибками</h2>';
 $('#secondary-view').prepend(wrap);
 for(const id of state.corrections){
  const [num,key]=id.split('-'),i=Number(num);
  if(!demoThemes[i]||!Object.hasOwn(demoRules,key))continue;
  const btn=document.createElement('button');btn.className='button light';
  btn.textContent=demoRules[key][0]+' ('+demoName(i)+')';
  btn.onclick=()=>openCorrection(wrap,id,i,key);wrap.append(btn);
 }
}
function openCorrection(wrap,id,i,key){
 const [theme,action,a,b]=demoThemes[i];
 const work={
  past:[['Last week I ___ (plan) to '+action+'.','planned'],['Yesterday we ___ (choose) to '+action+'.','chose']],
  verb:[['She ___ (want) to '+action+'.','wants'],['He ___ (have) time to '+action+'.','has']],
  word:[[demoGloss(a),a],[demoGloss(b),b]],
  mail:[['___ Alex, (привет, два символа)','hi'],['Best ___, (пожелания)','wishes']],
  length:[['В письме о '+theme+' сейчас 85 слов. Сколько добавить до минимума?','15'],['Сколько слов убрать из 130, чтобы осталось 120?','10']],
  detail:[['I often '+action+' ___ I enjoy it. (потому что)','because'],['For ___, I can talk about '+theme+'. (например)','example']]
 }[key];
 let n=0;
 function step(){
  wrap.innerHTML=`<strong>${demoRules[key][0]} (${esc(demoName(i))})</strong><p>${demoRules[key][1]}</p>
   <form class="ai-practice"><label>${n+1} / 2. ${esc(work[n][0])}<input required autocomplete="off"></label><output role="status"></output><div class="ai-head"><button class="button dark">Проверить</button><button type="button" class="button light">Выйти</button></div></form>`;
  wrap.querySelector('input').focus();
  wrap.querySelector('[type=button]').onclick=()=>showPage('today');
  wrap.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   const field=wrap.querySelector('input');
   if(field.value.trim().toLowerCase()!==work[n][1]){
    wrap.querySelector('output').textContent='Попробуй ещё раз. Подсказка — '+work[n][1];field.select();return;
   }
   if(++n<work.length)return step();
   state.corrections=state.corrections.filter(x=>x!==id);save();showPage('today');
   $('#secondary-view').insertAdjacentHTML('afterbegin','<p role="status">Оба ответа верны. Ошибка исправлена.</p>');
  };
 }
 step();
}
