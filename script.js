function make() {
  const type = document.getElementById('type').value;
  const name = document.getElementById('name').value;
  const msg = document.getElementById('msg').value;
  const link = location.href.split('?')[0]  +
    '?type=' + encodeURIComponent(type) +
    '&name=' + encodeURIComponent(name) +
    '&msg=' + encodeURIComponent(msg);
  document.getElementById('result').innerHTML =
    `<div class="card">${type}<h3>${name} အတွက်</h3><p>${msg}</p></div>
     <p>ဒီ link ကို ပို့လိုက်ပါ 👇</p>
     <input value="${link}" readonly style="width:80%" onclick="this.select()">`;
}

// link နဲ့ ဝင်လာရင် ကတ်ပဲ ပြမယ်
const q = new URLSearchParams(location.search);
if (q.get('name')) {
  document.body.innerHTML =
    `<h1>TunFlix Cards</h1>
     <div class="card" style="margin:40px auto">${q.get('type') || '💌'}
     <h3>${q.get('name')} အတွက်</h3><p>${q.get('msg') || ''}</p></div>`;
}