/* OGE 2027 task families. Written and oral numbering are kept separate. */
const ogeTaskTypes=[
{id:'listening-choice',section:'listening',ru:'Выбор ответа',en:'Multiple choice',range:'1–4',part:'written',descriptionRu:'Короткие записи: выбрать один ответ из трёх по запрашиваемой информации.',descriptionEn:'Short recordings: choose one of three answers for specific information.'},
{id:'listening-match',section:'listening',ru:'Соответствие высказываний и рубрик',en:'Match speakers to headings',range:'5',part:'written',descriptionRu:'Пять высказываний и шесть рубрик: сопоставить говорящих A–E с рубриками; одна лишняя.',descriptionEn:'Match five speakers A–E to six headings. One heading is extra.'},
{id:'listening-table',section:'listening',ru:'Заполнение таблицы',en:'Table completion',range:'6–11',part:'written',descriptionRu:'Интервью: заполнить шесть полей таблицы, не более одного слова в каждом; числа записываются словами.',descriptionEn:'Listen to an interview and fill six fields with no more than one word each. Write numbers as words.'},
{id:'reading-match',section:'reading',ru:'Соответствие текстов и вопросов',en:'Match texts to questions',range:'12',part:'written',descriptionRu:'Шесть текстов A–F и семь вопросов: найти текст с ответом на каждый выбранный вопрос. Один вопрос лишний.',descriptionEn:'Match six texts A–F to seven questions. One question has no matching text.'},
{id:'reading-statements',section:'reading',ru:'True / False / Not stated',en:'True / False / Not stated',range:'13–19',part:'written',descriptionRu:'Прочитать текст и оценить семь утверждений: верно, неверно или в тексте не сказано.',descriptionEn:'Read a text and classify seven statements as True, False or Not stated.'},
{id:'grammar',section:'language',ru:'Заполнение пропусков (грамматические формы)',en:'Gap fill (grammatical forms)',range:'20–28',part:'written',descriptionRu:'Преобразовать исходное слово так, чтобы его грамматическая форма соответствовала контексту.',descriptionEn:'Change the base word to the grammatical form required by the context.'},
{id:'formation',section:'language',ru:'Заполнение пропусков (словообразование)',en:'Gap fill (word formation)',range:'29–34',part:'written',descriptionRu:'Образовать родственное слово, которое грамматически и лексически подходит в пропуск.',descriptionEn:'Form a related word that fits the gap grammatically and lexically.'},
{id:'email',section:'writing',ru:'Электронное письмо другу',en:'An email to a friend',range:'35',part:'written',descriptionRu:'Написать ответное электронное письмо, ответить на три вопроса друга; объём 100–120 слов.',descriptionEn:'Write a reply email answering your friend’s three questions in 100–120 words.'},
{id:'speaking-reading',section:'speaking',ru:'Чтение текста вслух',en:'Reading a text aloud',range:'36',part:'oral',descriptionRu:'Подготовиться к чтению небольшого текста и прочитать его вслух. Требуется проверка произношения.',descriptionEn:'Prepare a short text and read it aloud. Pronunciation needs to be assessed.'},
{id:'speaking-dialogue',section:'speaking',ru:'Диалог-расспрос',en:'A telephone survey',range:'37',part:'oral',descriptionRu:'Дать полные устные ответы на шесть вопросов телефонного опроса.',descriptionEn:'Give full spoken answers to six questions in a telephone survey.'},
{id:'speaking-monologue',section:'speaking',ru:'Монолог',en:'A monologue',range:'38',part:'oral',descriptionRu:'Построить связное высказывание по теме с опорой на четыре пункта плана.',descriptionEn:'Give a coherent talk on a topic using the four points in the plan.'}
];
const ogeSections=[['listening','Аудирование','Listening'],['reading','Чтение','Reading'],['language','Грамматика и лексика','Grammar and vocabulary'],['writing','Письмо','Writing'],['speaking','Устная часть','Oral part']];
const trainerTopicEnglish=['Family and friends','Appearance and personality','Leisure and entertainment','Healthy lifestyle','Shopping and pocket money','School and school life','Careers and professions','Holidays and travel','City and country life','Nature and the environment','Mass media','Russia and English-speaking countries','Outstanding people'];
function trainerTopicLabel(topic){if(topic==='all')return tr('Все темы','All topics');const c=vocabulary.find(c=>c.topicNumber===Number(topic));return preferences.language==='en'?trainerTopicEnglish[Number(topic)-1]:c.title}
function trainerTypeLabel(type){
 const range=type.range.includes('–');
 const number=range?tr('Задания','Tasks'):tr('Задание','Task');
 return range?`${tr(type.ru,type.en)} (${type.range})`:`${number} ${type.range}. ${tr(type.ru,type.en)}`;
}
function trainerTypeRange(type){return tr(type.part==='oral'?'Устная часть':'Письменная часть',type.part==='oral'?'Oral part':'Written part')+' ('+type.range+')'}
function trainerExerciseMetadata(c){if(c.kind==='vocab')return null;let type=c.examType;if(!type)type=c.kind==='formation'?'formation':c.kind==='grammar'?'grammar':c.kind==='reading'?'reading-match':null;if(!type)return null;const topics=c.topicNumbers||[c.topicNumber||3];return{chapter:c,index:chapters.indexOf(c),type,topics}}
function availableTrainerExercises(type,topic){
 return chapters.map(trainerExerciseMetadata).filter(exercise=>
  exercise&&(!type||exercise.type===type)&&(!topic||topic==='all'||exercise.topics.includes(Number(topic))));
}
const trainerPageSize=10;
function taskTrainerPage(selection={route:'type',type:null,topic:null,page:0},forms=new Map()){
 const {route,type,topic,page}=selection;
 const selectedType=ogeTaskTypes.find(t=>t.id===type);
 const picking=selection.picking;
 const exercise=type&&!picking;
 const root=$('#secondary-view');
 const back=`<button type="button" class="task-back" aria-label="${tr('Назад','Back')}">←</button>`;
 const themes=exercise?`<button class="button light" id="task-themes">${tr('Задание по темам','Task by topic')}<span aria-hidden="true">→</span></button>`:'';
 const title=type?trainerTypeLabel(selectedType):topic?trainerTopicLabel(topic):'';
 root.innerHTML=title?
  `<header class="task-head">${back}<h1 tabindex="-1">${esc(title)}</h1>${themes}</header><div id="trainer-content"></div>`:
  `<div class="trainer-routes" role="group" aria-label="${tr('Режим тренировки','Practice mode')}">
   ${['type','topic'].map(id=>`<button class="button ${route===id?'dark':'light'}" id="trainer-by-${id}" aria-pressed="${route===id}">${id==='type'?tr('По типу задания','By task type'):tr('По теме','By topic')}</button>`).join('')}
  </div><div id="trainer-content"></div>`;
 const content=$('#trainer-content');
 function go(next){
   root.querySelectorAll('audio').forEach(player=>player.pause());
   taskTrainerPage(next,forms);
   root.querySelector('h1, [aria-pressed=true]')?.focus({preventScroll:true});
   window.scrollTo(0,0);
   $('#main-content').scrollTop=0;
 }
 function home(route){go({route,type:null,topic:null,page:0})}
 if(!title){
   $('#trainer-by-type').onclick=()=>home('type');
   $('#trainer-by-topic').onclick=()=>home('topic');
 }else root.querySelector('.task-back').onclick=()=>{
   if(picking)go({...selection,picking:false});
   else if(type&&route==='topic')go({route,topic,type:null,page:0});
   else if(type&&topic)go({...selection,picking:true});
   else home(route);
 };
 const chooseType=id=>go({...selection,type:id,page:0});
 const chooseTopic=id=>go({...selection,topic:id,picking:false,page:0});
function typePicker(){content.innerHTML=`<h2 class="trainer-step-title">${tr('Выбери тип задания','Choose a task type')}</h2>${ogeSections.map(([id,ru,en])=>`<section class="trainer-group"><h3>${tr(ru,en)}</h3>${ogeTaskTypes.filter(t=>t.section===id).map(t=>{const count=trainerCount(t.id,selection.topic);return `<button class="trainer-choice" data-exam-type="${t.id}"><span class="trainer-choice-body"><strong>${esc(trainerTypeLabel(t))}</strong><small>${esc(trainerTypeRange(t))}</small><span>${esc(tr(t.descriptionRu,t.descriptionEn))}</span></span><span class="trainer-availability ${count?'available':''}">${count?tr('Упражнений: ','Exercises: ')+count:tr('Пока нет материалов','No materials yet')}</span></button>`}).join('')}</section>`).join('')}`;document.querySelectorAll('[data-exam-type]').forEach(b=>b.onclick=()=>chooseType(b.dataset.examType))}
function topicPicker(){const topics=vocabulary.map(c=>String(c.topicNumber));content.innerHTML=`<h2 class="trainer-step-title">${tr('Выбери тему','Choose a topic')}</h2><div class="trainer-topic-list">${topics.map(topic=>{const count=trainerCount(selection.type,topic);return `<button class="trainer-topic-choice" data-trainer-topic="${topic}"><span>${esc(trainerTopicLabel(topic))}</span><small>${count?tr('Упражнений: ','Exercises: ')+count:tr('Пока нет материалов','No materials yet')}</small><span aria-hidden="true">→</span></button>`}).join('')}</div>`;document.querySelectorAll('[data-trainer-topic]').forEach(b=>b.onclick=()=>chooseTopic(b.dataset.trainerTopic))}
 if(exercise){
   $('#task-themes').onclick=()=>go({...selection,picking:true});
   const entries=[...bankFor(type,topic),...availableTrainerExercises(type,topic).map(trainerChapter)];
   const start=page*trainerPageSize;
   const pages=Math.ceil(entries.length/trainerPageSize);
   content.innerHTML=`${topic?`<button class="text-button" id="clear-topic">${esc(trainerTopicLabel(topic))} ×</button>`:''}
    <p class="feature-note">${esc(tr(selectedType.descriptionRu,selectedType.descriptionEn))}</p>
    <div class="bank"></div>`;
   if(topic)$('#clear-topic').onclick=()=>go({route:'type',type,topic:null,page:0});
   if(!entries.length){
     content.insertAdjacentHTML('beforeend',`<p id="trainer-no-materials">${tr('Для этого выбора пока нет заданий.','No tasks for this selection yet.')}</p>`);
   }
   entries.slice(start,start+trainerPageSize).forEach((entry,i)=>renderTask(content.querySelector('.bank'),entry,start+i+1,forms));
   if(pages>1){
     const nav=document.createElement('nav');
     nav.className='task-pages';
     nav.setAttribute('aria-label',tr('Страницы заданий','Task pages'));
     for(let i=0;i<pages;i++){
       const b=document.createElement('button');
       b.className='button '+(i===page?'dark':'light');
       b.textContent=i+1;
       if(i===page)b.setAttribute('aria-current','page');
       else b.onclick=()=>go({...selection,page:i});
       nav.append(b);
     }
     content.append(nav);
   }
 }else if(picking||route==='topic'&&!topic)topicPicker();
 else typePicker();
 translateInterface();
}
