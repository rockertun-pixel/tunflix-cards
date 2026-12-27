function make() {
  const name = document.getElementById('name').value;
  const msg = document.getElementById('msg').value;
  document.getElementById('result').innerHTML =
    `<div class="card">💌<h3>${name} အတွက်</h3><p>${msg}</p></div>`;
}