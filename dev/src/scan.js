/* ---------- escanear com a câmera (amostras e reagentes) ---------- */
const SC={mode:'s',step:'pick',stream:null,purpose:'tube',worker:null,wLoad:null,busy:false,added:[],edit:null,lines:[],read:'',cor:'#2f6fdb',boxMatch:null,lastPos:-1};
const scEl=id=>document.getElementById(id);
const scD=scEl('dlgScan');
const allEq=()=>lab.envs.flatMap(e=>e.equip);
const scQ=()=>eqOf(scEl('scEq').value)||cfg;
const scOcc=(q,s,r,d,b,row,col)=>samples.find(x=>x.eq===q.id&&x.s===s&&x.r===r&&x.d===d&&x.b===b&&x.row===row&&x.col===col);
const scBox=()=>{const q=scQ();return {q,s:+scEl('scS').value||0,r:+scEl('scR').value||0,d:+scEl('scD').value||0,b:+scEl('scB').value||0}};
function scFree(){const p=scBox(),g=grid(K(p.s,p.r,p.d,p.b),p.q),out=[];for(let i=0;i<g.rows*g.cols;i++){const row=Math.floor(i/g.cols),col=i%g.cols;if(!scOcc(p.q,p.s,p.r,p.d,p.b,row,col))out.push({i,row,col})}return {g,free:out}}
function scSlots(){const q=scQ(),d=+scEl('scD').value||0,out=[];for(let i=0;i<q.nx*q.nz;i++){const o=itemAt(0,0,d,i,q);if((!o||o.id===SC.edit)&&!used(K(0,0,d,i),q))out.push(i)}return out}
const scOpt=(el,arr,v)=>{el.innerHTML=arr.map(([val,t])=>`<option value="${val}">${esc(t)}</option>`).join('');if(arr.some(a=>String(a[0])===String(v)))el.value=v};

/* --- onde: equipamento, prateleira, rack, gaveta, caixa --- */
function scFillWhere(p){
  p=p||{};const eqs=allEq().filter(q=>SC.mode==='s'||gav(q));
  if(!eqs.length){scEl('scEq').innerHTML='';return}
  const qid=p.q&&eqs.includes(p.q)?p.q.id:(eqs.some(q=>q.id===scEl('scEq').value)?scEl('scEq').value:(eqs.includes(cfg)?cfg.id:eqs[0].id));
  scOpt(scEl('scEq'),eqs.map(q=>[q.id,`${q.nome} (${lab.envs[envOf(q.id)].nome})`]),qid);
  const q=scQ(),v=k=>p[k]!=null?p[k]:+scEl('sc'+k.toUpperCase()).value||0;
  scOpt(scEl('scS'),Array.from({length:q.shelves},(_,i)=>[i,shelfN(i,q)]),Math.min(v('s'),q.shelves-1));
  const s=+scEl('scS').value||0;
  scOpt(scEl('scR'),Array.from({length:nR(q)},(_,i)=>[i,rackN(s,i,q)]),Math.min(v('r'),nR(q)-1));
  const r=+scEl('scR').value||0;
  scOpt(scEl('scD'),ordD(q).map(i=>[i,drawerN(s,r,i,q)]),Math.min(v('d'),nD(q)-1));
  const d=+scEl('scD').value||0;
  if(SC.mode==='s')scOpt(scEl('scB'),Array.from({length:nb(q)},(_,i)=>[i,boxN(s,r,d,i,q)+(gav(q)&&!used(K(s,r,d,i),q)?' (nova)':'')]),Math.min(v('b'),nb(q)-1));
  scEl('scLS').hidden=scEl('scLR').hidden=gav(q);scEl('scLB').hidden=SC.mode!=='s';
  scEl('scDL').textContent=gav(q)?(q.osh?'Gaveta ou prateleira':'Gaveta'):'Gaveta';
  scSum();
}
function scSum(){
  const el=scEl('scSum');
  if(SC.mode==='s'){const p=scBox(),{g,free}=scFree();el.innerHTML=`<b>${esc(boxN(p.s,p.r,p.d,p.b,p.q))}</b> · ${g.rows*g.cols-free.length} de ${g.rows*g.cols} posições ocupadas`+(free.length?` · a próxima livre é <b class="mono">${rowL(free[0].row)}${free[0].col+1}</b>`:' · <span class="sc-low">caixa cheia</span>')}
  else{const q=scQ(),d=+scEl('scD').value||0,fr=scSlots();el.innerHTML=`<b>${esc(drawerN(0,0,d,q))}</b> de ${esc(q.nome)} · ${fr.length?`${fr.length} espaço(s) livre(s)`:'<span class="sc-low">sem espaço livre</span>'}`}
}
for(const id of ['scEq','scS','scR','scD','scB'])scEl(id).addEventListener('change',()=>{scFillWhere();if(id!=='scB'||!SC.boxMatch)scBoxReadUI()});

