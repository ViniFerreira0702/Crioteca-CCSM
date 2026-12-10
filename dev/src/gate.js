(()=>{
const CFG=window.ATLAS_CFG||{};
const ORIENTADORES=Array.isArray(CFG.orientadores)&&CFG.orientadores.length?CFG.orientadores:['Alessandra','Helvécio','Takita','Valdenice','Raquel','Mariângela','Simone','Rodrigo Latado','Luciane'];
const wanted=!!(CFG.supabaseUrl&&CFG.supabaseKey);
const live=wanted&&!!(window.supabase&&supabase.createClient);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gate=$('#gate');
let sb=null,prof=null,entered=false,recovering=false,routing=null,pendCh=null;
if(live){sb=supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});window.sbClient=sb}

/* ---------- views ---------- */
function show(v,msg,ok){
  $$('#gCard [data-v]').forEach(e=>e.hidden=e.dataset.v!==v);
  if(msg){const m=$(`#gCard [data-v="${v}"] .msg`);if(m){m.textContent=msg;m.classList.toggle('ok',!!ok)}}
  const f=$(`#gCard [data-v="${v}"] input:not([hidden])`);if(f&&matchMedia('(min-width:881px)').matches)setTimeout(()=>f.focus(),60);
}
function tab(sign){$('#tLogin').setAttribute('aria-selected',!sign);$('#tSign').setAttribute('aria-selected',sign);$('#gLogin').hidden=sign;$('#gSign').hidden=!sign;$$('#gCard .msg').forEach(m=>m.textContent='')}
$('#tLogin').onclick=()=>tab(false);$('#tSign').onclick=()=>tab(true);
$('#gForgotL').onclick=()=>{$('#gForgot').email.value=$('#gLogin').email.value;show('forgot')};
$$('#gCard [data-back]').forEach(b=>b.onclick=()=>{show('auth');tab(false)});
$$('#gCard [data-out]').forEach(b=>b.onclick=()=>signOut());
$('#gProfile').orientador.innerHTML='<option value="">Escolha…</option>'+ORIENTADORES.map(o=>`<option>${esc(o)}</option>`).join('');
$('#gProfile').addEventListener('change',e=>{if(e.target.name==='papel')$('#gOriL').textContent=e.target.value==='orientador'?'Quem é você':'Seu orientador(a)'});
const papelL=p=>p.papel==='orientador'?`orientador(a)`:`aluno(a) de ${p.orientador}`;
const busy=(f,on)=>{const b=f.querySelector('.go');if(b)b.disabled=on};
const say=(f,t,ok)=>{const m=f.querySelector('.msg');m.textContent=t||'';m.classList.toggle('ok',!!ok)};
const ptErr=e=>{const m=String(e&&e.message||e||'');
  if(/invalid login/i.test(m))return 'E-mail ou senha incorretos.';
  if(/not confirmed/i.test(m))return 'Falta confirmar o e-mail. Abra o link que enviamos para você.';
  if(/already registered|already been registered/i.test(m))return 'Este e-mail já tem conta. Use Entrar.';
  if(/password should be|weak/i.test(m))return 'Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.';
  if(/rate limit|too many/i.test(m))return 'Muitas tentativas. Espere um minuto e tente de novo.';
  if(/failed to fetch|network/i.test(m))return 'Sem conexão com o servidor. Verifique a internet.';
  return 'Algo deu errado: '+m};
const here=()=>location.origin+location.pathname;

/* ---------- forms ---------- */
$('#gLogin').onsubmit=async e=>{e.preventDefault();const f=e.target;busy(f,true);say(f,'');
  const {error}=await sb.auth.signInWithPassword({email:f.email.value.trim(),password:f.pass.value});busy(f,false);
  if(error){say(f,ptErr(error));return}f.pass.value='';route()};
