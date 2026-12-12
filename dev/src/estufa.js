/* ---------- Casa de vegetação: bancadas de concreto com vasos (cada vaso guarda uma planta) ----------
   Bancada 0 = esquerda e 1 = direita, olhando da entrada. Linha L1 fica junto ao corredor; vaso 01 fica na ponta da entrada (ou no fundo, se inv). */
const GP=1,GWALK=4.2,GEDGE=.3,GBT=2.0;
const ORI=(window.ATLAS_CFG&&Array.isArray(ATLAS_CFG.orientadores)&&ATLAS_CFG.orientadores.length)?ATLAS_CFG.orientadores:['Alessandra','Helvécio','Takita','Valdenice','Raquel','Mariângela','Simone','Rodrigo Latado','Luciane'];
const ghEnv=()=>lab.envs[envI];
function ghPos(p){return posL(p.row,p.col)}
function ghPath(p){const e=lab.envs.find(x=>x.id===p.env);return e&&e.banc?`${e.nome} › ${e.banc[p.bk].nome}`:'?'}
function ghIn(p){const e=lab.envs.find(x=>x.id===p.env);if(!e||e.tipo!=='estufa')return false;const b=e.banc[p.bk];return p.row<b.fil&&p.col<b.vas}
const ghAt=(bk,row,col,e=ghEnv())=>plants.find(p=>p.env===e.id&&p.bk===bk&&p.row===row&&p.col===col);
const ghOn=(bk,e=ghEnv())=>plants.filter(p=>p.env===e.id&&p.bk===bk&&ghIn(p));
const ghR=(s,k)=>{let h=2166136261;s=s+'|'+k;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return ((h>>>0)%10007)/10007};
function ghLay(e=ghEnv()){const b=e.banc,bw=b.map(x=>x.fil*GP+2*GEDGE),len=b.map(x=>x.vas*GP+2*GEDGE),Lm=Math.max(...len),zF=Lm/2;
  return {bw,len,Lm,zF,xb:[-(GWALK/2+bw[0]/2),GWALK/2+bw[1]/2],wl:-(GWALK/2+bw[0]+.8),wr:GWALK/2+bw[1]+.8,zIn:zF+3.4,zBack:zF-Lm-3.6,H:9.6}}
function ghPotXZ(bk,row,col,l,e=ghEnv()){const sd=bk?1:-1,b=e.banc[bk],c=b.inv?b.vas-1-col:col;return [sd*(GWALK/2+GEDGE+(row+.5)*GP),l.zF-GEDGE-(c+.5)*GP]}

function pSev(p){if(!/^hlb/.test(norm(p.trat)))return 0;const v=norm(p.vigor).trim(),s=norm(p.sint);
  const V={'muito baixo':1,'baixo':.8,'medio-baixo':.6,'medio':.45,'medio-bom':.3,'bom':.15,'alto':.1};let k=v in V?V[v]:.3+ghR(p.id,'sev')*.5;
  if(/clorose (intensa|forte|generalizada)/.test(s))k=Math.max(k,.85);else if(/sem clorose/.test(s))k=Math.min(k,.2);else if(/clorose leve|amarel/.test(s))k=Math.max(k,.4);
  return Math.min(1,k)}
let GH=null,GG=null;
function ghCanvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
function ghGeo(){if(GG)return GG;
  const pot=new THREE.CylinderGeometry(.4,.31,.85,4,1,true);pot.rotateY(Math.PI/4);pot.translate(0,.425,0);
  const potB=new THREE.PlaneGeometry(.44,.44);potB.rotateX(-Math.PI/2);potB.translate(0,.02,0);
  const soil=new THREE.PlaneGeometry(.54,.54);soil.rotateX(-Math.PI/2);soil.translate(0,.76,0);
  const trunk=new THREE.CylinderGeometry(.035,.06,1,6);trunk.translate(0,.5,0);
  const graft=new THREE.CylinderGeometry(.085,.085,.16,8),leaf=new THREE.IcosahedronGeometry(1,1),fruit=new THREE.SphereGeometry(.11,10,8),tag=new THREE.BoxGeometry(.13,.24,.012);
  const mark=new THREE.ConeGeometry(.22,.5,4);mark.rotateX(Math.PI);
  const ring=new THREE.PlaneGeometry(.96,.96);ring.rotateX(-Math.PI/2);
  const wall=ghCanvas(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=4){g.fillStyle=y%16?'rgba(120,130,120,.10)':'rgba(120,130,120,.22)';g.fillRect(0,y,w,1)}g.fillStyle='rgba(90,120,80,.10)';g.fillRect(0,h*.78,w,h*.22)});
  const net=ghCanvas(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(40,44,42,.95)';g.lineWidth=2;for(let i=0;i<=w;i+=8){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}});
  const mat=ghCanvas(256,256,(g,w,h)=>{g.fillStyle='#2e322e';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=Math.random()<.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.08)';g.fillRect(Math.random()*w,Math.random()*h,2,2)}for(let x=0;x<w;x+=64){g.fillStyle='rgba(255,255,255,.05)';g.fillRect(x,0,2,h)}});
  const fan=ghCanvas(256,256,(g,w,h)=>{g.fillStyle='#d9dcd6';g.fillRect(0,0,w,h);g.fillStyle='#3a3f3b';g.beginPath();g.arc(w/2,h/2,w*.45,0,7);g.fill();g.fillStyle='#8f9690';
    for(let i=0;i<6;i++){g.save();g.translate(w/2,h/2);g.rotate(i*Math.PI/3);g.beginPath();g.ellipse(w*.2,0,w*.2,w*.07,.35,0,7);g.fill();g.restore()}
    g.fillStyle='#6c726d';g.beginPath();g.arc(w/2,h/2,w*.06,0,7);g.fill();g.strokeStyle='rgba(30,30,30,.55)';g.lineWidth=1.5;for(let i=6;i<w;i+=12){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}});
  return GG={graft,pot,potB,soil,trunk,leaf,fruit,tag,mark,ring,wall,net,mat,fan};
}
const ghTM=new Map(),ghBM={};
function ghTexM(k,rx,ry,mk){const key=[k,rx.toFixed(2),ry.toFixed(2)].join('|');if(ghTM.has(key))return ghTM.get(key);const t=ghGeo()[k].clone();t.needsUpdate=true;t.repeat.set(rx,ry);const m=mk(t);ghTM.set(key,m);return m}
const ghBasic=c=>ghBM[c]||(ghBM[c]=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:c==='#f39a1e'?.95:.6}));
const deco=o=>{o.traverse(m=>{if(m.isMesh)m.raycast=()=>{}});return o};
function ghM(k,o){return M('gh-'+k,o)}
function ghMesh(geo,mat,x=0,y=0,z=0,par,shadow){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(shadow!==false){m.castShadow=!!shadow;m.receiveShadow=true}if(par)par.add(m);return m}