/* --- câmera --- */
async function scStart(){
  const msg=scEl('scCamMsg');msg.hidden=true;
  if(SC.stream){scEl('scVid').play().catch(()=>{});return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg.textContent='Este navegador não abre a câmera aqui. Use "Usar foto" para tirar ou escolher uma foto.';msg.hidden=false;return}
  try{
    SC.stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
    if(!scD.open){scStop();return}
    const v=scEl('scVid');v.srcObject=SC.stream;await v.play().catch(()=>{});
    const tr=SC.stream.getVideoTracks()[0],cap=tr.getCapabilities?tr.getCapabilities():{};
    scEl('scTorch').hidden=!cap.torch;scEl('scTorch').setAttribute('aria-pressed','false');
    if(cap.focusMode&&cap.focusMode.includes('continuous'))tr.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{});
  }catch(e){
    msg.textContent=e&&e.name==='NotAllowedError'?'A câmera foi bloqueada. Libere a câmera para este site nas configurações do navegador, ou use "Usar foto".':'Não consegui abrir a câmera. Use "Usar foto" para tirar ou escolher uma foto.';msg.hidden=false;
  }
}
function scStop(){if(SC.stream){SC.stream.getTracks().forEach(t=>t.stop());SC.stream=null}scEl('scVid').srcObject=null}
scEl('scTorch').onclick=async()=>{const tr=SC.stream&&SC.stream.getVideoTracks()[0];if(!tr)return;const on=scEl('scTorch').getAttribute('aria-pressed')!=='true';try{await tr.applyConstraints({advanced:[{torch:on}]});scEl('scTorch').setAttribute('aria-pressed',on)}catch(e){}};

/* recorta só o retângulo-guia e melhora o contraste */
function scGrab(src,w,h,fromVideo){
  let sx=0,sy=0,sw=w,sh=h;
  if(fromVideo){const view=scEl('scVid').getBoundingClientRect(),gd=scD.querySelector('.sc-guide').getBoundingClientRect(),k=Math.max(view.width/w,view.height/h),ox=(w*k-view.width)/2,oy=(h*k-view.height)/2;
    sx=(gd.left-view.left+ox)/k;sy=(gd.top-view.top+oy)/k;sw=gd.width/k;sh=gd.height/k}
  const sc=Math.min(2,1600/sw),c=document.createElement('canvas');c.width=Math.round(sw*sc);c.height=Math.round(sh*sc);
  const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(src,sx,sy,sw,sh,0,0,c.width,c.height);
  // limiar adaptativo: compara cada ponto com a média da vizinhança, assim fundo cinza ou sombra viram branco e só a escrita fica preta
  const W=c.width,H=c.height,im=x.getImageData(0,0,W,H),a=im.data,g=new Float32Array(W*H),ii=new Float64Array((W+1)*(H+1));
  for(let i=0,p=0;p<W*H;i+=4,p++)g[p]=a[i]*.299+a[i+1]*.587+a[i+2]*.114;
  for(let y=1;y<=H;y++){let row=0;for(let xx=1;xx<=W;xx++){row+=g[(y-1)*W+xx-1];ii[y*(W+1)+xx]=ii[(y-1)*(W+1)+xx]+row}}
  const r=Math.max(7,Math.round(Math.min(W,H)/16));
  for(let y=0;y<H;y++){const y0=Math.max(0,y-r),y1=Math.min(H,y+r+1);for(let xx=0;xx<W;xx++){const x0=Math.max(0,xx-r),x1=Math.min(W,xx+r+1),
    m=(ii[y1*(W+1)+x1]-ii[y0*(W+1)+x1]-ii[y1*(W+1)+x0]+ii[y0*(W+1)+x0])/((y1-y0)*(x1-x0)),p=y*W+xx,v=g[p]<m*.85?0:255,i=p*4;a[i]=a[i+1]=a[i+2]=v}}
  x.putImageData(im,0,0);return c;
}
const scRot=c=>{const o=document.createElement('canvas');o.width=c.height;o.height=c.width;const x=o.getContext('2d');x.translate(o.width/2,o.height/2);x.rotate(Math.PI/2);x.drawImage(c,-c.width/2,-c.height/2);return o};