$('#gSign').onsubmit=async e=>{e.preventDefault();const f=e.target;say(f,'');
  if(f.pass.value!==f.pass2.value){say(f,'As senhas não são iguais.');return}
  busy(f,true);const {data,error}=await sb.auth.signUp({email:f.email.value.trim(),password:f.pass.value,options:{emailRedirectTo:here()}});busy(f,false);
  if(error){say(f,ptErr(error));return}
  if(data.user&&Array.isArray(data.user.identities)&&!data.user.identities.length){say(f,'Este e-mail já tem conta. Use Entrar.');return}
  f.reset();if(data.session){route();return}
  $('#gCheckTxt').textContent=`Enviamos um link de confirmação para ${data.user?data.user.email:'o seu e-mail'}. Abra o link (veja também o spam) e depois entre aqui com sua senha.`;show('check')};
$('#gForgot').onsubmit=async e=>{e.preventDefault();const f=e.target;busy(f,true);
  const {error}=await sb.auth.resetPasswordForEmail(f.email.value.trim(),{redirectTo:here()});busy(f,false);
  say(f,error?ptErr(error):'Pronto. Se este e-mail tiver conta, o link chega em instantes.',!error)};
$('#gNewPass').onsubmit=async e=>{e.preventDefault();const f=e.target;busy(f,true);
  const {error}=await sb.auth.updateUser({password:f.pass.value});busy(f,false);
  if(error){say(f,ptErr(error));return}recovering=false;f.reset();history.replaceState(null,'',here());route()};
$('#gProfile').onsubmit=async e=>{e.preventDefault();const f=e.target;busy(f,true);say(f,'');
  const {data:{user}}=await sb.auth.getUser();if(!user){busy(f,false);show('auth');return}
  const {error}=await sb.from('profiles').insert({id:user.id,username:f.username.value.trim(),nome:f.nome.value.trim(),orientador:f.orientador.value,papel:f.papel.value});busy(f,false);
  if(error){say(f,error.code==='23505'?'Esse nome de usuário já existe. Escolha outro.':error.code==='23514'?'Nome de usuário: 3 a 30 letras, números, ponto, hífen ou sublinhado.':ptErr(error));return}
  route()};
$('#gRecheck').onclick=()=>route();

async function signOut(){if(sb){try{await sb.auth.signOut()}catch(e){}}location.replace(here())}

/* ---------- routing ---------- */
function route(){if(!routing)routing=doRoute().finally(()=>routing=null);return routing}
async function doRoute(){
  if(entered||recovering)return;
  const {data:{session}}=await sb.auth.getSession();
  if(!session){show('auth');return}
  const {data,error}=await sb.from('profiles').select('*').eq('id',session.user.id).maybeSingle();
  if(error){show('auth');tab(false);say($('#gLogin'),ptErr(error));return}
  prof=data;
  if(!prof){show('profile');const f=$('#gProfile');if(!f.username.value)f.username.value=(session.user.email||'').split('@')[0].replace(/[^a-zA-Z0-9._-]/g,'').slice(0,30);return}
  if(prof.status==='aprovado'){enter(prof);return}
  watchMine(session.user.id);
  if(prof.status==='recusado'){show('rejected');return}
  $('#gWho').innerHTML=`<dt>Usuário</dt><dd>${esc(prof.username)}</dd><dt>Nome</dt><dd>${esc(prof.nome||'—')}</dd><dt>Vínculo</dt><dd>${esc(prof.papel==='orientador'?'Orientador(a): '+prof.orientador:'Aluno(a) de '+prof.orientador)}</dd><dt>E-mail</dt><dd>${esc(prof.email||session.user.email)}</dd>`;
  show('pending');
}
function watchMine(uid){if(pendCh)return;
  pendCh=sb.channel('me-'+uid).on('postgres_changes',{event:'UPDATE',schema:'public',table:'profiles',filter:'id=eq.'+uid},()=>route()).subscribe();
  const t=setInterval(()=>{if(entered)clearInterval(t);else if(!document.hidden)route()},30000)}

function enter(p){
  if(entered)return;entered=true;window.atlasUser=p;
  if(pendCh){sb.removeChannel(pendCh);pendCh=null}
  gate.classList.add('out');setTimeout(()=>{gate.hidden=true;stopScene()},950);
  if(p)setupUser(p);
  if(window.atlasBoot)window.atlasBoot();
}

