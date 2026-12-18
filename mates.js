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
let cursor='';
async function load(){

 el('more').disabled=true;
 try{
  const data=await readPhotos(cursor);
  if(!cursor&&!data.photos.length){el('status').textContent='まだ投稿はありません。下の写真は掲載例です。';examples.forEach(showPhoto)}
  else {el('status').textContent='';data.photos.forEach(showPhoto)}
  cursor=data.next||'';el('more').hidden=!cursor;
 } catch{
  if(!cursor)examples.forEach(showPhoto);
  el('status').textContent=cursor?'次の写真を読み込めませんでした。':'掲載例を表示しています。';
 }finally{el('more').disabled=false}
}
el('more').onclick=load;
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
el('register').onclick=()=>{el('entry').showModal();el('entry').scrollTop=0};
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
 try{await img.decode();if(token===revision&&el('entry').open){el('error').textContent='';openCrop(center(img))}}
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

const logo=new Image();
logo.src='data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iaXNvLTg4NTktMSI/Pg0KPCEtLSBHZW5lcmF0b3I6IEFkb2JlIElsbHVzdHJhdG9yIDMxLjAuMSwgU1ZHIEV4cG9ydCBQbHVnLUluIC4gU1ZHIFZlcnNpb246IDkuMDMgQnVpbGQgMCkgIC0tPg0KPHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSImI3gzMEVDOyYjeDMwQTQ7JiN4MzBFNDsmI3gzMEZDO18xIg0KCSB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB4PSIwcHgiIHk9IjBweCIgd2lkdGg9IjEwMDUiIGhlaWdodD0iMjIwIiB2aWV3Qm94PSIwIDAgMTAwNC44NCAyMjAuMDMiDQoJIGVuYWJsZS1iYWNrZ3JvdW5kPSJuZXcgMCAwIDEwMDQuODQgMjIwLjAzIiB4bWw6c3BhY2U9InByZXNlcnZlIj4NCjxnPg0KCTxwYXRoIGZpbGw9IiMwNDAwMDAiIGQ9Ik04NC43MSwxMjUuMjZsLTYuNzMtMTYuMDljLTEuNjQtNC4yNy00Ljc2LTYuNC05LjUyLTYuNEgzMy40OWwtOC4wNCwyMi45OEwwLDExNy4zOEw0Mi4xOSwwLjE2TDY3LjY0LDANCgkJbDQ3Ljk0LDExMy42MUw4NC43MSwxMjUuMjZ6IE01My4zNSw0MS41NGwtMTEuMzMsMzNjLTAuMzMsMC42Ni0wLjMzLDEuMTUtMC4zMywxLjQ4YzAsMy40NSwxLjY0LDUuMDksNC45Miw1LjA5bDIyLjY2LDAuMTYNCgkJTDUzLjM1LDQxLjU0eiIvPg0KCTxwYXRoIGZpbGw9IiMwNDAwMDAiIGQ9Ik0xNjYuMTMsNTMuNjhjLTQuNzYsMC03LjA2LDIuMy03LjA2LDYuOXYzMi44M2MwLDMuNDUsMS42NCw1LjU4LDUuMDksNi4wN2MxLjY0LDAuMTcsNC4yNywwLjE3LDguMDQtMC4xNg0KCQl2MjQuOTVjLTEuNjQsMC4zMy0zLjEyLDAuMzMtNC43NiwwLjMzYy0xMC44NCwwLTE5LjU0LTIuNjMtMjUuOTQtOC4yMWMtNi45LTUuNzUtMTAuMzQtMTQuMTItMTAuMzQtMjQuNzlWNTUuODJIMTE1LjlWMzIuNjdoOC4zNw0KCQljNC42LDAsNi45LTIuMyw2LjktNi45VjExLjE2aDI3LjkxdjIxLjUxaDE4LjU1djIxLjAxSDE2Ni4xM3oiLz4NCgk8cGF0aCBmaWxsPSIjMDQwMDAwIiBkPSJNMjQxLjQ5LDUzLjY4Yy00Ljc2LDAtNy4wNiwyLjMtNy4wNiw2Ljl2MzIuODNjMCwzLjQ1LDEuNjQsNS41OCw1LjA5LDYuMDdjMS42NCwwLjE3LDQuMjcsMC4xNyw4LjA0LTAuMTYNCgkJdjI0Ljk1Yy0xLjY0LDAuMzMtMy4xMiwwLjMzLTQuNzYsMC4zM2MtMTAuODQsMC0xOS41NC0yLjYzLTI1Ljk0LTguMjFjLTYuOS01Ljc1LTEwLjM0LTE0LjEyLTEwLjM0LTI0Ljc5VjU1LjgyaC0xNS4yN1YzMi42N2g4LjM3DQoJCWM0LjYsMCw2LjktMi4zLDYuOS02LjlWMTEuMTZoMjcuOTF2MjEuNTFoMTguNTV2MjEuMDFIMjQxLjQ5eiIvPg0KCTxwYXRoIGZpbGw9IiMwNDAwMDAiIGQ9Ik0zNDkuMzQsODkuMTRjLTEuNDgsMTEuNjYtNi4wNywyMC42OS0xMy40NiwyNi43NmMtNy41NSw2LjI0LTE3LjA3LDkuMTktMjkuMDYsOS4xOQ0KCQljLTkuMzYsMC0xNy41Ny0yLjQ2LTI0LjYyLTcuMzljLTkuMDMtNi4yNC0xMy42My0xNS40My0xMy43OS0yNy41OGMtMC4xNi0xMC4wMSwzLjYxLTE3Ljg5LDExLTIzLjQ4DQoJCWM2LjU3LTUuMDksMTUuMS03LjU1LDI1LjQ1LTcuNzJjMS4xNSwwLDIuOTYsMC4xNyw1LjI1LDAuNDljMi4zLDAuNDksNC4xLDAuNjYsNS4yNSwwLjY2YzIuNDYsMCwzLjc4LTEuMTUsMy43OC0zLjI4DQoJCWMwLTAuNDktMC4zMy0xLjE1LTAuNjYtMS45N2MtMy4xMi01LjA5LTguMzctNy44OC0xNS42LTcuODhjLTYuOS0wLjE2LTE2LjI1LDEuODEtMjcuNzQsNS43NWwtNS45MS0yMi45OA0KCQljMTUuNi00LjQzLDI4LjI0LTYuMjQsMzcuNTktNS43NWMxMS42NiwwLjY2LDIxLjM0LDQuNDMsMjkuMjIsMTEuMTZjOC4yMSw3LjIyLDEyLjgxLDE2LjQyLDEzLjYzLDI3LjU4DQoJCUMzNTAuNDksNzMuMDYsMzUwLjMzLDgxLjkyLDM0OS4zNCw4OS4xNHogTTMwNy42NCw4MS4xYy0zLjEyLDAtNi4wNywwLjk5LTguNywyLjc5Yy0yLjc5LDEuOTctNC4xLDQuNDMtNC4xLDcuNTUNCgkJYzAsMy4yOCwxLjMxLDUuOTEsMy43OCw4LjIxYzIuNDYsMi4zLDUuMjUsMy40NSw4LjU0LDMuMjhjMy45NCwwLDcuMDYtMC45OSw5LjY5LTIuOTZjMi40Ni0xLjk3LDMuNjEtNC43NiwzLjYxLTguNTQNCgkJQzMyMC4yOCw4NC41NSwzMTYuMDIsODEuMSwzMDcuNjQsODEuMXoiLz4NCgk8cGF0aCBmaWxsPSIjMDQwMDAwIiBkPSJNNDM2Ljg0LDExMi42MmMtNy4yMiw1LjkxLTE2LjI1LDguODctMjYuNzYsOC44N2MtMTMuNDYsMC0yNC40Ni00LjI3LTMzLjE2LTEyLjgNCgkJYy04LjU0LTguNTQtMTIuOTctMTkuNTQtMTIuOTctMzNjMC0xMi4zMSwzLjk0LTIyLjgyLDExLjgyLTMxLjM2YzcuNzItOC41NCwxNy43My0xMy4xMywzMC4wNC0xMy42Mw0KCQljMTkuNTQtMC44MiwzNC4xNSw2LjczLDQzLjUsMjIuOThMNDI3LjQ4LDY2Yy0yLjQ2LTQuNDMtNC45Mi03LjM5LTcuMzktOS4xOWMtMi43OS0yLjEzLTYuNTctMy4xMi0xMS0yLjk2DQoJCWMtNS43NSwwLjE2LTEwLjM0LDIuNjMtMTMuNjMsNy4zOWMtMi43OSw0LjEtNC4yNyw5LjE5LTQuMjcsMTUuMjdjMCw1LjI1LDEuNjQsMTAuMDEsNS4wOSwxNC4xMmMzLjQ1LDQuNiw3LjcyLDYuODksMTIuODEsNi44OQ0KCQljNC4yNywwLjE2LDguMDQtMC45OSwxMS0zLjI4YzIuOTYtMi40Niw0Ljc2LTUuNzUsNS4yNS0xMC4wMWwyNi4yNywzLjk0QzQ0OS4xNSw5OC41LDQ0NC4yMywxMDYuNTUsNDM2Ljg0LDExMi42MnoiLz4NCgk8cGF0aCBmaWxsPSIjMDQwMDAwIiBkPSJNNTIxLjA1LDEyMC4wMVY2OC4xM2MwLTkuODUtMy40NS0xNC45NC0xMC4xOC0xNC45NGMtNC45MiwwLTEwLjE4LDEuNjQtMTUuNzYsNC43NnY2Mi4wNmgtMjkuMjJWMi4xMw0KCQloMjkuMjJWMjYuMWMwLDMuNDUsMS42NCw1LjI1LDUuMDksNS4yNWMxLjMxLDAsMy40NS0wLjMzLDYuMDctMC42NmMyLjYzLTAuNDksNC43Ni0wLjgyLDYuMDctMC44Mg0KCQljMjQuNDYsMC4xNiwzNi43NywxMy4xMywzNi43NywzOC43NHY1MS4zOUg1MjEuMDV6Ii8+DQoJPHBhdGggZmlsbD0iIzA0MDAwMCIgZD0iTTY5Ni4wNSwxMTguNTNsLTIuMy01MS4wNmMtMC4xNy0yLjc5LTEuNjQtNC4xLTQuNi00LjFjLTEuMzEsMC0yLjQ2LDAuNjYtMy4yOCwxLjY0TDY2My4wNSw5NC40aC04LjU0DQoJCWwtMjkuMzktMzQuOGwtMi4zLDU5LjI3bC0yNS42MSwwLjE2bDUuMDktMTA4LjE5aDIwLjE5bDM4LjA5LDQ2LjYybDM0LjQ4LTQ0Ljk4bDI1LjYxLDAuMTdsNS40MiwxMDYuMDVMNjk2LjA1LDExOC41M3oiLz4NCgk8cGF0aCBmaWxsPSIjMDQwMDAwIiBkPSJNODIzLjExLDg5LjE0Yy0xLjQ4LDExLjY2LTYuMDcsMjAuNjktMTMuNDYsMjYuNzZjLTcuNTUsNi4yNC0xNy4wNyw5LjE5LTI5LjA2LDkuMTkNCgkJYy05LjM2LDAtMTcuNTctMi40Ni0yNC42Mi03LjM5Yy05LjAzLTYuMjQtMTMuNjMtMTUuNDMtMTMuNzktMjcuNThjLTAuMTYtMTAuMDEsMy42MS0xNy44OSwxMS0yMy40OA0KCQljNi41Ny01LjA5LDE1LjEtNy41NSwyNS40NS03LjcyYzEuMTUsMCwyLjk2LDAuMTcsNS4yNSwwLjQ5YzIuMywwLjQ5LDQuMSwwLjY2LDUuMjUsMC42NmMyLjQ2LDAsMy43OC0xLjE1LDMuNzgtMy4yOA0KCQljMC0wLjQ5LTAuMzMtMS4xNS0wLjY2LTEuOTdjLTMuMTItNS4wOS04LjM3LTcuODgtMTUuNi03Ljg4Yy02LjktMC4xNi0xNi4yNSwxLjgxLTI3Ljc1LDUuNzVsLTUuOTEtMjIuOTgNCgkJYzE1LjYtNC40MywyOC4yNC02LjI0LDM3LjU5LTUuNzVjMTEuNjYsMC42NiwyMS4zNCw0LjQzLDI5LjIyLDExLjE2YzguMjEsNy4yMiwxMi44LDE2LjQyLDEzLjYzLDI3LjU4DQoJCUM4MjQuMjYsNzMuMDYsODI0LjA5LDgxLjkyLDgyMy4xMSw4OS4xNHogTTc4MS40MSw4MS4xYy0zLjEyLDAtNi4wNywwLjk5LTguNywyLjc5Yy0yLjc5LDEuOTctNC4xLDQuNDMtNC4xLDcuNTUNCgkJYzAsMy4yOCwxLjMxLDUuOTEsMy43OCw4LjIxYzIuNDYsMi4zLDUuMjUsMy40NSw4LjU0LDMuMjhjMy45NCwwLDcuMDYtMC45OSw5LjY5LTIuOTZjMi40Ni0xLjk3LDMuNjEtNC43NiwzLjYxLTguNTQNCgkJQzc5NC4wNSw4NC41NSw3ODkuNzgsODEuMSw3ODEuNDEsODEuMXoiLz4NCgk8cGF0aCBmaWxsPSIjMDQwMDAwIiBkPSJNODg4LjEyLDUzLjY4Yy00Ljc2LDAtNy4wNiwyLjMtNy4wNiw2Ljl2MzIuODNjMCwzLjQ1LDEuNjQsNS41OCw1LjA5LDYuMDdjMS42NCwwLjE3LDQuMjcsMC4xNyw4LjA0LTAuMTYNCgkJdjI0Ljk1Yy0xLjY0LDAuMzMtMy4xMiwwLjMzLTQuNzYsMC4zM2MtMTAuODMsMC0xOS41NC0yLjYzLTI1Ljk0LTguMjFjLTYuODktNS43NS0xMC4zNC0xNC4xMi0xMC4zNC0yNC43OVY1NS44MmgtMTUuMjdWMzIuNjcNCgkJaDguMzdjNC42LDAsNi45LTIuMyw2LjktNi45VjExLjE2aDI3LjkxdjIxLjUxaDE4LjU1djIxLjAxSDg4OC4xMnoiLz4NCgk8cGF0aCBmaWxsPSIjMDQwMDAwIiBkPSJNOTg4LjA5LDExNS40MWMtNy44OCw1LjQyLTE3LjI0LDguMDQtMjcuOTEsOC4wNGMtMTQuOTQsMC0yNi42LTQuNDMtMzUuMTMtMTMuMw0KCQljLTguNTQtOC41NC0xMi44LTIwLjM2LTEzLjEzLTM1LjNjLTAuMzMtMTUuNiw0Ljc2LTI3LjU4LDE1LjEtMzUuOTVjOC41NC02LjksMTguODgtMTAuNTEsMzAuODYtMTAuODMNCgkJYzExLjgyLTAuMzMsMjEuNjcsMi43OSwyOS43MSw5LjE5YzcuODgsNi4yNCwxMy4xMywxNS4yNywxNS40MywyNi43NmwtNTEuNTUsMjQuNzljLTIuMTMsMC45OS0zLjI4LDIuNDYtMy4yOCw0LjENCgkJYzAsMS4zMSwwLjY2LDIuNjMsMS45NywzLjQ1YzMuMTIsMi40Niw2LjczLDMuNjEsMTEsMy40NWMxMS45OC0wLjE2LDE4LjM5LTYuMDcsMTkuMjEtMTcuNzNsMjQuNDYsMy4yOA0KCQlDMTAwMy41Miw5OC42Nyw5OTcuOTQsMTA4LjY4LDk4OC4wOSwxMTUuNDF6IE05NTQuNiw0OS45MWMtNC45MiwwLjMzLTkuMTksMi4zLTEyLjQ4LDUuOTFjLTMuMjgsMy42MS00LjkzLDcuODgtNC45MywxMi44MQ0KCQljMCwxLjgxLDAuMTcsMy42MSwwLjY2LDUuNDJsMzMuOTgtMTYuNDJDOTY3LjQxLDUyLjA0LDk2MS42Niw0OS40Miw5NTQuNiw0OS45MXoiLz4NCjwvZz4NCjxnPg0KCTxwYXRoIGZpbGw9IiMwNDAwMDAiIGQ9Ik0zNjIuNTEsMTgxLjI4Yy0yLjk0LDIuMTgtOC40Niw0LjI4LTE0LjU5LDUuN2wtMi45Ni05LjdjNy44NS0xLjQ4LDEzLjI2LTQuMTQsMTMuMjYtOC41OXYtMC41OQ0KCQljMC0xLjc2LTAuOTctMi4zNy0yLjgxLTIuMzdsLTQyLjE5LDAuMzFsMC0xMS4yOWg0My45MWMzLjAyLDAsNi4xNywwLjcyLDguMSwyLjE1YzIuMSwxLjYsMy41OSw0LjUsMy41OSw3LjM2djQuNTMNCgkJQzM2OC44LDE3My43NCwzNjYuNjIsMTc4LjA5LDM2Mi41MSwxODEuMjh6IE0zNDMuMSwxOTMuMjFjMCw1LjQ2LTEuMDksOS45MS0zLjI3LDEzLjUyYy0yLjE4LDMuNjEtNi4yNCw3LjI4LTExLjAyLDkuOTYNCgkJbC02LjQ0LTkuMjZjMy41My0yLjEsNi4wOS00LjAxLDcuNi02LjAyYzEuODUtMi41MiwyLjc3LTUuNjMsMi43Ny05LjI0bDAuMDEtMTcuOTJsMTAuMjgsMC4wN0wzNDMuMSwxOTMuMjF6Ii8+DQoJPHBhdGggZmlsbD0iIzA0MDAwMCIgZD0iTTQyNS4yLDE3Ny4yNWMwLDUuMjEtMC42OSw5LjkxLTEuNzgsMTMuOTRjLTEuNDMsNC43OS01LjE1LDEwLjEtMTAuNjEsMTUuODkNCgkJYy0zLjI3LDMuNDQtNy45NSw3LjY1LTE0LjE3LDEyLjk0bC02LjgzLThjNi45Ny01Ljk2LDExLjg5LTEwLjgxLDE1LjMzLTE0LjVjMC44NC0xLjAxLDEuOS0yLjA5LDMuNS00LjI4bC0xNy4yOC02LjA2bDMuNDQtOS4yOA0KCQlsMTcuNDQsNS44MWMwLjQyLTEuOTIsMC41My0zLjg0LDAuNjktNi42N2wtMC4wMS0wLjA3Yy0wLjAzLTAuMjUsMC4wMS0xLjY3LDAuMDEtNS45OWMwLTEuNi0wLjkyLTIuMzUtMi42OS0yLjM1bC0xMy41LDAuMDYNCgkJYy00LjM3LDguMjMtOC40MSwxNC43MS0xMi4xOCwyMGwtOC42Ny02YzcuNjQtMTAuNzUsMTQuMy0yMi45OSwxOS4xNy0zNS42N2w5LjI4LDIuOTRjLTAuNzYsMi4yNy0xLjU3LDQuNzYtMi44Myw3Ljc4bDEwLjgzLDAuMDENCgkJYzMuMDIsMCw1LjQ2LDAuNzYsNy4zOSwyLjI3YzIuMTgsMS42LDMuMjgsNC4zNCwzLjI4LDcuMjhMNDI1LjIsMTc3LjI1eiIvPg0KCTxwYXRoIGZpbGw9IiMwNDAwMDAiIGQ9Ik00ODQuNDcsMTk4LjAzYy00LjExLDguMjMtMTEuNiwxNC44Ny0yMS4yNiwxOS40MWwtNC44OS04LjUyYzcuOTgtMy43OCwxMy45OS05LjM1LDE3LjE5LTE1LjQ4DQoJCWMyLjUyLTQuNzksMy40My0xMS41MSw0LjE5LTIwLjQxbDEwLjI2LDAuN0M0ODkuNDUsMTgzLjIyLDQ4Ny40OSwxOTEuOTgsNDg0LjQ3LDE5OC4wM3oiLz4NCgk8cGF0aCBmaWxsPSIjMDQwMDAwIiBkPSJNNTM5Ljk1LDE4Ni42MnY4LjA3YzAsNS4yOS0wLjg0LDkuNDktMi41MiwxMi41OWMtMi4zNSw0LjUzLTcuNyw4LjY4LTE0LDExLjdsLTUuNTYtOS40MQ0KCQljNC4yLTIuMTgsNy4zMS00LjQ0LDguNzQtNi4zN2MxLjc2LTIuMjcsMi42OS01LjU0LDIuNjktOS44MmwwLjA1LTYuNzdsLTI1LjExLDAuMjJ2LTEwLjk2bDI0Ljk2LTAuM2wtMC4wNy05LjQxDQoJCWMtNS4zNywxLjI2LTkuNzEsMi4wNy0xNC4wNywyLjc0bC0yLjY3LTEwLjgxYzEzLjk0LTIuNiwyNy4wMi01Ljc0LDM2LTguNTlsMy42MywxMC4zN2MtMy40NCwxLjE4LTcuOSwyLjQ1LTExLjkzLDMuNjNsMC4wNywxMg0KCQloMjMuMDR2MTEuMDRMNTM5Ljk1LDE4Ni42MnoiLz4NCgk8cGF0aCBmaWxsPSIjMDQwMDAwIiBkPSJNNjI1LjQ4LDIwMS40MWwtMTUuMjItMTAuMjJjLTUuODgsOC44Mi0xMy42NSwxNi45Mi0yMy4wNiwyNC4zOWwtNy4yMi04LjM5DQoJCWM5LjU3LTcuODEsMTYuNzEtMTQuOTgsMjEuNS0yMS45NGwtMTcuNS0xMmw2LTguNDRsMTYuOTYsMTEuNDRjMy40NC02LjcyLDUuNjctMTMuNzQsNy4xOS0yMS44OWwxMC4wNCwyLjMNCgkJYy0xLjc2LDkuMjQtNC40LDE3Ljc5LTguNTIsMjUuNDNsMTUuNjcsMTAuMzlMNjI1LjQ4LDIwMS40MXoiLz4NCgk8cGF0aCBmaWxsPSIjMDQwMDAwIiBkPSJNNzUyLjcsMTkwLjI1Yy02LjMtMS43Ni0xNC44LTMuOTUtMjYuMjItNi41NnYzMS41NmwtMTEtMC4xMWwwLjExLTYyLjQ0aDEwLjc4bDAuMTEsMTkuNzgNCgkJYzUuMDEsMS4xNCwxNC40MSwzLjQ2LDI4Ljc4LDYuODlMNzUyLjcsMTkwLjI1eiIvPg0KCTxwYXRoIGZpbGw9IiMwNDAwMDAiIGQ9Ik02NzkuNzQsMTcyLjg2bDAuMzMsNDIuMTFsLTExLjQ0LDAuMDZsMC4xNy0zNC44OWMtNS41NCwzLjYxLTExLjkxLDcuMTYtMjAuMjIsMTEuMjhsLTQuOTQtMTAuMDYNCgkJYzE2Ljc5LTguNDgsMzEuOTQtMTguNzgsNDMuNjEtMjkuMjhsNy45NCw4LjIyQzY5MS43NCwxNjMuNTgsNjg2LjA0LDE2OC4yNCw2NzkuNzQsMTcyLjg2eiIvPg0KCTxnPg0KCQkNCgkJCTxpbWFnZSBvdmVyZmxvdz0idmlzaWJsZSIgb3BhY2l0eT0iMC4yNSIgd2lkdGg9IjMxIiBoZWlnaHQ9IjMxIiB4bGluazpocmVmPSJkYXRhOmltYWdlL3BuZztiYXNlNjQsaVZCT1J3MEtHZ29BQUFBTlNVaEVVZ0FBQUI4QUFBQWZDQVlBQUFBZnJoWTVBQUFBQ1hCSVdYTUFBQXNTQUFBTEVnSFMzWDc4QUFBQwp4VWxFUVZSSWllV1hXMDhiTVJDRnY5eHBDcFJ3ZVVCVVZYbm8vLzlIYlpGNlVhR0NoRURDa29UMHdXZncyUFZ1aUZxcEQ3VTBXdGg0CjVoelAxUXYvY0xXMjNMZHAvenA3L2hGNFM5S1d0Snprb0NaUEV2dC9hM0FQMnBYMGdZN0VFekNRbGVRUldFb2FTWFFiZ0RzQzNBR0cKd0d0Z0FQUWNBUU5mQVF1Z0F1NkJHZkFnSWl1M3J4SGNBdzhFZUFDTUpIdDYzODNBbHdLZUFqZVNzWWhVZFFSSzRBYThCeHdCcDhDWgpuaU1SNmhGQ0FzRzFDd0hkQU4rQnI5a2VJMUFMYmpIdUMrQUllQXVjQSs5RjRKQVFnaEw0RExpV3AxN3BFUGI3V2dTUytPZmdYVUtNCkQzVFNjK0NEbnFkNnYwUFo3UThpWjU2Qm1BdEwvVzFFRW5DZjJVTVpPZE9KejRGM3dJa005NGxsWitCUGhPUXlyeURRT1hBbnIxUWkKOFh4NmYzTHY4aEZwckUrQU40UmM2QkJkYnV0Sm9HYlBjbUFNWEJKeTRaNDArNU9UbTlzSHdLNElIQkpjN2N1czFHVE1jeEFyNUZBMgpka2tycEZVNnVSbm9hZk5Rc2tOc01DVmczTHU4Tnd3ZDZYYXUyODRNV0tsWlJ6Tlh0a3ZLTmFlMzNPbkpScmVPZUI2N3ZKZTNTMG9iClZxdEJrcFdELzQyMWJwQkc4SHd5dldnNjFlaXYrTDIrRXp2dGdxSXBQUkliaENleUNkZ21XMFVjTG43QzFZSmJxNndJaldGR2FCUlcKbjNWZU1OMmwwNzBEYnFWZmxmUzdUdGxQcHp0Q1k3Z20xT3BRUk5lazlacnJ6b21UN1FyNENVejBmaUdDejh1YXY4L0lEckhXQjhRYQpOeS9sTWJVUXpRUjBCWHdCUGt1K2ljeWM2UDRFM0pZbmtaZVpBUzVJWTJvdUhnTS9CUHdKK0FoY0VOcnJsS3kxUXRyaC9IU2FFT1p5ClN3cHp2VHNtdGtzanZpS0c2a3A2RnpwMUxYQUozS2JUZldiNFZvYU9nWDNpV01VUnZpWEUrRklFYktENGVEZmVaS3hVS3RLeW1jclkKUGlINUxBOXdlMllpTUNHRVlFcXNsR0taMWcwSlAyVDZoSnVKU2RNZGJ1N0Ura1J0bzNySm9MQkJZOFBDTWorL1RQaGJTL0htc2cyNAovOTNBU2g4TytRZURQZTIzamNaZnNqWjlNbTMxcWZSL3IxOWRoQ2RtMi9YaktBQUFBQUJKUlU1RXJrSmdnZz09IiB0cmFuc2Zvcm09Im1hdHJpeCgxIDAgMCAxIDQyOS44OTE2IDE2Ny41MjIpIj4NCgkJPC9pbWFnZT4NCgkJPGc+DQoJCQk8Zz4NCgkJCQk8Zz4NCgkJCQkJPGNpcmNsZSBmaWxsPSIjRkZGRkZGIiBjeD0iNDQ0LjAzIiBjeT0iMTgyLjI0IiByPSI4Ljk3Ii8+DQoJCQkJCTxwYXRoIGZpbGw9IiNGRkZGRkYiIGQ9Ik00NDQuMDMsMTczLjU3Yy00Ljc4LDAtOC42OCwzLjg5LTguNjgsOC42N2MwLDQuNzgsMy44OSw4LjY4LDguNjgsOC42OGM0Ljc4LDAsOC42Ny0zLjg5LDguNjctOC42OA0KCQkJCQkJQzQ1Mi43LDE3Ny40Niw0NDguODEsMTczLjU3LDQ0NC4wMywxNzMuNTd6Ii8+DQoJCQkJPC9nPg0KCQkJCTxjaXJjbGUgZmlsbD0iIzA0MDAwMCIgY3g9IjQ0NC4wMyIgY3k9IjE4Mi4yNCIgcj0iNS42Ii8+DQoJCQk8L2c+DQoJCTwvZz4NCgk8L2c+DQoJPGc+DQoJCQ0KCQkJPGltYWdlIG92ZXJmbG93PSJ2aXNpYmxlIiBvcGFjaXR5PSIwLjI1IiB3aWR0aD0iMzEiIGhlaWdodD0iMzEiIHhsaW5rOmhyZWY9ImRhdGE6aW1hZ2UvcG5nO2Jhc2U2NCxpVkJPUncwS0dnb0FBQUFOU1VoRVVnQUFBQjhBQUFBZkNBWUFBQUFmcmhZNUFBQUFDWEJJV1hNQUFBc1NBQUFMRWdIUzNYNzhBQUFDCnhVbEVRVlJJaWVXWFcwOGJNUkNGdjl4cENwUndlVUJVVlhuby8vOUhiWkY2VWFHQ2hFRENrb1Qwd1dmdzJQVnVpRnFwRDdVMFd0aDQKNWh6UDFRdi9jTFcyM0xkcC96cDcvaEY0UzlLV3RKemtvQ1pQRXZ0L2EzQVAycFgwZ1k3RUV6Q1FsZVFSV0VvYVNYUWJnRHNDM0FHRwp3R3RnQVBRY0FRTmZBUXVnQXU2QkdmQWdJaXUzcnhIY0F3OEVlQUNNSkh0NjM4M0Fsd0tlQWplU3NZaFVkUVJLNEFhOEJ4d0JwOENaCm5pTVI2aEZDQXNHMUN3SGRBTitCcjlrZUkxQUxiakh1QytBSWVBdWNBKzlGNEpBUWdoTDRETGlXcDE3cEVQYjdXZ1NTK09mZ1hVS00KRDNUU2MrQ0RucWQ2djBQWjdROGlaNTZCbUF0TC9XMUVFbkNmMlVNWk9kT0p6NEYzd0lrTTk0bGxaK0JQaE9ReXJ5RFFPWEFucjFRaQo4WHg2ZjNMdjhoRnByRStBTjRSYzZCQmRidXRKb0diUGNtQU1YQkp5NFo0MCs1T1RtOXNId0s0SUhCSmM3Y3VzMUdUTWN4QXI1RkEyCmRra3JwRlU2dVJub2FmTlFza05zTUNWZzNMdThOd3dkNlhhdTI4NE1XS2xaUnpOWHRrdktOYWUzM09uSlJyZU9lQjY3dkplM1Mwb2IKVnF0QmtwV0QvNDIxYnBCRzhId3l2V2c2MWVpditMMitFenZ0Z3FJcFBSSWJoQ2V5Q2RnbVcwVWNMbjdDMVlKYnE2d0lqV0ZHYUJSVwpuM1ZlTU4ybDA3MERicVZmbGZTN1R0bFBwenRDWTdnbTFPcFFSTmVrOVpycnpvbVQ3UXI0Q1V6MGZpR0N6OHVhdjgvSURySFdCOFFhCk55L2xNYlVRelFSMEJYd0JQa3UraWN5YzZQNEUzSllua1plWkFTNUlZMm91SGdNL0JQd0orQWhjRU5ycmxLeTFRdHJoL0hTYUVPWnkKU3dwenZUc210a3NqdmlLRzZrcDZGenAxTFhBSjNLYlRmV2I0Vm9hT2dYM2lXTVVSdmlYRStGSUViS0Q0ZURmZVpLeFVLdEt5bWNyWQpQaUg1TEE5d2UyWWlNQ0dFWUVxc2xHS1oxZzBKUDJUNmhKdUpTZE1kYnU3RStrUnRvM3JKb0xCQlk4UENNaisvVFBoYlMvSG1zZzI0Ci85M0FTaDhPK1FlRFBlMjNqY1pmc2paOU1tMzFxZlIvcjE5ZGhDZG0yL1hqS0FBQUFBQkpSVTVFcmtKZ2dnPT0iIHRyYW5zZm9ybT0ibWF0cml4KDEgMCAwIDEgNDQ5Ljg5MTYgMTY3LjUyMikiPg0KCQk8L2ltYWdlPg0KCQk8Zz4NCgkJCTxnPg0KCQkJCTxnPg0KCQkJCQk8Y2lyY2xlIGZpbGw9IiNGRkZGRkYiIGN4PSI0NjQuODIiIGN5PSIxODIuMjQiIHI9IjguOTciLz4NCgkJCQk8L2c+DQoJCQkJPGNpcmNsZSBmaWxsPSIjMDQwMDAwIiBjeD0iNDY0LjgyIiBjeT0iMTgyLjI0IiByPSI1LjYiLz4NCgkJCTwvZz4NCgkJPC9nPg0KCTwvZz4NCjwvZz4NCjxnPg0KPC9nPg0KPGc+DQo8L2c+DQo8Zz4NCjwvZz4NCjxnPg0KPC9nPg0KPGc+DQo8L2c+DQo8Zz4NCjwvZz4NCjxnPg0KPC9nPg0KPGc+DQo8L2c+DQo8Zz4NCjwvZz4NCjxnPg0KPC9nPg0KPGc+DQo8L2c+DQo8Zz4NCjwvZz4NCjxnPg0KPC9nPg0KPGc+DQo8L2c+DQo8Zz4NCjwvZz4NCjwvc3ZnPg0K';
function makeBadge(name,personality,birthday){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 c.width=1200;c.height=1200;
 function box(x,y,w,h,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
 }
 function font(size,weight=700){
  ctx.font=weight+' '+size+'px "ADSタイプ7","Yu Gothic","Hiragino Kaku Gothic ProN",Meiryo,sans-serif';
 }
 function words(value,x,y,size,max){
  font(size);ctx.fillStyle='#151515';ctx.fillText(value,x,y,max);
 }
 box(0,0,1200,1200,0,'#ffeb00');
 box(506,42,188,28,14,'#151515');box(512,48,142,16,8,'white');
 ctx.drawImage(logo,387,103,426,93);
 box(44,234,1112,922,36,'white');
 const side=personality?502:570,top=personality?288:410;
 ctx.save();box(98,top,side,side,20,'white');ctx.clip();
 ctx.drawImage(saved.canvas,98,top,side,side);ctx.restore();
 const x=side+146,w=1100-x;
 const y=top+(birthday?74:side/2-44);
 words('なまえ',x,y,34,w);
 let size=76;
 font(size);
 while(size>40&&ctx.measureText(name).width>w*2){font(--size)}
 const chars=Array.from(name);
 const lines=ctx.measureText(name).width>w?[chars.slice(0,Math.ceil(chars.length/2)).join(''),chars.slice(Math.ceil(chars.length/2)).join('')]:[name];
 lines.forEach((line,i)=>words(line,x,y+104+i*84,size,w));
 if(birthday){
  box(x,top+317,w,3,0,'#ddd');
  words('誕生日',x,top+393,34,w);words(birthday,x,top+475,58,w);
 }
 if(personality){
  box(98,838,1004,3,0,'#ddd');words('性格',98,909,34,1000);
  font(42,500);ctx.fillStyle='#151515';
  let lines=[''];
  for(const ch of personality.replace(/\s+/g,' ')){
   if(ctx.measureText(lines.at(-1)+ch).width>1004)lines.push('');
   lines[lines.length-1]+=ch;
  }
  lines.forEach((line,i)=>ctx.fillText(line,98,978+i*58,1004));
 }
 return c.toDataURL('image/png');
}
el('submission').onsubmit=async e=>{
 e.preventDefault();
 const name=el('item').value.trim(),personality=el('personality').value.trim();
 if(!saved){el('error').textContent='写真を選んでください。';return}
 if(!name){el('error').textContent='なまえを入力してください。';return}
 el('send').disabled=true;el('error').textContent='';
 try{
  await logo.decode();
  const birthday=month.value?Number(month.value)+'月'+Number(day.value)+'日':'';
  el('badgeImage').src=el('downloadBadge').href=makeBadge(name,personality,birthday);
  el('downloadPhoto').href=saved.canvas.toDataURL('image/png');
  const birthdayValue=month.value?month.value+'-'+day.value:null;
  const key=JSON.stringify([name,personality,birthdayValue]);
  const sent=saved.posted===key;
  el('share').hidden=sent;
  el('receipt').textContent=sent?'投稿を受け付けました。確認後に掲載します。':'';
  el('share').onclick=()=>{
   const dialog=el('publish'),form=el('publishForm'),close=dialog.querySelector('.close');
   form.reset();el('postStatus').textContent='';
   form.onsubmit=async event=>{
    event.preventDefault();
    if(!el('consent').checked||el('post').disabled||saved.posted===key)return;
    el('post').disabled=close.disabled=true;
    dialog.oncancel=e=>e.preventDefault();
    el('postStatus').textContent='送信中です…';
    try{
     await upload(saved.canvas,name,personality,birthdayValue);
     saved.posted=key;el('share').hidden=true;
     el('receipt').textContent='投稿を受け付けました。確認後に掲載します。';
     dialog.close();
    }catch{el('postStatus').textContent='送信できませんでした。接続を確認して、もう一度お試しください。'}
    finally{el('post').disabled=close.disabled=false;dialog.oncancel=null}
   };
   dialog.showModal();
  };
  el('finished').showModal();el('finished').scrollTop=0;
 }catch{el('error').textContent='画像を作れませんでした。もう一度お試しください。'}
 finally{el('send').disabled=false}
};
el('backEdit').onclick=()=>el('finished').close();
function openRegistration(){
 if(location.hash!=='#register')return;
 el('register').click();
 history.replaceState(null,'',location.pathname+location.search);
}
window.addEventListener('hashchange',openRegistration);
openRegistration();
load();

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