/* --- leitura: código de barras / QR primeiro, depois texto (Tesseract, roda no próprio celular) --- */
function scBusy(t,p){scEl('scBusy').hidden=!t;if(t)scEl('scBusyT').textContent=t;scEl('scBar').style.width=Math.round((p||0)*100)+'%';scEl('scShot').disabled=!!t}
function scLoadOCR(){
  if(SC.worker)return Promise.resolve(SC.worker);
  if(SC.wLoad)return SC.wLoad;
  SC.wLoad=(async()=>{
    if(!window.Tesseract)await new Promise((ok,bad)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';s.onload=ok;s.onerror=()=>bad(new Error('rede'));document.head.appendChild(s)});
    const w=await Tesseract.createWorker('por',1,{logger:m=>{if(SC.busy&&m&&typeof m.progress==='number')scBusy(m.status==='recognizing text'?'Lendo o texto…':'Preparando o leitor (só demora na primeira vez)…',m.progress)}});
    await w.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});
    SC.worker=w;return w;
  })();
  SC.wLoad.catch(()=>{SC.wLoad=null});
  return SC.wLoad;
}
const scClean=t=>String(t||'').replace(/[|_~`´^"“”‘’«»{}\[\]<>\\]/g,' ').replace(/(^|\s)[^\p{L}\p{N}\s%]{1,2}(?=\s|$)/gu,' ').replace(/\s+/g,' ').trim().replace(/^[^\p{L}\p{N}(]+|[^\p{L}\p{N}).%]+$/gu,'');
function scLinesOf(data){
  const out=[],seen=new Set(),ok=t=>(t.match(/[\p{L}\p{N}]/gu)||[]).length>=2;
  for(const b of data.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[]){const t=scClean(l.text),k=scKey(t);if(!ok(t)||seen.has(k))continue;seen.add(k);
    const bb=l.bbox||{},ws=(l.words||[]).filter(w=>w.confidence>=55).length,nw=(l.words||[]).length||1;
    const hs=(l.words||[]).filter(w=>w.confidence>=55&&w.bbox&&/[\p{L}\p{N}]{2}/u.test(w.text)).map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b);
    out.push({t,c:l.confidence,h:hs.length?hs[hs.length>>1]:((bb.y1-bb.y0)||0),good:ws/nw})}
  if(!out.length)for(const l of String(data.text||'').split('\n')){const t=scClean(l);if(ok(t))out.push({t,c:data.confidence,h:0,good:1})}
  // tira o "lixo": linhas com pouca certeza (letras miúdas, reflexo) quando há linhas boas
  const good=out.filter(l=>l.c>=62&&l.good>=.5);
  return good.length?good:out.sort((a,b)=>b.c-a.c).slice(0,3);
}
/* códigos de barras, QR e DataMatrix (rótulos de fabricante) */
let scZX=null;
function scLoadZX(){if(window.ZXingWASM)return Promise.resolve(ZXingWASM);if(scZX)return scZX;
  scZX=new Promise((ok,bad)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.8/dist/iife/reader/index.js';s.onload=()=>{try{ZXingWASM.prepareZXingModule({overrides:{locateFile:(f,pre)=>f.endsWith('.wasm')?'https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.8/dist/reader/'+f:pre+f}})}catch(e){}ok(window.ZXingWASM)};s.onerror=()=>{scZX=null;bad(new Error('rede'))};document.head.appendChild(s)});return scZX}
async function scCodes(full){
  if('BarcodeDetector' in window){try{const r=await new BarcodeDetector().detect(full);if(r&&r.length)return r.map(x=>({text:x.rawValue,format:x.format}))}catch(e){}}
  try{const Z=await scLoadZX(),x=full.getContext('2d',{willReadFrequently:true}),im=x.getImageData(0,0,full.width,full.height);
    const r=await Z.readBarcodes(im,{tryHarder:true,maxNumberOfSymbols:3,formats:['DataMatrix','QRCode','Code128','EAN-13','EAN-8','UPC-A','Code39','ITF']});
    return (r||[]).filter(b=>b.isValid&&b.text).map(b=>({text:b.text,format:b.format}))}catch(e){return []}
}
// GS1 (DataMatrix/Code128 de fabricante): (01) produto, (17) validade AAMMDD, (10) lote, (21) série
function scGS1(t){
  t=String(t||'');const o={};
  if(/\(\d{2,4}\)/.test(t)){for(const m of t.matchAll(/\((\d{2,4})\)([^(]*)/g))o[m[1]]=m[2].trim()}
  else{let s=t.replace(/^\]d2|^\]C1|^\]Q3/,'');const FIX={'00':18,'01':14,'02':14,'11':6,'15':6,'17':6},G='\x1d';
    for(let n=0;s&&n<12;n++){const ai=s.slice(0,2);if(FIX[ai]){o[ai]=s.slice(2,2+FIX[ai]);s=s.slice(2+FIX[ai])}else if(ai==='10'||ai==='21'||ai==='24'||ai==='30'){const e=s.indexOf(G,2);o[ai]=s.slice(2,e<0?undefined:e);s=e<0?'':s.slice(e+1)}else break}}
  if(!o['01']&&!o['17']&&!o['10'])return null;
  const d=o['17'];let val='';if(d&&/^\d{6}$/.test(d)){const y=2000+ +d.slice(0,2),m=+d.slice(2,4);let dd=+d.slice(4,6);if(!dd)dd=new Date(y,m,0).getDate();if(m>=1&&m<=12)val=`${y}-${String(m).padStart(2,'0')}-${String(dd).padStart(2,'0')}`}
  return {val,lote:o['10']||'',cod:o['01']||''};
}
async function scOCR(canvas,full){
  const codes=full?await scCodes(full):[];let gs=null,plain=null;
  for(const c of codes){const g=scGS1(c.text);if(g&&!gs)gs=g;else if(!g&&!plain)plain=c.text}
  if(plain&&!gs)return {lines:[{t:scClean(plain).slice(0,80),c:100}],code:true};
  const w=await scLoadOCR();
  let best=null;
  for(let k=0;k<3;k++){
    const img=k===0?canvas:k===1?scRot(canvas):scRot(scRot(scRot(canvas)));
    const {data}=await w.recognize(img,{},{text:true,blocks:true});
    const lines=scLinesOf(data),score=lines.length?lines.reduce((a,l)=>a+l.c*l.t.length,0)/lines.reduce((a,l)=>a+l.t.length,0):0;
    if(!best||score>best.score)best={lines,score};
    if(best.score>=70)break; // boa leitura: não precisa girar
  }
  return {lines:best.lines,conf:best.score,gs1:gs};
}
function scFull(src,w,h){const k=Math.min(1,1600/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d',{willReadFrequently:true}).drawImage(src,0,0,c.width,c.height);return c}
async function scRead(src,w,h,fromVideo){
  if(SC.busy)return;SC.busy=true;scBusy('Lendo…',0);
  try{
    const c=scGrab(src,w,h,fromVideo);
    const r=await scOCR(c,SC.purpose==='box'?null:scFull(src,w,h));
    if(SC.purpose==='box')scBoxResult(r);else scShowForm(r);
  }catch(e){toast(e&&e.message==='rede'?'Sem internet para baixar o leitor de texto. Tente de novo com conexão.':'Não consegui ler. Tente de novo ou digite o nome.')}
  finally{SC.busy=false;scBusy(null)}
}
scEl('scShot').onclick=()=>{const v=scEl('scVid');if(!SC.stream||!v.videoWidth){toast('A câmera não está aberta. Use "Usar foto".');return}scRead(v,v.videoWidth,v.videoHeight,true)};
scEl('scFile').onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;const im=new Image();im.onload=()=>{URL.revokeObjectURL(im.src);scRead(im,im.naturalWidth,im.naturalHeight,false)};im.src=URL.createObjectURL(f)};

/* --- etiqueta da caixa: procura uma caixa com esse nome --- */
const scKey=v=>norm(v).replace(/[^a-z0-9]/g,'');
function scLev(a,b){const m=a.length,n=b.length;if(!m||!n)return m||n;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
function scFindBox(txt){
  const t=scKey(txt);if(t.length<2)return null;let best=null;
  for(const q of allEq())for(const k in q.names){if(!/^\d+-\d+-\d+-\d+$/.test(k))continue;const nm=scKey(q.names[k]);if(!nm)continue;
    let s=nm===t?1:(nm.length>=3&&t.includes(nm))||(t.length>=3&&nm.includes(t))?.85:1-scLev(nm,t)/Math.max(nm.length,t.length);
    if(s>=.7&&(!best||s>best.s)){const [S,R,D,B]=k.split('-').map(Number);best={s,q,p:{s:S,r:R,d:D,b:B},name:q.names[k]}}}
  return best;
}
function scBoxResult(r){
  const txt=r.lines.map(l=>l.t).join(' ').slice(0,40);
  SC.read=txt;const m=scFindBox(txt);SC.boxMatch=m;
  scShowWhere();
  if(m)scFillWhere(Object.assign({q:m.q},m.p));
  scBoxReadUI();
}
function scBoxReadUI(){
  const box=scEl('scBoxRead');box.hidden=SC.mode!=='s'||!SC.read;if(box.hidden)return;
  const m=SC.boxMatch,p=scBox();scEl('scBoxTxt').textContent=SC.read||'(nada legível)';
  const same=m&&m.q===p.q&&m.p.s===p.s&&m.p.r===p.r&&m.p.d===p.d&&m.p.b===p.b;
  scEl('scBoxMsg').textContent=same?`Achei a caixa "${m.name}". Confira o local abaixo.`:m?'Você escolheu outra caixa.':'Não achei nenhuma caixa com esse nome. Escolha onde ela está e, se quiser, dê esse nome a ela.';
  scEl('scRenL').hidden=same||!SC.read;if(same)scEl('scRen').checked=false;
}

/* --- telas --- */
function scShow(step){
  SC.step=step;
  scEl('scPick').hidden=step!=='pick';scEl('scWhere').hidden=step!=='where';
  scEl('scCam').hidden=step!=='cam';scEl('scForm').hidden=step!=='form';
  scEl('scDone').hidden=!SC.added.length||step==='pick';scEl('scFoot').hidden=!SC.added.length;
  if(step==='cam')scStart();else if(SC.stream&&step!=='form')scEl('scVid').pause();
}
function scShowWhere(){
  scEl('scTitle').textContent=SC.mode==='s'?'Escanear amostras':'Escanear reagentes';
  scEl('scWhereNote').textContent=SC.mode==='s'?'1. Diga em qual caixa os tubos vão entrar. Você pode ler a etiqueta da caixa com a câmera ou escolher abaixo.':'1. Escolha a gaveta ou prateleira onde os potes e frascos vão ficar.';
  scEl('scBoxScan').hidden=SC.mode!=='s';scEl('scGo').textContent=SC.mode==='s'?'Escanear os tubos':'Escanear os rótulos';
  scShow('where');scBoxReadUI();
}
function scCam(purpose){
  SC.purpose=purpose;
  const p=SC.mode==='s'&&purpose==='tube'?scBox():null;
  scEl('scTip').textContent=purpose==='box'?'Enquadre a etiqueta da caixa dentro do retângulo e toque no botão.':SC.mode==='s'?`Tubo para ${boxN(p.s,p.r,p.d,p.b,p.q)}. Deite o tubo para o texto ficar na horizontal, enquadre a etiqueta e toque no botão.`:'Enquadre o nome no rótulo do pote ou frasco e toque no botão.';
  scEl('scType').hidden=purpose==='box';scShow('cam');
}
scEl('scBoxScan').onclick=()=>scCam('box');
scEl('scBack').onclick=()=>scShowWhere();
scEl('scGo').onclick=()=>{
  if(ro())return;
  if(SC.mode==='s'){const p=scBox();if(!scFree().free.length){toast('Esta caixa está cheia. Escolha outra.');return}
    if(scEl('scRen').checked&&SC.read&&!scEl('scRenL').hidden){p.q.names[K(p.s,p.r,p.d,p.b)]=SC.read.slice(0,40);if(gav(p.q))p.q.made[K(p.s,p.r,p.d,p.b)]=1;putC();rebuild3d();scEl('scRen').checked=false;SC.boxMatch={s:1,q:p.q,p:{s:p.s,r:p.r,d:p.d,b:p.b},name:SC.read.slice(0,40)};toast('Nome da caixa salvo.');scFillWhere()}}
  else if(!scSlots().length){toast('Não há espaço livre aqui. Escolha outra gaveta ou prateleira.');return}
  SC.lastPos=-1;scCam('tube');
};
scEl('scType').onclick=()=>scShowForm({lines:[],typed:true});
scEl('scAgain').onclick=()=>{SC.edit=null;scCam('tube')};
scD.addEventListener('click',e=>{const b=e.target.closest('[data-scmode]');if(b){SC.mode=b.dataset.scmode;scFillWhere(SC.pre);scShowWhere()}});

/* --- formulário com o que foi lido --- */
scEl('scCu').innerHTML=CU.map(u=>`<option>${esc(u)}</option>`).join('');scEl('scVu').innerHTML=VU.map(u=>`<option>${esc(u)}</option>`).join('');
// tenta achar na etiqueta: datas, concentração, volume e quem preparou
const scMON={jan:1,fev:2,feb:2,mar:3,abr:4,apr:4,mai:5,may:5,jun:6,jul:7,ago:8,aug:8,set:9,sep:9,out:10,oct:10,nov:11,dez:12,dec:12};
function scParse(lines){
  const o={dates:[]},keep=[],last=(y,m)=>new Date(y,m,0).getDate();
  const toIso=(d,m,y)=>{d=+d;m=+m;y=+y;if(y<100)y+=2000;if(!d)d=last(y,m);if(d<1||d>31||m<1||m>12||y<2000||y>2099)return '';return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`};
  const MON='(jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)[a-zç]*\\.?';
  for(const L of lines){let t=L.t;
    const kVal=/\b(e[xk]s?p|val|venc|v[aá]lid|use\s*by|best\s*bef)/i.test(t),kPrep=/\b(prep|fab|feito|abert|mfg|manuf|data)/i.test(t);
    const push=(v,named)=>{if(v)o.dates.push({v,k:kVal?'val':kPrep?'prep':named?'val':''});return v?' ':null};
    t=t.replace(new RegExp('(\\d{1,2})\\s*[-./ ]?\\s*'+MON+'\\s*[-./ ]?\\s*(\\d{4}|\\d{2})\\b','gi'),(m,d,mo,y)=>push(toIso(d,scMON[mo.slice(0,3).toLowerCase()],y),1)??m);
    t=t.replace(new RegExp('\\b'+MON+'\\s*[-./ ]?\\s*(\\d{4})\\b','gi'),(m,mo,y)=>push(toIso(0,scMON[mo.slice(0,3).toLowerCase()],y),1)??m);
    t=t.replace(/\b(20\d\d)\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})\b/g,(m,y,mm,d)=>push(toIso(d,mm,y))??m);
    t=t.replace(/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{2,4})/g,(m,d,mm,y)=>push(toIso(d,mm,y))??m);
    t=t.replace(/\b(20\d\d)\s*[-\/]\s*(\d{1,2})\b|\b(\d{1,2})\s*\/\s*(20\d\d)\b/g,(m,y1,m1,m2,y2)=>push(y1?toIso(0,m1,y1):toIso(0,m2,y2),kVal)??m);
    const lt=t.match(/\b(?:LOT|Lote|Batch)\b\.?\s*(?:No\.?|N[ºo°]\.?|#)?\s*[:.\-]?\s*([A-Z0-9][A-Z0-9\-\/]{2,})/i);
    if(lt&&/\d/.test(lt[1])&&!o.lote){o.lote=lt[1];t=t.replace(lt[0],' ')}
    const cd=t.match(/\b(?:Part|Cat(?:alog)?|REF|P\/N|Art|C[óo]d(?:igo)?)\b\.?\s*(?:No\.?|N[ºo°]\.?|#)?\s*[:.\-]?\s*([A-Z0-9][A-Z0-9\-\.\/]{2,})/i);
    if(cd&&/\d/.test(cd[1])&&!o.cod){o.cod=cd[1];t=t.replace(cd[0],' ')}
    const c=t.match(/(\d+(?:[.,]\d+)?)\s*(mM|µM|uM|nM|M|%|mg\/m[lL]|[µu]g\/m[lL]|ng\/[µu][lL]|g\/[lL]|U\/[µu][lL]|[xX])(?![A-Za-z])/);
    if(c&&!o.conc){o.conc=c[1].replace('.',',');let u=c[2].replace(/^u/,'µ').replace(/l$/,'L').replace('ng/uL','ng/µL').replace('U/uL','U/µL');if(/^x$/i.test(u))u='X';o.cu=CU.includes(u)?u:'';t=t.replace(c[0],' ')}
    const v=t.match(/(\d+(?:[.,]\d+)?)\s*(m[lL]|[µu][lL]|L|kg|mg|g)(?![A-Za-z\/])/);
    if(v&&!o.vol){o.vol=v[1].replace('.',',');let u=v[2].replace(/^u/,'µ').replace(/l$/,'L');o.vu=VU.includes(u)?u:'';t=t.replace(v[0],' ')}
    const r=t.match(/\b(?:por|resp\.?|prep\.?\s*por)\s*[:\-]?\s*([A-Za-zÀ-ú][A-Za-zÀ-ú.]+(?:\s+[A-Za-zÀ-ú][A-Za-zÀ-ú.]+)?)/i);
    if(r&&!o.resp){o.resp=r[1];t=t.replace(r[0],' ')}
    t=scClean(t.replace(/\b(val(idade)?|venc(imento)?|exp(iration|iry)?(\s*date)?|use\s*by|prep(arado)?|fab|lote?|data|por|no\.?)\b\.?\s*:?/gi,' '));
    if((t.match(/[\p{L}]/gu)||[]).length>=3)keep.push({t,h:L.h||0,c:L.c||0});
  }
  const today=ymd(new Date()),ds=o.dates;
  o.val=(ds.find(d=>d.k==='val')||{}).v||'';o.prep=(ds.find(d=>d.k==='prep')||{}).v||'';
  const rest=ds.filter(d=>!d.k).map(d=>d.v).sort();
  if(!o.val&&!o.prep&&rest.length>1){o.prep=rest[0];o.val=rest[rest.length-1]}
  else if(rest.length){const d=rest[0];if(!o.val&&(o.prep||d>today))o.val=d;else if(!o.prep)o.prep=d}
  // o nome costuma ser o texto maior do rótulo
  const big=keep.slice().sort((a,b)=>b.h-a.h||b.c-a.c)[0];
  o.nome=(big&&big.h>(keep[0].h||0)*1.15?big:keep[0]||{t:''}).t.replace(/(\s+[^\s]{1,2})+$/,'');return o;
}
scEl('scTipo').innerHTML=TYPES.map(t=>`<option>${esc(t[0])}</option>`).join('');
const scTam=(cat,v)=>{const S=cat==='bot'?BOT:JAR;scOpt(scEl('scTam'),Object.keys(S).map(k=>[k,k]),S[v]?v:(cat==='bot'?'1 L':'100 g'))};
scEl('scCat').onchange=()=>{scTam(scEl('scCat').value,scEl('scTam').value);SC.cor=scEl('scCat').value==='bot'?'#2f6fdb':'#e07b28';scPaint()};
scEl('scSw').innerHTML=['#2f6fdb','#e07b28','#d64560','#3f9d4a','#c99a12','#8a4fd6','#eef1f3','#13202a'].map(c=>`<button type="button" data-sccol="${c}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('');
const scPaint=()=>{for(const b of scEl('scSw').querySelectorAll('[data-sccol]'))b.setAttribute('aria-pressed',b.dataset.sccol===SC.cor)};
scEl('scSw').addEventListener('click',e=>{const b=e.target.closest('[data-sccol]');if(b){SC.cor=b.dataset.sccol;scPaint()}});
function scShowForm(r,x){
  SC.lines=r.lines||[];scEl('scErr').textContent='';
  const nome=x?x.nome:(SC.lines[0]?SC.lines[0].t.slice(0,80):'');
  const low=!x&&SC.lines.length&&!r.code&&r.conf<60;
  scEl('scLines').innerHTML=SC.lines.length?`<small>${r.code?'Código lido:':low?'<span class="sc-low">Leitura com pouca certeza, confira o nome.</span> Toque para usar:':'Lido na etiqueta. Toque para usar:'}</small>`+SC.lines.slice(0,8).map((l,i)=>`<button type="button" data-scl="${i}" aria-pressed="${i===0&&!x}">${esc(l.t)}</button>`).join(''):(x||r.typed?'':'<small class="sc-low">Não consegui ler nada. Digite o nome ou toque em "Ler de novo".</small>');
  scEl('scNome').value=nome;
  if(SC.mode==='i'){const P=x?cleanI(x):scParse(SC.lines),me=window.atlasUser?(atlasUser.nome||atlasUser.username||''):'';
    if(!x&&P.nome)scEl('scNome').value=P.nome.slice(0,80);
    scEl('scConc').value=P.conc||'';if(P.cu)scEl('scCu').value=P.cu;scEl('scVol').value=P.vol||'';if(P.vu)scEl('scVu').value=P.vu;
    if(!x&&P.vol&&P.vu){const cat=/L$/.test(P.vu)?'bot':'jar',S=cat==='bot'?BOT:JAR,n=parseFloat(String(P.vol).replace(',','.')),u=P.vu==='L'?'1 L':P.vu==='kg'?'1 kg':`${n} ${P.vu}`;
      scEl('scCat').value=cat;scTam(cat,S[u]?u:scEl('scTam').value);SC.cor=cat==='bot'?'#2f6fdb':'#e07b28';scPaint()}
    const G=!x&&r.gs1||{};if(G.val)P.val=G.val;if(G.lote)P.lote=G.lote;if(G.cod&&!P.cod)P.cod=G.cod;
    scEl('scPrep').value=P.prep||'';scEl('scVal').value=P.val||'';scEl('scResp').value=P.resp||(x?'':me);scEl('scLote').value=P.lote||'';scEl('scCod').value=P.cod||'';
    for(const b of scEl('scLines').querySelectorAll('[data-scl]'))b.setAttribute('aria-pressed',!x&&SC.lines[+b.dataset.scl].t===scEl('scNome').value);
    if(G.val||G.lote)scEl('scLines').insertAdjacentHTML('afterbegin','<small>Código do fabricante lido: lote e validade vieram dele.</small>')}
  scEl('scSFields').hidden=SC.mode!=='s';scEl('scIFields').hidden=SC.mode==='s';
  if(SC.mode==='s'){
    const p=scBox(),{g,free}=scFree(),opts=free.map(f=>[f.i,rowL(f.row)+(f.col+1)]);
    if(x)opts.unshift([x.row*g.cols+x.col,posN(x)+' (atual)']);
    const nx=x?x.row*g.cols+x.col:(free.find(f=>f.i>SC.lastPos)||free[0]||{}).i;
    if(!opts.length){toast('Esta caixa está cheia.');scShowWhere();return}
    scOpt(scEl('scPos'),opts,nx);scEl('scTipo').value=x?x.tipo:lastTipo;
    scEl('scFormTitle').innerHTML=`${x?'Corrigir':'Novo tubo'} em <b>${esc(boxN(p.s,p.r,p.d,p.b,p.q))}</b>`;
  }else{
    const q=scQ(),d=+scEl('scD').value||0,fr=scSlots();if(x&&!fr.includes(x.slot))fr.unshift(x.slot);
    if(!fr.length){toast('Não há espaço livre aqui.');scShowWhere();return}
    scOpt(scEl('scSlot'),fr.map(i=>[i,`Pilha ${i+1}`]),x?x.slot:fr[0]);
    scEl('scCat').value=x?x.cat:(scEl('scCat').value||'bot');scTam(scEl('scCat').value,x?x.tam:scEl('scTam').value);
    if(x)SC.cor=x.cor;scPaint();
    scEl('scFormTitle').innerHTML=`${x?'Corrigir':'Novo item'} em <b>${esc(drawerN(0,0,d,q))}</b> de ${esc(q.nome)}`;
  }
  scEl('scSave').textContent=x?'Salvar correção':'Salvar e ler o próximo';
  scShow('form');setTimeout(()=>{const n=scEl('scNome');n.focus();n.select()},50);
}
scEl('scLines').addEventListener('click',e=>{const b=e.target.closest('[data-scl]');if(!b)return;const t=SC.lines[+b.dataset.scl].t,n=scEl('scNome');
  const on=b.getAttribute('aria-pressed')==='true';
  if(on){n.value=scClean(n.value.replace(t,''));b.setAttribute('aria-pressed','false')}
  else{n.value=scClean((n.value?n.value+' ':'')+t).slice(0,80);b.setAttribute('aria-pressed','true')}});
scEl('scNome').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();scEl('scSave').click()}});
scEl('scSave').onclick=()=>{
  if(ro())return;const nome=scEl('scNome').value.trim();if(!nome){scEl('scErr').textContent='Dê um nome ou código.';return}
  const wasEdit=SC.edit;
  if(SC.mode==='s'){
    const p=scBox(),g=grid(K(p.s,p.r,p.d,p.b),p.q),i=+scEl('scPos').value,row=Math.floor(i/g.cols),col=i%g.cols,o=scOcc(p.q,p.s,p.r,p.d,p.b,row,col);
    if(o&&o.id!==SC.edit){scEl('scErr').textContent=`A posição ${rowL(row)}${col+1} já tem ${o.nome}.`;return}
    const old=SC.edit&&samples.find(y=>y.id===SC.edit);
    const x=cleanS(Object.assign({},old||{data:ymd(new Date()),resp:lastResp||(window.atlasUser?(atlasUser.nome||atlasUser.username):''),obs:''},{id:SC.edit||newId(),eq:p.q.id,s:p.s,r:p.r,d:p.d,b:p.b,row,col,nome,tipo:scEl('scTipo').value}));
    if(gav(p.q)){const k=K(p.s,p.r,p.d,p.b);if(!p.q.made[k]){p.q.made[k]=1;putC()}}
    lastTipo=x.tipo;putS(x);if(!wasEdit){SC.added.push({t:'s',id:x.id});SC.lastPos=i}
  }else{
    const q=scQ(),d=+scEl('scD').value||0,slot=+scEl('scSlot').value,o=itemAt(0,0,d,slot,q);
    if((o&&o.id!==SC.edit)||used(K(0,0,d,slot),q)){scEl('scErr').textContent='Essa posição está ocupada.';return}
    const old=SC.edit&&items.find(y=>y.id===SC.edit);
    const x=cleanI(Object.assign({},old||{obs:''},{id:SC.edit||newId(),eq:q.id,s:0,r:0,d,slot,cat:scEl('scCat').value,tam:scEl('scTam').value,nome,cor:SC.cor,conc:scEl('scConc').value.trim(),cu:scEl('scCu').value,vol:scEl('scVol').value.trim(),vu:scEl('scVu').value,prep:scEl('scPrep').value,val:scEl('scVal').value,resp:scEl('scResp').value.trim(),lote:scEl('scLote').value.trim(),cod:scEl('scCod').value.trim()}));
    putI(x);if(!wasEdit)SC.added.push({t:'i',id:x.id});
  }
  SC.edit=null;scList();toast(wasEdit?'Corrigido.':'Salvo.');
  if(SC.mode==='s'&&!scFree().free.length){toast('A caixa ficou cheia.');scShowWhere();return}
  if(SC.mode==='i'&&!scSlots().length){toast('Acabou o espaço aqui. Escolha outra gaveta ou prateleira.');scShowWhere();return}
  scCam('tube');
};
function scList(){
  const rows=SC.added.map(a=>{const x=a.t==='s'?samples.find(y=>y.id===a.id):items.find(y=>y.id===a.id);if(!x)return '';
    const where=a.t==='s'?posN(x):`pilha ${x.slot+1}`;
    return `<li><span class="mono">${esc(where)}</span><span>${esc(x.nome)}</span><button type="button" class="btn sm" data-scfix="${esc(a.id)}">Corrigir</button><button type="button" class="btn sm warn" data-scdel="${esc(a.id)}">Tirar</button></li>`}).reverse().join('');
  scEl('scList').innerHTML=rows;const n=SC.added.length;scEl('scDoneT').textContent=n===1?'1 adicionado agora':`${n} adicionados agora`;
  scEl('scDone').hidden=!n||SC.step==='pick';scEl('scFoot').hidden=!n;
}
scEl('scList').addEventListener('click',e=>{
  const f=e.target.closest('[data-scfix]'),d=e.target.closest('[data-scdel]');
  if(f){const id=f.dataset.scfix,a=SC.added.find(z=>z.id===id),x=a.t==='s'?samples.find(y=>y.id===id):items.find(y=>y.id===id);if(!x)return;
    SC.edit=id;if(a.t==='s')scFillWhere({q:eqOf(x.eq),s:x.s,r:x.r,d:x.d,b:x.b});else scFillWhere({q:eqOf(x.eq),d:x.d});scShowForm({lines:[],typed:true},x);return}
  if(d){if(ro())return;const id=d.dataset.scdel,a=SC.added.find(z=>z.id===id);if(Date.now()-(SC.delArm||0)>4000||SC.delId!==id){SC.delArm=Date.now();SC.delId=id;d.textContent='Confirmar';return}
    if(a.t==='s')delS(id);else delI(id);SC.added=SC.added.filter(z=>z.id!==id);SC.delId=null;scList();toast('Retirado.')}
});

/* --- abrir e fechar --- */
function openScan(mode,p){
  if(ro())return;
  SC.added=[];SC.edit=null;SC.read='';SC.boxMatch=null;scEl('scRen').checked=false;scList();
  scBusy(null);scD.showModal();
  SC.pre=p||null;
  if(!mode){scEl('scTitle').textContent='Escanear';scShow('pick');scLoadOCR().catch(()=>{});return}
  SC.mode=mode;scFillWhere(p);scShowWhere();
  scLoadOCR().catch(()=>{}); // já vai baixando o leitor enquanto a pessoa escolhe
}
function scFinish(){
  scD.close();
  const last=SC.added[SC.added.length-1];if(!last)return;
  if(last.t==='s')showS(last.id);
  else{const x=items.find(y=>y.id===last.id);if(!x)return;const ei=envOf(x.eq);if(ei!==envI){envI=ei;cfg=eqOf(x.eq);if(ok3d)buildRoom()}selItem=x.id;go({lv:4,eq:x.eq,s:0,r:0,d:x.d},true);if(ok3d){buildBoxes(true);applyState(true)}render()}
}
scEl('scFinish').onclick=scFinish;
scEl('scClose').onclick=()=>{if(SC.added.length)scFinish();else scD.close()};
scD.addEventListener('close',()=>{scStop();SC.busy=false});
scD.addEventListener('cancel',e=>{if(SC.step!=='pick'&&SC.step!=='where'){e.preventDefault();scShowWhere()}});
$('#bScan').onclick=()=>{const p=st.lv>=0?{q:cfg,s:st.s,r:st.r,d:st.d,b:st.b}:null;openScan(st.lv===5?'s':null,st.lv>=4?p:st.lv>=0?{q:cfg}:null)};