if(!live){
  if(wanted){$('#gDemo').onclick=()=>location.reload();show('demo')}
  else{ // prévia sem banco: mostra o login de verdade, mas avisa
    $('#gPv').hidden=false;$('#gPvDemo').onclick=()=>enter(null);show('auth');
    ['#gLogin','#gSign','#gForgot'].forEach(id=>$(id).onsubmit=e=>{e.preventDefault();say(e.target,'Prévia: o login funciona quando o banco do laboratório for ligado. Use "Abrir demonstração" acima para ver o app.')});
  }
}else{
  show('wait');
  const h=new URLSearchParams(location.hash.slice(1));
  if(h.get('error_description')){show('auth');say($('#gLogin'),'O link do e-mail não vale mais ('+h.get('error_description')+'). Entre com sua senha ou peça outro link.');history.replaceState(null,'',here())}
  sb.auth.onAuthStateChange((ev)=>{
    if(ev==='PASSWORD_RECOVERY'){recovering=true;show('newpass');return}
    if(ev==='SIGNED_OUT'){if(entered)location.replace(here());return}
    if(ev==='INITIAL_SESSION'||ev==='SIGNED_IN')setTimeout(()=>{if(!recovering&&!entered)route()},0);
  });
}

/* ---------- user menu, history, approvals ---------- */
const fmtT=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});
function setupUser(p){
  const b=document.createElement('button');b.className='btn';b.id='bUser';b.type='button';b.setAttribute('aria-haspopup','menu');
  const ini=(p.nome||p.username).split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  b.innerHTML=`<span class="av">${esc(ini)}</span><span class="un">${esc(p.username)}</span><span class="bdg" id="uBdg" hidden></span>`;
  const act=$('.top .actions');act.insertBefore(b,act.firstChild);
  const o=document.createElement('button');o.className='btn';o.id='bOut';o.type='button';o.title='Sair do app';o.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg><span class="t">Sair</span>';o.onclick=()=>signOut();act.appendChild(o);
  $('#umName').textContent=p.nome||p.username;$('#umSub').textContent=`@${p.username} · ${papelL(p)}${p.is_admin?' · administrador':''}`;
  const menu=$('#uMenu');
  b.onclick=e=>{e.stopPropagation();menu.hidden=!menu.hidden};
  addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))menu.hidden=true});
  $('#umAct').onclick=()=>{menu.hidden=true;openHist({all:true,title:'Atividade recente'})};
  $('#umOut').onclick=()=>signOut();$('#umOut').textContent='Sair do app';
  if(p.is_admin){$('#umAdm').hidden=false;$('#umAdm').onclick=()=>{menu.hidden=true;openUsers('pendente')};
    countPending();sb.channel('profiles-adm').on('postgres_changes',{event:'*',schema:'public',table:'profiles'},()=>{countPending();if($('#dlgU').open)loadUsers()}).subscribe()}
}
let pendN=0;
async function countPending(){const {count}=await sb.from('profiles').select('id',{count:'exact',head:true}).eq('status','pendente');
  const n=count||0,b1=$('#uBdg'),b2=$('#umBdg');[b1,b2].forEach(b=>{if(b){b.hidden=!n;b.textContent=n}});
  if(n>pendN&&window.atlasToast)window.atlasToast(n===1?'1 pedido de acesso esperando aprovação.':`${n} pedidos de acesso esperando aprovação.`);pendN=n}

