(()=>{
"use strict";
const OWNER="Ctrlboi1",REPO="noblocks-games",BRANCH="main";
const $=id=>document.getElementById(id);
const storageKey="noblocks_simple_";
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(storageKey+key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(storageKey+key,JSON.stringify(value))}catch{}};
let games=[],category="all",seconds=read("seconds",0),lastTick=Date.now(),activePage="home",toastTimer;
const escapeHTML=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const titleFromPath=path=>path.split("/").pop().replace(/\.html?$/i,"").replace(/[_-]+/g," ").replace(/\b\w/g,char=>char.toUpperCase())||"Game";
const palette=["#27352d","#342c42","#3b3028","#263746","#40352c","#303b3e","#3d2e35","#333b28"];
const initials=title=>title.split(/\s+/).slice(0,2).map(word=>word[0]||"").join("").toUpperCase();
function showToast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),1700)}
function setPage(page){if(!$( "page-"+page))return;activePage=page;document.querySelectorAll(".page").forEach(el=>el.classList.toggle("active",el.id==="page-"+page));const tabKey=page==="games"?"home":page;document.querySelectorAll(".tab-item").forEach(el=>el.classList.toggle("active",el.dataset.page===tabKey));if(page==="favorites")renderFavorites();if(page==="games")renderGames();if(page==="search"){renderSearch();setTimeout(()=>$("search").focus(),60)}window.scrollTo({top:0,behavior:"smooth"})}
function filtered(list){return list.filter(game=>category==="all"||game.category===category)}
function card(game,index){const saved=read("favorites",[]).includes(game.path),tone=palette[index%palette.length];return `<article class="game-card"><div class="cover" style="background:radial-gradient(circle at 70% 20%,${tone},#17191e 75%)"><span class="cover-tag">${escapeHTML(game.category)}</span><span class="cover-letter">${escapeHTML(initials(game.title)||"G")}</span></div><div class="card-info"><div class="game-title" title="${escapeHTML(game.title)}">${escapeHTML(game.title)}</div><div class="game-category">${escapeHTML(game.category)}</div><div class="card-actions"><button class="play-button" data-play="${escapeHTML(game.path)}">Play now</button><button class="fav-button${saved?" selected":""}" data-fav="${escapeHTML(game.path)}" aria-label="${saved?"Remove from":"Add to"} favorites" title="${saved?"Remove from":"Add to"} favorites">${saved?"★":"☆"}</button></div></div></article>`}
function gridMarkup(list){if(!list.length)return `<div class="empty"><strong>${games.length?"Nothing here yet":"No games found"}</strong>${games.length?"Try another search or category.":"The library did not return any games."}</div>`;return list.map((game,index)=>card(game,index)).join("")}
function renderHome(){const list=filtered(games);$("home-grid").innerHTML=gridMarkup(list.slice(0,10));$("home-count").textContent=games.length?`${games.length} games in the library`:"Loading the library..."}
function renderGames(){const list=filtered(games);$("games-grid").innerHTML=gridMarkup(list);$("games-count").textContent=`${list.length} ${list.length===1?"game":"games"}`}
function renderFavorites(){const saved=read("favorites",[]),list=filtered(games.filter(game=>saved.includes(game.path)));$("favorites-grid").innerHTML=gridMarkup(list)}
function renderSearch(){const query=$("search").value.toLowerCase().trim(),list=games.filter(game=>!query||(game.title+" "+game.category+" "+game.path).toLowerCase().includes(query));$("search-grid").innerHTML=gridMarkup(list);$("search-count").textContent=query?`${list.length} ${list.length===1?"result":"results"}`:"Find games by name or category."}
function renderAll(){renderHome();renderGames();if(activePage==="favorites")renderFavorites();if(activePage==="search")renderSearch()}
function toggleFavorite(path){let saved=read("favorites",[]);saved=saved.includes(path)?saved.filter(item=>item!==path):[...saved,path];write("favorites",saved);renderAll();showToast(saved.includes(path)?"Added to favorites":"Removed from favorites")}
function play(path){const game=games.find(item=>item.path===path);if(!game)return;$("playing").textContent=game.title;$("gameframe").src="./"+path.split("/").map(encodeURIComponent).join("/");$("player").classList.add("open");document.body.classList.add("game-open");document.body.style.overflow="hidden"}
function closeGame(){$("player").classList.remove("open");document.body.classList.remove("game-open");$("gameframe").src="about:blank";document.body.style.overflow=""}
function buildCategories(){const cats=[...new Set(games.map(game=>game.category))].sort((a,b)=>a.localeCompare(b));const markup='<button class="active" data-filter="all">All games</button>'+cats.map(cat=>`<button data-filter="${escapeHTML(cat)}">${escapeHTML(cat)}</button>`).join("");$("filters").innerHTML=markup;$("home-categories").innerHTML=markup}
function updateTime(){const now=new Date();$("setting-date").textContent=new Intl.DateTimeFormat(undefined,{weekday:"short",month:"short",day:"numeric",year:"numeric"}).format(now);const ua=navigator.userAgent,device=/CrOS/.test(ua)?"ChromeOS":/Windows/.test(ua)?"Windows":/Mac OS/.test(ua)?"macOS":/Android/.test(ua)?"Android":/iPhone|iPad/.test(ua)?"iOS":/Linux/.test(ua)?"Linux":"Unknown";$("setting-device").textContent=device;$("setting-screen").textContent=screen.width+" × "+screen.height;const nowMs=Date.now(),delta=Math.max(0,Math.min(60,Math.floor((nowMs-lastTick)/1000)));lastTick=nowMs;if(!document.hidden){seconds+=delta;write("seconds",seconds)}const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60),formatted=hours?hours+"h "+minutes+"m":minutes+"m";$("setting-playtime").textContent=formatted}
async function loadGames(){try{const response=await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/git/trees/${BRANCH}?recursive=1`,{headers:{Accept:"application/vnd.github+json"}});if(!response.ok)throw Error(`Game library unavailable (HTTP ${response.status}).`);const data=await response.json();if(data.truncated)throw Error("The game library is too large to list automatically.");games=(data.tree||[]).filter(item=>item.type==="blob"&&/\.html?$/i.test(item.path)&&!/(^|\/)(index|readme|license|404)\.html?$/i.test(item.path)).map(item=>({path:item.path,title:titleFromPath(item.path),category:item.path.includes("/")?item.path.split("/")[0]:"Other"})).sort((a,b)=>a.title.localeCompare(b.title));if(!games.length)throw Error("No HTML games were found in the repository.");buildCategories();$("footer-total").textContent=`${games.length} games`;renderAll()}catch(error){const message=escapeHTML(error.message);const empty=`<div class="empty"><strong>Couldn't load the games</strong>${message} Check that the game repository is public and available.</div>`;$("home-grid").innerHTML=empty;$("games-grid").innerHTML=empty;$("home-count").textContent="Library unavailable";$("games-count").textContent="Library unavailable"}}
document.addEventListener("click",event=>{const pageButton=event.target.closest("[data-page]");if(pageButton){setPage(pageButton.dataset.page);return}const goButton=event.target.closest("[data-go]");if(goButton){setPage(goButton.dataset.go);return}const filterButton=event.target.closest("[data-filter]");if(filterButton){category=filterButton.dataset.filter;document.querySelectorAll("[data-filter]").forEach(button=>button.classList.toggle("active",button.dataset.filter===category));renderAll();return}const playButton=event.target.closest("[data-play]");if(playButton){play(playButton.dataset.play);return}const favoriteButton=event.target.closest("[data-fav]");if(favoriteButton)toggleFavorite(favoriteButton.dataset.fav)});
$("search").addEventListener("input",()=>{if(activePage==="search")renderSearch()});
$("close").addEventListener("click",closeGame);
$("fullscreen").addEventListener("click",()=>{const frame=$("gameframe");if(frame.requestFullscreen)frame.requestFullscreen()});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&$("player").classList.contains("open"))closeGame()});
document.addEventListener("visibilitychange",()=>{lastTick=Date.now()});
updateTime();setInterval(updateTime,15000);loadGames();
})();
(()=>{
"use strict";
const indicator=document.querySelector(".indicator");
const tabs=[...document.querySelectorAll(".tab-item")];
function syncIndicator(){const active=document.querySelector(".tab-item.active");if(indicator&&active)indicator.style.transform="translateX("+active.offsetLeft+"px)"}
function syncOnNextFrame(){requestAnimationFrame(syncIndicator)}
tabs.forEach(tab=>tab.addEventListener("click",syncOnNextFrame));
window.addEventListener("resize",syncOnNextFrame);
syncOnNextFrame();

const clock=document.getElementById("live-clock");
if(clock){
const pad=n=>String(n).padStart(2,"0");
const updateClock=()=>{const now=new Date();let h=now.getHours();const suffix=h<12?"am":"pm";h=h%12||12;clock.textContent=pad(h)+":"+pad(now.getMinutes())+":"+pad(now.getSeconds())+" "+suffix};
updateClock();
setInterval(updateClock,1000);
}
const container=document.getElementById("cursor-container");
if(!container)return;
document.body.classList.add("cursor-on");
const blobs=[];
const numBlobs=6;
let mouseX=window.innerWidth/2;
let mouseY=window.innerHeight/2;
const move=e=>{mouseX=e.clientX;mouseY=e.clientY};
window.addEventListener("mousemove",move,{passive:true});
window.addEventListener("touchmove",e=>{const t=e.touches[0];if(t)move(t)},{passive:true});
window.addEventListener("touchstart",e=>{const t=e.touches[0];if(t)move(t)},{passive:true});
for(let i=0;i<numBlobs;i++){
const el=document.createElement("div");
el.className="blob";
const size=60-(i*8);
el.style.width=size+"px";
el.style.height=size+"px";
container.appendChild(el);
blobs.push({el,x:mouseX,y:mouseY});
}
function animateGoo(){
if(!document.body.classList.contains("game-open")&&!document.hidden){
let targetX=mouseX;
let targetY=mouseY;
for(const blob of blobs){
blob.x+=(targetX-blob.x)*0.3;
blob.y+=(targetY-blob.y)*0.3;
blob.el.style.transform="translate3d("+blob.x+"px,"+blob.y+"px,0) translate(-50%,-50%)";
targetX=blob.x;
targetY=blob.y;
}
}
requestAnimationFrame(animateGoo);
}
requestAnimationFrame(animateGoo);
})();