function ghPlant(p,par){
  const G=ghGeo(),r=k=>ghR(p.id,k),st_=norm(p.status),dead=pDead(p),sick=/doente/.test(st_);
  ghMesh(G.soil,ghM('soil',{color:'#3a2a1e',roughness:1}),0,0,0,par);
  const h=dead?1.6+r(1)*.8:3+r(1)*2,tr=ghMesh(G.trunk,ghM('trunk',{color:'#757246',roughness:.9}),0,.76,0,par,true);tr.scale.set(1,h,1);
  ghMesh(G.graft,ghM('graft',{color:'#8a845a',roughness:.9}),0,1.15,0,par);
  const sev=dead?0:pSev(p),sn=norm(p.sint),dieback=!dead&&(sev>.92||/seca de ponteiro/.test(sn)),bare=/desfolh/.test(sn);
  const GR=['#2d5f2a','#386f31','#2a5526','#44803a'],YL=['#b9b23e','#c8bf4c','#a9a83a','#d0c25a'],MO=['#7f9a3a','#8ea53f'];
  const LC=dead?['#7a6248']:sick?['#9a9b3c','#8e9a3a']:GR,nb=dead?2:Math.max(2,Math.round((5+r(2)*4)*(1-sev*.5)*(bare?.5:1)));
  for(let i=0;i<nb;i++){const s=((dead?.22:.3)+r('s'+i)*(dead?.15:.26))*(1-sev*.28),a=r('a'+i)*6.28,d=.1+r('d'+i)*.4,u=r('c'+i);
    let c=LC[i%LC.length];if(sev>0&&!dead){c=u<sev*.85?YL[i%YL.length]:u<sev*1.35?MO[i%MO.length]:c}if(dieback&&i===0)c='#8b6b45';
    const m=ghMesh(G.leaf,ghM('leaf'+c,{color:c,roughness:.8,flatShading:true}),Math.cos(a)*d,.76+h-.1-(dieback?.45:0)-(i/nb)*1.9-r('y'+i)*.3,Math.sin(a)*d,par,true);m.scale.set(s,s*.8,s)}
  if(dieback){const tw=ghMesh(G.trunk,ghM('dry',{color:'#9a8466',roughness:1}),0,.76+h-.05,0,par,true);tw.scale.set(.6,.7,.6)}
  if(!dead&&!sick&&sev<.5&&r(5)>.72)for(let i=0;i<2;i++)ghMesh(G.fruit,ghM('fruit',{color:'#7fa83a',roughness:.5}),(i?.28:-.22),.76+h-.85-i*.25,.3,par);
  const tc=tratCol(p.trat)||'#f5f3ea';ghMesh(G.tag,ghM('tag'+tc,{color:tc,roughness:.6}),0,.92,.3,par).rotation.x=-.25;
}
function ghBuild(){
  if(!ok3d||!isGH())return;
  if(GH){GH.g.parent&&GH.g.parent.remove(GH.g);const keep=new Set(Object.values(GG||{}));GH.g.traverse(m=>{if(m.isMesh&&!keep.has(m.geometry))m.geometry.dispose()})}
  const e=ghEnv(),l=ghLay(e),G=ghGeo(),g=new THREE.Group();room.add(g);GH={g,l,env:e.id};
  const W=l.wr-l.wl,Lg=l.zIn-l.zBack,zc=(l.zIn+l.zBack)/2,xc=(l.wl+l.wr)/2,dec=new THREE.Group();g.add(dec);
  const steel=ghM('steel',{color:'#a3aba6',roughness:.4,metalness:.6}),conc=ghM('conc',{color:'#bdb7aa',roughness:.95}),concD=ghM('concD',{color:'#a49d90',roughness:1});
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(W,Lg),ghM('mat',{color:'#ffffff',map:G.mat,roughness:1}));fl.rotation.x=-Math.PI/2;fl.position.set(xc,.012,zc);fl.receiveShadow=true;dec.add(fl);
  const wm=ghTexM('wall',Lg/6,1,t=>new THREE.MeshStandardMaterial({color:'#f6f5ee',map:t,transparent:true,opacity:.62,roughness:.9,side:THREE.DoubleSide,depthWrite:false}));
  for(const x of [l.wl,l.wr]){const w=new THREE.Mesh(new THREE.PlaneGeometry(Lg,l.H),wm);w.rotation.y=Math.PI/2;w.position.set(x,l.H/2,zc);dec.add(w);
    ghMesh(new THREE.BoxGeometry(.22,.55,Lg),ghM('curb',{color:'#b49c84',roughness:1}),x,.275,zc,dec)}
  const bw_=new THREE.Mesh(new THREE.PlaneGeometry(W,l.H),ghTexM('wall',W/6,1,t=>new THREE.MeshStandardMaterial({color:'#f6f5ee',map:t,transparent:true,opacity:.6,roughness:.9,side:THREE.DoubleSide,depthWrite:false})));bw_.position.set(xc,l.H/2,l.zBack);dec.add(bw_);
  for(let z=l.zBack;z<=l.zIn+.01;z+=Math.max(3,Lg/Math.max(1,Math.round(Lg/4.5)))){for(const x of [l.wl,l.wr])ghMesh(new THREE.BoxGeometry(.14,l.H,.14),steel,x,l.H/2,z,dec,true);
    ghMesh(new THREE.BoxGeometry(W,.1,.1),steel,xc,l.H,z,dec)}
  for(const x of [l.wl,l.wr])ghMesh(new THREE.BoxGeometry(.12,.12,Lg),steel,x,l.H,zc,dec);
  ghMesh(new THREE.CylinderGeometry(.09,.09,Lg,10).rotateX(Math.PI/2),steel,GWALK*.2,l.H-.55,zc,dec);
  for(const x of [-GWALK/2,GWALK/2])ghMesh(new THREE.BoxGeometry(.14,l.H*.62,.14),steel,x,l.H*.31,l.zIn,dec,true);
  GH.beam=ghMesh(new THREE.BoxGeometry(GWALK,.14,.14),steel,0,l.H*.62,l.zIn,dec);
  const net=new THREE.Mesh(new THREE.PlaneGeometry(W-.2,Lg-.2),ghTexM('net',W/2.2,Lg/2.2,t=>new THREE.MeshBasicMaterial({map:t,color:'#3a403c',transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false})));net.rotation.x=-Math.PI/2;net.position.set(xc,l.H-.3,zc);dec.add(net);GH.net=net;
  const fan=new THREE.Group();fan.position.set(GWALK*.35,l.H*.42,l.zBack+.12);dec.add(fan);
  ghMesh(new THREE.BoxGeometry(3.3,3.3,.45),ghM('fanbox',{color:'#8e948f',roughness:.6,metalness:.3}),0,0,0,fan,true);
  const fp=new THREE.Mesh(new THREE.PlaneGeometry(3,3),new THREE.MeshStandardMaterial({map:G.fan,roughness:.7}));fp.position.z=.235;fan.add(fp);
  ghMesh(new THREE.BoxGeometry(.6,.8,.3),ghM('motor',{color:'#d8dbd4',roughness:.5}),1.1,1.9,.3,fan);
  const sign=plane(Math.min(GWALK*.95,4.2),.95,tagTex(e.nome,{w:520,h:118,col:'#3f9d6a',dark:true,sub:'casa de vegetação'}));sign.position.set(0,l.H*.62+.62,l.zIn+.09);dec.add(sign);GH.front=[sign];
  deco(dec);
  const sel_=selP&&plants.find(p=>p.id===selP);
  for(let bk=0;bk<2;bk++){
    const b=e.banc[bk],sd=bk?1:-1,bw=l.bw[bk],len=l.len[bk],xb=l.xb[bk],bg=new THREE.Group();g.add(bg);
    const slab=ghMesh(new THREE.BoxGeometry(bw,.22,len),conc,xb,GBT-.11,l.zF-len/2,bg,true);slab.userData.pick={gh:1,k:'banc',bk};
    const np=Math.max(2,Math.round(len/2.6));for(let i=0;i<np;i++){const pz=l.zF-.5-i*(len-1)/(np-1);const pr=ghMesh(new THREE.BoxGeometry(Math.min(.55,bw*.4),GBT-.22,.5),concD,xb,(GBT-.22)/2,pz,bg,true);pr.userData.pick={gh:1,k:'banc',bk}}
    const dl=ghMesh(new THREE.CylinderGeometry(.03,.03,len,6).rotateX(Math.PI/2),ghM('drip',{color:'#151816',roughness:.6}),xb+sd*(bw/2-.12),GBT+.04,l.zF-len/2,bg);deco(dl);
    const on=ghOn(bk,e),cap=b.fil*b.vas;
    const tg=plane(Math.min(bw*.98,3.2),.78,tagTex(b.nome,{w:440,h:108,col:bk?'#e8c547':'#3f9d6a',sub:`${on.length}/${cap} vasos`}));tg.position.set(xb,GBT-.62,l.zF+.02);tg.userData.pick={gh:1,k:'banc',bk};bg.add(tg);
    for(let row=0;row<b.fil;row++)for(let col=0;col<b.vas;col++){
      const [x,z]=ghPotXZ(bk,row,col,l),pg=new THREE.Group();pg.position.set(x,GBT,z);pg.userData.pick={gh:1,k:'pot',bk,row,col};bg.add(pg);
      const p=on.find(q=>q.row===row&&q.col===col),isSel=p&&sel_&&sel_.id===p.id;
      ghMesh(G.pot,isSel?ghM('potSel',{color:'#f39a1e',emissive:'#5a2a00',roughness:.6,side:THREE.DoubleSide}):ghM('pot',{color:'#1b1e1c',roughness:.75,side:THREE.DoubleSide}),0,0,0,pg,true);ghMesh(G.potB,ghM('potin',{color:'#0f1110',roughness:1}),0,0,0,pg);
      if(p){ghPlant(p,pg);if(sel_&&sel_.id===p.id){const rg=ghMesh(G.ring,ghBasic('#f39a1e'),0,.006,0,pg);rg.raycast=()=>{};
          const mk=ghMesh(G.mark,ghM('mark',{color:'#f39a1e',emissive:'#7a3d00',roughness:.4}),0,.76+5.7,0,pg,true);mk.raycast=()=>{}}}
      else if(plMoving&&st.lv===10&&st.bk===bk){const rg=ghMesh(G.ring,ghBasic('#3f9d6a'),0,.006,0,pg);rg.raycast=()=>{}}
    }
  }
  for(const o of GH.front.concat(GH.beam,GH.net))o.visible=st.lv!==10;
  RB={cx:xc,cz:zc,S:Math.max(W,Lg),H:l.H,maxZ:l.zIn};
}
function ghApply(){if(!ok3d)return;if(!GH||!GH.g.parent||GH.env!==ghEnv().id)ghBuild();for(const o of GH.front.concat(GH.beam,GH.net))o.visible=st.lv!==10}
function ghCam(){const l=GH?GH.l:ghLay(),V=(x,y,z)=>new THREE.Vector3(x,y,z),Lg=l.zIn-l.zBack;
  if(st.lv===10){const bk=st.bk||0,sd=bk?1:-1,len=l.len[bk],pl=selP&&plants.find(p=>p.id===selP);
    if(pl&&pl.bk===bk&&pl.env===ghEnv().id){const [x,z]=ghPotXZ(bk,pl.row,pl.col,l);return [V(x-sd*6.5,GBT+9.5,z+7.5),V(x,GBT+1.6,z)]}
    return [V(-sd*1.4,GBT+6.5+len*.16,l.zF+5+len*.2),V(l.xb[bk],GBT+.8,l.zF-len*.42)]}
  return [V(1.2,l.H+3+Lg*.16,l.zIn+6+Lg*.32),V(0,2.4,l.zIn-Lg*.42)]}