let hSpec=null,hF='all';
function openHist(spec){if(!sb){return}hSpec=spec;hF='all';
  $('#hTitle').textContent=spec.title||'Histórico';$('#hSub').textContent=spec.sub||'';$('#hChips').hidden=!spec.all;
  $$('#hChips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f==='all'));
  $('#dlgH').showModal();loadHist()}
window.atlasHist=openHist;
$('#hChips').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;hF=b.dataset.f;$$('#hChips button').forEach(x=>x.setAttribute('aria-pressed',x===b));loadHist()};
async function loadHist(){const L=$('#hList');L.innerHTML='<li><span></span><span>Carregando…</span></li>';
  let q=sb.from('audit_log').select('at,username,orientador,acao,resumo,tabela,registro').order('at',{ascending:false}).limit(150);
  const s=hSpec;
  if(s.box){const b=s.box,c=p=>`and(${p}->>eq.eq.${b.eq},${p}->>s.eq.${b.s},${p}->>r.eq.${b.r},${p}->>d.eq.${b.d},${p}->>b.eq.${b.b})`;q=q.eq('tabela','samples').or(c('depois')+','+c('antes'))}
  else if(s.t)q=q.eq('tabela',s.t).eq('registro',s.id);
  if(s.all){if(hF==='apagou')q=q.eq('acao','apagou');else if(hF==='estrutura')q=q.in('tabela',['equip','env','config']);else if(hF!=='all')q=q.eq('tabela',hF)}
  const {data,error}=await q;
  if(error){L.innerHTML=`<li><span></span><span>Não consegui carregar o histórico: ${esc(error.message)}</span></li>`;return}
  if(!data.length){L.innerHTML='<li><span></span><span>Nada registrado ainda.</span></li>';return}
  L.innerHTML=data.map(r=>`<li data-a="${esc(r.acao)}"><i></i><span>${esc(r.resumo||r.acao)}</span><small>${esc(r.username||'sistema')}${r.orientador?` (${esc(r.orientador)})`:''} · ${fmtT(r.at)}</small></li>`).join('')}

