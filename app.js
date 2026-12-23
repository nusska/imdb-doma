import {initializeApp} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,signOut,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,onSnapshot,doc,setDoc,updateDoc,deleteDoc} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
const FB={apiKey:"AIzaSyDucY-VMS8Lht0IY0FkSUsE13KewPSTdCk",authDomain:"imdb-doma.firebaseapp.com",projectId:"imdb-doma",storageBucket:"imdb-doma.firebasestorage.app",messagingSenderId:"603384765431",appId:"1:603384765431:web:c1cf438b3c540c0bd4acf2"};
const TMDB_KEY="70801cd9adde81ed5e85aed37083a5fa";
const NICK={"shepelenkoangelina9@gmail.com":"Ангелочек","clavon03@gmail.com":"Тигрёнок"};
const ALLOWED=["shepelenkoangelina9@gmail.com","clavon03@gmail.com"];
const fbApp=initializeApp(FB);
const auth=getAuth(fbApp);
let fs;try{fs=initializeFirestore(fbApp,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})}catch(e){fs=initializeFirestore(fbApp,{})}

const KINDS=[["movie","Фильмы","Фильм"],["cartoon","Мультфильмы","Мультфильм"],["series","Сериалы","Сериал"],["toon","Мультсериалы","Мультсериал"],["anime","Аниме","Аниме"]];
const GENRES=["Детектив","Триллер","Приключения","Комедия","Драма","Ужасы","Фантастика","Фэнтези","Боевик","Романтика","Криминал","Мистика","Семейный","Исторический","Военный","Мюзикл","Спорт","Биография","Вестерн","Документальный"];
const BAN={all:["all","Всё вместе","Все фильмы, мультики и сериалы в одном месте"],movie:["movie","Фильмы","Плед, подушка и что-нибудь хорошее"],cartoon:["cartoon","Мультфильмы","Для настроения «сказка»"],series:["series","Сериалы","Ещё одну серию… и вот уже доброе утро"],toon:["toon","Мультсериалы","Уютные серии в обнимку"],anime:["anime1","Аниме","Наши любимые герои в полосочку"]};
const GBAN={"Ужасы":["horror","Ужасы","Страшно, но вместе не страшно"],"Мистика":["witch","Мистика","Немного колдовства на вечер"],"Фэнтези":["witch","Фэнтези","Магия, драконы и котики"],"Романтика":["love","Романтика","Про любовь"]};
const kindName=k=>(KINDS.find(x=>x[0]===k)||[,,"Другое"])[2];
const $=i=>document.getElementById(i);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const st={sub:"all",tab:"all",status:"all",q:"",sort:"new",genres:[]};
try{Object.assign(st,JSON.parse(localStorage.getItem("imdbHomeView")||"{}"))}catch(e){}
if(!BAN[st.tab])st.tab="all";
const saveView=()=>{try{localStorage.setItem("imdbHomeView",JSON.stringify(st))}catch(e){}};
let allItems=[],pers=null,items=[],db=null,me=null,myName="",names={},loaded=false,editId=null,delId=null,animeImg="anime"+(1+Math.floor(Math.random()*5));

function toast(t,img){$("toastT").textContent=t;$("toastImg").style.display=img?"block":"none";if(img)$("toastImg").src="st/"+img+".webp";const e=$("toast");e.style.display="flex";clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display="none",2800)}
function avg(it){const v=Object.values(it.r||{}).filter(n=>n>0);return v.length?v.reduce((a,b)=>a+b,0)/v.length:0}

