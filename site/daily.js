const dayKey = (offset=0) => {
 const date=new Date();
 date.setDate(date.getDate()+offset);
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
};
const planDays=(start,end)=>Math.max(1,1+(Date.parse(end)-Date.parse(start))/86400000);
const midnight=key=>new Date(key+'T00:00:00').getTime();
const planDate=time=>new Date(time).toLocaleDateString(tr('ru-RU','en-GB'),{day:'numeric',month:'long'});

function nextReview(taskId,chapterId,rating){
 const stages=state.reviewStages??={};
 if(rating<1440){
  stages[taskId]=rating===5?0:Math.max(0,(stages[taskId]||0)-1);
  return Date.now()+rating*60000;
 }
 const intervals=[1,3,7,14,30,60,120];
 const stage=Math.min(intervals.length,(stages[taskId]||0)+(rating===1440?1:2));
 stages[taskId]=stage;
 const next=midnight(dayKey(intervals[stage-1]));
 const plan=state.dailyPlan;
 return plan?.topics.includes(chapterId)&&plan.end>dayKey()?Math.min(next,midnight(plan.end)):next;
}

function dailyCards(topics){
 const learned=new Set(state.learned.map(w=>w.id));
 const fresh=[],due=[];
 let next=Infinity;
 for(const chapter of vocabulary.filter(c=>topics.includes(c.id))){
  const topic=chapters.indexOf(chapter);
  const schedule=state.vocabularyReviews?.[chapter.id]||{};
  for(const task of chapter.tasks){
   const time=schedule[task.id];
   if(!time&&!learned.has(task.id))fresh.push({task,topic});
   else if(!time||time<=Date.now())due.push({task,topic,time:time||0});
   else next=Math.min(next,time);
  }
 }
 due.sort((a,b)=>a.time-b.time);
 return {fresh,due,next};
}

function dailySummary(count,days){
 const n=Math.max(1,days-1);
 const low=Math.floor(count/n),high=Math.ceil(count/n);
 const pace=low===high?high:low+'–'+high;
 return tr('Дней: '+days+'. Новых слов: '+count+'.','Days: '+days+'. New words: '+count+'.')+
  (count?' '+tr('В день: '+pace+'.','Per day: '+pace+'.'):'')+
  (count&&days>1?' '+tr('Последний день оставим для повторения.','The last day is for review.'):'');
}

let dailyRefresh;
function renderDailyPlan(edit=false){
 clearTimeout(dailyRefresh);
 const plan=state.dailyPlan;
 const view=$('#secondary-view');
 const now=dayKey();
 if(!plan&&!edit){
  view.innerHTML=`<section class="study-plan"><p>${tr('На сегодня пока нет заданий. Выбери темы и срок в разделе «Запоминание».','No tasks yet. Select topics and a deadline in Memorization.')}</p><button class="button dark" id="create-plan">${tr('Создать план','Create plan')}</button></section>`;
  showCorrections();
  $('#create-plan').onclick=()=>showPage('memorize');
  return;
 }
 if(edit){
  view.innerHTML=`<form class="study-plan" id="plan-form">
   <div class="plan-row"><label for="deadline">${tr('Выучить к','Learn by')}</label>
    <input required type="date" id="deadline" min="${now}" value="${plan?.end>=now?plan.end:dayKey(13)}"></div>
   <output aria-live="polite"></output>
   <div class="plan-row"><button class="button dark" type="submit">${tr('Сохранить план','Save plan')}</button>
   ${plan?'<button type="button" class="button light" id="cancel-plan">'+tr('Отмена','Cancel')+'</button>':''}</div>
   <fieldset><legend>${tr('Темы для изучения','Topics to study')}</legend>
   ${vocabulary.map((c,i)=>`<label><input type="checkbox" name="topic" value="${i}" ${plan?.topics.includes(c.id)?'checked':''}>
   <span>${esc(tr(c.title,c.titleEn||c.title))}</span><small>${c.tasks.length}</small></label>`).join('')}
   </fieldset></form>`;
  const form=$('#plan-form'),date=$('#deadline');
  function preview(){
   const topics=Array.from(form.querySelectorAll(':checked'),el=>vocabulary[el.value].id);
   const valid=topics.length&&date.validity.valid;
   form.querySelector('[type=submit]').disabled=!valid;
   const count=dailyCards(topics).fresh.length;
   form.querySelector('output').textContent=valid?dailySummary(count,planDays(now,date.value)):
    tr('Выбери темы и дату окончания.','Choose topics and a deadline.');
   return valid?{topics,start:now,end:date.value,count}:null;
  }
  preview();
  form.oninput=preview;
  form.onsubmit=e=>{
   e.preventDefault();
   const draft=preview();
   if(!draft)return;
   state.dailyPlan=draft;
   save();
   showPage('today');
  };
  if(plan)$('#cancel-plan').onclick=()=>showPage('today');
  return;
 }
 const {fresh,due,next}=dailyCards(plan.topics);
 const days=planDays(plan.start,plan.end);
 // Cumulative targets keep partial sessions and missed days in the same plan.
 const target=Math.ceil(plan.count*Math.min(1,planDays(plan.start,now)/Math.max(1,days-1)));
 const batch=fresh.slice(0,Math.max(0,target-(plan.count-fresh.length)));
 const cards=due.concat(batch);
 const topics=vocabulary.filter(c=>plan.topics.includes(c.id)).map(c=>tr(c.title,c.titleEn||c.title));
 const wake=Math.min(next,midnight(dayKey(1)));
 const upcoming=Math.min(next,fresh.length?midnight(dayKey(1)):Infinity);
 view.innerHTML=`<section class="study-plan" id="plan-today">
  <div class="plan-row"><strong>${tr('Повторить','Review')}: ${due.length}</strong><strong>${tr('Новые слова','New words')}: ${batch.length}</strong></div>
  ${cards.length?`<p>${tr('Вспомни перевод, переверни карточку и оцени свой ответ.','Recall the translation, flip the card and rate your answer.')}</p>
   <button class="button dark" id="daily-start">${tr('Начать тренировку','Start practice')}</button>`:
   `<p>${tr('На сейчас все карточки пройдены.','All caught up.')} ${Number.isFinite(upcoming)?tr('Следующая тренировка','Next practice')+' ('+new Date(upcoming).toLocaleString(tr('ru-RU','en-GB'),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+')':''}</p>`}
  <div class="plan-details"><strong>${esc(topics.join(', '))}</strong>
  <p>${planDate(midnight(plan.start))} — ${planDate(midnight(plan.end))}</p>
  <p>${dailySummary(plan.count,days)}</p>
  <p>${tr('Осталось новых слов','New words left')}: ${fresh.length}</p>
  <button class="button light" id="daily-edit">${tr('Изменить план','Edit plan')}</button></div>
 </section>`;
 $('#daily-edit').onclick=()=>showPage('memorize');
 if(cards.length)$('#daily-start').onclick=()=>{
  session={mode:'review',daily:cards.map(c=>c.topic),tasks:cards.map(c=>c.task),index:0,flipped:false};
  renderVocabularyReview();
 };
 showCorrections();
 const panel=$('#plan-today');
 dailyRefresh=setTimeout(()=>{
  if(currentPage==='today'&&panel.isConnected&&!$('#trainer').open)renderDailyPlan();
 },Math.max(100,wake-Date.now()+50));
}
