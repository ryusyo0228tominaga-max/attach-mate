'use strict';
const el=id=>document.getElementById(id);
const examples=[['0496','植木鉢'],['0532','チェスト'],['0494','ティッシュケース'],['0367','革のバッグ'],['0509','冷蔵庫'],['0503','植木鉢']].map(([id,item])=>({item,src:'images/'+(id==='0503'?'gallery':'scene')+'-'+id+'.jpg',example:true}));
const api='https://byafimdihsepcfexhaep.supabase.co';
const headers={apikey:'sb_publishable_L-budvy6Mws54eu6lZjFlQ_1R29qfkj'};
const bucket=api+'/storage/v1/object/attach-mates/';
async function readPhotos(before){
 const query='?select=id,item,nickname,photo,personality,birthday&order=id.desc&limit=25'+(before?'&id=lt.'+before:'');
 const r=await fetch(api+'/rest/v1/mate_posts'+query,{headers,cache:'no-store'});
 if(!r.ok)throw Error();
 const rows=await r.json();
 return {photos:rows.slice(0,24),next:rows.length>24?rows[23].id:''};
}
async function upload(canvas,item,personality,birthday){
 let blob;
 for(const quality of [.86,.75,.6,.45]){
  blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',quality));
  if(blob&&blob.size<=1048576)break;
 }
 if(!blob||blob.size>1048576)throw Error();
 const r=await fetch(api+'/rest/v1/rpc/mate_register',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({p_name:item,p_personality:personality,p_birthday:birthday,p_consent:true})});
 if(!r.ok)throw Error();
 const filename=await r.json();
 const result=await fetch(bucket+encodeURIComponent(filename),{method:'POST',headers:{...headers,'Content-Type':'image/jpeg','Cache-Control':'max-age=0'},body:blob});
 if(!result.ok)throw Error();
}
const lazy=new IntersectionObserver(entries=>entries.forEach(async entry=>{
 if(!entry.isIntersecting)return;
 const img=entry.target;lazy.unobserve(img);
 try{
 const res=await fetch(bucket+encodeURIComponent(img.dataset.photo),{headers,cache:'no-store'});
 if(!res.ok||!res.headers.get('content-type')?.startsWith('image/jpeg'))throw Error();
 img.src=URL.createObjectURL(await res.blob());await img.decode();img.parentElement.disabled=false;
 }catch{img.alt='写真を読み込めませんでした'}
}),{rootMargin:'400px'});
function showPhoto(post){
 const b=document.createElement('button'),img=new Image(),title=document.createElement('strong'),by=document.createElement('small');
 if(post.src)img.src=post.src;else{b.disabled=true;img.dataset.photo=post.photo;lazy.observe(img)}img.alt=post.item;img.loading='lazy';title.textContent=post.item;
 by.textContent=post.example?'掲載例 ｜ Attach Mate':post.nickname||post.personality||'';
 b.append(img,title,by);el('photos').append(b);
 b.onclick=()=>{el('large').src=img.src;el('large').alt=post.item;
 el('caption').textContent=[post.item,post.example?by.textContent:post.nickname].filter(Boolean).join('　');
 const profile=el('profile');profile.replaceChildren();
 for(const [label,value] of [['性格',post.personality],['誕生日',post.birthday?.split('-').map(Number).join('月')+'日']]){
  if(label==='誕生日'&&!post.birthday||!value)continue;
  const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;profile.append(dt,dd);
 }
 profile.hidden=!profile.children.length;el('viewer').showModal()};
}
let cursor='',connected=false;
async function load(){
 el('more').disabled=true;
 try{
  const data=await readPhotos(cursor);
  connected=true;
  if(el('entry').open&&el('send').disabled&&el('error').textContent.includes('接続')){el('send').disabled=false;el('error').textContent=''}
  if(!cursor&&!data.photos.length){el('status').textContent='まだ投稿はありません。下の写真は掲載例です。';examples.forEach(showPhoto)}
  else {el('status').textContent='';data.photos.forEach(showPhoto)}
  cursor=data.next||'';el('more').hidden=!cursor;
 } catch{
  if(!cursor)examples.forEach(showPhoto);
  el('status').textContent=cursor?'次の写真を読み込めませんでした。':'掲載例を表示しています。現在、投稿の受付はお休みしています。';
 }finally{el('more').disabled=false}
}
el('more').onclick=load;
load().then(()=>{if(location.hash==='#register'&&!el('entry').open)el('register').click()});
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
el('register').onclick=()=>{
 el('entry').showModal();el('error').textContent=connected?'':'現在、投稿先に接続できません。しばらくしてからお試しください。';
 el('send').disabled=!connected;
};
const month=el('month'),day=el('day');
function options(select,max){
 const previous=select.value;
 select.replaceChildren(new Option('–',''));
 for(let i=1;i<=max;i++)select.add(new Option(String(i),String(i).padStart(2,'0')));
 select.value=Number(previous)<=max?previous:'';
}
function syncDate(){
 options(day,month.value?new Date(2000,Number(month.value),0).getDate():31);
 month.required=!!day.value;day.required=!!month.value;
}
options(month,12);syncDate();month.onchange=syncDate;day.onchange=()=>month.required=!!day.value;
const crop=el('crop'),surface=el('surface'),zoom=el('zoom'),points=new Map();
let saved=null,draft=null,revision=0;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function clearPhoto(){
 revision++;saved=null;el('photo').value='';el('preview').hidden=true;el('preview').removeAttribute('src');
 el('editPhoto').hidden=true;el('choose').textContent='写真を選ぶ';
}
function paint(canvas=surface){
 const {img,z}=draft,w=img.naturalWidth,h=img.naturalHeight,size=Math.min(w,h)/z;
 draft.x=clamp(draft.x,size/2,w-size/2);draft.y=clamp(draft.y,size/2,h-size/2);
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.imageSmoothingQuality='high';ctx.drawImage(img,draft.x-size/2,draft.y-size/2,size,size,0,0,canvas.width,canvas.height);
 zoom.value=z;zoom.setAttribute('aria-valuetext',Math.round(z*100)+'%');
}
function center(img){return {img,z:1,x:img.naturalWidth/2,y:img.naturalHeight/2}}
function openCrop(state){
 draft={...state};points.clear();paint();crop.showModal();crop.scrollTop=0;
}
el('photo').onchange=async()=>{
 const f=el('photo').files[0];if(!f)return;
 el('photo').value='';const token=++revision;
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>10485760){
 el('error').textContent='10MB以内のJPEG、PNG、WebPを選んでください。';return}
 const url=URL.createObjectURL(f),img=new Image();img.src=url;
 try{await img.decode();if(token===revision&&el('entry').open){if(connected)el('error').textContent='';openCrop(center(img))}}
 catch{el('error').textContent='写真を読み込めませんでした。別の写真を選んでください。'}
 finally{URL.revokeObjectURL(url)}
};
el('editPhoto').onclick=()=>openCrop(saved);
el('cancelCrop').onclick=()=>crop.close();
crop.onclose=()=>{points.clear();draft=null};
el('resetCrop').onclick=()=>{draft=center(draft.img);paint()};
el('useCrop').onclick=()=>{
 const c=document.createElement('canvas');
 c.width=c.height=clamp(Math.round(Math.min(draft.img.naturalWidth,draft.img.naturalHeight)/draft.z),1,1600);
 paint(c);saved={...draft,canvas:c};el('preview').src=c.toDataURL('image/jpeg',.9);
 el('preview').hidden=false;el('choose').textContent='写真を変更';el('editPhoto').hidden=false;crop.close();
};
function side(){return Math.min(draft.img.naturalWidth,draft.img.naturalHeight)/draft.z}
function adjust(z,from={x:0,y:0},to=from){
 const before=side();draft.z=clamp(z,1,6);
 draft.x+=from.x*before-to.x*side();draft.y+=from.y*before-to.y*side();paint();
}
zoom.oninput=()=>adjust(+zoom.value);
el('minus').onclick=()=>adjust(draft.z/1.2);
el('plus').onclick=()=>adjust(draft.z*1.2);
function point(e){const b=surface.getBoundingClientRect();return {x:(e.clientX-b.left)/b.width-.5,y:(e.clientY-b.top)/b.height-.5}}
function gesture(){
 const [a,b]=points.values();return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(.01,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,d:1};
}
surface.onpointerdown=e=>{if(points.size>=2||e.button!==0)return;surface.setPointerCapture(e.pointerId);points.set(e.pointerId,point(e))};
surface.onpointermove=e=>{
 if(!points.has(e.pointerId))return;
 const a=gesture();points.set(e.pointerId,point(e));const b=gesture();adjust(draft.z*b.d/a.d,a,b);
};
surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=e=>points.delete(e.pointerId);
surface.addEventListener('wheel',e=>{e.preventDefault();adjust(draft.z*Math.exp(-e.deltaY*.0015),point(e))},{passive:false});
surface.onkeydown=e=>{
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(!dir)return;e.preventDefault();adjust(draft.z,{x:0,y:0},{x:dir[0]*.025,y:dir[1]*.025});
};

el('submission').onsubmit=async e=>{
 e.preventDefault();if(!connected||el('send').disabled)return;
 if(!saved){el('error').textContent='写真を選んでください。';el('photo').focus();return}
 const item=el('item').value.trim(),personality=el('personality').value.trim();
 const birthday=month.value?month.value+'-'+day.value:null;
 if(!item){el('error').textContent='アタッチメイトのなまえを入力してください。';return}
 el('send').disabled=true;el('error').textContent='送信中です…';
 try{
 await upload(saved.canvas,item,personality,birthday);
 el('submission').reset();syncDate();clearPhoto();el('submission').hidden=true;el('receipt').hidden=false;
 el('receipt').textContent='名札を受け付けました。内容を確認してから掲載します。';
 }catch{el('error').textContent='送信できませんでした。写真と接続を確認して、もう一度お試しください。'}
 finally{el('send').disabled=false}
};
el('entry').addEventListener('close',()=>{el('submission').hidden=false;el('receipt').hidden=true});
