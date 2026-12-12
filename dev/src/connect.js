async function connect(){
  const sb=window.sbClient;if(!LIVE||!sb)return;
  const chk=e=>{if(e)throw e};
  async function all(t){let out=[],from=0;for(;;){const {data,error}=await sb.from(t).select('id,data').range(from,from+999);chk(error);out=out.concat(data);if(data.length<1000)return out;from+=1000}}
  function live(t,emit,onErr){
    const rows=new Map();let tm=null,first=true;
    const fire=()=>{clearTimeout(tm);tm=setTimeout(()=>emit(rows),80)};
    const load=async()=>{try{const a=await all(t);rows.clear();for(const r of a)rows.set(String(r.id),r);emit(rows)}catch(e){onErr&&onErr(e)}};
    load();
    sb.channel('rt-'+t).on('postgres_changes',{event:'*',schema:'public',table:t},p=>{
      if(p.eventType==='DELETE'){if(p.old&&p.old.id!=null)rows.delete(String(p.old.id))}else if(p.new)rows.set(String(p.new.id),{id:p.new.id,data:p.new.data});fire()
    }).subscribe(st=>{if(st==='SUBSCRIBED'){if(first)first=false;else load()}});
  }
  const coll=t=>({doc:id=>({
    set:async d=>{const {error}=await sb.from(t).upsert({id,data:d});chk(error)},
    delete:async()=>{const {error}=await sb.from(t).delete().eq('id',id);chk(error)}})});
  db={collection:coll,doc:()=>({set:async d=>{const {error}=await sb.from('config').upsert({id:1,data:d});chk(error)}})};
  mode='db';const docs=rows=>[...rows.values()];
  let gotCfg=false;
  live('config',rows=>{const r=rows.get('1');
    if(!r||!r.data||!r.data.envs){if(!gotCfg){gotCfg=true;mode='db';putC()}return}
    gotCfg=true;const nl=cleanLab(r.data);
    if(JSON.stringify(nl)!==JSON.stringify(lab)){if(arrange||drag)return;const id=cfg.id,keep=st.lv,gh=isGH()?lab.envs[envI].id:null;lab=nl;cfg=eqOf(id)||anyEq(0);const gi=gh?lab.envs.findIndex(e=>e.id===gh):-1;if(gi>=0){envI=gi;rebuild({lv:keep,bk:st.bk||0});return}envI=Math.max(0,envOf(cfg.id));rebuild({lv:keep>=0&&eqOf(id)?Math.min(keep,1):-1})}
  },failW);
  live('items',rows=>{items=docs(rows).map(x=>cleanI(Object.assign({},x.data,{id:x.id})));if(selItem&&!items.some(i=>i.id===selItem))selItem=null;changed()},failW);
  live('plants',rows=>{plMissing=false;plants=docs(rows).map(x=>cleanP(Object.assign({},x.data,{id:x.id})));changed()},e=>{if(e&&(e.code==='42P01'||e.code==='PGRST205'||/does not exist|could not find the table/i.test(e.message||''))){plMissing=true;plants=[];render()}else failW(e)});
  live('samples',rows=>{mode='db';samples=docs(rows).map(x=>cleanS(Object.assign({},x.data,{id:x.id})));if(sel&&!samples.some(x=>x.id===sel))sel=null;changed()},failW);
}
