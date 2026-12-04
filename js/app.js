var TIPOS = {
  chuva:{t:"Chuva intensa",i:"🌧️",m:"Evite sair de casa e fique longe de janelas."},
  enchente:{t:"Enchente",i:"🌊",m:"Vá para um lugar alto. Não atravesse ruas alagadas."},
  tempestade:{t:"Tempestade",i:"⛈️",m:"Procure abrigo e fique longe de árvores e postes."},
  deslizamento:{t:"Deslizamento",i:"⛰️",m:"Saia de áreas de encosta e siga para um local seguro."}
};
var SEV = {
  atencao:{n:"Atenção",c:"#4FA3F7",vol:.18,sir:600,flash:500,bip:2,rate:.95,vib:[300,200,300]},
  alerta:{n:"Alerta",c:"#FFC400",vol:.28,sir:450,flash:420,bip:3,rate:1,vib:[400,150,400,150,400]},
  emergencia:{n:"Emergência",c:"#FF5A4F",vol:.4,sir:300,flash:340,bip:5,rate:1.05,vib:[700,100,700,100,700,100,700]}
};
var NOMES = {visual:"Perfil: visual",auditiva:"Perfil: auditivo",nenhuma:"Perfil: padrão"};
var TAM = [100,115,130], tam = 0;
var perfil = null, ativo = false, timers = [], audio = null, osc = null, sirenT = null, voltarFoco = null, hist = [];
var $ = function(id){ return document.getElementById(id); };

Object.keys(TIPOS).forEach(function(k){ $("tipo").add(new Option(TIPOS[k].t, k)); });
Object.keys(SEV).forEach(function(k){ $("sev").add(new Option(SEV[k].n, k)); });
$("sev").value = "alerta";

function status(t){ $("status").textContent = t; }
function setTam(n){ tam = Math.max(0, Math.min(2, n)); document.documentElement.style.fontSize = TAM[tam] + "%"; }
function falar(texto, rate, fim){
  if(!("speechSynthesis" in window)){ if(fim) fim(); return; }
  speechSynthesis.cancel();
  var u = new SpeechSynthesisUtterance(texto);
  u.lang = "pt-BR"; u.rate = rate || .95;
  u.onend = u.onerror = function(){ if(fim) fim(); };
  speechSynthesis.speak(u);
}
function somOn(vol, tipo, ms){
  try{
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if(audio.state === "suspended") audio.resume();
    osc = audio.createOscillator();
    var g = audio.createGain();
    g.gain.value = vol; osc.type = tipo; osc.frequency.value = 700;
    osc.connect(g); g.connect(audio.destination); osc.start();
    var alto = false;
    sirenT = setInterval(function(){ alto = !alto; osc.frequency.value = alto ? 950 : 700; }, ms);
  }catch(e){}
}
function somOff(){ clearInterval(sirenT); try{ if(osc) osc.stop(); }catch(e){} osc = null; }
function agendar(fn, ms){ var id = setTimeout(fn, ms); timers.push(id); return id; }
function repetir(fn, ms){ var id = setInterval(fn, ms); timers.push(id); return id; }