function ghTip(p){const e=ghEnv();if(!e.banc)return '';const b=e.banc[p.bk];
  if(p.k==='banc'||st.lv!==10){const n_=ghOn(p.bk).length;return `${b.nome} · ${n_}/${b.fil*b.vas} vasos com planta`}
  const x=ghAt(p.bk,p.row,p.col);const pos=posL(p.row,p.col);
  return x?`${x.nome} · ${pos}${x.variedade?' · '+x.variedade:x.especie?' · '+x.especie:''}`:`${pos} · vaso vazio · ${plMoving?'mover para cá':'clique para cadastrar'}`}
function ghSel(id){selP=selP===id?null:id;if(ok3d){ghBuild();camGoal()}render();if(selP)$("#panel").scrollTop=0}
function ghPick(p){
  if(!p||!p.gh){if(st.lv===10&&selP){selP=null;if(ok3d){ghBuild();camGoal()}render()}return}
  if(st.lv!==10||p.bk!==st.bk){go({lv:10,bk:p.bk});if(p.k==='pot'){const x=ghAt(p.bk,p.row,p.col);if(x)ghSel(x.id)}return}
  if(p.k!=='pot')return;const x=ghAt(p.bk,p.row,p.col);
  if(x){if(plMoving)return toast('Esse vaso já tem planta. Escolha um vaso vazio.');ghSel(x.id)}
  else if(plMoving)ghMoveTo(p.bk,p.row,p.col);else openPlant(null,{bk:p.bk,row:p.row,col:p.col});
}
async function ghMoveTo(bk,row,col){const x=plants.find(p=>p.id===plMoving);plMoving=null;if(!x){render();return}
  if(ro()){render();return}selP=x.id;await putP(Object.assign({},x,{env:ghEnv().id,bk,row,col}));if(ok3d)camGoal();toast(`${x.nome} movida para ${ghEnv().banc[bk].nome}, ${posL(row,col)}.`)}
