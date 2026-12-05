import {api,app,back,esc,get,serviceOrigin,show} from './ui.js';

export function account(mode) {
  const target = /^[0-4]$/.test(mode ?? '') ? '#rezim/'+mode : '#herna';
  let register = false;
  show('<section class="narrow panel account-panel">'+back+'<h1>Účet</h1><p role="status">Načítám účet…</p></section>');
  const panel = app.firstElementChild;
  const message = text => { const el=panel.querySelector('[role=status]'); if(el)el.textContent=text; };
  function signedIn(name) {
    panel.innerHTML = back+'<h1>Účet</h1><p>Přihlášený účet: <strong>'+esc(name)+'</strong></p><div class="actions"><a class="primary" href="'+target+'">Pokračovat do hry</a><button type="button" id="logout">Odhlásit se</button></div><p role="status"></p>';
    get('logout').onclick = async event => {
      const button=event.currentTarget;button.disabled=true;
      try { await api('logout',{}); if(panel.isConnected)form(); }
      catch(err) { message(err.message);button.disabled=false; }
    };
  }
  function form(name='') {
    const action = register?'Zaregistrovat se':'Přihlásit se';
    panel.innerHTML = back+'<h1>'+(register?'Registrace':'Přihlášení')+'</h1><form id="account-form">'+
      '<label class="field">Hráčské jméno<input id="account-name" autocomplete="username" minlength="2" maxlength="20" required></label>'+
      '<label class="field">Heslo<input id="account-password" type="password" autocomplete="'+(register?'new-password':'current-password')+'" minlength="10" maxlength="128" required></label>'+
      (register?'<p class="info">Jméno se zobrazí v žebříčku. Heslo musí mít alespoň 10 znaků.</p>':'')+
      '<div class="actions"><button type="submit" class="primary">'+action+'</button><button type="button" id="switch-account">'+(register?'Mám účet':'Vytvořit účet')+'</button></div><p role="status"></p></form>';
    const f=get('account-form'),username=get('account-name'),password=get('account-password'),switcher=get('switch-account');
    username.value=name;
    switcher.onclick=()=>{register=!register;form(username.value);};
    f.onsubmit=async event=>{
      event.preventDefault();
      const submit=f.querySelector('[type=submit]');submit.disabled=switcher.disabled=true;
      message(register?'Zakládám účet…':'Přihlašuji…');
      try {
        await api(register?'register':'login',{name:username.value,password:password.value});
        const session=await api('account');
        if(!panel.isConnected)return;
        if(!session.name) {
          message('Pro zapamatování účtu povol v prohlížeči cookies.');
          if(serviceOrigin && new URL(serviceOrigin).origin!==location.origin){
            const link=document.createElement('a');link.textContent='Přihlásit se přímo na herním serveru';
            link.href=new URL('/'+location.search+location.hash,serviceOrigin).href;panel.append(link);
          }
          return;
        }
        password.value='';
        if(target!=='#herna')location.hash=target;else signedIn(session.name);
      }catch(err){message(err.message);}
      finally{submit.disabled=switcher.disabled=false;}
    };
  }
  async function load(){
    try {
      const session=await api('account');if(!panel.isConnected)return;
      if(session.name)signedIn(session.name);else form();
    }catch(err){
      if(!panel.isConnected)return;message(err.message);
      const retry=document.createElement('button');retry.type='button';retry.textContent='Zkusit znovu';
      retry.onclick=()=>{retry.remove();load();};panel.append(retry);
    }
  }
  load();
}
