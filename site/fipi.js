function bankFor(type,topic){
  return bankExercises.filter(e=>(!type||e.type===type)&&(!topic||topic==='all'||e.topic===Number(topic)));
}

function trainerCount(type,topic){
  return availableTrainerExercises(type,topic).length+bankFor(type,topic).length;
}

function trainerChapter({chapter,type,topics}){
  const {tasks,passage}=chapter;
  const match=type==='reading-match';
  return {chapter,type,topic:topics[0],title:chapter.textTitle||chapter.passageTitle||chapter.title,
    body:match?tasks[0].choices.map(x=>x.replace(/^\d+\.\s*/,'')):passage||[],
    items:tasks.map(t=>type.startsWith('reading')?t.prompt:[t.prompt,t.base]),
    answers:tasks.map(t=>t.answer)};
}

function renderTask(container,entry,index,forms){
  const card=document.createElement('article');
  const source=entry.audio?tr('Демоверсия ОГЭ ','OGE sample ')+entry.year+' ('+entry.number+')':
    entry.chapter?tr('Слово','Slovo'):tr('Подборка ФИПИ','FIPI collection')+(entry.ref?' № '+entry.ref:'');
  card.innerHTML=`<div class="task-meta"><b>№ ${index}</b><span>${esc(source)}</span></div>
    <h2>${esc(entry.title)}</h2>
    <small>${esc(trainerTopicLabel(String(entry.topic)))}${entry.related?tr(' (смежная тема)',' (related topic)'):''}</small>`;
  container.append(card);
  const key=entry.chapter||entry;
  if(forms.has(key)){
    card.append(forms.get(key));
    return;
  }
  if(!entry.audio){
    buildBankForm(card,entry);
    forms.set(key,card.querySelector('form'));
    return;
  }
  const form=document.createElement('form');
  form.innerHTML=`<audio controls preload="metadata" src="${entry.audio}" aria-label="${esc(entry.title)}"></audio>
    <ol lang="en">${entry.choices.map(c=>`<li>${esc(c)}</li>`).join('')}</ol>
    <div class="task-response"><input required inputmode="numeric" maxlength="1" pattern="[123]" autocomplete="off" placeholder="${tr('Ответ','Answer')}" aria-label="${tr('Ответ','Answer')}">
    <button class="button dark">${tr('Проверить','Check')}</button></div><output role="status"></output>`;
  card.append(form);
  forms.set(key,form);
  const input=form.querySelector('input'),result=form.querySelector('output');
  form.querySelector('audio').onplay=()=>form.closest('.bank').querySelectorAll('audio').forEach(player=>{
    if(player!==form.querySelector('audio'))player.pause();
  });
  form.oninput=()=>result.textContent='';
  form.onsubmit=e=>{
    e.preventDefault();
    result.textContent=input.value===entry.answers[0]?tr('Верно','Correct'):tr('Правильный ответ: ','Correct answer: ')+entry.answers[0];
  };
}