function ghShow(id){const p=plants.find(x=>x.id===id);if(!p)return;const ei=lab.envs.findIndex(e=>e.id===p.env);if(ei<0||!ghIn(p)){toast('Essa planta está fora das bancadas atuais.');return}
  if(ei!==envI){if(arrange)endArrange(false);envI=ei;cfg=anyEq(ei);if(ok3d)buildRoom()}go({lv:10,bk:p.bk});selP=id;if(ok3d){ghBuild();camGoal()}render()}
function ghRename(v){if(st.lv!==10)return;const b=ghEnv().banc[st.bk];b.nome=(v||(st.bk?'Bancada direita':'Bancada esquerda')).slice(0,40);putC();rebuild3d();toast('Nome salvo.')}
function ghSize(k,dv){if(ro())return;const b=ghEnv().banc[st.bk],nv=Math.min(k==='fil'?6:80,Math.max(1,b[k]+dv));if(nv===b[k])return;
  const out=ghOn(st.bk).filter(p=>(k==='fil'?p.row:p.col)>=nv).length;if(out){toast(`Não dá: ${out} planta(s) ficariam fora da bancada. Mova antes.`);return}
  b[k]=nv;putC();rebuild3d();if(ok3d)camGoal()}
const PCSV='id,nome,especie,variedade_ou_genotipo,bancada,posicao,data_plantio,responsavel,orientador,status,tratamento,obs';
function ghCSV(){return [PCSV].concat(plants.filter(p=>p.env===ghEnv().id).sort((a,b)=>a.bk-b.bk||a.col-b.col||a.row-b.row).map(p=>[p.codigo,p.nome,p.especie,p.variedade,ghEnv().banc[p.bk].nome,ghPos(p),p.data,p.resp,p.orientador,p.status,p.trat,p.obs].map(csvQ).join(','))).join('\n')}
function ghRender(){
  const e=ghEnv(),lv=st.lv===10?10:-1,bk=st.bk||0;
  const cr=[[e.nome,-1]];if(lv===10)cr.push([e.banc[bk].nome,10]);
  $('#crumbs').innerHTML=cr.map((c,i)=>(i?'<i>›</i>':'')+`<button data-lv="${c[1]}" ${i===cr.length-1?'aria-current="page"':''}>${esc(c[0])}</button>`).join('');
  $('#hint').innerHTML=(lv===-1?'Clique numa bancada para chegar perto.':plMoving?'Clique num vaso vazio (marcado em verde) para mover a planta.':'Clique numa planta para ver os dados, ou num vaso vazio para cadastrar.')+'<small>Arraste para girar · role ou pinça para aproximar · Esc ou ← Voltar sobe um nível</small>';
  const hb=typeof HB==='function'?HB:()=>'';let h='';
  const tot=plants.filter(p=>p.env===e.id&&ghIn(p)).length,cap=e.banc.reduce((a,b)=>a+b.fil*b.vas,0);
  const miss=plMissing?`<p class="note" style="margin:0 0 12px">Para guardar plantas no banco, rode uma vez no Supabase (SQL Editor) o arquivo <b>supabase/atualizacao-2-estufas.sql</b>. Até lá, as plantas não são salvas.</p>`:'';
  if(lv===-1){
    h+=`<div class="ttl"><h2>${esc(e.nome)}</h2>${hb({all:true,title:'Atividade recente'})}</div><p class="sub">Casa de vegetação · 2 bancadas de concreto</p>`+miss;
    h+=`<div class="stats"><div><b>${tot}</b><span>plantas</span></div><div><b>${cap-tot}</b><span>vasos livres</span></div><div><b>${new Set(plants.filter(p=>p.env===e.id).map(p=>norm(p.variedade||p.especie)).filter(Boolean)).size}</b><span>variedades</span></div></div>`;
    h+='<p class="lbl">Bancadas</p><div class="list">'+e.banc.map((b,i)=>`<button class="row" style="--rc:${i?'#e8c547':'#3f9d6a'}" data-go='{"lv":10,"bk":${i}}'><span>${esc(b.nome)}</span><small>${ghOn(i).length}/${b.fil*b.vas} vasos · ${b.fil} linha(s) × ${b.vas}</small></button>`).join('')+'</div>';
    h+=`<div class="btns" style="margin-bottom:16px"><button class="btn sm pri" data-gact="impP">Importar planilha</button><button class="btn sm" data-gact="batchPh">Enviar fotos</button><button class="btn sm" data-gact="csvP">Copiar tabela</button><button class="btn sm" data-act="editEnv">Renomear ambiente</button></div>`;
    h+=`<p class="lbl">Ambientes</p><div class="list">`+lab.envs.map((x,i)=>`<button class="row" data-env="${i}" ${i===envI?'style="border-color:var(--acc)"':''}><span>${esc(x.nome)}</span><small>${envSmall(x)}</small></button>`).join('')+`</div><div class="btns"><button class="btn sm" data-act="newEnv">Novo ambiente</button></div>`;
  }else{
    const b=e.banc[bk],on=ghOn(bk),x=selP&&plants.find(p=>p.id===selP);
    h+=`<h2>${esc(b.nome)}</h2><p class="sub">${esc(e.nome)} · ${b.fil} linha(s) × ${b.vas} vasos · <span class="mono">${on.length}/${b.fil*b.vas}</span></p>`+miss;
    if(x)h+=`<div class="card" style="border-left-color:${pColor(x)}"><div style="display:flex;justify-content:space-between;gap:10px;align-items:start"><h3>${esc(x.nome)}</h3><span style="display:flex;gap:8px;align-items:center"><span class="pos mono">${ghPos(x)}</span>${hb({t:'plants',id:x.id,title:'Histórico da planta',sub:x.nome})}</span></div>
      <dl class="kv">${x.codigo?`<dt>Código</dt><dd class="mono">${esc(x.codigo)}</dd>`:''}<dt>Espécie</dt><dd><i>${esc(x.especie||'—')}</i></dd><dt>Variedade / genótipo</dt><dd>${esc(x.variedade||'—')}</dd><dt>Tratamento</dt><dd>${x.trat?`<span class="dot" style="background:${tratCol(x.trat)}"></span>${esc(x.trat)}`:'—'}</dd><dt>Plantio</dt><dd>${fmtD(x.data)}</dd>${x.vigor?`<dt>Vigor</dt><dd>${esc(x.vigor)}</dd>`:''}${x.sint?`<dt>Sintomas</dt><dd>${esc(x.sint)}</dd>`:''}<dt>Status</dt><dd><span class="dot" style="background:${pcol(x.status)}"></span>${esc(x.status||'—')}</dd><dt>Responsável</dt><dd>${esc(x.resp||'—')}</dd><dt>Orientador(a)</dt><dd>${esc(x.orientador||'—')}</dd>${x.obs?`<dt>Obs.</dt><dd>${esc(x.obs)}</dd>`:''}</dl>
      <div class="btns"><button class="btn sm" data-gact="editP">Editar</button><button class="btn sm" data-gact="moveP">Mover</button><button class="btn sm warn" data-gact="delP">Remover</button></div>${plExtra(x)}</div>`;
    h+=`<p class="lbl">Vasos · L1 é a linha do corredor, vaso 01 fica ${b.inv?'no fundo (lado do exaustor)':'na entrada'}</p><div class="ghg" style="grid-template-columns:30px repeat(${b.fil},minmax(0,1fr))"><span></span>`+Array.from({length:b.fil},(_,r)=>`<span class="h">L${r+1}</span>`).join('');
    for(let col=0;col<b.vas;col++){h+=`<span class="h">${col+1}</span>`;for(let row=0;row<b.fil;row++){const y=on.find(p=>p.row===row&&p.col===col),pos=posL(row,col);
      h+=y?`<button class="pc f ${y.id===selP?'sel':''}" style="--c:${pColor(y)}" data-pid="${esc(y.id)}" title="${esc(y.nome)} · ${pos}">${esc(y.nome)}</button>`:`<button class="pc ${plMoving?'tgt':''}" data-pot="${row},${col}" title="${pos} vazio" aria-label="${pos} vazio"></button>`}}
    h+='</div>';
    const lg=new Map();for(const p of on){const k=pDead(p)?p.status:(p.trat||p.status);if(k)lg.set(k,pColor(p))}if(lg.size)h+='<div class="legend">'+[...lg].map(([t,c])=>`<span><span class="dot" style="background:${c}"></span>${esc(t)}</span>`).join('')+'</div>';
    h+=`<div class="btns" style="margin-bottom:6px"><button class="btn sm pri" data-gact="addP">Adicionar planta</button><button class="btn sm" data-gact="impP">Importar planilha</button><button class="btn sm" data-gact="batchPh">Enviar fotos</button><button class="btn sm" data-gact="csvP">Copiar tabela</button></div>`;
    h+=nameBox(b.nome,'Nome da bancada');
    h+=`<p class="lbl">Tamanho da bancada</p><div class="steps"><span>Linhas</span><button class="btn sm" data-gact="fil-">−</button><b class="mono">${b.fil}</b><button class="btn sm" data-gact="fil+">+</button><span>Vasos por fileira</span><button class="btn sm" data-gact="vas-">−</button><b class="mono">${b.vas}</b><button class="btn sm" data-gact="vas+">+</button></div><div class="btns" style="margin-top:8px"><button class="btn sm" data-gact="inv">Vaso 01 ${b.inv?'no fundo':'na entrada'} · trocar lado</button></div>`;
  }
  $('#panel').innerHTML=h;phFill();
  $('#moveBar').hidden=!plMoving;if(plMoving){const m=plants.find(p=>p.id===plMoving);$('#moveTxt').textContent=`Movendo ${m?m.nome:''}: clique num vaso vazio de qualquer bancada.`}
}
function ghClick(e){
  const pc=e.target.closest('[data-pid]');if(pc){ghSel(pc.dataset.pid);return true}
  const po=e.target.closest('[data-pot]');if(po){const [row,col]=po.dataset.pot.split(',').map(Number);plMoving?ghMoveTo(st.bk,row,col):openPlant(null,{bk:st.bk,row,col});return true}
  const a=e.target.closest('[data-gact]');if(!a)return false;const k=a.dataset.gact,x=selP&&plants.find(p=>p.id===selP);
  if(k==='impP')ghImportOpen('');
  else if(k==='csvP')copy(ghCSV(),'Tabela de plantas copiada. Cole no Excel ou Google Sheets.');
  else if(k==='addP'){const b=ghEnv().banc[st.bk];let pos=null;for(let col=0;col<b.vas&&!pos;col++)for(let row=0;row<b.fil&&!pos;row++)if(!ghAt(st.bk,row,col))pos={bk:st.bk,row,col};if(pos)openPlant(null,pos);else toast('Esta bancada está cheia.')}
  else if(k==='editP'&&x)openPlant(x);
  else if(k==='addPh'&&x){if(ro())return true;$('#phOne').click()}
  else if(k==='batchPh')phBatchOpen();
  else if(k==='addEv'&&x)openEv(x);
  else if(k==='ph'&&x)phView(x,+a.dataset.i);
  else if(k==='moveP'&&x){if(ro())return true;plMoving=x.id;if(ok3d)ghBuild();render()}
  else if(k==='delP'&&x){if(ro())return true;if(Date.now()-delArm<4000){delP(x.id);toast('Planta removida.')}else{delArm=Date.now();a.textContent='Confirmar remoção'}}
  else if(k==='inv'){if(ro())return true;const b=ghEnv().banc[st.bk];b.inv=!b.inv;putC();rebuild3d();if(ok3d)camGoal();toast(b.inv?'Agora o vaso 01 fica no fundo, perto do exaustor.':'Agora o vaso 01 fica na entrada.')}
  else if(/^(fil|vas)[-+]$/.test(k))ghSize(k.slice(0,3),k[3]==='+'?1:-1);
  return true;
}

