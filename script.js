const TYPES = [
  ["🎂","မွေးနေ့","မင်းလိုပဲ လှပတဲ့နေ့လေး ဖြစ်ပါစေ။"],
  ["💗","ချစ်ခြင်း","မပြောဖြစ်တဲ့ စကားလေးတွေ ဒီမှာပြောပါ။"],
  ["🌷","ကျေးဇူးတင်ခြင်း","ကျေးဇူးဆိုတဲ့ စကားလေးကို လှလှပပ ပို့ပါ။"],
  ["🎉","နှစ်သစ်","နှစ်သစ်မှာ ပျော်ရွှင်ပါစေ။"],
  ["🌙","ညချမ်းလေး","ကောင်းကောင်းအိပ်ပျော်ပါစေ။"],
  ["💪","အားပေးခြင်း","မင်း လုပ်နိုင်တယ်၊ ဆက်သွားပါ။"],
];
const esc = s => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// တိုတဲ့ link: အချက်အလက်အားလုံးကို ?c= နောက်မှာ တစ်ခုတည်း ချုံ့ထည့်တယ်
const pack = a => btoa(unescape(encodeURIComponent(JSON.stringify(a))))
  .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unpack = s => JSON.parse(decodeURIComponent(escape(atob(
  s.replace(/-/g,"+").replace(/_/g,"/")))));

function hearts(n=26){
  const icons=["💗","💖","✨","🌸","🎈"];
  for(let i=0;i<n;i++){
    const h=document.createElement("div");
    h.className="heart";h.textContent=icons[i%icons.length];
    h.style.left=Math.random()*100+"vw";
    h.style.animationDuration=(3.5+Math.random()*3)+"s";
    h.style.animationDelay=(Math.random()*1.2)+"s";
    document.body.appendChild(h);
    setTimeout(()=>h.remove(),8000);
  }
}
function cardHTML(t,name,msg,from){
  return `<div class="card pop"><div class="emoji">${TYPES[t][0]}</div>
    <h3>${esc(name)} အတွက်</h3><p class="msg">${esc(msg)}</p>
    ${from?`<div class="from">— ${esc(from)} ထံမှ 💌</div>`:""}</div>`;
}

// link နဲ့ ဝင်လာရင် ကတ်ပဲ ပြမယ်
const q = new URLSearchParams(location.search);
let data = null;
try { if (q.get("c")) data = unpack(q.get("c")); } catch(e) {}
if (!data && q.get("name")) // link အဟောင်းတွေလည်း အလုပ်လုပ်အောင်
  data = [Math.max(0,TYPES.findIndex(x=>x[0]===q.get("type"))), q.get("name"), q.get("msg")||"", "", 0];

if (data) {
  const [t,name,msg,from,theme] = data;
  document.body.className = "t"+(theme||0);
  document.getElementById("app").innerHTML =
    `<div class="view"><div class="logo">Tun<span>Flix</span> Cards</div>
     <div style="height:26px"></div>${cardHTML(t||0,name,msg,from)}
     <a class="make-own" href="${location.pathname}">✨ ကိုယ်ပိုင်ကတ် လုပ်ချင်ရင် ဒီကိုနှိပ်ပါ</a></div>`;
  hearts();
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
  document.getElementById("theme").addEventListener("change",e=>{
    document.body.className="t"+e.target.value;
  });
  document.getElementById("makeBtn").addEventListener("click",()=>{
    const t=+sel.value, name=document.getElementById("name").value.trim(),
          from=document.getElementById("from").value.trim(),
          msg=document.getElementById("msg").value.trim(),
          theme=+document.getElementById("theme").value;
    if(!name||!msg){ alert("နာမည်နဲ့ စာသား ထည့်ပေးပါ 💌"); return; }
    const link=location.href.split("?")[0]+"?c="+pack([t,name,msg,from,theme]);
    document.getElementById("result").innerHTML =
      cardHTML(t,name,msg,from)+
      `<p>ဒီ link ကို ပို့လိုက်ပါ 👇</p>
       <div class="linkbox"><input id="linkOut" readonly value="${link}">
       <button id="copyBtn">Copy</button></div>`;
    hearts(16);
    document.getElementById("copyBtn").addEventListener("click",async()=>{
      const inp=document.getElementById("linkOut"); inp.select();
      try{ await navigator.clipboard.writeText(inp.value); }catch(e){ document.execCommand("copy"); }
      document.getElementById("copyBtn").textContent="ကူးပြီးပြီ ✅";
    });
  });
}
