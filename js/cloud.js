// Accounts + cloud save using Supabase. Does nothing if the keys in config.js are not set.
(function(){
  var U=window.SUPABASE_URL,K=window.SUPABASE_KEY,$=function(i){return document.getElementById(i)};
  var acct=$("acct");
  if(!U||!K||U.indexOf("PASTE")>-1||K.indexOf("PASTE")>-1||!window.supabase){acct.hidden=true;return}
  var sb=window.supabase.createClient(U,K), user=null, ready=false, timer=null, SYNCED="watchlist.syncedUser";
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function note(t){var n=$("note");if(n)n.textContent=t}
  function msg(t){$("amsg").textContent=t}
  function paint(t){
    if(!user){acct.innerHTML='<button class="ghost" id="signin" type="button">Sign in</button>';$("signin").onclick=function(){msg("");$("auth").showModal();$("em").focus()};return}
    acct.innerHTML='<button class="chip" id="chip" type="button" aria-label="Open profile"><span class="av" style="background:'+pcolor()+'">'+esc(ini(pname()))+'</span><span class="nm">'+esc(pname())+'</span></button><span class="nt" id="note">'+esc(t||"")+'</span>';
    $("chip").onclick=openProf;
  }
  // ---- profile (name + avatar colour are kept in the Supabase user's metadata) ----
  var COLORS=["#3a7bd5","#2e9e83","#c4562d","#8b5cc6","#c2447a","#6b7f2a"], draft=null;
  function umeta(){return (user&&user.user_metadata)||{}}
  function pname(){return umeta().display_name||(user.email||"").split("@")[0]||"You"}
  function pcolor(){return umeta().avatar_color||COLORS[(user.email||"").length%COLORS.length]}
  function ini(n){return (String(n).trim().charAt(0)||"?").toUpperCase()}
  function paintDraft(){
    var b=$("bigav");b.style.background=draft.color;b.textContent=ini($("pname").value);
    $("psw").innerHTML=COLORS.map(function(c){return'<button type="button" style="background:'+c+'" data-c="'+c+'" aria-pressed="'+(c===draft.color)+'" aria-label="Avatar colour"></button>'}).join("");
  }
  function openProf(){
    draft={color:pcolor()};
    $("pname").value=pname();$("pmail").textContent=user.email;$("pmsg").textContent="";paintDraft();
    var l=WL.get(),done=l.filter(function(f){return f.status==="done"}),rated=l.filter(function(f){return f.rating});
    var avg=rated.length?(rated.reduce(function(a,f){return a+f.rating},0)/rated.length).toFixed(1):"-";
    var gc={};done.forEach(function(f){gc[f.genre]=(gc[f.genre]||0)+1});
    var top=Object.keys(gc).sort(function(a,b){return gc[b]-gc[a]})[0]||"-";
    var series=l.filter(function(f){return f.type==="series"}).length;
    $("pstats").innerHTML=[[l.length,"Titles in list"],[done.length,"Watched"],[avg,"Average rating"],[top,"Top genre"],[(l.length-series)+" / "+series,"Films / Series"],[l.length-done.length,"Still to watch"]]
      .map(function(x){return'<div class="pst"><b>'+esc(x[0])+'</b><span>'+x[1]+'</span></div>'}).join("");
    var pct=l.length?Math.round(100*done.length/l.length):0;
    $("pbarlab").textContent="Progress: "+pct+"% watched";$("pfill").style.width=pct+"%";
    $("prof").showModal();
  }
  function creds(){return{email:$("em").value.trim(),password:$("pw").value}}
  function login(){
    var c=creds();if(!c.email||!c.password){msg("Enter your email and password.");return}
    msg("Please wait...");
    sb.auth.signInWithPassword(c).then(function(r){if(r.error)msg(r.error.message);else $("auth").close()});
  }
  function signup(){
    var c=creds();if(!c.email||c.password.length<6){msg("Enter an email and a password of at least 6 characters.");return}
    msg("Please wait...");
    sb.auth.signUp(c).then(function(r){
      if(r.error){msg(r.error.message);return}
      if(r.data.session)$("auth").close();else msg("Account created. Check your email to confirm it, then log in.");
    });
  }
  $("alogin").onclick=login;
  $("psw").onclick=function(e){var b=e.target.closest("button");if(!b)return;draft.color=b.getAttribute("data-c");paintDraft()};
  $("pname").oninput=function(){$("bigav").textContent=ini($("pname").value)};
  $("pclose").onclick=function(){$("prof").close()};
  $("pout").onclick=function(){$("prof").close();sb.auth.signOut()};
  $("psave").onclick=function(){
    $("pmsg").textContent="Saving...";
    sb.auth.updateUser({data:{display_name:$("pname").value.trim()||pname(),avatar_color:draft.color}}).then(function(r){
      if(r.error){$("pmsg").textContent=r.error.message;return}
      user=r.data.user;paint();$("prof").close();
    });
  };$("asignup").onclick=signup;$("acancel").onclick=function(){$("auth").close()};
  [$("em"),$("pw")].forEach(function(el){el.addEventListener("keydown",function(e){if(e.key==="Enter")login()})});

  function push(list){
    if(!user)return;
    sb.from("watchlists").upsert({user_id:user.id,data:list,updated_at:new Date().toISOString()})
      .then(function(r){if(r.error)console.error(r.error);note(r.error?"Save failed: "+r.error.message:"Saved")}).catch(function(){note("Save failed")});
  }
  window.cloudPush=function(list){
    if(!user||!ready)return;
    clearTimeout(timer);note("Saving...");
    timer=setTimeout(function(){push(list)},600);
  };

  function onUser(u){
    if(user&&user.id===u.id)return;
    user=u;ready=false;paint("Syncing...");
    sb.from("watchlists").select("data").eq("user_id",u.id).maybeSingle().then(function(r){
      if(r.error){console.error(r.error);note("Sync failed: "+r.error.message);return}
      var cloud=(r.data&&Array.isArray(r.data.data))?r.data.data:[];
      var first=true;try{first=localStorage.getItem(SYNCED)!==u.id}catch(e){}
      var out=cloud;
      if(first){var seen={};cloud.forEach(function(f){seen[f.id]=1});out=cloud.concat(WL.get().filter(function(f){return !seen[f.id]}))}
      WL.set(out);
      try{localStorage.setItem(SYNCED,u.id)}catch(e){}
      ready=true;
      if(first||!r.data)push(out);else note("Synced");
    }).catch(function(){note("Sync failed")});
  }
  function onOut(){
    user=null;ready=false;
    try{localStorage.removeItem(SYNCED)}catch(e){}
    WL.set([]);paint();
  }
  sb.auth.onAuthStateChange(function(ev,session){
    setTimeout(function(){
      if(session&&session.user)onUser(session.user);
      else if(ev==="SIGNED_OUT")onOut();
      else paint();
    },0);
  });
  paint();
})();
