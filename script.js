// Media storage (Cloudinary unsigned upload) — cloud name + preset ထည့်လိုက်ရင် အလုပ်လုပ်မယ်
const CLOUDINARY = { cloud: "md3jiq0o", preset: "tunflix" };

const TYPES = [
  ["🎂","မွေးနေ့","ပျော်ရွှင်ဖွယ် မွေးနေ့ဖြစ်ပါစေ"],
  ["💗","အချစ်","ချစ်ခြင်းမေတ္တာဖြင့်"],
  ["🎉","နှစ်သစ်","နှစ်သစ်မှာ ပျော်ရွှင်ပါစေ"],
  ["🌷","ကျေးဇူးတင်","ကျေးဇူးအများကြီး တင်ပါတယ်"],
  ["🏆","ဂုဏ်ပြု","ဂုဏ်ယူဝမ်းမြောက်ပါတယ်"],
  ["🌙","ညချမ်း","ကောင်းကောင်း အိပ်ပျော်ပါစေ"],
];
// Theme order matters: the index is stored in shared card links, so new themes are appended.
const THEMES = ["Blush Silk","Sunset Silk","Ocean Silk","Rose Quartz","Dusk Velvet","Midnight Gold","Ivory Letterpress","Emerald Lacquer"];
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pack = a => btoa(unescape(encodeURIComponent(JSON.stringify(a))))
  .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unpack = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/")))));