function iniciar(k, s, local, msg){
  pararAlerta(true);
  var a = TIPOS[k], v = SEV[s], vol = v.vol * (+$("vol").value);
  var corpo = msg || a.m;
  var texto = "Alerta de " + a.t + ", nível " + v.n + (local ? ", em " + local : "") + ". " + corpo;
  ativo = true; voltarFoco = document.activeElement;
  $("oi").textContent = a.i; $("ot").textContent = a.t; $("om").textContent = corpo;
  $("on").textContent = "Simulação · nível " + v.n + (local ? " · " + local : "");
  $("overlay").style.borderTopColor = v.c;
  $("overlay").hidden = false; $("stop").focus();
  status("ALERTA ATIVO: " + a.t + ", nível " + v.n + (local ? ", " + local : "") + ".");

  if(perfil === "visual"){
    (function ciclo(){
      if(!ativo) return;
      somOn(vol, "sawtooth", v.sir);
      agendar(function(){ somOff(); falar(texto, v.rate, function(){ if(ativo) agendar(ciclo, 1200); }); }, 2200);
    })();
  } else if(perfil === "auditiva"){
    if($("luz").checked) repetir(function(){ $("overlay").classList.toggle("on"); }, v.flash);
    var vibrar = function(){ if(navigator.vibrate) navigator.vibrate(v.vib); };
    vibrar(); repetir(vibrar, 2500);
  } else {
    for(var i = 0; i < v.bip; i++) agendar(function(){ somOn(vol, "sine", 450); agendar(somOff, 200); }, i * 500);
  }
}
function pararAlerta(silencioso){
  var tinha = ativo;
  ativo = false;
  timers.forEach(function(id){ clearTimeout(id); clearInterval(id); });
  timers = [];
  somOff();
  if("speechSynthesis" in window) speechSynthesis.cancel();
  if(navigator.vibrate) navigator.vibrate(0);
  $("overlay").hidden = true; $("overlay").classList.remove("on");
  if(tinha && !silencioso){ status("Alerta encerrado. Nenhum alerta ativo."); }
  if(voltarFoco){ voltarFoco.focus(); voltarFoco = null; }
}
var meus = {};
function hora(d){ d = d || new Date(); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
function renderHist(){
  $("hist").innerHTML = "";
  if(!hist.length){ $("hist").innerHTML = "<li>Nenhum alerta emitido ainda.</li>"; return; }
  hist.slice(0, 10).forEach(function(x){
    var li = document.createElement("li");
    li.style.borderLeftColor = SEV[x.s].c;
    li.textContent = x.h + " · " + TIPOS[x.k].t + " · nível " + SEV[x.s].n + (x.l ? " · " + x.l : "");
    $("hist").appendChild(li);
  });
}
function emitir(k, s, local, msg){
  var id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : null;
  if(id) meus[id] = 1;
  hist.unshift({h:hora(), k:k, s:s, l:local});
  renderHist();
  iniciar(k, s, local, msg);
  DB.enviar({id:id || undefined, tipo:k, gravidade:s, localidade:local || null, mensagem:msg || null}).then(function(ok){
    if(DB.ativo && !ok) $("conexao").textContent = "Não foi possível enviar ao banco. O alerta valeu só neste aparelho.";
  });
}
function receber(a){
  if(meus[a.id] || !TIPOS[a.tipo] || !SEV[a.gravidade]) return;
  hist.unshift({h:hora(new Date(a.criado_em)), k:a.tipo, s:a.gravidade, l:a.localidade || ""});
  renderHist();
  if(perfil && $("receber").checked) iniciar(a.tipo, a.gravidade, a.localidade || "", a.mensagem || "");
}

document.querySelectorAll(".profile").forEach(function(b){
  b.addEventListener("click", function(){
    perfil = b.dataset.p;
    document.body.dataset.perfil = perfil;
    $("welcome").hidden = true; $("app").hidden = false;
    $("badge").textContent = NOMES[perfil];
    setTam(perfil === "visual" ? 2 : 0);
    window.scrollTo(0, 0); $("inicio").focus();
    if(perfil === "visual") falar("Perfil visual ativado. Vá até a seção Alertas, ou aperte 1, 2, 3 ou 4 para testar.", .95);
  });
});
$("form").addEventListener("submit", function(e){
  e.preventDefault();
  emitir($("tipo").value, $("sev").value, $("local").value.trim(), $("msg").value.trim());
});
$("stop").addEventListener("click", function(){ pararAlerta(); });
$("trocar").addEventListener("click", function(){
  pararAlerta(true); status("Nenhum alerta ativo.");
  $("app").hidden = true; $("welcome").hidden = false;
});
$("mais").addEventListener("click", function(){ setTam(tam + 1); });
$("menos").addEventListener("click", function(){ setTam(tam - 1); });
$("ouvir").addEventListener("click", function(){ falar(textoDicas(), .95); });
document.addEventListener("keydown", function(e){
  if(e.key === "Escape" && ativo){ pararAlerta(); return; }
  var t = e.target.tagName;
  if(perfil === "visual" && !ativo && /^[1-4]$/.test(e.key) && t !== "INPUT" && t !== "SELECT"){
    emitir(Object.keys(TIPOS)[+e.key - 1], $("sev").value, $("local").value.trim(), "");
  }
});

/* Dicas e banco de dados */
var DICAS = {
  chuva:["Evite sair de casa durante a chuva forte.","Fique longe de janelas, árvores e postes.","Não mexa em aparelhos elétricos se houver goteiras."],
  enchente:["Vá para um lugar alto e seguro.","Nunca atravesse ruas alagadas a pé ou de carro.","Desligue a energia se a água entrar em casa."],
  tempestade:["Procure abrigo dentro de um prédio.","Evite lugares abertos e árvores.","Deixe o celular carregado."],
  deslizamento:["Saia de encostas se notar rachaduras ou barulho de terra.","Avise os vizinhos e siga para um local seguro.","Só volte quando a Defesa Civil liberar."]
};
function renderDicas(){
  var el = $("dicas-lista");
  el.innerHTML = "";
  Object.keys(TIPOS).forEach(function(k){
    if(!DICAS[k] || !DICAS[k].length) return;
    var det = document.createElement("details"), sm = document.createElement("summary"), ul = document.createElement("ul");
    sm.textContent = TIPOS[k].t;
    DICAS[k].forEach(function(t){ var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
    det.appendChild(sm); det.appendChild(ul); el.appendChild(det);
  });
}
function textoDicas(){
  var t = "";
  Object.keys(TIPOS).forEach(function(k){ if(DICAS[k]) t += TIPOS[k].t + ". " + DICAS[k].join(" ") + " "; });
  return t + "Em emergência real, ligue para a Defesa Civil, 199, ou para os Bombeiros, 193.";
}
renderDicas();
renderHist();

(async function conectar(){
  if(!DB.ativo){ $("conexao").textContent = "Modo local: o banco de dados ainda não foi configurado."; return; }
  $("conexao").textContent = "Conectando ao banco...";
  var d = await DB.dicas();
  if(d.length){
    DICAS = {};
    d.forEach(function(x){ (DICAS[x.tipo] = DICAS[x.tipo] || []).push(x.texto); });
    renderDicas();
  }
  var r = await DB.recentes();
  r.reverse().forEach(function(a){ hist.unshift({h:hora(new Date(a.criado_em)), k:a.tipo, s:a.gravidade, l:a.localidade || ""}); });
  renderHist();
  DB.ouvir(receber, function(s){
    $("conexao").textContent = s === "SUBSCRIBED" ? "Conectado ao banco. Alertas em tempo real ativos." : "Banco: " + s;
  });
})();
