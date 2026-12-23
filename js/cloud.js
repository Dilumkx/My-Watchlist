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
    acct.innerHTML='<span class="who">'+esc(user.email)+'</span><span id="note">'+esc(t||"")+'</span><button class="ghost" id="signout" type="button">Sign out</button>';
    $("signout").onclick=function(){sb.auth.signOut()};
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
  $("alogin").onclick=login;$("asignup").onclick=signup;$("acancel").onclick=function(){$("auth").close()};
  [$("em"),$("pw")].forEach(function(el){el.addEventListener("keydown",function(e){if(e.key==="Enter")login()})});

  function push(list){
    if(!user)return;
    sb.from("watchlists").upsert({user_id:user.id,data:list,updated_at:new Date().toISOString()})
      .then(function(r){note(r.error?"Save failed":"Saved")}).catch(function(){note("Save failed")});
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
      if(r.error){note("Sync failed (is the SQL table created?)");return}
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