function renderTabs(){
 const cnt=k=>k==="all"?items.length:items.filter(i=>i.k===k).length;
 $("tabs").innerHTML=[["all","Всё"],...KINDS].map(([k,n])=>`<button role="tab" data-k="${k}" aria-selected="${st.tab===k}">${n}<small>${cnt(k)}</small></button>`).join("");
}
function renderGenres(){
 $("genres").innerHTML=GENRES.map(g=>`<button type="button" class="chip" data-g="${g}" aria-pressed="${st.genres.includes(g)}">${g}</button>`).join("")+(st.genres.length?`<button type="button" class="chip" data-g="" aria-pressed="false">Сбросить жанры</button>`:"");
}
function renderBanner(){
 const g=st.genres.find(x=>GBAN[x]);let [img,t,s]=g?GBAN[g]:BAN[st.tab];
 if(!g&&st.tab==="anime")img=animeImg;
 $("banImg").src="st/"+img+".webp";$("banT").textContent=t;
 $("banS").textContent=loaded&&items.length?`${s} · показано ${filtered().length} из ${items.length}`:s;
}
function renderStats(){
 const w=items.filter(i=>i.w),rated=w.map(avg).filter(Boolean);
 const a=rated.length?(rated.reduce((x,y)=>x+y,0)/rated.length).toFixed(1):"–";
 $("stats").innerHTML=[[items.length-w.length,"хотим"],[w.length,pers?"посмотрел"+sfx():"посмотрели"],[a,"ср. оценка"]].map(([b,s],i)=>i===2?`<button type="button" class="statBtn" id="statAvg" title="Подробнее"><b>${b}</b><span>${s} ›</span></button>`:`<div><b>${b}</b><span>${s}</span></div>`).join("");
}
function filtered(){
 const q=st.q.trim().toLowerCase();
 let l=items.filter(i=>(st.tab==="all"||i.k===st.tab)&&(st.tab!=="anime"||st.sub==="all"||(st.sub==="s"?i.s>0:!i.s))&&(st.status==="all"||(st.status==="rate"?(i.w&&Object.values(i.r||{}).filter(v=>v>0).length<2):st.status==="done"?i.w:!i.w))&&(!st.genres.length||st.genres.every(g=>(i.g||[]).includes(g)))&&(!q||(i.t+" "+(i.o||"")+" "+(i.n||"")).toLowerCase().includes(q)));
 const by={new:(a,b)=>(a.t===b.t&&a.s&&b.s)?a.s-b.s:(b.at||0)-(a.at||0),name:(a,b)=>a.t.localeCompare(b.t,"ru")||(a.s||0)-(b.s||0),rate:(a,b)=>avg(b)-avg(a)||(b.at||0)-(a.at||0),year:(a,b)=>(+b.y||0)-(+a.y||0)};
 return l.sort(by[st.sort]||by.new);
}
function personName(id){if(id===me)return"Я";const nk=Object.values(NICK);if(nk.includes(myName))return nk.find(n=>n!==myName);return names[id]||"Второй"}
function rateRow(it,uid,label){
 const v=(it.r||{})[uid]||0,mine=uid===me;
 return `<div class="rate"><span class="who" title="${esc(label)}">${esc(label)}</span><div class="dots" ${mine?"":'aria-disabled="true"'} role="group" aria-label="Оценка: ${esc(label)}">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" ${mine?`data-rate="${n}"`:"disabled"} class="${n<=v?"on":""}" aria-label="${n} из 10">${n}</button>`).join("")}</div></div>`;
}
const GRADS=[["#5b1033","#7b4bc4"],["#178a66","#5fe3b8"],["#7b4bc4","#e6a3d8"],["#3a1352","#a3164a"],["#1f6b4f","#7b4bc4"],["#a3164a","#f08bb0"]];
const KST={movie:"movie",cartoon:"cartoon",series:"series",toon:"toon",anime:"anime1"};
const okP=p=>typeof p==="string"&&p.length<400000&&(/^https:\/\/[^\s"'<>]+$/.test(p)||/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(p));
function cover(it){
 if(okP(it.p))return `<div class="cov"><img src="${esc(it.p)}" alt="Обложка: ${esc(it.t)}" loading="lazy" referrerpolicy="no-referrer">${it.s?`<span class="sb">${it.s} сезон</span>`:""}</div>`;
 let h=0;for(const c of it.t)h=(h*31+c.charCodeAt(0))>>>0;const g=GRADS[h%GRADS.length];
 return `<div class="cov auto" style="background:linear-gradient(160deg,${g[0]},${g[1]})"><img src="st/${KST[it.k]||"movie"}.webp" alt=""><i>${esc(it.y||kindName(it.k))}</i><b>${esc(it.t)}</b>${it.s?`<span class="sb">${it.s} сезон</span>`:""}</div>`;
}
function card(it){
 const a=avg(it);
 const badge=a>=9?`<img src="st/meh.webp" alt="PBBBTH!" title="PBBBTH!" width="46" height="40">`:(a&&a<=3?`<img src="st/fire.webp" alt="Бесит!" title="Бесит!" width="46" height="53">`:"");
 const others=Object.keys(it.r||{}).filter(u=>u!==me&&it.r[u]>0);
 const rates=it.w?`<div class="rates">${me?rateRow(it,me,"Моя оценка"):""}${others.map(u=>rateRow(it,u,personName(u))).join("")}</div>`:"";
 return `<article class="card ${it.w?"w":""}" data-id="${esc(it.id)}">${cover(it)}<div class="cb">
 <div class="ch"><div><div class="kind">${esc(it.k==="anime"?(it.s?"Аниме-сериал":"Аниме-фильм"):kindName(it.k))}${it.w?` · <span class="ok">${pers?"посмотрел"+sfx():"посмотрели"}</span>`:""}</div><h3>${esc(it.t)}${it.s?` <span class="ssn">· ${it.s} сезон</span>`:""}</h3><div class="meta">${esc([it.o&&it.o!==it.t?it.o:"",it.y].filter(Boolean).join(" · "))}</div></div>
 ${a?`<button type="button" class="avg" data-act="avg" title="Кто как оценил">${badge}<b>${a.toFixed(1).replace(/\.0$/,"")}</b><span>из 10</span></button>`:""}</div>
 ${(it.g||[]).length?`<div class="tags">${it.g.map(g=>`<span>${esc(g)}</span>`).join("")}</div>`:""}
 ${it.n?`<p class="cn">${esc(it.n)}</p>`:""}
 ${rates}
 <div class="cf">${it.w?`<button type="button" class="btn unwatch" data-act="unwatch">Вернуть в «хотим»</button>`:`<button type="button" class="btn watch" data-act="watch">${pers?"Посмотрел"+sfx():"Посмотрели"} ✓</button>`}${it.own?`<button type="button" class="btn small toCommon" data-act="common">→ В общий список</button>`:""}
 ${it.s?`<button type="button" class="btn small" data-act="next">+ ${it.s+1} сезон</button>`:it.col>0?`<button type="button" class="btn small" data-act="col">+ след. часть</button>`:""}<button type="button" class="btn small" data-act="edit">Изменить</button><button type="button" class="btn small" data-act="del">Удалить</button></div>
 </div></article>`;
}
function renderGrid(){
 renderBanner();
 if(!loaded){$("grid").innerHTML=`<div class="empty"><img src="st/load.webp" alt="Тигрёнок делает котику массаж" width="276" height="248"><b>Разминаемся…</b>Загружаем ваш список</div>`;return}
 const l=filtered();
 $("grid").innerHTML=l.length?l.map(card).join(""):items.length
  ?`<div class="empty"><img src="st/none.webp" alt="Тигрёнок утешает котика" width="316" height="232"><b>Ничего не нашлось</b>Попробуйте другой раздел или сбросьте фильтры.</div>`
  :`<div class="empty"><img src="st/empty.webp" alt="Котик просит внимания" width="336" height="318"><b>Тут пока пусто</b>Нажмите «+ Добавить», чтобы внести первый фильм или сериал.</div>`;
}
function resolveNames(){for(const it of allItems)for(const [u,n] of Object.entries(it.nm||{}))if(u!==me&&n)names[u]=String(n).slice(0,30)}
function renderAll(){renderTabs();renderSub();renderGenres();renderStats();renderGrid();$("q").value=st.q;$("sort").value=st.sort;document.querySelectorAll("#seg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.s===st.status))}

/* filters */
$("tabs").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;st.tab=b.dataset.k;saveView();renderTabs();renderSub();renderGrid()});
function renderSub(){$("sub").hidden=st.tab!=="anime";const an=items.filter(i=>i.k==="anime");const c={all:an.length,f:an.filter(i=>!i.s).length,s:an.filter(i=>i.s>0).length};document.querySelectorAll("#sub button").forEach(b=>{b.setAttribute("aria-pressed",b.dataset.u===st.sub);b.dataset.c=c[b.dataset.u]})}
$("sub").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;st.sub=b.dataset.u;renderSub();renderGrid()});
$("genres").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const g=b.dataset.g;st.genres=g?(st.genres.includes(g)?st.genres.filter(x=>x!==g):[...st.genres,g]):[];saveView();renderGenres();renderGrid()});
$("seg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;st.status=b.dataset.s;saveView();renderAll()});
$("q").addEventListener("input",e=>{st.q=e.target.value;saveView();renderGrid()});
$("sort").addEventListener("change",e=>{st.sort=e.target.value;saveView();renderGrid()});

/* form */
$("fKind").innerHTML=KINDS.map(k=>`<option value="${k[0]}">${k[2]}</option>`).join("");
$("fGenres").innerHTML=GENRES.map(g=>`<button type="button" class="chip" data-g="${g}" aria-pressed="false">${g}</button>`).join("");
$("fGenres").addEventListener("click",e=>{const b=e.target.closest("button");if(b)b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true")});
const setGenres=gs=>$("fGenres").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",gs.includes(b.dataset.g)));
let formOwn=null,formMv=-1,tmdb=null,poster="",orig="",sTimer=null,sCtl=null,lastQ="",sugg=[];const sCache={};
function abortS(){clearTimeout(sTimer);if(sCtl)sCtl.abort();sCtl=null}
function openForm(it){
 fillList(it?(it._new?(it.own||curOwn()):it.own):curOwn());formOwn=it&&!it._new?(it.own||""):null;
 editId=it&&!it._new?it.id:null;orig=it?(it.o||""):"";tmdb=it&&it.tm?{id:it.tm,tv:true}:it&&it.mv?{id:it.mv,tv:false}:null;formMv=it&&!it._new?(it.mv||0):-1;$("fSeason").value=it&&it.s?it.s:"";
 $("fTitle").textContent=it&&!it._new?"Изменить":"Добавить";
 $("fName").value=it?it.t:"";$("fYear").value=it?(it.y||""):"";$("fNote").value=it?(it.n||""):"";
 $("fKind").value=it?it.k:(st.tab!=="all"?st.tab:"movie");
 setGenres(it?(it.g||[]):[]);poster=it?(it.p||""):"";renderCov();seasonVis();
 $("sugg").innerHTML="";lastQ=it?it.t:"";
 $("dlg").showModal();$("fName").focus();
}
$("addBtn").addEventListener("click",()=>openForm(null));
$("fCancel").addEventListener("click",()=>{abortS();$("dlg").close()});

/* autosuggest via TMDB */
const TG={28:["Боевик"],12:["Приключения"],35:["Комедия"],80:["Криминал"],99:["Документальный"],18:["Драма"],10751:["Семейный"],14:["Фэнтези"],36:["Исторический"],27:["Ужасы"],10402:["Мюзикл"],9648:["Детектив"],10749:["Романтика"],878:["Фантастика"],53:["Триллер"],10752:["Военный"],37:["Вестерн"],10759:["Боевик","Приключения"],10765:["Фантастика","Фэнтези"],10768:["Военный"],10762:["Семейный"]};
const IMG="https://image.tmdb.org/t/p/";
function hint(t){$("sugg").innerHTML=`<div class="hint">${esc(t)}</div>`}
function showSugg(list){
 sugg=list;
 if(!list.length){hint("Ничего не нашлось, можно заполнить вручную");return}
 $("sugg").innerHTML=`<div class="hint">Может, это:</div>`+list.map((s,i)=>`<button type="button" data-i="${i}">${s.poster?`<img src="${esc(IMG+"w92"+s.poster)}" alt="" loading="lazy">`:'<span class="np"></span>'}<b>${esc(s.title)}${s.year?" ("+esc(s.year)+")":""}</b><span>${esc([kindName(s.kind),s.original&&s.original!==s.title?s.original:"",(s.genres||[]).join(", ")].filter(Boolean).join(" · "))}</span></button>`).join("");
}
function mapT(x){
 const tv=x.media_type==="tv",gids=Array.isArray(x.genre_ids)?x.genre_ids:[],anim=gids.includes(16);
 const kind=anim&&x.original_language==="ja"?"anime":anim?(tv?"toon":"cartoon"):(tv?"series":"movie");
 const genres=[...new Set(gids.flatMap(g=>TG[g]||[]))].filter(g=>GENRES.includes(g)).slice(0,4);
 const p=typeof x.poster_path==="string"&&/^\/[A-Za-z0-9_.-]+$/.test(x.poster_path)?x.poster_path:"";
 const ov=String(x.overview||"");const about=ov.length>220?ov.slice(0,ov.lastIndexOf(" ",217))+"…":ov;
 return{tid:+x.id||0,tv,title:String((tv?x.name:x.title)||"").slice(0,200),original:String((tv?x.original_name:x.original_title)||"").slice(0,200),year:String((tv?x.first_air_date:x.release_date)||"").slice(0,4).replace(/\D/g,""),kind,genres,about,poster:p,pop:+x.popularity||0};
}
async function suggest(q){
 if(sCache[q]){showSugg(sCache[q]);return}
 if(sCtl)sCtl.abort();const ctl=new AbortController();sCtl=ctl;
 hint("Ищу в TMDB…");
 try{
  const u="https://api.themoviedb.org/3/search/multi?include_adult=false&language=ru-RU&page=1&api_key="+TMDB_KEY+"&query="+encodeURIComponent(q);
  const r=await fetch(u,{signal:ctl.signal});if(!r.ok)throw new Error("http "+r.status);
  const j=await r.json();
  const list=(j.results||[]).filter(x=>x.media_type==="movie"||x.media_type==="tv").map(mapT).filter(x=>x.title).slice(0,6);
  sCache[q]=list;if(sCtl===ctl&&$("fName").value.trim()===q)showSugg(list);
 }catch(err){
  if(err&&err.name==="AbortError")return;
  if(sCtl===ctl)hint("TMDB не отвечает. Можно заполнить вручную");
 }finally{if(sCtl===ctl)sCtl=null}
}
$("fName").addEventListener("input",()=>{
 clearTimeout(sTimer);
 const q=$("fName").value.trim();
 if(q.length<2){$("sugg").innerHTML="";return}
 if(q===lastQ)return;
 sTimer=setTimeout(()=>{lastQ=q;suggest(q)},450);
});
$("sugg").addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;const s=sugg[+b.dataset.i];if(!s)return;
 abortS();$("fName").value=s.title;lastQ=s.title;orig=s.original||"";
 if(s.year)$("fYear").value=s.year;$("fKind").value=s.kind;setGenres(s.genres);
 if(!$("fNote").value.trim()&&s.about)$("fNote").value=s.about;
 if(s.poster)poster=IMG+"w342"+s.poster;
 tmdb=s.tid?{id:s.tid,tv:!!s.tv}:null;
 $("sugg").innerHTML="";renderCov();seasonVis();if(s.tv&&$("fSeason").value)loadSeason();
});

let upBusy=false;
function renderCov(){
 const t=$("fName").value.trim()||"Название",k=$("fKind").value;
 $("fCov").outerHTML=cover({t,k,y:$("fYear").value,p:poster}).replace('class="cov','id="fCov" class="cov');
 $("fGl").href="https://www.google.com/search?tbm=isch&q="+encodeURIComponent(($("fName").value.trim()||"фильм")+" "+($("fYear").value||"")+" постер");
 $("fRm").hidden=!poster;
 $("fAdapt").hidden=!(tmdb&&tmdb.id);
}
async function shrink(file){
 const bmp=await createImageBitmap(file);const sc=Math.min(1,360/Math.max(bmp.width,bmp.height));
 const c=document.createElement("canvas");c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);
 c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
 return await new Promise(r=>c.toBlob(b=>r(b||file),"image/webp",.8));
}
async function uploadCover(file){
 if(!file||!/^image\//.test(file.type))return;
 upBusy=true;$("fCovS").textContent="Обрабатываю картинку…";
 try{const b=await shrink(file);const d=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(b)});
  if(okP(d)&&d.length<350000){poster=d;$("fCovS").textContent="Обложка добавлена"}else $("fCovS").textContent="Картинка слишком большая или в неподходящем формате";
 }catch(err){$("fCovS").textContent="Не получилось открыть картинку"}
 upBusy=false;renderCov();
}
$("fUrlOk").addEventListener("click",()=>{const v=$("fUrl").value.trim();if(/^https:\/\//.test(v)&&okP(v)){poster=v;$("fUrl").value="";$("fCovS").textContent="Обложка по ссылке добавлена";renderCov()}else $("fCovS").textContent="Нужна ссылка, начинающаяся с https://"});
$("fUp").addEventListener("click",()=>$("fFile").click());
$("fFile").addEventListener("change",e=>{const f=e.target.files&&e.target.files[0];e.target.value="";uploadCover(f)});
$("fRm").addEventListener("click",()=>{poster="";renderCov()});
$("dlg").addEventListener("paste",e=>{const f=[...(e.clipboardData&&e.clipboardData.files||[])].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();uploadCover(f)}});
$("dlg").addEventListener("dragover",e=>e.preventDefault());
$("dlg").addEventListener("drop",e=>{const f=[...(e.dataTransfer&&e.dataTransfer.files||[])].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();uploadCover(f)}});
["fName","fYear"].forEach(i=>$(i).addEventListener("input",()=>{if(!poster)renderCov()}));
$("fKind").addEventListener("change",()=>{if(!poster)renderCov();seasonVis()});
const TVK=["series","toon","anime"];
function seasonVis(){const on=TVK.includes($("fKind").value);$("fSeasonL").hidden=!on;$("fSeasonS").hidden=!on}
let seasonCtl=null;
async function loadSeason(){const n=+$("fSeason").value;if(!tmdb||!tmdb.tv||!tmdb.id||!(n>0))return;if(seasonCtl)seasonCtl.abort();const ctl=new AbortController();seasonCtl=ctl;
 try{const r=await fetch("https://api.themoviedb.org/3/tv/"+tmdb.id+"/season/"+n+"?language=ru-RU&api_key="+TMDB_KEY,{signal:ctl.signal});if(!r.ok){$("fCovS").textContent="В TMDB нет такого сезона, обложку можно добавить вручную";return}const j=await r.json();
  if(typeof j.poster_path==="string"&&/^\/[A-Za-z0-9_.-]+$/.test(j.poster_path)){poster=IMG+"w342"+j.poster_path;$("fCovS").textContent="Обложка сезона подставлена";renderCov()}
  const y=String(j.air_date||"").slice(0,4);if(/^\d{4}$/.test(y))$("fYear").value=y;
 }catch(e){}}
$("fSeason").addEventListener("change",loadSeason);
function needDb(){if(!db){toast("Нет связи с базой, попробуйте позже");return false}return true}

$("form").addEventListener("submit",async e=>{
 e.preventDefault();
 const t=$("fName").value.trim();if(!t)return;
 if(!needDb())return;abortS();
 const y=$("fYear").value.replace(/\D/g,"").slice(0,4);
 if(upBusy){toast("Подождите, картинка ещё загружается");$("fSave").disabled=false;return}
 const sn=TVK.includes($("fKind").value)?Math.max(0,Math.min(99,parseInt($("fSeason").value,10)||0)):0;
 const mvId=tmdb&&!tmdb.tv?tmdb.id:0;const ownSel=$("fList").value;
 const data={s:sn,tm:tmdb&&tmdb.tv?tmdb.id:0,mv:mvId,...(mvId!==formMv?{col:0}:{}),p:poster,t,o:orig,y,k:$("fKind").value,n:$("fNote").value.trim(),g:[...$("fGenres").querySelectorAll('button[aria-pressed="true"]')].map(b=>b.dataset.g)};
 $("fSave").disabled=true;
 try{
  if(editId){if(formOwn!==null&&ownSel!==formOwn){data.own=ownSel;data.fx={by:me,nm:myName,from:formOwn,to:ownSel,at:Date.now()}}await updateDoc(doc(fs,"titles",editId),data)}
  else{const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);await setDoc(doc(fs,"titles",id),{...data,...(ownSel?{own:ownSel}:{}),w:false,r:{},nm:{[me]:myName},by:me||"",at:Date.now()})}
  $("dlg").close();toast(editId?"Сохранено":"Добавлено в список");
 }catch(err){toast("Не удалось сохранить")}
 $("fSave").disabled=false;
});

$("grid").addEventListener("click",async e=>{
 const b=e.target.closest("button");if(!b)return;
 const cardEl=b.closest(".card");const id=cardEl&&cardEl.dataset.id;const it=items.find(i=>i.id===id);if(!it)return;
 if(b.dataset.rate){
  if(!needDb()||!me)return;const n=+b.dataset.rate;const r={...(it.r||{})};r[me]=r[me]===n?0:n;
  try{await updateDoc(doc(fs,"titles",id),{r,["nm."+me]:myName})}catch(err){toast("Не удалось сохранить оценку")}
  return;
 }
 const act=b.dataset.act;
 if(act==="avg")return showAvgTitle(it);
 if(act==="edit")return openForm(it);
 if(act==="common"){if(!needDb())return;try{await updateDoc(doc(fs,"titles",id),{own:"",fx:{by:me,nm:myName,from:it.own,to:"",at:Date.now()},at:Date.now()});toast("«"+it.t+"» теперь в общем списке")}catch(e){toast("Не удалось перенести")}return}
 if(act==="col")return showCol(it);
 if(act==="next"){openForm({...it,_new:true,s:it.s+1,n:"",y:"",w:false,r:{}});if(it.tm)loadSeason();return}
 if(act==="del"){delId=id;$("delText").textContent=`«${it.t}» исчезнет из списка у вас обоих.`;$("dlgDel").showModal();return}
 if(act==="watch"||act==="unwatch"){
  if(!needDb())return;
  try{await updateDoc(doc(fs,"titles",id),{w:act==="watch",wa:act==="watch"?Date.now():0});if(act==="watch")toast(pers?"Посмотрел"+sfx()+"! Теперь оценка":"Посмотрели! Теперь ставьте оценку","watched")}catch(err){toast("Не удалось сохранить")}
 }
});
$("delNo").addEventListener("click",()=>$("dlgDel").close());
$("delYes").addEventListener("click",async()=>{if(!needDb())return;try{await deleteDoc(doc(fs,"titles",delId));toast("Удалено")}catch(e){toast("Не удалось удалить")}$("dlgDel").close()});

/* randomizer */
const rs={kinds:KINDS.map(k=>k[0]),genre:"",watched:false};
try{Object.assign(rs,JSON.parse(localStorage.getItem("imdbHomeRnd")||"{}"))}catch(e){}
const saveR=()=>{try{localStorage.setItem("imdbHomeRnd",JSON.stringify(rs))}catch(e){}};
$("rGenre").innerHTML=`<option value="">Любой жанр</option>`+GENRES.map(g=>`<option>${g}</option>`).join("");
function renderR(){
 $("rKinds").innerHTML=KINDS.map(k=>`<button type="button" class="chip" data-k="${k[0]}" aria-pressed="${rs.kinds.includes(k[0])}">${k[1]}</button>`).join("");
 $("rGenre").value=rs.genre;$("rWatched").checked=rs.watched;
}
function pickRandom(){
 const pool=items.filter(i=>rs.kinds.includes(i.k)&&(rs.watched||!i.w)&&(!rs.genre||(i.g||[]).includes(rs.genre)));
 $("rEmpty").hidden=!!pool.length;$("rRes").hidden=!pool.length;
 if(!pool.length)return;
 let it=pool[Math.floor(Math.random()*pool.length)];
 if(pool.length>1&&$("rndName").textContent.startsWith(it.t))it=pool.find(x=>x!==it&&x.t!==it.t)||it;
 $("rndName").textContent=it.t+(it.s?" · "+it.s+" сезон":"");
 $("rndMeta").textContent=[kindName(it.k),it.y,(it.g||[]).join(", ")].filter(Boolean).join(" · ");
}
$("rKinds").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const k=b.dataset.k;rs.kinds=rs.kinds.includes(k)?rs.kinds.filter(x=>x!==k):[...rs.kinds,k];saveR();renderR();$("rRes").hidden=true;$("rEmpty").hidden=true});
$("rAll").addEventListener("click",()=>{rs.kinds=KINDS.map(k=>k[0]);rs.genre="";saveR();renderR();pickRandom()});
$("rGenre").addEventListener("change",e=>{rs.genre=e.target.value;saveR()});
$("rWatched").addEventListener("change",e=>{rs.watched=e.target.checked;saveR()});
$("rnd").addEventListener("click",()=>{renderR();$("rRes").hidden=true;$("rEmpty").hidden=true;$("rndName").textContent="";$("dlgRnd").showModal()});
$("rndAgain").addEventListener("click",pickRandom);
$("rndOk").addEventListener("click",()=>$("dlgRnd").close());

renderAll();

/* auth + data */
const isAllowed=u=>u&&ALLOWED.includes((u.email||"").toLowerCase());
let unsub=null;
function showLogin(msg,verify){$("app").hidden=true;$("login").hidden=false;$("lgErr").textContent=msg||"";$("lgVerify").hidden=!verify;$("lgOut").hidden=!auth.currentUser}
function errText(e){const c=e&&e.code||"";return({"auth/invalid-credential":"Неверная почта или пароль","auth/wrong-password":"Неверный пароль","auth/user-not-found":"Такого аккаунта нет, создайте его","auth/email-already-in-use":"Аккаунт уже есть, нажмите «Войти»","auth/weak-password":"Пароль слишком короткий","auth/invalid-email":"Проверьте адрес почты","auth/popup-closed-by-user":"Окно входа закрыто","auth/network-request-failed":"Нет интернета","auth/unauthorized-domain":"Этот адрес сайта ещё не разрешён в Firebase","auth/too-many-requests":"Слишком много попыток, подождите немного"})[c]||"Не получилось войти ("+c+")"}
$("lgGoogle").addEventListener("click",async()=>{$("lgErr").textContent="";const p=new GoogleAuthProvider();p.setCustomParameters({prompt:"select_account"});try{await signInWithPopup(auth,p)}catch(e){if(e&&(e.code==="auth/popup-blocked"||e.code==="auth/operation-not-supported-in-this-environment")){$("lgErr").textContent="Этот браузер не умеет входить через Google. Откройте ссылку в Safari или Chrome (не внутри другого приложения) или войдите по почте ниже.";try{navigator.clipboard.writeText(location.href)}catch(_){}return}$("lgErr").textContent=errText(e)}});
getRedirectResult(auth).catch(e=>{$("lgErr").textContent=errText(e)});
const creds=()=>[$("lgEmail").value.trim().toLowerCase(),$("lgPass").value];
$("lgIn").addEventListener("click",async()=>{const [e,p]=creds();if(!ALLOWED.includes(e)){$("lgErr").textContent="Этот адрес не в списке. Вход только для двоих.";return}try{await signInWithEmailAndPassword(auth,e,p)}catch(x){$("lgErr").textContent=errText(x)}});
$("lgUp").addEventListener("click",async()=>{const [e,p]=creds();if(!ALLOWED.includes(e)){$("lgErr").textContent="Этот адрес не в списке. Вход только для двоих.";return}try{const c=await createUserWithEmailAndPassword(auth,e,p);await sendEmailVerification(c.user)}catch(x){$("lgErr").textContent=errText(x)}});
$("lgReset").addEventListener("click",async()=>{const [e]=creds();if(!e){$("lgErr").textContent="Введите почту, и я пришлю ссылку для нового пароля";return}try{await sendPasswordResetEmail(auth,e);$("lgErr").textContent="Письмо отправлено"}catch(x){$("lgErr").textContent=errText(x)}});
$("lgResend").addEventListener("click",async()=>{try{await sendEmailVerification(auth.currentUser);$("lgErr").textContent="Отправила ещё раз"}catch(x){$("lgErr").textContent=errText(x)}});
$("lgDone").addEventListener("click",async()=>{try{await auth.currentUser.reload();await auth.currentUser.getIdToken(true);start(auth.currentUser)}catch(x){$("lgErr").textContent=errText(x)}});
$("lgOut").addEventListener("click",()=>signOut(auth));
$("logout").addEventListener("click",()=>signOut(auth));
function start(u){
 if(!u){if(unsub){unsub();unsub=null}showLogin("");return}
 if(!isAllowed(u)){showLogin("Аккаунт "+(u.email||"")+" не в списке. Войдите с другим.");return}
 if(!u.emailVerified){showLogin("",true);return}
 me=u.uid;myName=NICK[(u.email||"").toLowerCase()]||(u.displayName||u.email.split("@")[0]).split(" ")[0];db=fs;
 $("meName").textContent="Вы вошли как "+myName;
 $("login").hidden=true;$("app").hidden=false;
 if(unsub)return;
 $("status").textContent="Загружаем список…";
 unsub=onSnapshot(collection(fs,"titles"),snap=>{
  loaded=true;
  allItems=snap.docs.map(d=>{const x=d.data()||{};return{id:d.id,t:String(x.t||""),o:x.o?String(x.o):"",y:x.y?String(x.y):"",k:KINDS.some(k=>k[0]===x.k)?x.k:"movie",n:x.n?String(x.n):"",g:Array.isArray(x.g)?x.g.map(v=>v==="Мелодрама"?"Романтика":String(v)):[],w:!!x.w,wa:x.wa||0,r:(x.r&&typeof x.r==="object")?x.r:{},nm:(x.nm&&typeof x.nm==="object")?x.nm:{},by:x.by||"",at:x.at||0,s:Math.max(0,parseInt(x.s,10)||0),own:x.own?String(x.own):"",fx:(x.fx&&typeof x.fx==="object")?x.fx:null,tm:Math.max(0,parseInt(x.tm,10)||0),mv:Math.max(0,parseInt(x.mv,10)||0),col:parseInt(x.col,10)||0,p:okP(x.p)?x.p:""}}).filter(i=>i.t);applyView();checkFx();
  $("status").textContent=snap.metadata.fromCache?"Без интернета: показываю сохранённое":"Синхронизировано: изменения сразу видны вам обоим";
  resolveNames();renderAll();colQueue();
 },err=>{$("status").textContent=err&&err.code==="permission-denied"?"Нет доступа к базе":"Не удалось загрузить список";});
}
onAuthStateChanged(auth,start);
if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));

/* ===== Догадки ===== */
const revealed=new Set();let theories=[],thUnsub=null,msgs=[],msgUnsub=null,curTh=null;
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function thShow(on){$("theo").hidden=!on;document.querySelector("main").hidden=on;$("tabs").hidden=on;if(on){thList();window.scrollTo(0,0)}else thClose()}
function thSub(){
 if(thUnsub)return;
 thUnsub=onSnapshot(collection(fs,"theories"),snap=>{
  theories=snap.docs.map(d=>{const x=d.data()||{};return{id:d.id,t:String(x.t||""),done:!!x.done,at:x.at||0,sc:x.sc&&typeof x.sc==="object"?x.sc:{},nm:x.nm&&typeof x.nm==="object"?x.nm:{}}}).sort((a,b)=>(a.done-b.done)||(b.at-a.at));
  for(const t of theories)for(const [u,n] of Object.entries(t.nm))if(u!==me&&n)names[u]=String(n).slice(0,30);
  renderBoards();if(curTh)renderBoardHead();
 },()=>{$("thBoards").innerHTML='<p class="meta">Не получилось загрузить догадки</p>'});
}
function thList(){thSub();$("thList").hidden=false;$("thBoard").hidden=true;$("thTitles").innerHTML=[...new Set(items.map(i=>i.t))].sort((a,b)=>a.localeCompare(b,"ru")).map(t=>`<option value="${esc(t)}">`).join("");renderBoards()}
function scoreLine(sc){const e=Object.entries(sc);if(!e.length)return"";return e.map(([u,v])=>`${personName(u)}: ${v[0]} из ${v[1]}`).join(" · ")}
function renderBoards(){
 const b=$("thBoards");
 if(!theories.length){b.innerHTML='<p class="meta">Пока нет ни одной странички. Создайте первую!</p>';return}
 b.innerHTML=theories.map(t=>`<button type="button" class="thCard" data-th="${esc(t.id)}"><span class="tag${t.done?" done":""}">${t.done?"Досмотрели":"Смотрим"}</span><b>${esc(t.t)}</b><span>${esc(t.done?scoreLine(t.sc):"Пишите догадки по ходу просмотра")}</span></button>`).join("");
}
$("theoBtn").addEventListener("click",()=>thShow(true));
$("thBack").addEventListener("click",()=>thShow(false));
$("thBack2").addEventListener("click",()=>{thClose();thList()});
$("thBoards").addEventListener("click",e=>{const c=e.target.closest("[data-th]");if(c)thOpen(c.dataset.th)});
$("thNew").addEventListener("submit",async e=>{
 e.preventDefault();const t=$("thName").value.trim().slice(0,120);if(!t)return;
 const ex=theories.find(x=>x.t.toLowerCase()===t.toLowerCase()&&!x.done);if(ex){$("thName").value="";thOpen(ex.id);return}
 const id=newId();
 try{await setDoc(doc(fs,"theories",id),{t,done:false,at:Date.now(),by:me,sc:{},nm:{[me]:myName}});$("thName").value="";thOpen(id)}catch(x){toast("Не получилось создать страничку")}
});
function thClose(){if(msgUnsub){msgUnsub();msgUnsub=null}curTh=null;msgs=[]}
function thOpen(id){
 thClose();curTh=id;$("thList").hidden=true;$("thBoard").hidden=false;$("chat").innerHTML='<p class="empty">Загружаем…</p>';renderBoardHead();
 msgUnsub=onSnapshot(collection(fs,"theories",id,"m"),snap=>{
  msgs=snap.docs.map(d=>{const x=d.data()||{};return{id:d.id,u:String(x.u||""),nm:String(x.nm||""),x:String(x.x||""),sp:!!x.sp,v:x.v===true?true:x.v===false?false:null,at:x.at||0}}).sort((a,b)=>a.at-b.at);
  for(const m of msgs)if(m.u!==me&&m.nm)names[m.u]=m.nm.slice(0,30);
  renderChat();renderBoardHead();
 },()=>{$("chat").innerHTML='<p class="empty">Не получилось загрузить чат</p>'});
}
function tally(){const sc={};for(const m of msgs){const s=sc[m.u]||(sc[m.u]=[0,0]);s[1]++;if(m.v===true)s[0]++}return sc}
function renderBoardHead(){
 const t=theories.find(x=>x.id===curTh);if(!t)return;
 $("thTitle").textContent=t.t;
 const sc=t.done?t.sc:tally();
 const ppl=Object.entries(sc);
 let h=ppl.map(([u,v])=>`<div><b>${v[0]}</b>из ${v[1]} угадал${u===me?"и вы":"(а) "+esc(personName(u))}</div>`).join("");
 if(t.done&&ppl.length){
  const best=Math.max(...ppl.map(p=>p[1][0]));const win=ppl.filter(p=>p[1][0]===best);
  const txt=best===0?"Никто не угадал. Сценаристы вас перехитрили!":win.length>1?"Ничья! Вы угадали одинаково 💞":(win[0][0]===me?"Вы победили! 🏆":esc(personName(win[0][0]))+" победил(а)! 🏆");
  h=`<div class="thWin"><img src="st/${best===0?"none":"rnd"}.webp" alt="" width="72" height="72">${txt}</div>`+h;
 }
 $("thScore").innerHTML=h||'<div>Догадок пока нет</div>';
 $("thDone").textContent=t.done?"Вернуть в «Смотрим»":"Досмотрели!";
 $("chatIn").hidden=t.done;
}
function renderChat(){
 const c=$("chat"),t=theories.find(x=>x.id===curTh);
 if(!msgs.length){c.innerHTML='<p class="empty">Напишите первую догадку: кто убийца, кто с кем будет, чем всё закончится…</p>';return}
 const atEnd=c.scrollHeight-c.scrollTop-c.clientHeight<60;
 c.innerHTML=msgs.map(m=>`<div class="msg${m.u===me?" mine":""}${m.v===true?" yes":m.v===false?" no":""}"><div class="who">${m.u===me?"Я":esc(personName(m.u)||m.nm)}</div>${m.sp&&!revealed.has(m.id)?`<p class="spoil" role="button" tabindex="0" data-sp="${esc(m.id)}" >🙈 Спойлер. Нажмите, чтобы показать</p>`:`<p>${esc(m.x)}</p>`}<div class="vb">${m.v===null?"Сбылось?":m.v?"Сбылось":"Не сбылось"} <button type="button" class="y" data-v="1" data-m="${esc(m.id)}" aria-pressed="${m.v===true}" aria-label="Сбылось">✓</button><button type="button" class="n" data-v="0" data-m="${esc(m.id)}" aria-pressed="${m.v===false}" aria-label="Не сбылось">✗</button>${m.u===me?`<button type="button" data-tsp="${esc(m.id)}" aria-label="${m.sp?"Убрать скрытие":"Скрыть как спойлер"}">${m.sp?"👁":"🙈"}</button>`:""}${m.u===me&&!(t&&t.done)?`<button type="button" data-del="${esc(m.id)}" aria-label="Удалить догадку">🗑</button>`:""}</div></div>`).join("");
 if(atEnd)c.scrollTop=c.scrollHeight;
}
$("chat").addEventListener("click",async e=>{
 const sp=e.target.closest("[data-sp]");if(sp){revealed.add(sp.dataset.sp);renderChat();return}
 const ts=e.target.closest("[data-tsp]");if(ts){const m=msgs.find(x=>x.id===ts.dataset.tsp);if(m)try{await updateDoc(doc(fs,"theories",curTh,"m",m.id),{sp:!m.sp})}catch(x){toast("Не получилось")}return}
 const d=e.target.closest("[data-del]");if(d){try{await deleteDoc(doc(fs,"theories",curTh,"m",d.dataset.del))}catch(x){toast("Не получилось удалить")}return}
 const b=e.target.closest("[data-v]");if(!b)return;const m=msgs.find(x=>x.id===b.dataset.m);if(!m)return;
 const want=b.dataset.v==="1";const v=m.v===want?null:want;
 try{await updateDoc(doc(fs,"theories",curTh,"m",m.id),{v})}catch(x){toast("Не получилось отметить")}
});
$("chatIn").addEventListener("submit",async e=>{
 e.preventDefault();const x=$("chatTx").value.trim().slice(0,600);if(!x||!curTh)return;
 $("chatTx").value="";
 try{await setDoc(doc(fs,"theories",curTh,"m",newId()),{u:me,nm:myName,x,sp:$("chatSp").checked,v:null,at:Date.now()});$("chatSp").checked=false;const c=$("chat");c.scrollTop=c.scrollHeight}catch(err){$("chatTx").value=x;toast("Не отправилось, попробуйте ещё раз")}
});
$("chatTx").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();$("chatIn").requestSubmit()}});
$("thDone").addEventListener("click",async()=>{
 const t=theories.find(x=>x.id===curTh);if(!t)return;
 try{
  if(t.done)await updateDoc(doc(fs,"theories",curTh),{done:false});
  else{const sc=tally();const unmarked=msgs.filter(m=>m.v===null).length;
   if(unmarked&&!confirm(`Ещё ${unmarked} догадок без отметки. Они посчитаются как не сбывшиеся. Подвести итоги?`))return;
   await updateDoc(doc(fs,"theories",curTh),{done:true,sc,doneAt:Date.now(),["nm."+me]:myName});}
 }catch(x){toast("Не получилось сохранить")}
});
$("thDel").addEventListener("click",async()=>{
 const t=theories.find(x=>x.id===curTh);if(!t||!confirm(`Удалить страничку «${t.t}» вместе со всеми догадками у вас обоих?`))return;
 const id=curTh,ms=msgs.slice();
 try{for(const m of ms)await deleteDoc(doc(fs,"theories",id,"m",m.id));await deleteDoc(doc(fs,"theories",id));thClose();thList()}catch(x){toast("Не получилось удалить")}
});

$("chat").addEventListener("keydown",e=>{const sp=e.target.closest("[data-sp]");if(sp&&(e.key==="Enter"||e.key===" ")){e.preventDefault();revealed.add(sp.dataset.sp);renderChat()}});

/* ===== Подробные оценки ===== */
const fmt=n=>n?n.toFixed(1).replace(/\.0$/,""):"–";
const nameOf=u=>u===me?myName+" (я)":personName(u);
function avgRow(name,val,sub){return `<div class="ar"><span>${esc(name)}</span><b>${fmt(val)}</b>${sub?`<small>${esc(sub)}</small>`:""}</div>`}
function showAvgTitle(it){
 $("avgT").textContent=it.t+(it.s?" · "+it.s+" сезон":"");
 const ent=Object.entries(it.r||{}).filter(([,v])=>v>0);
 let h=`<div class="abig"><b>${fmt(avg(it))}</b><span>общая оценка</span></div>`+ent.map(([u,v])=>avgRow(nameOf(u),v,"")).join("");
 if(ent.length===2){const d=Math.abs(ent[0][1]-ent[1][1]);h+=`<p class="meta center">${d===0?"Вы оценили одинаково 💞":d<=2?"Почти совпали":"Мнения разошлись на "+d}</p>`}
 if(ent.length<2)h+=`<p class="meta center">Второй оценки пока нет</p>`;
 $("avgBody").innerHTML=h;$("dlgAvg").showModal();
}
function showAvgAll(){
 $("avgT").textContent="Наши оценки";
 const w=items.filter(i=>i.w);const per={};const both=[];
 for(const it of w){const e=Object.entries(it.r||{}).filter(([,v])=>v>0);for(const [u,v] of e)(per[u]||(per[u]=[])).push(v);if(e.length===2)both.push([it,Math.abs(e[0][1]-e[1][1])])}
 const rated=w.map(avg).filter(Boolean);const all=rated.length?rated.reduce((a,b)=>a+b,0)/rated.length:0;
 let h=`<div class="abig"><b>${fmt(all)}</b><span>общая средняя на двоих · ${rated.length} оценено</span></div>`;
 const us=Object.keys(per).sort((a,b)=>(a===me?-1:b===me?1:0));
 h+=us.map(u=>{const v=per[u];return avgRow(nameOf(u),v.reduce((a,b)=>a+b,0)/v.length,v.length+" оценок")}).join("");
 if(us.length<2)h+=`<p class="meta center">Когда второй тоже начнёт ставить оценки, здесь появится его средняя</p>`;
 if(both.length){both.sort((a,b)=>b[1]-a[1]);const top=both.filter(x=>x[1]>=3).slice(0,3);const same=both.filter(x=>x[1]===0).length;
  h+=`<p class="meta center">Совпали полностью: ${same} из ${both.length}</p>`;
  if(top.length)h+=`<div class="adis"><b>Сильнее всего разошлись</b>${top.map(([it,d])=>`<span>${esc(it.t)}${it.s?" · "+it.s+" сез.":""} — на ${d}</span>`).join("")}</div>`;}
 $("avgBody").innerHTML=h;$("dlgAvg").showModal();
}
$("stats").addEventListener("click",e=>{if(e.target.closest("#statAvg"))showAvgAll()});
$("avgOk").addEventListener("click",()=>$("dlgAvg").close());
$("dlgAvg").addEventListener("click",e=>{if(e.target===$("dlgAvg"))$("dlgAvg").close()});
/* Плавающая кнопка «Добавить» */
{let lastY=scrollY;addEventListener("scroll",()=>{const y=scrollY,b=$("addBtn");if(y>lastY+4&&y>120)b.classList.add("away");else if(y<lastY-2||y<120)b.classList.remove("away");lastY=y},{passive:true});
 new MutationObserver(()=>{$("addBtn").hidden=!$("theo").hidden||pers==="other"}).observe($("theo"),{attributes:true,attributeFilter:["hidden"]});}

/* ===== Франшизы (коллекции TMDB) ===== */
const isMovie=i=>!i.s&&!i.tm&&(i.k==="movie"||i.k==="cartoon"||i.k==="anime");
const colTried=new Set();let colBusy=false;
const tmGet=async path=>{const r=await fetch("https://api.themoviedb.org/3/"+path+(path.includes("?")?"&":"?")+"language=ru-RU&api_key="+TMDB_KEY);if(!r.ok)throw new Error("http "+r.status);return r.json()};
async function colQueue(){
 if(colBusy)return;colBusy=true;
 try{
  for(;;){
   const it=allItems.find(i=>isMovie(i)&&!i.col&&!colTried.has(i.id));
   if(!it)break;colTried.add(it.id);
   try{
    let mv=it.mv;
    if(!mv){
     const tryQ=async(q,y)=>{const j=await tmGet("search/movie?include_adult=false&query="+encodeURIComponent(q)+(y?"&year="+y:""));return (j.results||[])[0]};
     const hit=(it.o&&await tryQ(it.o,it.y))||await tryQ(it.t,it.y)||(it.y?await tryQ(it.t,""):null);
     mv=hit?hit.id:0;
    }
    const d=mv?await tmGet("movie/"+mv):null;
    const col=d&&d.belongs_to_collection?d.belongs_to_collection.id:-1;
    await updateDoc(doc(fs,"titles",it.id),{mv:mv||0,col});
   }catch(e){}
   await new Promise(r=>setTimeout(r,250));
  }
 }finally{colBusy=false}
}
const colCache={};let colParts=[];
const normT=t=>String(t||"").toLowerCase().replace(/ё/g,"е").replace(/[^a-zа-я0-9]/g,"");
async function showCol(it){
 $("colT").textContent="Франшиза";$("colBody").innerHTML='<p class="center">Ищу части…</p>';$("dlgCol").showModal();
 try{
  const c=colCache[it.col]||(colCache[it.col]=await tmGet("collection/"+it.col));
  $("colT").textContent=c.name||"Франшиза";
  const parts=(c.parts||[]).filter(p=>p.title).sort((a,b)=>String(a.release_date||"9999").localeCompare(String(b.release_date||"9999")));
  const has=p=>items.find(i=>(i.mv&&i.mv===p.id)||(normT(i.t)===normT(p.title)&&(!i.y||!p.release_date||p.release_date.startsWith(i.y)))||(i.o&&normT(i.o)===normT(p.original_title)&&(!i.y||String(p.release_date||"").startsWith(i.y))));
  const cur=parts.findIndex(p=>p.id===it.mv);
  let next=parts.findIndex((p,i)=>i>cur&&!has(p));if(next<0)next=parts.findIndex(p=>!has(p));
  const now=new Date().toISOString().slice(0,10);
  colParts=parts.map(p=>({...mapT({...p,media_type:"movie"}),soon:!p.release_date||p.release_date>now}));
  $("colBody").innerHTML=(next<0?'<p class="center">Все части уже в вашем списке 🎉</p>':"")+'<div class="colList">'+parts.map((p,i)=>{
   const m=colParts[i],h=has(p);
   return `<div class="colRow${i===next?" nx":""}">${m.poster?`<img src="${esc(IMG+"w92"+m.poster)}" alt="" loading="lazy">`:'<span class="np"></span>'}<div><b>${esc(m.title)}</b><span>${esc(m.year||"скоро")}${i===next?" · следующая":""}${m.soon?" · ещё не вышла":""}</span></div>${h?`<em>${h.w?"посмотрели ✓":"в списке"}</em>`:`<button type="button" class="btn small" data-i="${i}">+ Добавить</button>`}</div>`}).join("")+"</div>";
 }catch(e){$("colBody").innerHTML='<p class="center">TMDB не отвечает, попробуйте позже</p>'}
}
$("colBody").addEventListener("click",e=>{
 const b=e.target.closest("button[data-i]");if(!b)return;const m=colParts[+b.dataset.i];if(!m)return;
 $("dlgCol").close();openForm(null);
 $("fName").value=m.title;lastQ=m.title;orig=m.original||"";if(m.year)$("fYear").value=m.year;$("fKind").value=m.kind;setGenres(m.genres);
 if(m.about)$("fNote").value=m.about;if(m.poster)poster=IMG+"w342"+m.poster;tmdb={id:m.tid,tv:false};renderCov();seasonVis();
});
$("colOk").addEventListener("click",()=>$("dlgCol").close());
$("dlgCol").addEventListener("click",e=>{if(e.target===$("dlgCol"))$("dlgCol").close()});

/* ===== Другие экранизации ===== */
const SRC_JOBS=["Novel","Book","Author","Characters","Short Story","Story","Original Story","Play","Comic Book","Graphic Novel","Theatre Play","Original Concept"];
let adList=[];
const srcOf=d=>{const crew=((d.credits||{}).crew||[]).concat(((d.aggregate_credits||{}).crew||[]));return [...new Set(crew.filter(c=>SRC_JOBS.includes(c.job)||(c.jobs||[]).some(j=>SRC_JOBS.includes(j.job))).map(c=>c.id))]};
const inList=m=>items.find(i=>(m.tv?i.tm===m.tid:i.mv===m.tid)||(normT(i.t)===normT(m.title)&&(!i.y||!m.year||i.y===m.year)));
$("fAdapt").addEventListener("click",async()=>{
 if(!tmdb||!tmdb.id)return;
 const base={id:tmdb.id,tv:tmdb.tv};
 $("adT").textContent="Другие экранизации";$("adSel").hidden=$("adAll").hidden=true;
 $("adBody").innerHTML='<p class="center">Ищу экранизации…</p>';$("dlgAd").showModal();
 try{
  const d=await tmGet((base.tv?"tv/":"movie/")+base.id+"?append_to_response=credits,keywords"+(base.tv?",aggregate_credits":""));
  const src=srcOf(d);
  if(!src.length){$("adBody").innerHTML='<p class="center">В TMDB не указано, что это экранизация книги, поэтому других версий не нашла.</p>';return}
  const names=[...new Set([d.title,d.original_title,d.name,d.original_name].filter(Boolean))];
  const seen=new Set([(base.tv?"tv":"mv")+base.id]),cand=[];
  for(const q of names){
   const j=await tmGet("search/multi?include_adult=false&query="+encodeURIComponent(q));
   for(const x of (j.results||[])){
    if(x.media_type!=="movie"&&x.media_type!=="tv")continue;
    const key=(x.media_type==="tv"?"tv":"mv")+x.id;if(seen.has(key))continue;seen.add(key);cand.push(x);
   }
  }
  const out=[];
  await Promise.all(cand.slice(0,14).map(async x=>{
   try{const dd=await tmGet((x.media_type==="tv"?"tv/":"movie/")+x.id+"?append_to_response=credits"+(x.media_type==="tv"?",aggregate_credits":""));
    if(srcOf(dd).some(id=>src.includes(id)))out.push(mapT(x));}catch(e){}
  }));
  out.sort((a,b)=>String(a.year||"9999").localeCompare(String(b.year||"9999")));
  adList=out;
  const author=(((d.credits||{}).crew||[]).find(c=>src.includes(c.id))||{}).name;
  if(author)$("adT").textContent="Экранизации · "+author;
  if(!out.length){$("adBody").innerHTML='<p class="center">Других экранизаций с таким названием в TMDB нет.</p>';return}
  const free=out.filter(m=>!inList(m)).length;
  $("adBody").innerHTML='<p class="hint">Отметьте нужные. Они добавятся в «Хотим» сразу, а то, что сейчас в форме, сохраните как обычно.</p><div class="colList">'+out.map((m,i)=>{const h=inList(m);
   return `<label class="colRow">${h?"":`<input type="checkbox" data-i="${i}">`}${m.poster?`<img src="${esc(IMG+"w92"+m.poster)}" alt="" loading="lazy">`:'<span class="np"></span>'}<div><b>${esc(m.title)}</b><span>${esc([m.year,kindName(m.kind)].filter(Boolean).join(" · "))}</span></div>${h?`<em>${h.w?"посмотрели ✓":"в списке"}</em>`:""}</label>`}).join("")+"</div>";
  $("adSel").hidden=$("adAll").hidden=!free;
 }catch(e){$("adBody").innerHTML='<p class="center">TMDB не отвечает, попробуйте позже</p>'}
});
async function addAdapt(list){
 if(!list.length){toast("Ничего не выбрано");return}
 if(!needDb())return;
 $("adSel").disabled=$("adAll").disabled=true;
 try{
  for(const m of list){
   const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);
   await setDoc(doc(fs,"titles",id),{...ownF(),s:m.tv?1:0,tm:m.tv?m.tid:0,mv:m.tv?0:m.tid,col:0,p:m.poster?IMG+"w342"+m.poster:"",t:m.title,o:m.original||"",y:m.year||"",k:m.kind,n:m.about||"",g:m.genres||[],w:false,r:{},nm:{[me]:myName},by:me||"",at:Date.now()});
  }
  $("dlgAd").close();toast("Добавлено: "+list.length);
 }catch(e){toast("Не удалось добавить")}
 finally{$("adSel").disabled=$("adAll").disabled=false}
}
$("adSel").addEventListener("click",()=>addAdapt([...$("adBody").querySelectorAll("input:checked")].map(c=>adList[+c.dataset.i]).filter(Boolean)));
$("adAll").addEventListener("click",()=>addAdapt(adList.filter(m=>!inList(m))));
$("adOk").addEventListener("click",()=>$("dlgAd").close());
$("dlgAd").addEventListener("click",e=>{if(e.target===$("dlgAd"))$("dlgAd").close()});

/* ===== Личный просмотр ===== */
const otherNick=()=>Object.values(NICK).find(n=>n!==myName)||"Тигрёнок";
const ownF=()=>pers==="me"&&me?{own:me}:{};
function applyView(){items=allItems.filter(i=>pers===null?!i.own:pers==="me"?i.own===me:(i.own&&i.own!==me))}
const SUB0=$("heroSub").textContent;
function setPers(v){
 pers=v;applyView();
 const sl=$("seg").querySelector('[data-s="done"]');if(sl)sl.textContent=pers?"Посмотрел"+sfx():"Посмотрели";
 const on=pers!==null,who=pers==="me"?myName:otherNick();
 $("persBar").hidden=!on;document.body.classList.toggle("persMode",on);
 $("persSeg").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",on&&b.dataset.n===who));
 $("persT").textContent=on?"Личный список: "+who:"";
 $("h1").textContent=on?"Личный просмотр":"IMDB дома";
 $("heroSub").textContent=on?"У каждого свой список того, что смотрит сам. Свои записи добавляете вы, а список другого можно смотреть и оценивать.":SUB0;
 $("persBtn").textContent=on?"← Общий список":"Личное";
 $("addBtn").hidden=pers==="other"||!$("theo").hidden;
 renderAll();window.scrollTo({top:0,behavior:"smooth"});
}
$("persBtn").addEventListener("click",()=>{if(!$("theo").hidden)thShow(false);setPers(pers===null?"me":null)});
$("persExit").addEventListener("click",()=>setPers(null));
$("persSeg").addEventListener("click",e=>{const b=e.target.closest("button[data-n]");if(b)setPers(b.dataset.n===myName?"me":"other")});

/* ===== Списки и уведомления ===== */
const FEM={"Ангелочек":1};
function sfx(){const who=pers==="me"?myName:otherNick();return FEM[who]?"а":""}
function partnerUid(){return Object.keys(names)[0]||(allItems.find(i=>i.by&&i.by!==me)||{}).by||""}
function curOwn(){return pers==="me"?me:pers==="other"?partnerUid():""}
function fillList(v){
 const p=partnerUid(),opts=[["","Общий список"],[me,"Личный: "+myName]];if(p)opts.push([p,"Личный: "+otherNick()]);
 $("fList").innerHTML=opts.map(([u,n])=>`<option value="${esc(u)}">${esc(n)}</option>`).join("");$("fList").value=opts.some(o=>o[0]===v)?v:"";
}
const placeName=(u,by)=>!u?"общий список":u===me?"твой личный список":u===by?"свой личный список":"личный список";
const placeFrom=(u,by)=>!u?"общего списка":u===me?"твоего личного списка":u===by?"своего личного списка":"личного списка";
let fxList=[];
function checkFx(){
 if(!me)return;const seen=+localStorage.getItem("seenFx_"+me)||0;
 fxList=allItems.filter(i=>i.fx&&i.fx.by!==me&&i.fx.at).sort((a,b)=>b.fx.at-a.fx.at).slice(0,30);
 const n=fxList.filter(i=>+i.fx.at>seen).length;
 $("bellN").hidden=!n;$("bellN").textContent=n>9?"9+":n;
 if(!$("notes").hidden)renderNotes();
}
function renderNotes(){
 const seen=+localStorage.getItem("seenFx_"+me)||0;
 $("notes").innerHTML='<b class="nh">Уведомления</b>'+(fxList.length?fxList.map(i=>{const f=i.fx,who=String(f.nm||otherNick()).slice(0,30),ed=FEM[who]?"ла":"";const to=("to" in f)?f.to:"";
  const d=new Date(+f.at).toLocaleString("ru-RU",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
  return `<p class="${+f.at>seen?"new":""}"><b>${esc(who)}</b> перенес${ed} «${esc(i.t)}» из ${placeFrom(f.from,f.by)} в ${placeName(to,f.by)}<small>${esc(d)}</small></p>`}).join(""):'<p class="empty">Пока ничего нового</p>');
}
$("bell").addEventListener("click",e=>{e.stopPropagation();const box=$("notes");
 if(box.hidden){renderNotes();box.hidden=false;if(fxList.length)localStorage.setItem("seenFx_"+me,String(fxList[0].fx.at));$("bellN").hidden=true}else box.hidden=true});
document.addEventListener("click",e=>{if(!$("notes").hidden&&!e.target.closest("#notes"))$("notes").hidden=true});

/* ===== Импорт списков (одноразовый, по ссылке ?import=tiger) ===== */
if(new URLSearchParams(location.search).get("import")==="tiger"){
 const box=document.createElement("div");box.className="impBox";box.hidden=true;document.body.appendChild(box);
 let started=false;
 const show=h=>{box.innerHTML=h;box.hidden=false};
 const waitReady=setInterval(async()=>{
  if(!me||!loaded)return;clearInterval(waitReady);
  const tiger=myName==="Тигрёнок"?me:(Object.entries(names).find(([u,n])=>n==="Тигрёнок")||[])[0]||partnerUid();
  if(!tiger){show('<b>Импорт для Тигрёнка</b><p>Пока не знаю аккаунт Тигрёнка. Пусть он сам откроет эту ссылку у себя.</p><button class="btn" id="impX">Закрыть</button>');$("impX").onclick=()=>box.remove();return}
  show('<b>Импорт в личный список Тигрёнка</b><p>Выберите файл tigrenok-import.json, который прислал Claude.</p><input type="file" id="impF" accept=".json,application/json"> <button class="btn sec" id="impX">Отмена</button>');
  $("impX").onclick=()=>box.remove();
  const list=await new Promise(res=>{$("impF").onchange=async ev=>{try{const f=ev.target.files[0];const j=JSON.parse(await f.text());if(Array.isArray(j))res(j.filter(e=>e&&typeof e.t==="string"&&typeof e.q==="string").slice(0,400).map(e=>({t:String(e.t).slice(0,200),q:String(e.q).slice(0,200),y:String(e.y||"").replace(/\D/g,"").slice(0,4),ty:e.ty==="tv"?"tv":"movie",r:(+e.r>=1&&+e.r<=10)?Math.round(+e.r):null,w:!!e.w,s:Math.max(0,parseInt(e.s,10)||0)})));else throw 0}catch(e){toast("Это не тот файл")}}});
  const doneKey="imp_tiger_done";
  show(`<b>Импорт в личный список Тигрёнка</b><p>${list.length} записей из его каналов (аниме, сериалы, фильмы). Сериалы разобьются по сезонам, постеры подтянутся из TMDB. Повторы пропускаются.</p>${localStorage.getItem(doneKey)?'<p><b>Этот импорт уже запускали на этом устройстве.</b></p>':""}<button class="btn" id="impGo">Импортировать</button> <button class="btn sec" id="impX">Отмена</button>`);
  $("impX").onclick=()=>box.remove();
  $("impGo").onclick=async()=>{
   if(started)return;started=true;
   const have=new Set(allItems.filter(i=>i.own===tiger).map(i=>normT(i.t)+"|"+(i.s||0)));
   let n=0,added=0,miss=[];
   const put=async d=>{const key=normT(d.t)+"|"+(d.s||0);if(have.has(key))return;have.add(key);
    const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);
    await setDoc(doc(fs,"titles",id),{own:tiger,col:0,n:"",w:false,r:{},nm:{[tiger]:"Тигрёнок"},by:me,at:Date.now(),...d});added++};
   for(const e of list){
    n++;box.querySelector("p").textContent=`Добавляю ${n} из ${list.length}: ${e.t}`;
    try{
     const kind=e.ty==="tv"?"tv":"movie";
     const find=async y=>((await tmGet(`search/${kind}?include_adult=false&query=${encodeURIComponent(e.q)}${y?(kind==="tv"?"&first_air_date_year=":"&year=")+y:""}`)).results||[])[0];
     let x=await find(e.y);if(!x&&e.y)x=await find("");
     const rate=e.r?{r:{[tiger]:e.r}}:{};
     if(!x){miss.push(e.t);await put({t:e.t,y:e.y,k:e.ty==="tv"?"series":"movie",g:[],p:"",s:e.ty==="tv"?1:0,tm:0,mv:0,w:e.w,wa:e.w?Date.now():0,...rate});continue}
     const m=mapT({...x,media_type:kind});
     const base={t:e.t,o:m.original||"",k:m.kind,g:m.genres||[],n:m.about||""};
     if(kind==="movie"){await put({...base,y:m.year||e.y,p:m.poster?IMG+"w342"+m.poster:"",s:0,tm:0,mv:m.tid,w:e.w,wa:e.w?Date.now():0,...rate});continue}
     const d=await tmGet("tv/"+x.id);
     const ss=(d.seasons||[]).filter(s=>s.season_number>0&&(s.episode_count||0)>0);
     if(!ss.length)ss.push({season_number:1,poster_path:x.poster_path,air_date:x.first_air_date});
     for(const s of ss){
      const w=e.s?s.season_number===e.s&&e.w:e.w;
      const pp=s.poster_path||x.poster_path;
      await put({...base,s:s.season_number,tm:x.id,mv:0,y:String(s.air_date||x.first_air_date||e.y).slice(0,4),p:pp?IMG+"w342"+pp:"",w,wa:w?Date.now():0,...(w&&e.r?{r:{[tiger]:e.r}}:{})});
     }
    }catch(err){miss.push(e.t)}
    await new Promise(r=>setTimeout(r,120));
   }
   localStorage.setItem(doneKey,"1");
   show(`<b>Готово!</b><p>Добавлено карточек: ${added}.${miss.length?" Без совпадения в TMDB (добавлены без постера или пропущены): "+esc(miss.join(", ")):""}</p><button class="btn" id="impX">Закрыть</button>`);
   $("impX").onclick=()=>{box.remove();history.replaceState(null,"",location.pathname)};
  };
 },500);
}