/* ---------- formulário da planta ---------- */
const fPl=$('#fPl');let editingP=null;
$('#plOri').innerHTML=ORI.map(o=>`<option value="${esc(o)}">`).join('');$('#plSt').innerHTML=PST.filter(s=>s[0]!=='Ativa').map(s=>`<option value="${esc(s[0])}">`).join('');
function plPosOpts(bk,row,col){const e=ghEnv(),b=e.banc[bk];opts(fPl.bk,2,i=>e.banc[i].nome,bk);opts(fPl.row,b.fil,i=>'L'+(i+1),row);
  fPl.col.innerHTML=Array.from({length:b.vas},(_,i)=>{const o=ghAt(+fPl.bk.value,+fPl.row.value,i),busy=o&&o.id!==editingP;return `<option value="${i}" ${busy?'disabled':''}>${String(i+1).padStart(2,'0')}${busy?' (ocupado)':''}</option>`}).join('');fPl.col.value=Math.min(col,b.vas-1)}
fPl.bk.addEventListener('change',()=>plPosOpts(+fPl.bk.value,0,0));fPl.row.addEventListener('change',()=>plPosOpts(+fPl.bk.value,+fPl.row.value,+fPl.col.value));
function openPlant(x,pos){if(ro())return;editingP=x?x.id:null;const v=x||{};
  for(const k of ['nome','codigo','especie','variedade','resp','orientador','status','trat','obs'])fPl[k].value=v[k]||'';
  fPl.data.value=v.data||'';if(!x){fPl.status.value='Viva';fPl.resp.value=window.atlasUser?(atlasUser.nome||atlasUser.username||''):'';const last=plants.filter(p=>p.env===ghEnv().id).slice(-1)[0];if(last){fPl.especie.value=last.especie;fPl.variedade.value=last.variedade;fPl.orientador.value=last.orientador}}
  const p=x||pos;plPosOpts(p.bk,p.row,p.col);$('#plTitle').textContent=x?'Editar planta':'Nova planta';$('#plErr').textContent='';$('#dlgPl').showModal()}
