(function(){
  var TMDB_TOKEN=window.TMDB_TOKEN;
  var KEY="watchlist.v1", films=[], filter="all", pending=null;
  var GMAP={28:"Action",12:"Action",16:"Animation",35:"Comedy",80:"Thriller",99:"Documentary",18:"Drama",36:"Drama",27:"Horror",9648:"Thriller",10749:"Romance",878:"Sci-Fi",53:"Thriller",10752:"Drama",37:"Action",10759:"Action",10765:"Sci-Fi",10768:"Drama",10766:"Drama",10763:"Documentary"};
  function gname(ids){for(var i=0;i<(ids||[]).length;i++)if(GMAP[ids[i]])return GMAP[ids[i]];return "Other"}
  var STATUS=[["want","Want to watch"],["watching","Watching"],["done","Watched"]];
  var GENRES=["Action","Comedy","Drama","Horror","Thriller","Sci-Fi","Romance","Animation","Documentary","Other"];
  var $=function(id){return document.getElementById(id)};

  function load(){try{var r=localStorage.getItem(KEY);if(r)films=JSON.parse(r)||[]}catch(e){films=[]}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(films))}catch(e){}if(window.cloudPush)window.cloudPush(films)}
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function hue(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%360;return h}

  // theme
  var root=document.documentElement;
  try{var th=localStorage.getItem("watchlist.theme");if(th)root.setAttribute("data-theme",th)}catch(e){}
  var SUN='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  function eff(){return root.getAttribute("data-theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark")}
  function icon(){$("theme").innerHTML=eff()==="dark"?SUN:MOON}
  $("theme").onclick=function(){
    var cur=root.getAttribute("data-theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");
    var next=cur==="dark"?"light":"dark";root.setAttribute("data-theme",next);
    try{localStorage.setItem("watchlist.theme",next)}catch(e){}icon();
  };

  // genre filter options
  $("gf").innerHTML='<option value="">All genres</option>'+GENRES.map(function(g){return"<option>"+g+"</option>"}).join("");

  function visible(){
    var q=$("q").value.trim().toLowerCase(), tf=$("tf").value, g=$("gf").value, s=$("sort").value;
    var out=films.filter(function(f){
      return (filter==="all"||f.status===filter)&&(!g||f.genre===g)&&(!tf||(f.type||"film")===tf)&&(!q||f.title.toLowerCase().indexOf(q)>-1);
    });
    out.sort(function(a,b){
      if(s==="rating")return (b.rating||0)-(a.rating||0);
      if(s==="year")return (b.year||0)-(a.year||0);
      if(s==="title")return a.title.localeCompare(b.title);
      return b.added-a.added;
    });
    return out;
  }

  function render(){
    var counts={all:films.length};STATUS.forEach(function(s){counts[s[0]]=films.filter(function(f){return f.status===s[0]}).length});
    var tabs=[["all","All"]].concat(STATUS);
    $("tabs").innerHTML=tabs.map(function(t){return'<button type="button" data-f="'+t[0]+'" aria-pressed="'+(filter===t[0])+'">'+t[1]+" ("+counts[t[0]]+")</button>"}).join("");
    $("stats").textContent=films.length?("Watched "+counts.done+" of "+films.length+" titles. "+counts.want+" still waiting."):"";
    var list=visible();
    if(!list.length){
      $("list").innerHTML='<li class="empty">'+(films.length?"No films match this filter. Try clearing the search or genre.":"Your list is empty. Add your first film above.")+"</li>";
      return;
    }
    $("list").innerHTML=list.map(function(f){
      var h=hue(f.title);
      var stars="";for(var i=1;i<=5;i++)stars+='<button type="button" data-a="rate" data-n="'+i+'" class="'+(i<=(f.rating||0)?"on":"")+'" aria-label="Rate '+i+' of 5">★</button>';
      var opts=STATUS.map(function(s){return'<option value="'+s[0]+'"'+(f.status===s[0]?" selected":"")+">"+s[1]+"</option>"}).join("");
      var meta=[f.year,f.genre].filter(Boolean).map(esc).join(", ");
      return'<li class="card" data-id="'+f.id+'"><div class="stub" style="background:hsl('+h+',45%,32%)">'+esc(f.title.charAt(0).toUpperCase())+(f.poster?'<img src="https://image.tmdb.org/t/p/w185'+f.poster+'" alt="" loading="lazy">':'')+'<span class="tag">'+(f.status==="done"?"Watched":f.status==="watching"?"Watching":"To watch")+'</span>'+(f.type==="series"?'<span class="tag ty">Series</span>':'')+'</div><div class="body"><div class="top"><h3 class="name">'+esc(f.title)+'</h3><button type="button" class="pri" data-a="pri" aria-pressed="'+!!f.prio+'" aria-label="Mark as must watch">★</button></div><p class="meta">'+meta+'</p><div class="actions"><select data-a="status" aria-label="Status">'+opts+'</select><span class="stars">'+stars+'</span><button type="button" class="del" data-a="del">Remove</button></div></div></li>';
    }).join("");
  }

  $("add").onsubmit=function(e){
    e.preventDefault();
    var t=$("title").value.trim();if(!t)return;
    films.push({id:Date.now()+Math.random().toString(36).slice(2,6),title:t,poster:(pending&&pending.title===t)?pending.poster:"",year:parseInt($("year").value,10)||"",genre:$("genre").value,type:$("type").value,prio:$("prio").checked,status:"want",rating:0,added:Date.now()});
    pending=null;save();this.reset();$("title").focus();render();
  };

  $("tabs").onclick=function(e){var b=e.target.closest("button");if(!b)return;filter=b.getAttribute("data-f");render()};
  ["q","gf","tf","sort"].forEach(function(id){$(id).oninput=render});

  $("list").onclick=function(e){
    var b=e.target.closest("[data-a]");if(!b||b.tagName==="SELECT")return;
    var li=b.closest(".card");if(!li)return;
    var f=films.find(function(x){return x.id===li.getAttribute("data-id")});if(!f)return;
    var a=b.getAttribute("data-a");
    if(a==="del"){films=films.filter(function(x){return x!==f})}
    else if(a==="pri"){f.prio=!f.prio}
    else if(a==="rate"){var n=+b.getAttribute("data-n");f.rating=f.rating===n?0:n}
    save();render();
  };
  $("list").onchange=function(e){
    if(e.target.getAttribute("data-a")!=="status")return;
    var id=e.target.closest(".card").getAttribute("data-id");
    var f=films.find(function(x){return x.id===id});if(f){f.status=e.target.value;save();render()}
  };

  // random pick from "want to watch", must-watch films first in the pool
  function pick(){
    var pool=films.filter(function(f){return f.status==="want"});
    var dlg=$("dlg");
    if(!pool.length){$("dt").textContent="Nothing to pick yet";$("dm").textContent="Add a film with the status Want to watch first.";$("again").hidden=true}
    else{
      var pri=pool.filter(function(f){return f.prio});if(pri.length&&Math.random()<.5)pool=pri;
      var f=pool[Math.floor(Math.random()*pool.length)];
      $("dt").textContent=f.title;
      $("dm").textContent=[f.type==="series"?"Series":"",f.year,f.genre].filter(Boolean).join(", ")||"Tonight's film.";
      $("again").hidden=false;
    }
    if(!dlg.open)dlg.showModal();
  }
  $("rand").onclick=pick;$("again").onclick=pick;
  $("close").onclick=function(){$("dlg").close()};

  // title suggestions from a built-in catalog of popular films
  var CATALOG=window.CATALOG;

  var sug=$("sug"), tin=$("title"), items=[], idx=-1;
  tin.setAttribute("role","combobox");tin.setAttribute("aria-autocomplete","list");tin.setAttribute("aria-controls","sug");tin.setAttribute("aria-expanded","false");
  function hideSug(){sug.hidden=true;items=[];idx=-1;tin.setAttribute("aria-expanded","false")}
  function paintSug(){
    sug.innerHTML=items.map(function(c,i){return'<li role="option" data-i="'+i+'" aria-selected="'+(i===idx)+'"><span class="sn">'+(c.poster?'<img src="https://image.tmdb.org/t/p/w92'+c.poster+'" alt="">':'')+esc(c.title)+'</span><small>'+esc([c.type==="series"?"Series":"",c.year,c.genre].filter(Boolean).join(", "))+'</small></li>'}).join("");
  }
  function updateSug(){
    var q=tin.value.trim().toLowerCase();
    if(!q){hideSug();return}
    var starts=[],has=[];
    CATALOG.forEach(function(c){var i=c.title.toLowerCase().indexOf(q);if(i===0)starts.push(c);else if(i>0)has.push(c)});
    items=starts.concat(has).slice(0,6);idx=-1;
    if(!items.length){hideSug();return}
    paintSug();sug.hidden=false;tin.setAttribute("aria-expanded","true");
  }
  function choose(c){
    tin.value=c.title;$("year").value=c.year;$("genre").value=c.genre;$("type").value=c.type||"film";pending={title:c.title,poster:c.poster||""};
    hideSug();$("prio").focus();
  }
  var timer,reqId=0;
  function tmdbSearch(q){
    var my=++reqId;
    fetch("https://api.themoviedb.org/3/search/multi?include_adult=false&query="+encodeURIComponent(q),{headers:{Authorization:"Bearer "+TMDB_TOKEN,accept:"application/json"}})
    .then(function(r){if(!r.ok)throw 0;return r.json()})
    .then(function(d){
      if(my!==reqId||tin.value.trim()!==q)return;
      items=(d.results||[]).filter(function(m){return m.media_type==="movie"||m.media_type==="tv"}).slice(0,6).map(function(m){return{title:m.title||m.name,year:parseInt((m.release_date||m.first_air_date||"").slice(0,4),10)||"",genre:gname(m.genre_ids),type:m.media_type==="tv"?"series":"film",poster:m.poster_path||""}});
      idx=-1;
      if(!items.length){hideSug();return}
      paintSug();sug.hidden=false;tin.setAttribute("aria-expanded","true");
    }).catch(function(){updateSug()});
  }
  tin.addEventListener("input",function(){
    var q=tin.value.trim();
    if(!q){hideSug();return}
    if(!TMDB_TOKEN||TMDB_TOKEN.indexOf("PASTE")===0){updateSug();return}
    clearTimeout(timer);timer=setTimeout(function(){tmdbSearch(q)},250);
  });
  tin.addEventListener("blur",hideSug);
  tin.addEventListener("keydown",function(e){
    if(sug.hidden)return;
    if(e.key==="ArrowDown"){e.preventDefault();idx=(idx+1)%items.length;paintSug()}
    else if(e.key==="ArrowUp"){e.preventDefault();idx=(idx-1+items.length)%items.length;paintSug()}
    else if(e.key==="Enter"&&idx>-1){e.preventDefault();choose(items[idx])}
    else if(e.key==="Escape"){hideSug()}
  });
  sug.addEventListener("mousedown",function(e){
    e.preventDefault();
    var li=e.target.closest("li");if(li)choose(items[+li.getAttribute("data-i")]);
  });

  icon();
  window.WL={get:function(){return films},set:function(a){films=a||[];try{localStorage.setItem(KEY,JSON.stringify(films))}catch(e){}render()}};
  load();render();
})();
