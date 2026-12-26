const slovoServerConfig=document.getElementById('slovo-server-config');
const slovoAccount={enabled:!!slovoServerConfig&&!SlovoContent.preview,login:null,revision:0,pending:null,snapshot:null};
if(slovoAccount.enabled){
 const {feedback}=JSON.parse(slovoServerConfig.textContent);
 if(feedback)document.getElementById('feedback-link').href=feedback;
 featurePages.profile.descriptionRu='Вход, регистрация и учебные результаты.';
 featurePages.profile.descriptionEn='Sign in, register and view your study results.';
}

async function accountRequest(endpoint,method='GET',payload){
 const response=await fetch('/api/'+endpoint,{
  method,cache:'no-store',signal:AbortSignal.timeout(8000),
  ...(payload?{headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})
 });
 const data=await response.json();
 if(!response.ok)throw Error(data.error||'Не удалось выполнить запрос.');
 return data;
}

async function loadSlovoAccount(){
 if(!slovoAccount.enabled)return;
 try{
  const account=await accountRequest('account');
  if(!account.login)return;
  slovoAccount.login=account.login;
  slovoAccount.revision=account.revision;
  state={learned:[],dates:[],practice:{},...account.progress.state};
  localProfile={name:account.login,goal:account.progress.goal||''};
 }catch{
  slovoAccount.offline=true;
 }
}

function saveAccountProgress(){
 slovoAccount.snapshot=JSON.parse(JSON.stringify({state,goal:localProfile.goal}));
 if(slovoAccount.pending)return slovoAccount.pending;
 slovoAccount.pending=(async()=>{
  while(slovoAccount.snapshot){
   const snapshot=slovoAccount.snapshot;
   slovoAccount.snapshot=null;
   try{
    const result=await accountRequest('progress','PUT',{revision:slovoAccount.revision,...snapshot});
    slovoAccount.revision=result.revision;
    slovoAccount.error='';
   }catch(error){
    slovoAccount.snapshot??=snapshot;
    slovoAccount.error=error.message;
    break;
   }
  }
 })().finally(()=>{
  slovoAccount.pending=null;
  const info=document.getElementById('account-sync');
  if(info)info.textContent=slovoAccount.error||'Прогресс сохранён.';
 });
 return slovoAccount.pending;
}

function renderAccountProfile(){
 const host=$('#secondary-view');
 if(!slovoAccount.login){
  host.innerHTML=`<form class="profile-form" id="account-auth">
   <label for="account-login">Логин</label>
   <input id="account-login" name="login" autocomplete="username" pattern="[A-Za-z0-9_]{3,24}" maxlength="24" required>
   <label for="account-password">Пароль</label>
   <input id="account-password" name="password" type="password" autocomplete="current-password" minlength="10" maxlength="128" required>
   <p>Придумай логин из латинских букв, цифр или знака _. Для регистрации достаточно логина и пароля.</p>
   <div class="chapter-actions"><button class="button dark" value="login">Войти</button><button class="button light" value="register">Зарегистрироваться</button></div>
   <p role="status" id="account-status"></p>
  </form>`;
  $('#account-auth').onsubmit=async event=>{
   event.preventDefault();
   const buttons=[...event.currentTarget.querySelectorAll('button')];
   buttons.forEach(button=>button.disabled=true);
   try{
    await accountRequest(event.submitter?.value||'login','POST',{login:$('#account-login').value,password:$('#account-password').value});
    location.reload();
   }catch(error){
    const status=event.target.querySelector('#account-status');
    if(status)status.textContent=error.message;
    buttons.forEach(button=>button.disabled=false);
   }
  };
  return;
 }
 const stats=featureStats();
 host.innerHTML=`<h2>${esc(slovoAccount.login)}</h2>
  <div class="evidence-grid">
   <div><small>Задания с верным ответом</small><strong>${activeLearned().length}</strong></div>
   <div><small>Попытки</small><strong>${stats.totalAttempts}</strong></div>
   <div><small>Дней подряд</small><strong>${streak()}</strong></div>
  </div>
  <form id="account-goal" class="profile-form">
   <label for="account-grade">Целевая оценка</label>
   <select id="account-grade"><option value="">Не выбрана</option>${['3','4','5'].map(grade=>`<option ${grade===localProfile.goal?'selected':''}>${grade}</option>`).join('')}</select>
   <button class="button dark">Сохранить</button>
  </form>
  <p id="account-sync" role="status">${esc(slovoAccount.error||'Прогресс привязан к этому логину.')}</p>
  <button type="button" id="account-logout" class="button light">Выйти</button>`;
 $('#account-goal').onsubmit=event=>{event.preventDefault();localProfile.goal=$('#account-grade').value;saveAccountProgress()};
 $('#account-logout').onclick=async()=>{
  const button=$('#account-logout');
  button.disabled=true;
  try{
   await slovoAccount.pending;
   if(slovoAccount.snapshot)await saveAccountProgress();
   if(slovoAccount.error)throw Error(slovoAccount.error);
   await accountRequest('logout','POST');
   location.reload();
  }catch(error){$('#account-sync').textContent=error.message;button.disabled=false}
 };
}