let uF='pendente';
function openUsers(f){uF=f;$$('#uChips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===f));$('#uErr').textContent='';$('#dlgU').showModal();loadUsers()}
$('#uChips').onclick=e=>{const b=e.target.closest('[data-f]');if(b)openUsers(b.dataset.f)};
async function loadUsers(){const L=$('#uList');
  const {data,error}=await sb.from('profiles').select('*').eq('status',uF).order('created_at',{ascending:false});
  if(error){L.innerHTML=`<p class="note">${esc(error.message)}</p>`;return}
  if(!data.length){L.innerHTML=`<p class="note">${uF==='pendente'?'Nenhum pedido esperando.':'Ninguém aqui.'}</p>`;return}
  L.innerHTML=data.map(u=>{const me=prof&&u.id===prof.id;let bt='';
    if(u.status!=='aprovado')bt+=`<button type="button" class="btn sm pri" data-u="${u.id}" data-do="aprovado">Aprovar</button>`;
    if(u.status==='pendente')bt+=`<button type="button" class="btn sm warn" data-u="${u.id}" data-do="recusado">Recusar</button>`;
    if(u.status==='aprovado'&&!me)bt+=`<button type="button" class="btn sm" data-u="${u.id}" data-do="${u.is_admin?'unadmin':'admin'}">${u.is_admin?'Tirar de administrador':'Tornar administrador'}</button><button type="button" class="btn sm warn" data-u="${u.id}" data-do="recusado">Bloquear acesso</button>`;
    return `<div class="uitem"><div class="top2"><b>${esc(u.nome||u.username)}</b><span class="st ${u.status}">${u.status}${u.is_admin?' · admin':''}</span></div><small>@${esc(u.username)} · ${esc(u.email||'')}</small><small>${u.papel==='orientador'?'<b>Orientador(a)</b>':'Aluno(a) de '+esc(u.orientador)} · pediu em ${fmtT(u.created_at)}</small>${bt?`<div class="btns">${bt}</div>`:''}</div>`}).join('')}
$('#uList').onclick=async e=>{const b=e.target.closest('[data-do]');if(!b)return;b.disabled=true;
  const d=b.dataset.do,patch=d==='admin'?{is_admin:true}:d==='unadmin'?{is_admin:false}:{status:d};
  const {error}=await sb.from('profiles').update(patch).eq('id',b.dataset.u);
  $('#uErr').textContent=error?'Não consegui salvar: '+error.message:'';loadUsers();countPending()};

/* ---------- 3D da entrada ---------- */
let running=false,ren=null;
function stopScene(){running=false;if(ren){ren.dispose();ren=null}}
function scene(){
  if(!window.THREE)return;const T=THREE,cv=$('#gateC');
  try{ren=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch(e){return}
  ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.outputEncoding=T.sRGBEncoding;
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,100);cam.position.set(0,0,10);
  sc.fog=new T.Fog(0x0b2219,9,22);
  sc.add(new T.HemisphereLight(0xd8efff,0x0b2219,.75));
  const key=new T.DirectionalLight(0xffe0b0,1.15);key.position.set(-4,5,8);sc.add(key);
  const rim=new T.DirectionalLight(0x7fc8ff,.9);rim.position.set(5,-2,-6);sc.add(rim);
  const root=new T.Group();sc.add(root);
  // fatia de laranja
  const slice=new T.Group(),R=2.1,N=10;root.add(slice);
  const rind=new T.Mesh(new T.CylinderGeometry(R,R,.34,72,1,true),new T.MeshStandardMaterial({color:0xf08a12,roughness:.55,side:T.DoubleSide}));rind.rotation.x=Math.PI/2;slice.add(rind);
  const pith=new T.Mesh(new T.CylinderGeometry(R*.985,R*.985,.3,72),new T.MeshStandardMaterial({color:0xfbe9c4,roughness:.8}));pith.rotation.x=Math.PI/2;slice.add(pith);
  const segM=new T.MeshStandardMaterial({color:0xf5880f,emissive:0x5a1800,emissiveIntensity:.3,roughness:.32,metalness:0,transparent:true,opacity:.95});
  const r0=.2,r1=R*.86,gap=.05;
  for(let i=0;i<N;i++){const a0=i/N*Math.PI*2+gap,a1=(i+1)/N*Math.PI*2-gap,sh=new T.Shape();
    sh.moveTo(Math.cos(a0)*r0,Math.sin(a0)*r0);sh.lineTo(Math.cos(a0)*r1*.92,Math.sin(a0)*r1*.92);
    sh.absarc(0,0,r1,a0+.03,a1-.03,false);sh.lineTo(Math.cos(a1)*r0,Math.sin(a1)*r0);
    const g=new T.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:3,curveSegments:18});
    const m=new T.Mesh(g,segM);m.position.z=-.04;slice.add(m);
    // vesículas
    const pts=[];for(let k=0;k<70;k++){const a=a0+.06+Math.random()*(a1-a0-.12),r=r0+.15+Math.random()*(r1-r0-.3);pts.push(Math.cos(a)*r,Math.sin(a)*r,.18+Math.random()*.02)}
    const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    slice.add(new T.Points(pg,new T.PointsMaterial({color:0xffe2a0,size:.07,transparent:true,opacity:.75,depthWrite:false})));
    if(i%3===0){const sd=new T.Mesh(new T.SphereGeometry(.07,12,8),new T.MeshStandardMaterial({color:0xf6e7c6,roughness:.6}));const am=(a0+a1)/2;sd.scale.set(1,1.8,.6);sd.position.set(Math.cos(am)*.55,Math.sin(am)*.55,.2);sd.rotation.z=am-Math.PI/2;slice.add(sd)}}
  const core=new T.Mesh(new T.CircleGeometry(.22,32),new T.MeshStandardMaterial({color:0xfdf3dc}));core.position.z=.2;slice.add(core);
  // folhas
  const leafS=new T.Shape();leafS.moveTo(0,0);leafS.bezierCurveTo(.5,.35,1.3,.45,2,0);leafS.bezierCurveTo(1.3,-.45,.5,-.35,0,0);
  const leafM=new T.MeshStandardMaterial({color:0x2f7d4f,roughness:.5,side:T.DoubleSide,emissive:0x0b2a18,emissiveIntensity:.4});
  [[1.3,1.6,.7,-.4],[1.6,1.2,.15,-.65]].forEach(([x,y,rz,z])=>{const l=new T.Mesh(new T.ShapeGeometry(leafS,24),leafM);l.position.set(x,y,z);l.rotation.set(-.3,.4,rz);slice.add(l)});
  slice.rotation.set(-.35,.45,0);
  // tubos criogênicos em órbita
  const cols=[0x3f9d4a,0x2f6fdb,0x8a4fd6,0xe07b28,0xd64560,0x1f9e8f,0xc99a12],tubes=[];
  const bodyM=new T.MeshStandardMaterial({color:0xeef4f7,roughness:.25,transparent:true,opacity:.82});
  for(let i=0;i<16;i++){const t=new T.Group();
    t.add(new T.Mesh(new T.CylinderGeometry(.1,.1,.5,18),bodyM));
    const tip=new T.Mesh(new T.ConeGeometry(.1,.14,18),bodyM);tip.rotation.x=Math.PI;tip.position.y=-.32;t.add(tip);
    const cap=new T.Mesh(new T.CylinderGeometry(.12,.12,.16,18),new T.MeshStandardMaterial({color:cols[i%cols.length],roughness:.4}));cap.position.y=.33;t.add(cap);
    const band=new T.Mesh(new T.CylinderGeometry(.103,.103,.16,18),new T.MeshStandardMaterial({color:0xffffff,roughness:.8}));band.position.y=.02;t.add(band);
    t.userData={r:2.5+Math.random()*.9,a:i/16*Math.PI*2,s:(.05+Math.random()*.08)*(i%2?1:-1)*.6,y:(Math.random()-.5)*2.6,ph:Math.random()*6,spin:(Math.random()-.5)*1.4};
    t.rotation.z=Math.random()*Math.PI;root.add(t);tubes.push(t)}
  // geada
  const NP=520,fp=new Float32Array(NP*3);for(let i=0;i<NP;i++){fp[i*3]=(Math.random()-.5)*22;fp[i*3+1]=(Math.random()-.5)*14;fp[i*3+2]=(Math.random()-.5)*10-2}
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(fp,3));
  const frost=new T.Points(fg,new T.PointsMaterial({color:0xcfeaf6,size:.05,transparent:true,opacity:.7,depthWrite:false}));sc.add(frost);
  let mx=0,my=0,tw=0;addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
  const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function size(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
    const hh=Math.tan(cam.fov*Math.PI/360)*10,hw=hh*cam.aspect;
    if(w>880){root.position.set(hw*.16,-.1,0);root.scale.setScalar(.66)}else{root.position.set(hw*1.0,hh*.62,-2.5);root.scale.setScalar(.5)}}
  addEventListener('resize',()=>{if(ren)size()});size();
  running=true;const clk=new T.Clock();
  (function loop(){if(!running)return;requestAnimationFrame(loop);if(document.hidden)return;
    const dt=Math.min(clk.getDelta(),.05),t=clk.elapsedTime,sp=rm?.15:1;tw+=dt*sp;
    slice.rotation.z+=dt*.12*sp;slice.rotation.y=.45+Math.sin(tw*.4)*.12;slice.rotation.x=-.35+Math.cos(tw*.33)*.08;slice.position.y=Math.sin(tw*.7)*.12;
    for(const k of tubes){const u=k.userData;u.a+=u.s*dt*sp;k.position.set(Math.cos(u.a)*u.r*.8,u.y*.9+Math.sin(tw*.8+u.ph)*.18,Math.sin(u.a)*u.r*.6-.6);k.rotation.z+=u.spin*dt*.3*sp;k.rotation.x+=u.spin*dt*.2*sp}
    const p=fg.attributes.position.array;for(let i=0;i<NP;i++){p[i*3+1]+=dt*.18*sp;p[i*3]+=Math.sin(t*.5+i)*dt*.03;if(p[i*3+1]>7)p[i*3+1]=-7}fg.attributes.position.needsUpdate=true;
    cam.position.x+=(mx*1.2-cam.position.x)*.04;cam.position.y+=(-my*.8-cam.position.y)*.04;cam.lookAt(0,0,0);
    ren.render(sc,cam)})();
}
scene();
})();