function hearts(n=26){
  const icons=["💗","💖","✨","🌸","🎈"];
  for(let i=0;i<n;i++){
    const h=document.createElement("div");
    h.className="heart";h.textContent=icons[i%icons.length];
    h.style.left=Math.random()*100+"vw";
    h.style.animationDuration=(3.5+Math.random()*3)+"s";
    h.style.animationDelay=(Math.random()*1.2)+"s";
    document.body.appendChild(h); setTimeout(()=>h.remove(),8000);
  }
}
function photosHTML(urls){
  if(!urls || !urls.length) return "";
  return `<div class="photos" data-i="0" data-urls='${esc(JSON.stringify(urls))}'>
    <img src="${esc(urls[0])}" alt="">
    ${urls.length>1?`<span class="hint">👆 ထိရင် ပုံပြောင်းမယ်</span><span class="count">1/${urls.length}</span>`:""}
  </div>`;
}
function bindPhotos(root){
  root.querySelectorAll(".photos").forEach(box=>{
    const urls=JSON.parse(box.dataset.urls);
    if(urls.length<2) return;
    box.addEventListener("click",()=>{
      let i=(+box.dataset.i+1)%urls.length; box.dataset.i=i;
      box.querySelector("img").src=urls[i];
      box.querySelector(".count").textContent=(i+1)+"/"+urls.length;
      hearts(5);
    });
  });
}
function cardHTML(t,name,msg,from,photos,audio,theme=0){
  return `<div class="giftcard pop th${theme}">
    <div class="kind">${TYPES[t][0]} ${TYPES[t][1]}</div>
    <h3>${TYPES[t][2]}</h3>
    <div class="to">သို့ – ${esc(name||"လက်ခံသူအမည်")}</div>
    ${photosHTML(photos)}
    <div class="msgbox">${esc(msg||"သင့်ဆန္ဒမွန်စာသား ဤနေရာတွင် ပေါ်လာပါမည်။")}</div>
    ${audio?`<audio controls src="${esc(audio)}"></audio>`:""}
    <div class="from">မှ – ${esc(from||"ပေးပို့သူအမည်")}</div>
    <div class="seal">${TYPES[t][0]}</div></div>`;
}
async function shrink(file){
  if(!file.type || !file.type.startsWith("image/") || file.size<400000) return file;
  try{
    const bmp=await createImageBitmap(file);
    const scale=Math.min(1,1280/Math.max(bmp.width,bmp.height));
    const c=document.createElement("canvas");
    c.width=Math.round(bmp.width*scale); c.height=Math.round(bmp.height*scale);
    c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",0.82));
    return blob && blob.size<file.size ? blob : file;
  }catch(e){ return file; }
}
async function upload(file){
  if(!CLOUDINARY.cloud || !CLOUDINARY.preset) return null;
  file=await shrink(file);
  let lastErr;
  for(let attempt=0;attempt<3;attempt++){
    try{
      const fd=new FormData();
      fd.append("file",file); fd.append("upload_preset",CLOUDINARY.preset);
      const r=await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY.cloud}/auto/upload`,
        {method:"POST",body:fd});
      const j=await r.json();
      if(!j.secure_url) throw new Error(j.error?.message||"upload failed");
      return j.secure_url;
    }catch(e){ lastErr=e; await new Promise(r=>setTimeout(r,1500*(attempt+1))); }
  }
  throw lastErr;
}
function shorten(longUrl){
  return new Promise(resolve=>{
    const cb="isgd"+Date.now();
    const s=document.createElement("script");
    const done=v=>{delete window[cb];s.remove();resolve(v)};
    window[cb]=d=>done(d && d.shorturl ? d.shorturl : longUrl);
    s.onerror=()=>done(longUrl);
    s.src="https://is.gd/create.php?format=json&callback="+cb+"&url="+encodeURIComponent(longUrl);
    document.body.appendChild(s);
    setTimeout(()=>{ if(window[cb]) done(longUrl); },6000);
  });
}

const q=new URLSearchParams(location.search);
let data=null;
try{ if(q.get("c")) data=unpack(q.get("c")); }catch(e){}
if(!data && q.get("name"))
  data=[Math.max(0,TYPES.findIndex(x=>x[0]===q.get("type"))),q.get("name"),q.get("msg")||"","",0,[],""];

if(data){
  const [t,name,msg,from,theme,photos,audio]=data;
  document.getElementById("app").innerHTML=
    `<header><div class="badge-heart">♥</div><div>
       <div class="logo">TunFlix Cards</div>
       <div class="subtitle">နွေးထွေးသော ဆန္ဒမွန်ကတ်လေးများ ဖန်တီးပါ</div></div></header>
     <div class="view">${cardHTML(t||0,name,msg,from,photos||[],audio||"",theme||0)}
     <a class="make-own" href="${location.pathname}">✨ ကိုယ်ပိုင်ကတ် လုပ်ချင်ရင် ဒီကိုနှိပ်ပါ</a></div>`;
  bindPhotos(document); hearts();
} else {
  let selType=0, selTheme=0;
  const grid=document.getElementById("types");
  TYPES.forEach((x,i)=>{
    grid.innerHTML+=`<button class="pill${i===0?" sel":""}" data-i="${i}" type="button">${x[0]} ${x[1]}</button>`;
  });
  const themesEl=document.getElementById("themes");
  THEMES.forEach((name,i)=>{
    themesEl.innerHTML+=`<button class="swatch${i===0?" sel":""}" data-i="${i}" type="button">
      <span class="chip th${i}" style="display:block"><span class="check">✓</span></span><small>${name}</small></button>`;
  });
  const polaroids=document.getElementById("polaroids");
  function drawPolaroids(){
    const tiles=photoFiles.slice(0,3).map(f=>
      `<div class="polaroid"><img src="${URL.createObjectURL(f)}"></div>`).join("");
    polaroids.innerHTML=tiles+Array.from({length:Math.max(0,3-photoFiles.length)},
      ()=>`<div class="polaroid"><div class="inner">+</div></div>`).join("");
  }
  function preview(){
    const photoUrls=photoFiles.map(f=>URL.createObjectURL(f));
    document.getElementById("preview").innerHTML=cardHTML(selType,
      document.getElementById("name").value.trim(),
      document.getElementById("msg").value.trim(),
      document.getElementById("from").value.trim(),
      photoUrls, audioBlob?URL.createObjectURL(audioBlob):"", selTheme);
    bindPhotos(document.getElementById("preview"));
  }
  grid.addEventListener("click",e=>{
    const b=e.target.closest(".pill"); if(!b) return;
    selType=+b.dataset.i;
    grid.querySelectorAll(".pill").forEach(x=>x.classList.toggle("sel",x===b));
    preview();
  });
  themesEl.addEventListener("click",e=>{
    const b=e.target.closest(".swatch"); if(!b) return;
    selTheme=+b.dataset.i;
    themesEl.querySelectorAll(".swatch").forEach(x=>x.classList.toggle("sel",x===b));
    preview();
  });
  ["name","from","msg"].forEach(id=>
    document.getElementById(id).addEventListener("input",preview));
  polaroids.addEventListener("click",()=>document.getElementById("photos").click());
  document.getElementById("audioBtn").addEventListener("click",()=>
    document.getElementById("audioFile").click());

  let photoFiles=[], audioBlob=null;
  document.getElementById("photos").addEventListener("change",e=>{
    photoFiles=[...photoFiles,...e.target.files].slice(0,8); e.target.value='';
    document.getElementById("homeBtn").addEventListener("click",()=>{ location.href=location.pathname; });
  drawPolaroids(); preview();
  });
  document.getElementById("audioFile").addEventListener("change",e=>{
    audioBlob=e.target.files[0]||null;
    document.getElementById("recNote").textContent=audioBlob?"🎵 "+audioBlob.name:"";
    preview();
  });
  // ကိုယ့်အသံ သွင်းတာ
  let recorder=null,chunks=[];
  document.getElementById("recBtn").addEventListener("click",async()=>{
    const btn=document.getElementById("recBtn"), note=document.getElementById("recNote");
    if(recorder && recorder.state==="recording"){ recorder.stop(); return; }
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      recorder=new MediaRecorder(stream); chunks=[];
      recorder.ondataavailable=e=>chunks.push(e.data);
      recorder.onstop=()=>{
        audioBlob=new File(chunks,"voice.webm",{type:"audio/webm"});
        stream.getTracks().forEach(t=>t.stop());
        btn.textContent="🎙️ အသံဖမ်းရန်";
        note.textContent="✅ အသံသွင်းပြီးပြီ"; preview();
      };
      recorder.start(); btn.textContent="⏹️ ရပ်မယ်"; note.textContent="🔴 သွင်းနေတယ်…";
    }catch(e){ note.textContent="microphone ခွင့်မရဘူး"; }
  });

  document.getElementById("makeBtn").addEventListener("click",async()=>{
    const t=selType,name=document.getElementById("name").value.trim(),
      from=document.getElementById("from").value.trim(),
      msg=document.getElementById("msg").value.trim(),
      theme=selTheme,
      btn=document.getElementById("makeBtn"), result=document.getElementById("result");
    if(!name||!msg){ alert("နာမည်နဲ့ စာသား ထည့်ပေးပါ 💌"); return; }
    btn.disabled=true; btn.textContent="⏳ ဖန်တီးနေတယ်…";
    try{
      let photoUrls=[], audioUrl="";
      const hasMedia=photoFiles.length||audioBlob;
      if(hasMedia && CLOUDINARY.cloud){
        for(let i=0;i<photoFiles.length;i++){ btn.textContent=`⏳ ပုံ ${i+1}/${photoFiles.length} တင်နေတယ်…`; photoUrls.push(await upload(photoFiles[i])); }
        if(audioBlob) audioUrl=await upload(audioBlob);
      } else if(hasMedia){
        // storage မချိတ်ရသေးရင် preview အတွက်ပဲ ပြမယ်
        photoUrls=photoFiles.map(f=>URL.createObjectURL(f));
        audioUrl=audioBlob?URL.createObjectURL(audioBlob):"";
      }
      const shareable = !hasMedia || !!CLOUDINARY.cloud;
      // Inside the Android app the page runs on localhost, so share links
      // must point at the public website for recipients to open them.
      const base=(location.protocol.startsWith("http") && location.hostname!=="localhost")
        ? location.href.split("?")[0]
        : "https://rockertun-pixel.github.io/tunflix-cards/";
      const longLink=base+"?c="+
        pack([t,name,msg,from,theme,shareable?photoUrls:[],shareable?audioUrl:""]);
      const link=await shorten(longLink);
      const linkBox=(label,value)=>`<p>${label}</p>
             <div class="linkbox"><input readonly value="${esc(value)}">
             <button class="copyBtn" type="button">Copy</button></div>`;
      result.innerHTML=cardHTML(t,name,msg,from,photoUrls,audioUrl,theme)+
        (shareable ? "" : `<p class="note">⚠️ ပုံ/အသံက preview ပဲ ရှိသေးတယ် — link ထဲ ပါသွားဖို့ media storage ချိတ်ရမယ်။</p>`)+
        linkBox("တိုက်ရိုက် link — VPN မလိုဘဲ ပွင့်ဖို့ ဒါကို အရင်ပို့ပါ 👇", longLink)+
        (link!==longLink ? linkBox("link တို — ဒါက မပွင့်ရင် အပေါ်က တိုက်ရိုက် link ကို ပို့ပါ", link) : "");
      bindPhotos(result); hearts(16);
      result.querySelectorAll(".copyBtn").forEach(btnEl=>{
        btnEl.addEventListener("click",async()=>{
          const inp=btnEl.parentElement.querySelector("input"); inp.select();
          try{ await navigator.clipboard.writeText(inp.value); }catch(e){ document.execCommand("copy"); }
          btnEl.textContent="ကူးပြီးပြီ ✅";
        });
      });
    }catch(e){ alert("မရဘူး — "+e.message); }
    btn.disabled=false; btn.textContent="🔗 လင့်ခ်ဖန်တီးရန်";
  });
  document.getElementById("homeBtn").addEventListener("click",()=>{ location.href=location.pathname; });
  drawPolaroids(); preview();
}
