// Media storage (Cloudinary unsigned upload) — cloud name + preset ထည့်လိုက်ရင် အလုပ်လုပ်မယ်
const CLOUDINARY = { cloud: "md3jiq0o", preset: "tunflix" };

const TYPES = [
  ["🎂","မွေးနေ့","မင်းလိုပဲ လှပတဲ့နေ့လေး ဖြစ်ပါစေ။"],
  ["💗","ချစ်ခြင်း","မပြောဖြစ်တဲ့ စကားလေးတွေ ဒီမှာပြောပါ။"],
  ["🌷","ကျေးဇူးတင်ခြင်း","ကျေးဇူးဆိုတဲ့ စကားလေးကို လှလှပပ ပို့ပါ။"],
  ["🎉","နှစ်သစ်","နှစ်သစ်မှာ ပျော်ရွှင်ပါစေ။"],
  ["🌙","ညချမ်းလေး","ကောင်းကောင်းအိပ်ပျော်ပါစေ။"],
  ["💪","အားပေးခြင်း","မင်း လုပ်နိုင်တယ်၊ ဆက်သွားပါ။"],
];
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
function cardHTML(t,name,msg,from,photos,audio){
  return `<div class="card pop"><div class="emoji">${TYPES[t][0]}</div>
    <h3>${esc(name)} အတွက်</h3>${photosHTML(photos)}
    <p class="msg">${esc(msg)}</p>
    ${audio?`<audio controls src="${esc(audio)}"></audio>`:""}
    ${from?`<div class="from">— ${esc(from)} ထံမှ 💌</div>`:""}</div>`;
}
async function upload(file){
  if(!CLOUDINARY.cloud || !CLOUDINARY.preset) return null;
  const fd=new FormData();
  fd.append("file",file); fd.append("upload_preset",CLOUDINARY.preset);
  const r=await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY.cloud}/auto/upload`,
    {method:"POST",body:fd});
  const j=await r.json();
  if(!j.secure_url) throw new Error(j.error?.message||"upload failed");
  return j.secure_url;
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
  document.body.className="t"+(theme||0);
  document.getElementById("app").innerHTML=
    `<div class="view"><div class="logo">Tun<span>Flix</span> Cards</div>
     <div style="height:26px"></div>${cardHTML(t||0,name,msg,from,photos||[],audio||"")}
     <a class="make-own" href="${location.pathname}">✨ ကိုယ်ပိုင်ကတ် လုပ်ချင်ရင် ဒီကိုနှိပ်ပါ</a></div>`;
  bindPhotos(document); hearts();
} else {
  const grid=document.getElementById("types"), sel=document.getElementById("type");
  TYPES.forEach((x,i)=>{
    grid.innerHTML+=`<div class="card" data-i="${i}"><div class="emoji">${x[0]}</div><h3>${x[1]}</h3><p>${x[2]}</p></div>`;
    sel.innerHTML+=`<option value="${i}">${x[0]} ${x[1]}</option>`;
  });
  grid.addEventListener("click",e=>{
    const c=e.target.closest(".card"); if(!c) return;
    sel.value=c.dataset.i;
    document.querySelector(".maker").scrollIntoView({behavior:"smooth"});
  });
  document.getElementById("theme").addEventListener("change",e=>document.body.className="t"+e.target.value);

  let photoFiles=[], audioBlob=null;
  document.getElementById("photos").addEventListener("change",e=>{
    photoFiles=[...e.target.files].slice(0,8);
    document.getElementById("thumbs").innerHTML=
      photoFiles.map(f=>`<img src="${URL.createObjectURL(f)}">`).join("");
  });
  document.getElementById("audioFile").addEventListener("change",e=>{
    audioBlob=e.target.files[0]||null;
    document.getElementById("recNote").textContent=audioBlob?"🎵 "+audioBlob.name:"";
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
        btn.textContent="🎙️ ကိုယ့်အသံ သွင်းမယ်";
        note.textContent="✅ အသံသွင်းပြီးပြီ";
      };
      recorder.start(); btn.textContent="⏹️ ရပ်မယ်"; note.textContent="🔴 သွင်းနေတယ်…";
    }catch(e){ note.textContent="microphone ခွင့်မရဘူး"; }
  });

  document.getElementById("makeBtn").addEventListener("click",async()=>{
    const t=+sel.value,name=document.getElementById("name").value.trim(),
      from=document.getElementById("from").value.trim(),
      msg=document.getElementById("msg").value.trim(),
      theme=+document.getElementById("theme").value,
      btn=document.getElementById("makeBtn"), result=document.getElementById("result");
    if(!name||!msg){ alert("နာမည်နဲ့ စာသား ထည့်ပေးပါ 💌"); return; }
    btn.disabled=true; btn.textContent="⏳ လုပ်နေတယ်…";
    try{
      let photoUrls=[], audioUrl="";
      const hasMedia=photoFiles.length||audioBlob;
      if(hasMedia && CLOUDINARY.cloud){
        for(const f of photoFiles) photoUrls.push(await upload(f));
        if(audioBlob) audioUrl=await upload(audioBlob);
      } else if(hasMedia){
        // storage မချိတ်ရသေးရင် preview အတွက်ပဲ ပြမယ်
        photoUrls=photoFiles.map(f=>URL.createObjectURL(f));
        audioUrl=audioBlob?URL.createObjectURL(audioBlob):"";
      }
      const shareable = !hasMedia || !!CLOUDINARY.cloud;
      const longLink=location.href.split("?")[0]+"?c="+
        pack([t,name,msg,from,theme,shareable?photoUrls:[],shareable?audioUrl:""]);
      const link=await shorten(longLink);
      result.innerHTML=cardHTML(t,name,msg,from,photoUrls,audioUrl)+
        (shareable
          ? `<p>ဒီ link တိုလေးကို ပို့လိုက်ပါ 👇</p>
             <div class="linkbox"><input id="linkOut" readonly value="${link}">
             <button id="copyBtn">Copy</button></div>`
          : `<p class="note">⚠️ ပုံ/အသံက preview ပဲ ရှိသေးတယ် — link ထဲ ပါသွားဖို့ media storage ချိတ်ရမယ်။</p>
             <div class="linkbox"><input id="linkOut" readonly value="${link}">
             <button id="copyBtn">Copy</button></div>`);
      bindPhotos(result); hearts(16);
      document.getElementById("copyBtn").addEventListener("click",async()=>{
        const inp=document.getElementById("linkOut"); inp.select();
        try{ await navigator.clipboard.writeText(inp.value); }catch(e){ document.execCommand("copy"); }
        document.getElementById("copyBtn").textContent="ကူးပြီးပြီ ✅";
      });
    }catch(e){ alert("မရဘူး — "+e.message); }
    btn.disabled=false; btn.textContent="💌 ကတ်လုပ်မယ်";
  });
}