fPl.addEventListener('submit',async e=>{
  if(e.submitter&&e.submitter.value==='cancel')return;e.preventDefault();
  const nome=fPl.nome.value.trim();if(!nome){$('#plErr').textContent='Dê um nome à planta.';return}
  const bk=+fPl.bk.value,row=+fPl.row.value,col=+fPl.col.value,o=ghAt(bk,row,col);if(o&&o.id!==editingP){$('#plErr').textContent='Esse vaso já tem planta.';return}
  const cod=fPl.codigo.value.trim();if(cod&&plants.some(p=>p.env===ghEnv().id&&p.id!==editingP&&norm(p.codigo)===norm(cod))){$('#plErr').textContent='Já existe uma planta com esse código nesta estufa.';return}
  const x=Object.assign({},editingP?plants.find(p=>p.id===editingP):{},{id:editingP||newId(),env:ghEnv().id,bk,row,col,nome,codigo:cod,especie:fPl.especie.value,variedade:fPl.variedade.value,data:fPl.data.value,resp:fPl.resp.value,orientador:fPl.orientador.value,status:fPl.status.value,trat:fPl.trat.value,obs:fPl.obs.value});
  $('#dlgPl').close();selP=x.id;if(st.lv!==10||st.bk!==bk)go({lv:10,bk},true);await putP(x);if(ok3d)camGoal();toast(editingP?'Planta atualizada.':`Planta cadastrada em ${posL(row,col)}.`)});

/* ---------- importar planilha de plantas ---------- */
let piPlan=null;
function ghEnvsGH(){return lab.envs.map((e,i)=>[e,i]).filter(([e])=>e.tipo==='estufa')}
function ghImportOpen(t){if(ro())return;const gs=ghEnvsGH();if(!gs.length){toast('Crie primeiro um ambiente do tipo casa de vegetação.');return}
  $('#piEnv').innerHTML=gs.map(([e,i])=>`<option value="${i}">${esc(e.nome)}</option>`).join('');$('#piEnv').value=isGH()?envI:gs[0][1];$('#piEnvL').hidden=gs.length<2;
  $('#piTxt').value=t||'';$('#piFile').value='';piReset();$('#dlgPi').showModal()}
function piReset(){piPlan=null;$('#piSum').innerHTML='';$('#piErr').textContent='';$('#piGo').textContent='Conferir';$('#piGo').disabled=false}
$('#piTxt').addEventListener('input',piReset);$('#piEnv').addEventListener('change',piReset);
$('#piFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;let t=await f.text();if(t.includes(String.fromCharCode(65533))){const b=await f.arrayBuffer();t=new TextDecoder('windows-1252').decode(b)}$('#piTxt').value=t;piReset()});
function ghParse(t,e){
  const rows=parseCSV(t.replace(/^﻿/,'').trim()).filter(r=>r.some(c=>String(c).trim()));if(rows.length<2)throw new Error('A tabela precisa de um cabeçalho e pelo menos uma linha.');
  const hd=rows.shift().map(h=>norm(h).trim().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,''));
  const ix=(...ks)=>{for(const k of ks){const i=hd.indexOf(k);if(i>=0)return i}return -1};
  const I={id:ix('id','codigo','cod'),nome:ix('nome','planta'),esp:ix('especie'),vr:ix('variedade_ou_genotipo','variedade','genotipo'),bk:ix('bancada'),pos:ix('posicao','vaso','pos'),dt:ix('data_plantio','plantio','data'),resp:ix('responsavel','resp'),ori:ix('orientador','orientadora','orientador_a'),stt:ix('status','situacao'),trat:ix('tratamento_hlb','tratamento','trat'),obs:ix('obs','observacoes','observacao')};
  if(I.nome<0&&I.id<0)throw new Error('Não achei as colunas "id" ou "nome" no cabeçalho.');
  const B=e.banc.map(b=>({fil:b.fil,vas:b.vas})),bkOf=v=>{const t=norm(v).trim();if(!t)return 0;for(let i=0;i<2;i++)if(norm(e.banc[i].nome)===t)return i;return /dir|(^|\D)2(\D|$)|^d$|^bd$/.test(t)?1:0};
  const dOf=v=>{v=String(v||'').trim();let m=v.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(m)return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);return m?`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`:''};
  const posOf=(v,fil)=>{const t=String(v||'').trim().toUpperCase().replace(/\s+/g,'');if(!t)return null;let m;
    if(m=t.match(/(?:^|-)L(\d+)[-.\/:]?(\d+)$/))return {row:+m[1]-1,col:+m[2]-1};
    if(m=t.match(/^([A-Z])-?(\d+)$/))return {row:m[1].charCodeAt(0)-65,col:+m[2]-1};
    if(m=t.match(/^(\d+)-?([A-Z])$/))return {row:m[2].charCodeAt(0)-65,col:+m[1]-1};
    if(m=t.match(/^(\d+)[-.\/:](\d+)$/))return {row:+m[1]-1,col:+m[2]-1};
    if(/^\d+$/.test(t)){const n_=+t-1;return {row:n_%fil,col:Math.floor(n_/fil)}}return 'bad'};
  const occ=new Map();for(const p of plants)if(p.env===e.id)occ.set(`${p.bk}-${p.row}-${p.col}`,p.id);
  const out=[],bad=[],later=[],seen=new Set();let nNew=0,nUpd=0;
  rows.forEach((r,li)=>{const g=k=>I[k]>=0?String(r[I[k]]??'').trim():'';const cod=g('id'),nome=g('nome')||cod;if(!nome){bad.push(`linha ${li+2}: sem nome`);return}
    const ex=cod?plants.find(p=>p.env===e.id&&norm(p.codigo)===norm(cod)):null,bk=bkOf(g('bk'));
    const x={id:ex?ex.id:(cod&&/^[\w.-]{1,60}$/.test(cod)&&!plants.some(p=>p.id===cod)?cod:newId()),env:e.id,bk,codigo:cod,nome,especie:g('esp'),variedade:g('vr'),data:dOf(g('dt')),resp:g('resp'),orientador:g('ori'),status:g('stt')||(ex?ex.status:'Viva'),trat:g('trat')||(/controle|sem hlb/i.test(g('obs'))?'Controle':/hlb/i.test(g('obs'))?'HLB':(ex?ex.trat:'')),obs:g('obs')};
    if(ex)for(const k of ['ev','fotos','vigor','sint'])x[k]=ex[k];
    if(cod&&seen.has(norm(cod))){bad.push(`linha ${li+2}: id ${cod} repetido`);return}if(cod)seen.add(norm(cod));
    const ps=posOf(g('pos'),B[bk].fil);if(ps==='bad'){bad.push(`linha ${li+2}: posição "${g('pos')}" não entendida`);return}
    if(ex)nUpd++;else nNew++;
    if(ps){if(ps.row>5||ps.col>79){bad.push(`linha ${li+2}: posição ${g('pos')} grande demais`);ex?nUpd--:nNew--;return}x.row=ps.row;x.col=ps.col;out.push(x)}
    else if(ex&&ex.bk===bk){x.row=ex.row;x.col=ex.col;out.push(x)}else later.push(x)});
  const mine=new Set(out.concat(later).map(x=>x.id));for(const [k,id] of [...occ])if(mine.has(id))occ.delete(k);
  const fixed=out.splice(0);for(const x of fixed){const k=`${x.bk}-${x.row}-${x.col}`;if(occ.has(k)){bad.push(`${x.nome}: o vaso ${posL(x.row,x.col)} já tem outra planta`);plants.some(p=>p.id===x.id)?nUpd--:nNew--;continue}occ.set(k,x.id);B[x.bk].fil=Math.max(B[x.bk].fil,x.row+1);B[x.bk].vas=Math.max(B[x.bk].vas,x.col+1);out.push(x)}
  for(const x of later){let c=0;for(;c<80;c++){let r_=-1;for(let r=0;r<B[x.bk].fil;r++)if(!occ.has(`${x.bk}-${r}-${c}`)){r_=r;break}if(r_>=0){x.row=r_;x.col=c;break}}if(c>79){bad.push(`${x.nome}: não coube na bancada`);nNew--;continue}occ.set(`${x.bk}-${x.row}-${x.col}`,x.id);B[x.bk].vas=Math.max(B[x.bk].vas,x.col+1);out.push(x)}
  return {list:out,B,bad,nNew,nUpd,env:e};
}
$('#piGo').onclick=async()=>{
  if(ro())return;const e=lab.envs[+$('#piEnv').value];
  if(!piPlan){try{piPlan=ghParse($('#piTxt').value,e)}catch(err){$('#piErr').textContent=err.message||'Não consegui ler essa tabela.';return}
    const P=piPlan,per=[0,1].map(i=>P.list.filter(x=>x.bk===i).length),grow=[0,1].filter(i=>P.B[i].fil!==e.banc[i].fil||P.B[i].vas!==e.banc[i].vas);
    if(!P.list.length){$('#piErr').textContent='Nenhuma planta para importar.'+(P.bad.length?' '+P.bad.slice(0,3).join('; '):'');piPlan=null;return}
    $('#piSum').innerHTML=`<p><b>${P.list.length} planta(s)</b>: ${P.nNew} nova(s), ${P.nUpd} atualizada(s) (mesmo id).</p><p>${e.banc.map((b,i)=>`${esc(b.nome)}: ${per[i]}`).join(' · ')}</p>`+
      (grow.length?`<p>Para caber tudo, ${grow.map(i=>`${esc(e.banc[i].nome)} passa a ter ${P.B[i].fil} linha(s) × ${P.B[i].vas} vasos`).join(' e ')}.</p>`:'')+
      (P.bad.length?`<p class="err">${P.bad.length} linha(s) de fora: ${esc(P.bad.slice(0,4).join('; '))}${P.bad.length>4?'…':''}</p>`:'');
    $('#piGo').textContent=`Importar ${P.list.length} planta(s)`;return}
  const P=piPlan;piPlan=null;$('#piGo').disabled=true;let okN=0;
  e.banc.forEach((b,i)=>{b.fil=P.B[i].fil;b.vas=P.B[i].vas});await putC();
  for(const x of P.list){if(await putP(x,true)===false)break;okN++;if(okN%10===0)$('#piGo').textContent=`Importando ${okN}/${P.list.length}…`}
  $('#dlgPi').close();const ei=lab.envs.indexOf(e);envI=ei;cfg=anyEq(ei);rebuild({lv:10,bk:P.list[0].bk});toast(`${okN} planta(s) importada(s).`);
};