function buildBankForm(card,entry){
  const {type,body,items,answers,ref}=entry;
  const form=document.createElement('form');
  const match=type==='reading-match';
  const statements=type==='reading-statements';
  const options=match?['1','2','3','4','5','6','7']:['True','False','Not stated'];
  const passage=body.map((text,i)=>`<p>${match?(i+1)+'. ':''}${esc(text)}</p>`).join('');
  const fields=items.map((item,i)=>{
    const number=match?'ABCDEF'[i]:i+(statements?13:type==='grammar'?20:29);
    const prompt=Array.isArray(item)?esc(item[0])+' <strong>'+esc(item[1])+'</strong>':esc(item);
    const field=Array.isArray(item)?'<input required pattern=".*[a-zA-Z].*" autocomplete="off" spellcheck="false">':
      `<select required><option value="">${tr('Выбери ответ','Select an answer')}</option>${options.map((v,j)=>`<option value="${j+1}">${v}</option>`).join('')}</select>`;
    return `<label><b>${number}.</b> ${prompt}${field}<output></output></label>`;
  }).join('');
  const draftTask=type==='email'||type==='speaking-monologue';
  const practice=draftTask?`<label>${type==='email'?tr('Твой ответ','Your reply'):tr('Черновик монолога','Draft your talk')}<textarea required rows="7"></textarea></label><output></output>`:'';
  const controls=answers.length||draftTask?`<button class="button dark">${tr('Проверить','Check')}</button> <button type="reset" class="button light">${tr('Заново','Retry')}</button><p role="status"></p>`:'';
  const note=answers.length?'':draftTask?tr('Здесь проверяются объём и отдельные ошибки. Содержание проверяет преподаватель.','Checks length and selected errors. A teacher reviews the content.'):tr('На подготовку 1,5 минуты. Прочитай текст вслух за 2 минуты. Произношение проверяет преподаватель.','Prepare for 1.5 minutes. Read aloud in 2 minutes. A teacher checks pronunciation.');
  form.innerHTML=`<div lang="en">${passage}</div>${fields}${practice}${controls}<small>${note}</small>`;
  card.append(form);
  if(draftTask){
    const draft=form.querySelector('textarea'),status=form.querySelector('[role=status]');
    const words=()=>draft.value.match(/[a-z]+(?:['’-][a-z]+)*/gi)||[];
    const update=()=>{
      status.textContent='';
      form.querySelector('output').textContent=tr('Слов: ','Words: ')+words().length+(type==='email'?' / 100–120':'');
    };
    draft.oninput=update;
    form.onreset=()=>queueMicrotask(update);
    update();
    form.onsubmit=event=>{
      event.preventDefault();
      const text=draft.value.trim(),issues=[];
      const sentences=text.split(/[.!?]+/).filter(s=>s.trim()).length;
      if(type==='email'){
        if(words().length<100||words().length>120)issues.push(tr('В письме должно быть 100–120 слов.','Write 100–120 words.'));
        if(!/^(hi|hello|dear|hey)\b/i.test(text))issues.push(tr('Добавь приветствие.','Add a greeting.'));
        if(!/\b(best wishes|all the best|love|yours|take care|best regards|good luck|cheers)\b/i.test(text))issues.push(tr('Проверь завершение письма.','Check your sign-off.'));
      }else if(!words().length||sentences<10||sentences>12){
        issues.push(tr('Ориентируйся на 10–12 предложений.','Aim for 10–12 sentences.'));
      }
      if(/\byesterday,?\s+(i|we|they|he|she|you)\s+(go|see|visit|play|meet|buy|watch|decide)\b/i.test(text))issues.push(tr('Проверь прошедшее время после yesterday.','Check the past tense after yesterday.'));
      status.textContent=issues.join(' ')||tr('Базовая проверка пройдена.','Basic checks passed.');
    };
  }
  if(!answers.length)return;
  const inputs=[...form.querySelectorAll('input,select')];
  const feedback=form.querySelectorAll('output');
  const status=form.querySelector('[role=status]');
  form.onreset=form.oninput=event=>{
    if(event.type==='reset')inputs.forEach(field=>delete field.dataset.checkedValue);
    status.textContent='';
    feedback.forEach(el=>el.textContent='');
  };
  form.onsubmit=event=>{
    event.preventDefault();
    let score=0;
    inputs.forEach((field,i)=>{
      const value=field.value.toUpperCase().replace(/\s/g,'').replace(/ISED$/,'IZED').replace(/ISATION$/,'IZATION');
      const correct=entry.chapter?isCorrect(entry.chapter.tasks[i],field.value,entry.chapter):value===answers[i];
      if(entry.chapter&&field.dataset.checkedValue!==field.value){
        recordAttempt(entry.chapter.tasks[i],correct,entry.chapter);
        field.dataset.checkedValue=field.value;
      }
      if(correct)score++;
      const key=statements?options[Number(answers[i])-1]:answers[i];
      feedback[i].textContent=correct?tr('Верно','Correct'):tr('По ключу подборки: ','Collection key: ')+key;
    });
    if(entry.chapter)save();
    status.textContent=tr('Совпало с ключом: ','Matched the key: ')+score+' / '+answers.length;
  };
}
