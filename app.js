
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, getDocs, addDoc, updateDoc, setDoc, deleteDoc, doc, query, where } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const EMPRESA_ID = "PROMETEON";
const SESSION_KEY = "prometeon_local_session_v35";
const firebaseConfig = {
  apiKey: "AIzaSyCEq8AFWDsJTlJgyGxDP0lKHlpwk-kgjqM",
  authDomain: "gestaopendencias-5a5cc.firebaseapp.com",
  projectId: "gestaopendencias-5a5cc",
  storageBucket: "gestaopendencias-5a5cc.firebasestorage.app",
  messagingSenderId: "657893063824",
  appId: "1:657893063824:web:9c5d960c3cd51011ab6c15"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let currentUser = null;
let currentTab = "inicio";
let pendencias = [];
let materiais = [];
let users = [];
let planoDia = [];
let materiaisPendencia = [];
let setores = [];
let areas = [];

const FALLBACK_SETORES = [
  { id: "UPGR", nome: "UPGR" },
  { id: "UPA", nome: "UPA" }
];

const FALLBACK_AREAS = [
  { id: "UPGR_CONFECCAO", nome: "Confecção", setorId: "UPGR", setorNome: "UPGR" },
  { id: "UPGR_CORTADEIRAS", nome: "Cortadeiras", setorId: "UPGR", setorNome: "UPGR" },
  { id: "UPGR_FRISOS", nome: "Frisos", setorId: "UPGR", setorNome: "UPGR" },
  { id: "UPA_CONFECCAO", nome: "Confecção", setorId: "UPA", setorNome: "UPA" },
  { id: "UPA_CORTADEIRAS", nome: "Cortadeiras", setorId: "UPA", setorNome: "UPA" },
  { id: "UPA_FRISOS", nome: "Frisos", setorId: "UPA", setorNome: "UPA" }
];

const topoMap = {
  inicio:"home_abertura.png",
  visao:"topo_visao_geral.png",
  pendencias:"topo_pendencias.png",
  materiais:"topo_materiais.png",
  cadastrar_materiais:"topo_cadastrar_materiais.png",
  planejamento:"topo_planejamento.png",
  equipe:"topo_equipe.png",
  gestor:"topo_configuracao.png",
  config:"topo_regras.png"
};

const menuManutentor = [
  ["inicio","Início","icon_inicio.png"],
  ["visao","Visão Geral","icon_visao_geral.png"],
  ["pendencias","Pendências","icon_pendencias.png"],
  ["materiais","Materiais","icon_materiais.png"],
  ["equipe","Equipe","icon_equipe.png"],
  ["config","Configurações","icon_regras.png"]
];

const menuGestor = [
  ["inicio","Início","icon_inicio.png"],
  ["visao","Visão Geral","icon_visao_geral.png"],
  ["pendencias","Pendências","icon_pendencias.png"],
  ["materiais","Materiais","icon_materiais.png"],
  ["cadastrar_materiais","Cadastrar Materiais","icon_cadastrar_materiais.png"],
  ["planejamento","Planejamento","icon_planejamento.png"],
  ["equipe","Equipe","icon_equipe.png"],
  ["gestor","Gestão de Usuários","icon_configuracao.png"],
  ["config","Configurações","icon_regras.png"]
];

function esc(v){ return String(v ?? "").replace(/[&<>"]/g, s => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[s])); }
function badge(v){ return `<span class="badge">${esc(v)}</span>`; }

function setMsg(t, kind="error"){
  const el = document.getElementById("authMsg");
  if(!el) return;
  if(!t){
    el.className = "muted auth-msg-box";
    el.textContent = "";
    return;
  }
  el.className = `auth-msg-box ${kind === "ok" ? "auth-ok" : kind === "loading" ? "auth-loading" : "auth-error"}`;
  el.textContent = t;
}

function setLoginBusy(isBusy, label="Entrar"){
  const btn = document.getElementById("btnLogin");
  if(!btn) return;
  btn.disabled = !!isBusy;
  btn.textContent = label;
}

window.showAuthTab = async function(tab){
  const loginPane = document.getElementById("loginPane");
  const tabLogin = document.getElementById("tabLogin");
  if(loginPane) loginPane.classList.remove("hidden");
  if(tabLogin) tabLogin.classList.add("active");
  setMsg("");
};

function saveSession(user){
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}
function clearSession(){
  localStorage.removeItem(SESSION_KEY);
}
function loadSession(){
  try{
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  }catch{
    return null;
  }
}

async function loadUsers(){
  users = [];
  const snap = await getDocs(collection(db, "users"));
  snap.forEach(d => users.push({ id: d.id, ...d.data() }));
  console.log("USERS LIDOS:", users);
}
async function loadPendencias(){
  pendencias = [];
  const snap = await getDocs(collection(db, "empresas", EMPRESA_ID, "pendencias"));
  snap.forEach(d => pendencias.push({ id: d.id, ...d.data() }));
}
async function loadMateriais(){
  materiais = [];
  const snap = await getDocs(collection(db, "materiais"));
  snap.forEach(d => materiais.push({ id: d.id, ...d.data() }));
}
async function loadSetores(){
  setores = [];
  try{
    const snap = await getDocs(collection(db, "setores"));
    snap.forEach(d => setores.push({ id: d.id, ...d.data() }));
  }catch(e){
    console.error("Falha ao carregar setores:", e);
  }
  if(!setores.length){
    setores = [...FALLBACK_SETORES];
  }
  setores.sort((a,b) => String(a.nome || a.id).localeCompare(String(b.nome || b.id)));
}
async function loadAreas(){
  areas = [];
  try{
    const snap = await getDocs(collection(db, "areas"));
    snap.forEach(d => areas.push({ id: d.id, ...d.data() }));
  }catch(e){
    console.error("Falha ao carregar áreas:", e);
  }
  if(!areas.length){
    areas = [...FALLBACK_AREAS];
  }
  areas.sort((a,b) => String(a.nome || a.id).localeCompare(String(b.nome || b.id)));
}
async function preload(){
  await Promise.all([loadUsers(), loadPendencias(), loadMateriais(), loadSetores(), loadAreas()]);
}


function nomeSetor(s){ return String(s?.nome || s?.id || ""); }
function nomeArea(a){ return String(a?.nome || a?.id || ""); }
function setorIdFromValue(v){
  const s = setores.find(x => String(x.id) === String(v) || String(x.nome) === String(v));
  return s ? s.id : String(v || "");
}
function areasDoSetor(setorVal){
  const sid = setorIdFromValue(setorVal);
  const setorObj = setores.find(s => String(s.id) === String(sid) || String(s.nome) === String(setorVal));
  const setorNome = String(setorObj?.nome || setorVal || "");
  return areas.filter(a => {
    const aSetorId = String(a.setorId || a.setor || "");
    const aSetorNome = String(a.setorNome || "");
    return aSetorId === String(sid) || aSetorId === setorNome || aSetorNome === setorNome;
  });
}
function preencherSelectSetores(selectId, selected=""){
  const el = document.getElementById(selectId);
  if(!el) return;
  el.innerHTML = '<option value="">Selecione o setor</option>' + setores.map(s => `<option value="${esc(s.id)}" ${String(selected)===String(s.id)||String(selected)===String(s.nome)?'selected':''}>${esc(nomeSetor(s))}</option>`).join("");
}
function preencherSelectAreas(selectId, setorVal, selected="", allowEmptyLabel="Selecione a área"){
  const el = document.getElementById(selectId);
  if(!el) return;
  const lista = areasDoSetor(setorVal);
  el.innerHTML = `<option value="">${allowEmptyLabel}</option>` + lista.map(a => `<option value="${esc(a.id)}" ${String(selected)===String(a.id)||String(selected)===String(a.nome)?'selected':''}>${esc(nomeArea(a))}</option>`).join("");
}
function bindCadastroEstrutura(prefix){
  const setor = document.getElementById(prefix + "Setor");
  const area = document.getElementById(prefix + "Area");
  const padrinho = document.getElementById(prefix + "Padrinho");
  if(!setor || !area || !padrinho) return;

  preencherSelectSetores(prefix + "Setor");
  preencherSelectAreas(prefix + "Area", "", "", "Selecione a área");
  preencherSelectAreas(prefix + "Padrinho", "", "", "Sem padrinho");

  setor.onchange = () => {
    preencherSelectAreas(prefix + "Area", setor.value, "", "Selecione a área");
    preencherSelectAreas(prefix + "Padrinho", setor.value, "", "Sem padrinho");
  };
}


async function garantirEstruturaBase(){
  await loadSetores();
  await loadAreas();

  const setoresDesejados = ["UPGR", "UPA"];
  const setorMap = {};

  for(const nome of setoresDesejados){
    let existente = setores.find(s => String(s.nome || s.id) === nome);
    if(!existente){
      const ref = await addDoc(collection(db, "setores"), {
        nome,
        workspaceId: "default",
        createdAt: new Date().toISOString()
      });
      existente = { id: ref.id, nome, workspaceId: "default" };
      setores.push(existente);
    }
    setorMap[nome] = existente.id;
  }

  const areasDesejadas = [
    { nome: "Confecção", setorNome: "UPGR" },
    { nome: "Cortadeiras", setorNome: "UPGR" },
    { nome: "Frisos", setorNome: "UPGR" },
    { nome: "Confecção", setorNome: "UPA" },
    { nome: "Cortadeiras", setorNome: "UPA" },
    { nome: "Frisos", setorNome: "UPA" }
  ];

  for(const item of areasDesejadas){
    const setorId = setorMap[item.setorNome];
    let existente = areas.find(a =>
      String(a.nome || a.id) === item.nome &&
      (
        String(a.setorId || a.setor || "") === String(setorId) ||
        String(a.setorNome || "") === String(item.setorNome)
      )
    );
    if(!existente){
      const ref = await addDoc(collection(db, "areas"), {
        nome: item.nome,
        setorId,
        setorNome: item.setorNome,
        workspaceId: "default",
        createdAt: new Date().toISOString()
      });
      areas.push({ id: ref.id, nome: item.nome, setorId, setorNome: item.setorNome });
    }
  }

  await loadSetores();
  await loadAreas();
}

function validarEstruturaSetorArea(){
  if(!setores.length) return "Nenhum setor cadastrado.";
  if(!areas.length) return "Nenhuma área cadastrada.";
  const algumVinculo = setores.some(s => areasDoSetor(s.id).length > 0 || areasDoSetor(s.nome).length > 0);
  if(!algumVinculo) return "As áreas não estão vinculadas corretamente aos setores.";
  return "";
}

function normalizeTerm(s){
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
function inferCategoria(texto){
  const t = normalizeTerm(texto);
  if(t.includes("paraf")) return "Fixação";
  if(t.includes("rol")) return "Rolamento";
  if(t.includes("correia")) return "Transmissão";
  if(t.includes("graxa") || t.includes("lub")) return "Lubrificação";
  if(t.includes("sensor")) return "Sensor";
  if(t.includes("contator") || t.includes("fus")) return "Elétrica";
  if(t.includes("valvula") || t.includes("mangueira") || t.includes("pneu")) return "Pneumática";
  return "Geral";
}
function parseMaterial(raw){
  const nome = raw.nome || "";
  const parts = nome.split("—");
  const codigo = String(raw.codigo || parts[0] || "").trim();
  const descricao = String(raw.descricao || (parts.length > 1 ? parts.slice(1).join("—") : nome) || "").trim();
  const categoria = String(raw.categoria || "").trim() || inferCategoria(`${codigo} ${descricao} ${nome}`);
  const unidade = String(raw.unidade || "").trim();
  const workspaceId = String(raw.workspaceId || "").trim();
  return { ...raw, codigo, descricao, categoria, unidade, workspaceId, nome };
}
function tokenScore(text, tokens, weight){
  let score = 0;
  for(const tok of tokens){
    if(text === tok) score += weight * 4;
    else if(text.startsWith(tok)) score += weight * 3;
    else if(text.includes(tok)) score += weight * 2;
  }
  return score;
}
function materialScore(material, busca){
  const q = normalizeTerm(busca);
  if(!q) return 1;
  const tokens = q.split(/\s+/).filter(Boolean);
  const codigo = normalizeTerm(material.codigo);
  const desc = normalizeTerm(material.descricao);
  const cat = normalizeTerm(material.categoria);
  let score = 0;
  score += tokenScore(codigo, tokens, 10);
  score += tokenScore(desc, tokens, 6);
  score += tokenScore(cat, tokens, 3);
  if(codigo.includes(q)) score += 30;
  if(desc.includes(q)) score += 20;
  if(cat.includes(q)) score += 10;
  return score;
}
function categoriasDisponiveis(){
  const set = new Set(materiais.map(m => parseMaterial(m).categoria));
  return ["TODOS", ...Array.from(set).sort()];
}
function filtrarMateriaisMotor(busca, categoria){
  let list = materiais.map(parseMaterial);
  if(categoria && categoria !== "TODOS") list = list.filter(m => m.categoria === categoria);
  list = list.map(m => ({...m, _score: materialScore(m, busca)})).filter(m => m._score > 0).sort((a,b) => b._score - a._score || a.codigo.localeCompare(b.codigo));
  return list.slice(0, 40);
}
function renderMaterialResults(prefix, allowAdd){
  const busca = document.getElementById(`${prefix}Busca`)?.value || "";
  const categoria = document.getElementById(`${prefix}Categoria`)?.value || "TODOS";
  const box = document.getElementById(`${prefix}Resultados`);
  if(!box) return;
  const parsed = materiais.map(parseMaterial);
  if(!parsed.length){
    box.innerHTML = `<div class="list-item">Nenhum material cadastrado.</div>`;
    return;
  }
  const results = filtrarMateriaisMotor(busca, categoria);
  if(!results.length){
    box.innerHTML = `<div class="list-item">Nenhum material encontrado para esta busca/filtro.</div>`;
    return;
  }
  box.innerHTML = results.map(m => `
    <div class="material-row">
      <div class="material-code">${esc(m.codigo)}</div>
      <span class="material-desc">${esc(m.descricao)}</span>
      <div class="material-meta">Categoria: ${esc(m.categoria)}${m.unidade ? ` • Unidade: ${esc(m.unidade)}` : ""}</div>
      ${allowAdd ? `<div class="row"><button class="small-btn secondary" onclick="adicionarMaterialPend('${esc(m.id)}')">Adicionar</button></div>` : ``}
    </div>
  `).join("");
}
function materialJaAdicionado(id){ return materiaisPendencia.findIndex(x => x.id === id); }
window.adicionarMaterialPend = function(id){
  const qtd = Math.max(1, Number(document.getElementById("pendQtd")?.value || 1));
  const m = materiais.map(parseMaterial).find(x => x.id === id);
  if(!m) return alert("Material não encontrado.");
  const idx = materialJaAdicionado(id);
  if(idx >= 0) materiaisPendencia[idx].quantidade += qtd;
  else materiaisPendencia.push({ id:m.id, codigo:m.codigo, descricao:m.descricao, categoria:m.categoria, unidade:m.unidade || "", quantidade:qtd });
  renderListaMateriaisPendencia();
};
window.alterarQtdPend = function(i, delta){
  materiaisPendencia[i].quantidade = Math.max(1, Number(materiaisPendencia[i].quantidade || 1) + delta);
  renderListaMateriaisPendencia();
};
window.remMatPend = function(i){
  materiaisPendencia.splice(i,1);
  renderListaMateriaisPendencia();
};

function userCanManage(){
  return currentUser && (currentUser.role === "gestor" || currentUser.role === "gestor_global");
}

async function existeCartaoPonto(cartao, ignoreId=""){
  const alvo = String(cartao || "").trim();
  return users.some(u => String(u.cartaoPonto || "").trim() === alvo && String(u.id || "") !== String(ignoreId || ""));
}

window.loginInterno = async function(){
  try{
    const cartao = document.getElementById("loginCartao")?.value.trim() || "";
    const senha = document.getElementById("loginSenha")?.value.trim() || "";

    if(!cartao || !senha){
      alert("Preencha cartão ponto e senha.");
      return;
    }
    if(!/^\d+$/.test(cartao)){
      alert("Cartão ponto deve conter apenas números.");
      return;
    }
    if(!/^\d+$/.test(senha)){
      alert("Senha deve conter apenas números.");
      return;
    }

    setLoginBusy(true, "Entrando...");
    await loadUsers();

    const matchCartao = users.filter(u => String(u.cartaoPonto || "").trim() === cartao);
    const matchSenha = users.filter(u => String(u.senhaNumerica || "").trim() === senha);
    const matchEmpresa = users.filter(u => String(u.empresaId || "").trim() === "PROMETEON");

    const user = users.find(u =>
      String(u.cartaoPonto || "").trim() === cartao &&
      String(u.senhaNumerica || "").trim() === senha &&
      String(u.empresaId || "").trim() === "PROMETEON" &&
      u.ativo !== false
    );

    if(!user){
      alert(
        "Login não encontrado.\n\n" +
        "Usuários carregados: " + users.length + "\n" +
        "Cartão compatível: " + matchCartao.length + "\n" +
        "Senha compatível: " + matchSenha.length + "\n" +
        "Empresa compatível: " + matchEmpresa.length
      );
      setLoginBusy(false, "Entrar");
      return;
    }

    currentUser = user;
    saveSession(user);
    document.getElementById("authView").classList.add("hidden");
    document.getElementById("appView").classList.remove("hidden");
    buildMenu();
    await Promise.all([loadPendencias(), loadMateriais()]);
    render();
    setTimeout(centerActiveMenu, 80);
    setLoginBusy(false, "Entrar");
  }catch(e){
    console.error("ERRO LOGIN:", e);
    alert("Erro no login: " + (e.message || e));
    setLoginBusy(false, "Entrar");
  }
};

window.cadastrarInterno = async function(){
  setMsg("Cadastro inicial desativado. Solicite ao gestor global a criação do usuário.", "error");
};

function updateHeaderMetaVisibility(){
  const meta = document.querySelector(".header-meta");
  if(!meta) return;
  const cleanTabs = ["inicio","visao","pendencias","materiais","planejamento","equipe","cadastrar_materiais"];
  meta.classList.toggle("home-clean", cleanTabs.includes(currentTab));
}
function centerActiveMenu(){
  const active = document.querySelector("#menuCarousel .item.active");
  if(active) active.scrollIntoView({behavior:"smooth", inline:"center", block:"nearest"});
}
function buildMenu(){
  const items = userCanManage() ? menuGestor : menuManutentor;
  const menu = document.getElementById("menuCarousel");
  if(!menu) return;
  menu.className = "bottom-nav premium-nav";
  menu.innerHTML = items.map(([key,label,icon]) =>
    `<div class="item ${key===currentTab ? "active" : ""}" onclick="openTab('${key}')" title="${label}">
      <img src="${icon}" alt="${label}">
    </div>`
  ).join("");
  setTimeout(() => {
    centerActiveMenu();
    syncCarouselActiveByCenter();
    attachPremiumInteractions();
  }, 50);
}
window.openTab = function(tab){
  premiumVibrate(8);
  if(currentTab === tab){
    setTimeout(() => {
      centerActiveMenu();
      syncCarouselActiveByCenter();
    }, 40);
    return;
  }
  currentTab = tab;
  buildMenu();
  renderWithTransition();
  setTimeout(() => {
    centerActiveMenu();
    syncCarouselActiveByCenter();
  }, 80);
};
window.logout = function(){
  clearSession();
  currentUser = null;
  document.getElementById("authView").classList.remove("hidden");
  document.getElementById("appView").classList.add("hidden");
  showAuthTab("login");
};

function criticidadePeso(v){ if(v==="alta") return 3; if(v==="media") return 2; return 1; }
function tipoPeso(v){ if(v==="seguranca") return 6; if(v==="qualidade") return 5; if(v==="producao") return 4; return 0; }
function esforcoPeso(v){ if(v==="pesado") return 1.5; if(v==="medio") return 1.2; return 1; }
function statusSafe(v){ const map={aberta:"Aberta",aguardando_material:"Aguardando material",em_atendimento:"Em atendimento",aguardando_parada:"Aguardando parada",maquina_parada:"Máquina parada",nao_iniciada:"Não iniciada",em_andamento:"Em andamento",concluido:"Concluído"}; return map[v] || v || "-"; }
function statusBloqueado(v){ return ["aguardando_material","aguardando_parada"].includes(v); }
function tempoReal(p){ const exec=Number(p.tempoExec||1); const prep=Number(p.tempoPrep||0); return (exec+prep) * esforcoPeso(p.esforco || "leve"); }
function prioridadeTotal(p){ let x = criticidadePeso(p.criticidade || "baixa") + tipoPeso(p.tipo || ""); if(p.maquinaParada || p.status==="maquina_parada") x += 10; return x; }
function pendenciasPorPerfil(){
  if(userCanManage()) return pendencias;
  return pendencias.filter(p => (!currentUser.setor || p.setor === currentUser.setor) && (!currentUser.area || p.area === currentUser.area));
}

function render(){
  const topImage = document.getElementById("topImage");
  document.body.classList.toggle("inicio-fixo", currentTab === "inicio");
  document.body.classList.toggle("app-premium-ui", true);

  if(currentTab === "inicio"){
    if(topImage) topImage.style.display = "none";
    updateHeaderMetaVisibility();
    return renderInicio();
  }

  if(topImage){
    const nextSrc = topoMap[currentTab] || "topo_visao_geral.png";
    if(topImage.getAttribute("src") !== nextSrc){
      topImage.classList.add("top-fade-out");
      setTimeout(() => {
        topImage.style.display = "block";
        topImage.src = nextSrc;
        topImage.classList.remove("top-fade-out");
        topImage.classList.add("top-fade-in");
        setTimeout(() => topImage.classList.remove("top-fade-in"), 220);
      }, 110);
    } else {
      topImage.style.display = "block";
    }
  }

  updateHeaderMetaVisibility();
  if(currentTab==="visao") return renderVisao();
  if(currentTab==="pendencias") return renderPendencias();
  if(currentTab==="materiais") return renderMateriais();
  if(currentTab==="cadastrar_materiais") return renderCadastrarMateriais();
  if(currentTab==="planejamento") return renderPlanejamento();
  if(currentTab==="equipe") return renderEquipe();
  if(currentTab==="gestor") return renderGestor();
  if(currentTab==="config") return renderConfig();
}

function renderInicio(){
  document.getElementById("cardCentral").innerHTML = `
    <section class="opening-screen premium-opening">
      <div class="opening-frame">
        <img src="home_abertura.png" alt="Manutenção Prometeon" class="opening-image premium-image">
      </div>
    </section>`;
}

function renderVisao(){
  document.getElementById("cardCentral").innerHTML = `
    <div class="home-hero hero-card">
      <img src="logo_prometeon_exata.png" alt="Manutenção Prometeon">
    </div>`;
  applyCardCascade();
}
function renderListaMateriaisPendencia(){
  const box=document.getElementById("listaMateriaisPendencia");
  if(!box) return;
  if(!materiaisPendencia.length){ box.innerHTML = `<div class="list-item">Nenhum material adicionado.</div>`; return; }
  box.innerHTML = materiaisPendencia.map((m,i)=>`<div class="material-added"><div class="material-code">${esc(m.codigo)} • Qtd: ${esc(m.quantidade)}</div><span class="material-desc">${esc(m.descricao)}</span><div class="material-meta">Categoria: ${esc(m.categoria)}${m.unidade ? ` • Unidade: ${esc(m.unidade)}` : ""}</div><div class="row"><button class="small-btn" onclick="alterarQtdPend(${i}, -1)">-1</button><button class="small-btn" onclick="alterarQtdPend(${i}, 1)">+1</button><button class="small-btn secondary" onclick="remMatPend(${i})">Remover</button></div></div>`).join("");
}
function renderPendencias(){
  requestAnimationFrame(() => setTimeout(applyCardCascade, 10));
  materiaisPendencia=[];

  document.getElementById("cardCentral").innerHTML = `
    <div class="progress-wrap"><div class="progress-bar">
      <div class="progress-step">1. Local</div><div class="progress-step">2. Atividade</div><div class="progress-step">3. Prioridade</div>
      <div class="progress-step">4. Execução</div><div class="progress-step">5. Status</div><div class="progress-step">6. Materiais</div>
    </div></div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">1</div><strong>Local da atividade</strong></div>
      <select id="pSetor"><option value="">Selecione o setor</option><option value="UPA">UPA</option><option value="UPGR">UPGR</option></select>
      <div class="hint">Escolha o setor onde a atividade será realizada.</div>
      <select id="pArea"><option value="">Selecione a área</option><option value="Confecção">Confecção</option><option value="Cortadeiras">Cortadeiras</option><option value="Frisos">Frisos</option></select>
      <div class="hint">Escolha a área responsável pela execução.</div>
      <input id="pMaquina" placeholder="Ex: CTB1, LCG2, MONO2">
      <div class="hint">Informe a máquina ou equipamento onde está a pendência.</div>
    </div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">2</div><strong>Atividade</strong></div>
      <input id="pTitulo" placeholder="Ex: Troca de rolamento da CTB1">
      <div class="hint">Use um nome curto e objetivo para identificar a atividade.</div>
      <textarea id="pDesc" placeholder="Descreva o problema encontrado e o que precisa ser executado."></textarea>
      <div class="hint">Detalhe técnico da atividade.</div>
    </div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">3</div><strong>Prioridade</strong></div>
      <select id="pCriticidade"><option value="alta">Alta</option><option value="media">Média</option><option value="baixa">Baixa</option></select>
      <div class="hint">Defina o impacto da pendência no processo.</div>
      <select id="pTipo"><option value="seguranca">Segurança</option><option value="qualidade">Qualidade</option><option value="producao">Produção</option><option value="outra">Outra</option></select>
      <div class="hint">Classifique a pendência conforme o motivo principal.</div>
    </div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">4</div><strong>Execução</strong></div>
      <input id="pTempoExec" placeholder="Ex: 2">
      <div class="hint">Horas de execução.</div>
      <input id="pTempoPrep" placeholder="Ex: 0.5">
      <div class="hint">Tempo de preparação.</div>
      <select id="pEsforco"><option value="leve">Leve</option><option value="medio">Médio</option><option value="pesado">Pesado</option></select>
      <div class="hint">Esforço físico da atividade.</div>
    </div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">5</div><strong>Status inicial</strong></div>
      <select id="pStatus"><option value="aberta">Aberta</option><option value="aguardando_material">Aguardando material</option><option value="em_atendimento">Em atendimento</option><option value="aguardando_parada">Aguardando parada</option><option value="maquina_parada">Máquina parada</option></select>
      <div class="hint">Situação atual da atividade.</div>
    </div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">6</div><strong>Materiais</strong></div>
      <div class="section-title">Busca inteligente + filtro técnico</div>
      <div class="grid-3">
        <input id="pendBusca" placeholder="Buscar por código, descrição ou termo técnico">
        <select id="pendCategoria"></select>
        <input id="pendQtd" class="qty-box" type="number" min="1" step="1" value="1" placeholder="Qtd">
      </div>
      <div class="hint">Exemplos: paraf, m8, rol 6205, sensor 12v.</div>
      <div id="pendResultados"></div>
      <div class="section-title">Materiais vinculados à pendência</div>
      <div id="listaMateriaisPendencia"></div>
    </div>

    <div class="module-panel"><button id="btnSalvarPendencia">Salvar pendência</button></div>`;

  const sel = document.getElementById("pendCategoria");
  sel.innerHTML = categoriasDisponiveis().map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
  document.getElementById("pendBusca").addEventListener("input", () => renderMaterialResults("pend", true));
  document.getElementById("pendCategoria").addEventListener("change", () => renderMaterialResults("pend", true));
  document.getElementById("btnSalvarPendencia").addEventListener("click", salvarPendencia);
  renderMaterialResults("pend", true);
  renderListaMateriaisPendencia();
}
async function salvarPendencia(){
  const payload = {
    titulo:document.getElementById("pTitulo").value.trim(),
    maquina:document.getElementById("pMaquina").value.trim(),
    setor:document.getElementById("pSetor").value,
    area:document.getElementById("pArea").value,
    criticidade:document.getElementById("pCriticidade").value,
    tipo:document.getElementById("pTipo").value,
    tempoExec:Number(document.getElementById("pTempoExec").value || 1),
    tempoPrep:Number(document.getElementById("pTempoPrep").value || 0),
    esforco:document.getElementById("pEsforco").value,
    status:document.getElementById("pStatus").value,
    maquinaParada:document.getElementById("pStatus").value === "maquina_parada",
    descricao:document.getElementById("pDesc").value.trim(),
    materiais:materiaisPendencia.map(m => ({ id:m.id, codigo:m.codigo, descricao:m.descricao, categoria:m.categoria, unidade:m.unidade || "", quantidade:m.quantidade })),
    execucao:"nao_iniciada",
    createdBy:currentUser.id || "",
    createdAt:new Date().toISOString()
  };
  if(!payload.setor || !payload.area || !payload.maquina || !payload.titulo) return alert("Preencha setor, área, máquina e título.");
  await addDoc(collection(db, "empresas", EMPRESA_ID, "pendencias"), payload);
  await loadPendencias();
  currentTab = "visao";
  buildMenu();
  render();
}
function renderMateriais(){
  requestAnimationFrame(() => setTimeout(applyCardCascade, 10));
  document.getElementById("cardCentral").innerHTML = `
    <div class="module-panel">
      <div class="section-title">Consulta inteligente de materiais</div>
      <div class="grid-3">
        <input id="matBusca" placeholder="Buscar por código, descrição ou termo técnico">
        <select id="matCategoria"></select>
        <div class="hint">Consulta técnica</div>
      </div>
      <div class="hint">Busca inteligente igual ao módulo usado em Pendências.</div>
      <div id="matResultados"></div>
    </div>`;
  const sel = document.getElementById("matCategoria");
  sel.innerHTML = categoriasDisponiveis().map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
  document.getElementById("matBusca").addEventListener("input", () => renderMaterialResults("mat", false));
  document.getElementById("matCategoria").addEventListener("change", () => renderMaterialResults("mat", false));
  renderMaterialResults("mat", false);
}
function renderCadastrarMateriais(){
  requestAnimationFrame(() => setTimeout(applyCardCascade, 10));
  if(!userCanManage()){
    document.getElementById("cardCentral").innerHTML = `<div class="module-panel"><div class="muted">Acesso restrito.</div></div>`;
    return;
  }
  document.getElementById("cardCentral").innerHTML = `
    <div class="module-panel">
      <div class="section-title">Cadastrar material por texto</div>
      <input id="novoCodigo" placeholder="Código. Ex: PAR-M8X30">
      <input id="novoDescricao" placeholder="Descrição. Ex: Parafuso sextavado M8 x 30">
      <input id="novaCategoria" placeholder="Categoria. Ex: Fixação">
      <input id="novaUnidade" placeholder="Unidade. Ex: PC">
      <button id="btnNovoMaterial">Cadastrar material</button>
    </div>
    <div class="module-panel">
      <div class="section-title">Cadastro por CSV</div>
      <textarea id="csvMateriais" placeholder="codigo,descricao,categoria,unidade\nPAR-M8X30,Parafuso sextavado M8 x 30,Fixação,PC"></textarea>
      <button id="btnImportarCSV">Importar CSV</button>
      <div class="hint">Formato: codigo, descricao, categoria, unidade.</div>
    </div>`;
  document.getElementById("btnNovoMaterial").addEventListener("click", salvarMaterial);
  document.getElementById("btnImportarCSV").addEventListener("click", importarCSV);
}
async function salvarMaterial(){
  const codigo=document.getElementById("novoCodigo")?.value.trim() || "";
  const descricao=document.getElementById("novoDescricao")?.value.trim() || "";
  const categoria=(document.getElementById("novaCategoria")?.value.trim() || "") || inferCategoria(`${codigo} ${descricao}`);
  const unidade=document.getElementById("novaUnidade")?.value.trim() || "";
  if(!codigo || !descricao) return alert("Informe código e descrição.");
  await addDoc(collection(db,"materiais"), { nome:`${codigo} — ${descricao}`, codigo, descricao, categoria, unidade, workspaceId:"default", createdAt:new Date().toISOString() });
  await loadMateriais();
  renderCadastrarMateriais();
}
async function importarCSV(){
  const raw = (document.getElementById("csvMateriais")?.value || "").trim();
  if(!raw) return alert("Cole o conteúdo CSV.");
  const linhas = raw.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  if(linhas.length < 2) return alert("Informe cabeçalho e ao menos uma linha.");
  let count = 0;
  for(const linha of linhas.slice(1)){
    const cols = linha.split(",").map(x => x.trim());
    const codigo = cols[0] || "";
    const descricao = cols[1] || "";
    const categoria = cols[2] || inferCategoria(`${codigo} ${descricao}`);
    const unidade = cols[3] || "";
    if(!codigo || !descricao) continue;
    await addDoc(collection(db,"materiais"), { nome:`${codigo} — ${descricao}`, codigo, descricao, categoria, unidade, workspaceId:"default", createdAt:new Date().toISOString() });
    count++;
  }
  await loadMateriais();
  alert(`Importação concluída. Materiais importados: ${count}.`);
  renderCadastrarMateriais();
}

function gerarPlano(){
  const tarefas=[...pendencias].filter(p=>!statusBloqueado(p.status)).sort((a,b)=>prioridadeTotal(b)-prioridadeTotal(a));
  const manutentores = users.filter(u=>u.role==="manutentor" && u.ativo !== false);
  const base=(manutentores.length ? manutentores : []).map(u=>({nome:u.nome,setor:u.setor,area:u.area,horas:0,tarefas:[]}));
  tarefas.forEach(t=>{
    const needed=Number(t.quantidadeManutentores || 1);
    const horas=tempoReal(t);
    const candidatos=base.filter(b=>b.setor===t.setor && b.area===t.area).sort((a,b)=>a.horas-b.horas);
    for(let i=0;i<needed;i++){
      const alvo=candidatos[i] || candidatos[0];
      if(!alvo) continue;
      if(alvo.horas + horas <= 8){
        alvo.tarefas.push({titulo:t.titulo,horas,prioridade:prioridadeTotal(t),status:t.status});
        alvo.horas += horas;
      }
    }
  });
  planoDia=base;
}
function renderPlanejamento(){
  requestAnimationFrame(() => setTimeout(applyCardCascade, 10));
  gerarPlano();
  document.getElementById("cardCentral").innerHTML = `<div class="module-panel">${planoDia.length ? planoDia.map(p=>`<div class="list-item"><strong>${esc(p.nome)}</strong><br>${badge(p.setor)} ${badge(p.area)}<div class="muted">Carga: ${p.horas.toFixed(1)}h / 8h</div><div style="margin-top:8px">${p.tarefas.length ? p.tarefas.map(t=>`${esc(t.titulo)} • ${t.horas.toFixed(1)}h • prioridade ${t.prioridade}`).join("<br>") : "Sem tarefas"}</div></div>`).join("") : `<div class="list-item">Sem programação.</div>`}</div>`;
}
function renderEquipe(){
  requestAnimationFrame(() => setTimeout(applyCardCascade, 10));
  if(!planoDia.length) gerarPlano();
  const minha = userCanManage() ? planoDia : planoDia.filter(p=>p.nome===currentUser.nome);
  document.getElementById("cardCentral").innerHTML = `<div class="module-panel">${minha.length ? minha.map(p=>`<div class="list-item"><strong>${esc(p.nome)}</strong><br>${badge(p.setor || "-")} ${badge(p.area || "-")}<div class="muted">Carga atual: ${p.horas.toFixed(1)}h</div><div style="margin-top:8px">${p.tarefas.length ? p.tarefas.map(t=>`${esc(t.titulo)} • ${t.horas.toFixed(1)}h`).join("<br>") : "Sem tarefas"}</div></div>`).join("") : `<div class="list-item">Sem programação.</div>`}</div>`;
}


window.cadastrarUsuarioGestao = async function(){
  if(!currentUser || currentUser.role !== "gestor_global"){ alert("Acesso permitido somente para gestor global."); return; }
  try{
    const nome = document.getElementById("guNome").value.trim();
    const cartao = document.getElementById("guCartao").value.trim();
    const senha = document.getElementById("guSenha").value.trim();
    const role = document.getElementById("guRole").value;
    const setorVal = document.getElementById("guSetor").value;
    const areaVal = document.getElementById("guArea").value;
    const padrinhoVal = document.getElementById("guPadrinho").value;

    if(!nome || !cartao || !senha) throw new Error("Preencha nome, cartão ponto e senha.");
    if(!/^\d+$/.test(cartao)) throw new Error("Cartão ponto deve conter apenas números.");
    if(!/^\d+$/.test(senha)) throw new Error("Senha deve conter apenas números.");
    if(!setorVal || !areaVal) throw new Error("Selecione setor e área.");
    if(await existeCartaoPonto(cartao)) throw new Error("Já existe usuário com esse cartão ponto.");

    const setorObj = setores.find(s => String(s.id) === String(setorVal));
    const areaObj = areas.find(a => String(a.id) === String(areaVal));
    const padrinhoObj = areas.find(a => String(a.id) === String(padrinhoVal));

    await addDoc(collection(db, "users"), {
      nome, cartaoPonto: cartao, senhaNumerica: senha, role,
      setorId: setorObj?.id || "", setor: setorObj?.nome || setorObj?.id || "",
      areaId: areaObj?.id || "", area: areaObj?.nome || areaObj?.id || "",
      areaPadrinhoId: padrinhoObj?.id || "", areaPadrinho: padrinhoObj?.nome || "",
      empresaId: EMPRESA_ID, ativo: true, createdAt: new Date().toISOString()
    });
    await loadUsers();
    renderGestor();
    alert("Usuário cadastrado com sucesso.");
  }catch(e){
    alert(e.message || "Falha ao cadastrar usuário.");
  }
};
window.editarUsuarioPrompt = async function(userId){
  if(!currentUser || currentUser.role !== "gestor_global"){ alert("Acesso permitido somente para gestor global."); return; }
  const u = users.find(x => String(x.id) === String(userId));
  if(!u) return alert("Usuário não encontrado.");
  const nome = prompt("Nome", u.nome || ""); if(nome === null) return;
  const cartao = prompt("Cartão ponto", u.cartaoPonto || ""); if(cartao === null) return;
  const senha = prompt("Senha numérica", u.senhaNumerica || ""); if(senha === null) return;
  const setor = prompt("Setor", u.setor || ""); if(setor === null) return;
  const area = prompt("Área", u.area || ""); if(area === null) return;
  const padrinho = prompt("Área padrinho", u.areaPadrinho || ""); if(padrinho === null) return;
  const role = prompt("Perfil (manutentor, gestor, gestor_global)", u.role || "manutentor"); if(role === null) return;
  if(!/^\d+$/.test(String(cartao).trim())) return alert("Cartão ponto deve conter apenas números.");
  if(!/^\d+$/.test(String(senha).trim())) return alert("Senha deve conter apenas números.");
  if(await existeCartaoPonto(cartao, userId)) return alert("Já existe usuário com esse cartão ponto.");
  await updateDoc(doc(db, "users", userId), {
    nome: String(nome).trim(),
    cartaoPonto: String(cartao).trim(),
    senhaNumerica: String(senha).trim(),
    setor: String(setor).trim(),
    area: String(area).trim(),
    areaPadrinho: String(padrinho).trim(),
    role: String(role).trim()
  });
  await loadUsers();
  renderGestor();
};
window.alternarStatusUsuario = async function(userId, ativoNovo){
  if(!currentUser || currentUser.role !== "gestor_global"){ alert("Acesso permitido somente para gestor global."); return; }
  await updateDoc(doc(db, "users", userId), { ativo: !!ativoNovo });
  await loadUsers();
  renderGestor();
};
function renderGestor(){
  requestAnimationFrame(() => setTimeout(applyCardCascade, 10));
  if(!userCanManage()){
    document.getElementById("cardCentral").innerHTML = `<div class="module-panel"><div class="muted">Acesso restrito.</div></div>`;
    return;
  }
  const manutentores=users.filter(u=>u.role==="manutentor").length;
  const gestores=users.filter(u=>u.role==="gestor").length;
  const globais=users.filter(u=>u.role==="gestor_global").length;
  const podeCadastrar = currentUser && currentUser.role === "gestor_global";

  document.getElementById("cardCentral").innerHTML = `
    <div class="kpis">
      <div class="kpi"><div class="num">${users.length}</div><div>Usuários</div></div>
      <div class="kpi"><div class="num">${manutentores}</div><div>Manutentores</div></div>
      <div class="kpi"><div class="num">${gestores}</div><div>Gestores</div></div>
      <div class="kpi"><div class="num">${globais}</div><div>Gestor Global</div></div>
    </div>

    ${podeCadastrar ? `
    <div class="module-panel">
      <div class="section-title">Cadastro de usuários — gestor global</div>
      <div class="inline-form">
        <input id="guNome" placeholder="Nome completo">
        <input id="guCartao" placeholder="Cartão ponto">
        <input id="guSenha" placeholder="Senha numérica">
        <select id="guRole">
          <option value="manutentor">Manutentor</option>
          <option value="gestor">Gestor</option>
          <option value="gestor_global">Gestor Global</option>
        </select>
        <select id="guSetor"><option value="">Selecione o setor</option></select>
        <select id="guArea"><option value="">Selecione a área</option></select>
        <select id="guPadrinho"><option value="">Sem padrinho</option></select>
      </div>
      <button id="btnCadastrarUsuarioGestao">Cadastrar usuário</button>
      <div class="hint">Criação manual controlada pelo gestor global.</div>
    </div>` : `
    <div class="module-panel">
      <div class="section-title">Cadastro de usuários</div>
      <div class="muted">Somente o gestor global pode criar, editar, ativar ou inativar usuários.</div>
    </div>`}

    <div class="module-panel">
      <div class="section-title">Lista de usuários</div>
      <div class="user-grid">
        ${users.map(u=>`
          <div class="user-card">
            <strong>${esc(u.nome || "-")}</strong>
            <div class="user-meta">Cartão: ${esc(u.cartaoPonto || "-")}</div>
            <div class="user-meta">Perfil: ${esc(u.role || "-")}</div>
            <div class="user-meta">Setor: ${esc(u.setor || "-")} • Área: ${esc(u.area || "-")}</div>
            <div class="user-meta">Padrinho: ${esc(u.areaPadrinho || "") || "não"}</div>
            <div class="user-meta">Status: ${(u.ativo === false) ? "inativo" : "ativo"}</div>
            ${podeCadastrar ? `<div class="row">
              <button class="small-btn" onclick="editarUsuarioPrompt('${esc(u.id)}')">Editar</button>
              <button class="small-btn secondary" onclick="alternarStatusUsuario('${esc(u.id)}', ${u.ativo === false ? 'true' : 'false'})">${u.ativo === false ? "Ativar" : "Inativar"}</button>
            </div>` : ``}
          </div>`).join("")}
      </div>
    </div>`;
  if(podeCadastrar){
    bindCadastroEstrutura("gu");
    document.getElementById("btnCadastrarUsuarioGestao").addEventListener("click", cadastrarUsuarioGestao);
  }
}
function renderConfig(){
  requestAnimationFrame(() => setTimeout(applyCardCascade, 10));
  const totalUsers = users.length;
  const manutentores = users.filter(u => u.role === "manutentor").length;
  const gestores = users.filter(u => u.role === "gestor").length;
  const globais = users.filter(u => u.role === "gestor_global").length;
  document.getElementById("cardCentral").innerHTML = `
    <div class="config-grid">
      <div class="config-card">
        <div class="section-title">Perfil do usuário (somente em Configurações)</div>
        <div class="list-item"><strong>Empresa:</strong> ${esc(currentUser?.empresaId || "PROMETEON")}</div>
        <div class="list-item"><strong>Nome:</strong> ${esc(currentUser?.nome || "-")}</div>
        <div class="list-item"><strong>Cartão ponto:</strong> ${esc(currentUser?.cartaoPonto || "-")}</div>
        <div class="list-item"><strong>Perfil:</strong> ${esc(currentUser?.role || "-")}</div>
        <div class="list-item"><strong>Setor:</strong> ${esc(currentUser?.setor || "-")}</div>
        <div class="list-item"><strong>Área:</strong> ${esc(currentUser?.area || "-")}</div>
        <div class="list-item"><strong>Padrinho:</strong> ${esc(currentUser?.areaPadrinho || "não")}</div>
      </div>
      <div class="config-card">
        <div class="section-title">Resumo organizacional</div>
        <div class="list-item"><strong>Usuários:</strong> ${totalUsers}</div>
        <div class="list-item"><strong>Manutentores:</strong> ${manutentores}</div>
        <div class="list-item"><strong>Gestores:</strong> ${gestores}</div>
        <div class="list-item"><strong>Gestor Global:</strong> ${globais}</div>
      </div>
      <div class="config-card">
        <div class="section-title">Ações de sistema</div>
        <button class="small-btn action-danger" onclick="logout()">Sair do sistema</button>
      </div>
    </div>`;
}

(function bootstrap(){
  const session = loadSession();
  if(session){
    currentUser = session;
    document.getElementById("authView").classList.add("hidden");
    document.getElementById("appView").classList.remove("hidden");
    preload().then(() => {
      const refreshed = users.find(u => u.id === session.id || u.cartaoPonto === session.cartaoPonto) || session;
      currentUser = refreshed;
      saveSession(currentUser);
      buildMenu();
      render();
      setTimeout(centerActiveMenu, 80);
    }).catch(() => {
      clearSession();
      currentUser = null;
      document.getElementById("authView").classList.remove("hidden");
      document.getElementById("appView").classList.add("hidden");
    });
  }else{
    document.getElementById("authView").classList.remove("hidden");
    document.getElementById("appView").classList.add("hidden");
    loadSetores()
      .then(() => loadAreas())
      .then(() => bindCadastroEstrutura("cad"))
      .catch((e) => {
        console.error("Erro no bootstrap de setores/áreas:", e);
        setMsg("Não foi possível carregar a estrutura de cadastro.", "error");
      });
  }
})();


window.criarEstruturaBase = async function(){
  setMsg("Estrutura base disponível apenas para gestor global.", "error");
  return;

  try{
    setMsg("Criando estrutura base...", "loading");
    await garantirEstruturaBase();
    bindCadastroEstrutura("cad");
    setMsg("Estrutura base criada com sucesso. Agora selecione setor e área.", "ok");
  }catch(e){
    console.error(e);
    setMsg("Falha ao criar estrutura base.", "error");
  }
};


document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("btnLogin");
  if(btn){
    btn.onclick = null;
    btn.addEventListener("click", loginInterno);
  }
});


function updateCarouselActiveByScroll(){
  const menu = document.getElementById("menuCarousel");
  if(!menu) return;
  const items = Array.from(menu.querySelectorAll(".item"));
  if(!items.length) return;
  const menuRect = menu.getBoundingClientRect();
  const center = menuRect.left + menuRect.width / 2;
  let best = null;
  let bestDist = Infinity;
  items.forEach(item => {
    const r = item.getBoundingClientRect();
    const itemCenter = r.left + r.width / 2;
    const dist = Math.abs(itemCenter - center);
    item.classList.remove("near-active");
    if(dist < bestDist){
      bestDist = dist;
      best = item;
    }
  });
  if(best){
    items.forEach(i => i.classList.remove("scroll-active"));
    best.classList.add("scroll-active");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const menu = document.getElementById("menuCarousel");
  if(menu){
    menu.addEventListener("scroll", () => {
      window.clearTimeout(window.__menuSnapTimer);
      window.__menuSnapTimer = setTimeout(updateCarouselActiveByScroll, 40);
    }, { passive: true });
    setTimeout(updateCarouselActiveByScroll, 250);
  }
});


function renderWithTransition(){
  const card = document.getElementById("cardCentral");
  if(!card){ return render(); }
  card.classList.add("content-fade-out");
  setTimeout(() => {
    card.classList.remove("content-fade-out");
    render();
    applyCardCascade();
  }, 120);
}

function applyCardCascade(){
  const root = document.getElementById("cardCentral");
  if(!root) return;
  const els = root.querySelectorAll(".module-panel, .list-item, .step-card, .config-card, .user-card, .kpi, .material-row, .material-added");
  els.forEach((el, i) => {
    el.classList.remove("enter-cascade");
    void el.offsetWidth;
    el.style.animationDelay = `${Math.min(i * 0.04, 0.28)}s`;
    el.classList.add("enter-cascade");
  });
}

function syncCarouselActiveByCenter(){
  const menu = document.getElementById("menuCarousel");
  if(!menu) return;
  const items = Array.from(menu.querySelectorAll(".item"));
  if(!items.length) return;
  items.forEach(item => item.classList.remove("focus-near"));
  const rect = menu.getBoundingClientRect();
  const center = rect.left + rect.width / 2;
  let bestItem = null;
  let bestDist = Infinity;
  items.forEach(item => {
    const r = item.getBoundingClientRect();
    const c = r.left + r.width / 2;
    const d = Math.abs(c - center);
    if(d < bestDist){
      bestDist = d;
      bestItem = item;
    }
  });
  if(bestItem && !bestItem.classList.contains("active")){
    items.forEach(i => i.classList.remove("active"));
    bestItem.classList.add("active");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const menu = document.getElementById("menuCarousel");
  if(menu){
    menu.addEventListener("scroll", () => {
      clearTimeout(window.__premiumMenuTimer);
      window.__premiumMenuTimer = setTimeout(syncCarouselActiveByCenter, 60);
    }, { passive: true });
  }

  document.addEventListener("click", (ev) => {
    const item = ev.target.closest("#menuCarousel .item");
    if(item && navigator.vibrate){
      navigator.vibrate(8);
    }
  });

  setTimeout(() => {
    applyCardCascade();
    syncCarouselActiveByCenter();
  }, 250);
});


function attachPremiumInteractions(){
  const menu = document.getElementById("menuCarousel");
  if(menu){
    const items = Array.from(menu.querySelectorAll(".item"));
    items.forEach(item => {
      item.addEventListener("pointerdown", () => {
        item.classList.add("pressing");
      });
      item.addEventListener("pointerup", () => {
        item.classList.remove("pressing");
      });
      item.addEventListener("pointerleave", () => {
        item.classList.remove("pressing");
      });
    });

    menu.addEventListener("scroll", () => {
      clearTimeout(window.__v39ScrollTimer);
      window.__v39ScrollTimer = setTimeout(() => {
        syncCarouselActiveByCenter();
      }, 55);
    }, { passive: true });
  }
}

function premiumVibrate(ms=10){
  if(navigator.vibrate){
    navigator.vibrate(ms);
  }
}