/* ---------- ficha: fotos e histórico ---------- */
const EVT=[['coleta','Coleta'],['transplante_poda','Transplante e poda'],['transplante','Transplante'],['poda','Poda'],['inoculacao','Inoculação'],['inicio_experimento','Início do experimento'],['aplicacao_nac','Aplicação de NAC'],['adubacao','Adubação'],['controle_pragas','Controle de pragas'],['avaliacao','Avaliação'],['qpcr','qPCR'],['mudanca_posicao','Mudança de posição'],['morte','Morte'],['outro','Outro']];
const evL=t=>(EVT.find(x=>x[0]===t)||[0,t||'Evento'])[1];
function plExtra(x){
  const fs=(x.fotos||[]).map((f,i)=>({...f,i})).sort((a,b)=>(b.d||'').localeCompare(a.d||''));
  let h=`<p class="lbl" style="margin-top:14px">Fotos${fs.length?` · ${fs.length}`:''}</p>`;
  h+=fs.length?'<div class="phg">'+fs.map(f=>`<button type="button" class="ph" data-gact="ph" data-i="${f.i}" title="${esc(fmtD(f.d))}${f.m?' · '+esc(f.m):''}"><img data-ph="${esc(f.p)}" alt="Foto de ${esc(fmtD(f.d))}"><span>${esc(fmtD(f.d).slice(0,5))}</span></button>`).join('')+'</div>':'<p class="note" style="margin:0 0 8px">Nenhuma foto ainda.</p>';
  h+=`<div class="btns"><button class="btn sm" data-gact="addPh">Adicionar foto</button></div>`;
  const ev=(x.ev||[]).slice().sort((a,b)=>(b.d||'').localeCompare(a.d||''));
  h+=`<p class="lbl" style="margin-top:14px">Histórico de manejo</p>`;
  h+=ev.length?'<ul class="evl">'+ev.map(e=>`<li><span class="mono">${esc(fmtD(e.d))}</span><b>${esc(evL(e.t))}</b>${e.x?`<small>${esc(e.x)}</small>`:''}</li>`).join('')+'</ul>':'<p class="note" style="margin:0 0 8px">Nada registrado.</p>';
  h+=`<div class="btns"><button class="btn sm" data-gact="addEv">Registrar evento</button></div>`;
  return h}
const phURL=new Map();
async function phSrc(path){if(/^(blob|data):/.test(path))return path;const c=phURL.get(path);if(c&&c.e>Date.now())return c.u;const sb=window.sbClient;if(!sb)return '';
  const {data,error}=await sb.storage.from('plantas').createSignedUrl(path,3600);if(error||!data)return '';phURL.set(path,{u:data.signedUrl,e:Date.now()+3.4e6});return data.signedUrl}
function phFill(root=document){for(const im of root.querySelectorAll('img[data-ph]:not([src])'))phSrc(im.dataset.ph).then(u=>{if(u)im.src=u;else im.closest('.ph')&&im.closest('.ph').classList.add('broken')})}
async function phShrink(file){let bmp;try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){bmp=await createImageBitmap(file)}
  const k=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  return await new Promise(r=>c.toBlob(r,'image/jpeg',.85))}
async function phUpload(pid,file,d,m){
  const blob=await phShrink(file);d=isD(d)||ymd(new Date(file.lastModified||Date.now()));let path;
  if(mode==='db'&&window.sbClient){const safe=pid.replace(/[^\w.-]/g,'_');path=`${safe}/${safe}_${d}_${Date.now().toString(36)}.jpg`;
    const {error}=await sbClient.storage.from('plantas').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(error)throw error}
  else path=URL.createObjectURL(blob);
  const p=plants.find(y=>y.id===pid);if(!p)return;await putP(Object.assign({},p,{fotos:(p.fotos||[]).concat([{p:path,d,m:m||''}])}),true)}
const fileDate=n=>{const m=String(n).match(/(20\d\d)[-_.]?(\d\d)[-_.]?(\d\d)/);return m?`${m[1]}-${m[2]}-${m[3]}`:''};
$('#phOne').addEventListener('change',async e=>{const fs=[...e.target.files];e.target.value='';const id=selP;if(!fs.length||!id)return;toast('Enviando foto…');
  try{for(const f of fs)await phUpload(id,f,fileDate(f.name));changed();toast(fs.length>1?`${fs.length} fotos salvas.`:'Foto salva.')}catch(err){phErr(err)}});
function phErr(err){const m=String(err&&err.message||err);toast(/bucket|not found/i.test(m)?'O armazenamento de fotos ainda não foi criado. Rode o arquivo SQL da estufa no Supabase.':/row-level|policy|403|unauthor/i.test(m)?'Sem permissão para salvar fotos.':'Não consegui enviar a foto. Tente de novo.')}
let phCur=null;
function phView(x,i){const f=x.fotos[i];if(!f)return;phCur={id:x.id,i};$('#phImg').removeAttribute('src');$('#phImg').dataset.ph=f.p;phFill($('#dlgPh'));
  $('#phCap').textContent=`${x.nome} · ${fmtD(f.d)}${f.m?' · '+f.m:''}`;$('#phDel').textContent='Remover foto';$('#dlgPh').showModal()}
let phDelArm=0;
$('#phDel').onclick=async()=>{if(ro()||!phCur)return;if(Date.now()-phDelArm>4000){phDelArm=Date.now();$('#phDel').textContent='Confirmar remoção';return}
  const p=plants.find(y=>y.id===phCur.id);if(!p)return;const f=p.fotos[phCur.i];$('#dlgPh').close();
  await putP(Object.assign({},p,{fotos:p.fotos.filter((_,j)=>j!==phCur.i)}));
  if(f&&mode==='db'&&window.sbClient&&!/^(blob|data):/.test(f.p))sbClient.storage.from('plantas').remove([f.p]).catch(()=>{});toast('Foto removida.')};
/* fotos em lote: o número da planta vem do nome do arquivo (planta005, E4-P005, P5…) */
let pbItems=[];
function phMatch(name,e){const n=String(name);let m=n.match(/E\d+-P0*(\d+)/i)||n.match(/planta[ _-]*0*(\d+)/i)||n.match(/(?:^|[^a-z])P0*(\d+)(?:[^\d]|$)/i);if(!m)return '';const k=+m[1];
  const num=v=>{const q=String(v||'').match(/(\d+)\D*$/);return q?+q[1]:-1};const p=plants.find(y=>y.env===e.id&&(num(y.codigo)===k||num(y.nome)===k));return p?p.id:''}
function phBatchOpen(){if(ro())return;pbItems=[];$('#pbList').innerHTML='';$('#pbErr').textContent='';$('#pbGo').disabled=true;$('#pbGo').textContent='Enviar';$('#pbFiles').value='';$('#dlgPb').showModal()}
$('#pbFiles').addEventListener('change',e=>{const env=ghEnv(),fs=[...e.target.files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|heic|webp)$/i.test(f.name));
  pbItems=fs.map(f=>({f,id:phMatch(f.name,env),d:fileDate(f.name)||ymd(new Date(f.lastModified||Date.now()))}));
  const ps=plants.filter(p=>p.env===env.id).sort((a,b)=>a.bk-b.bk||a.row-b.row||a.col-b.col),op=v=>'<option value="">— escolha a planta —</option>'+ps.map(p=>`<option value="${esc(p.id)}" ${p.id===v?'selected':''}>${esc(p.nome)} · ${ghPos(p)}</option>`).join('');
  $('#pbList').innerHTML=pbItems.map((it,i)=>`<div class="pbr"><img src="${URL.createObjectURL(it.f)}" alt=""><div><small>${esc(it.f.name)}</small><select data-pb="${i}">${op(it.id)}</select><input type="date" data-pbd="${i}" value="${it.d}"></div></div>`).join('');
  const ok=pbItems.filter(x=>x.id).length;$('#pbErr').textContent=pbItems.length-ok?`${pbItems.length-ok} foto(s) sem planta reconhecida: escolha na lista.`:'';$('#pbGo').disabled=!ok;$('#pbGo').textContent=`Enviar ${ok} foto(s)`});
$('#pbList').addEventListener('change',e=>{const s=e.target.closest('[data-pb]'),d=e.target.closest('[data-pbd]');if(s)pbItems[+s.dataset.pb].id=s.value;if(d)pbItems[+d.dataset.pbd].d=d.value;const ok=pbItems.filter(x=>x.id).length;$('#pbGo').disabled=!ok;$('#pbGo').textContent=`Enviar ${ok} foto(s)`});
$('#pbGo').onclick=async()=>{if(ro())return;const L=pbItems.filter(x=>x.id);if(!L.length)return;$('#pbGo').disabled=true;let k=0;
  try{for(const it of L){await phUpload(it.id,it.f,it.d);k++;$('#pbGo').textContent=`Enviando ${k}/${L.length}…`}}catch(err){phErr(err)}
  $('#dlgPb').close();changed();toast(`${k} foto(s) salvas nas fichas das plantas.`)};
/* evento */
let evFor=null;
$('#evT').innerHTML=EVT.map(e=>`<option value="${e[0]}">${e[1]}</option>`).join('');
function openEv(x){if(ro())return;evFor=x.id;$('#evD').value=ymd(new Date());$('#evT').value='avaliacao';$('#evX').value='';$('#evTitle').textContent='Registrar evento · '+x.nome;$('#dlgEv').showModal()}
$('#fEv').addEventListener('submit',async e=>{if(e.submitter&&e.submitter.value==='cancel')return;e.preventDefault();const p=plants.find(y=>y.id===evFor);if(!p)return;
  $('#dlgEv').close();await putP(Object.assign({},p,{ev:(p.ev||[]).concat([{d:$('#evD').value,t:$('#evT').value,x:$('#evX').value.trim()}])}));toast('Evento registrado.')});
