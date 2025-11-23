const cardContainer = document.querySelector(".card-container");
const campoPesquisa = document.getElementById("campoPesquisa");
const botaoBusca = document.getElementById("botao-busca");
const filtrosBar = document.querySelector(".filtros");

let dados = [];
let dadosCache = [];
let resultadosAtuais = [];

const sidebarThemeToggle = document.getElementById("sidebar-theme-toggle");

function setTheme(theme) {
  if (theme === "light") {
    document.documentElement.setAttribute("data-theme", "light");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  localStorage.setItem("theme", theme);
}

(function initTheme() {
  const saved = localStorage.getItem("theme") || "light";
  setTheme(saved);
})();

sidebarThemeToggle?.addEventListener("click", () => {
  const isLight =
    document.documentElement.getAttribute("data-theme") === "light";
  setTheme(isLight ? "dark" : "light");
});

async function iniciarBusca() {
  try {
    const resp = await fetch("data.json");
    const json = await resp.json();

    dados = json.map((item) => ({
      ...item,
      __valDate: new Date(item.validade_licenca),
      __lower: (
        item.nome +
        " " +
        item.descricao +
        " " +
        item.validade_licenca +
        " " +
        item.link
      ).toLowerCase(),
    }));

    dadosCache = [...dados];
    resultadosAtuais = [...dadosCache];

    renderizarCards(resultadosAtuais);
  } catch (e) {
    console.error("Erro ao carregar JSON:", e);
    cardContainer.innerHTML = "<p>Erro ao carregar dados.</p>";
  }
}

iniciarBusca();

const btnOpcoesFiltro = document.getElementById("btn-opcoes-filtro");
const dropdownOpcoes = document.getElementById("dropdown-filtro-opcoes");

function toggleDropdown() {
  dropdownOpcoes.classList.toggle("show");
  const isExpanded =
    btnOpcoesFiltro.getAttribute("aria-expanded") === "true" || false;
  btnOpcoesFiltro.setAttribute("aria-expanded", !isExpanded);
}

window.onclick = function (event) {
  if (!event.target.matches("#btn-opcoes-filtro")) {
    if (dropdownOpcoes.classList.contains("show")) {
      dropdownOpcoes.classList.remove("show");
      btnOpcoesFiltro.setAttribute("aria-expanded", "false");
    }
  }
};

btnOpcoesFiltro.addEventListener("click", toggleDropdown);

document.querySelectorAll(".filtro-div, .filtro-option").forEach((el) => {
  el.addEventListener("click", (event) => {
    const filtro = el.dataset.filter;

    if (!filtro) {
      return;
    }

    if (el.classList.contains("filtro-option")) {
      event.preventDefault();
      dropdownOpcoes.classList.remove("show");
      btnOpcoesFiltro.setAttribute("aria-expanded", "false");
    }

    const termoBusca = campoPesquisa.value;
    resultadosAtuais = termoBusca
      ? dadosCache.filter((d) => d.__lower.includes(termoBusca.toLowerCase()))
      : [...dadosCache];

    if (filtro === "limpar") {
      campoPesquisa.value = "";
      resultadosAtuais = [...dadosCache];
    } else if (filtro === "az") {
      resultadosAtuais.sort((a, b) => a.nome.localeCompare(b.nome));
    } else if (filtro === "za") {
      resultadosAtuais.sort((a, b) => b.nome.localeCompare(a.nome));
    } else if (filtro === "recente") {
      resultadosAtuais.sort((a, b) => b.__valDate - a.__valDate);
    } else if (filtro === "antiga") {
      resultadosAtuais.sort((a, b) => a.__valDate - b.__valDate);
    }

    renderizarCards(resultadosAtuais);
  });
});

function filtrarDadosTermo(termo) {
  const t = termo.trim().toLowerCase();

  if (!t) {
    resultadosAtuais = [...dadosCache];
    renderizarCards(resultadosAtuais);
    return;
  }

  resultadosAtuais = dadosCache.filter((d) => d.__lower.includes(t));
  renderizarCards(resultadosAtuais);
}

botaoBusca?.addEventListener("click", () => {
  filtrarDadosTermo(campoPesquisa.value);
});

function obterStatus(valDate) {
  const hoje = Date.now();
  const diff = valDate - hoje;
  const meses = diff / (1000 * 60 * 60 * 24 * 30);

  if (valDate < hoje) return { classe: "validade-vermelha", simbolo: "❗" };
  if (meses < 6) return { classe: "validade-laranja", simbolo: "⚠" };
  return { classe: "validade-verde", simbolo: "✔" };
}

function escapeHtml(str = "") {
  return str.replace(
    /[&<>\"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c])
  );
}

function renderizarCards(lista) {
  cardContainer.innerHTML = "";

  if (!lista.length) {
    cardContainer.innerHTML = "<p>Nenhum resultado encontrado.</p>";
    return;
  }

  const frag = document.createDocumentFragment();

  for (const item of lista) {
    const st = obterStatus(item.__valDate);

    const article = document.createElement("article");
    article.className = "card";

    article.innerHTML = `
      <h2>${escapeHtml(item.nome)}</h2>
      <p class="${st.classe}">${st.simbolo} Validade da licença: ${escapeHtml(
      item.validade_licenca
    )}</p>
      <p>${escapeHtml(item.descricao)}</p>
      <a href="${escapeHtml(
        item.link
      )}" target="_blank" rel="noopener noreferrer">
        Página do produto ↗
      </a>
    `;

    frag.appendChild(article);
  }

  cardContainer.appendChild(frag);
}

const sidebar = document.getElementById("app-sidebar");
const sidebarToggle = document.getElementById("sidebar-toggle");
const sidebarClose = document.getElementById("sidebar-close");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");

function openSidebar() {
  sidebar.classList.add("open");
  sidebarBackdrop.style.opacity = 1;
  sidebarBackdrop.style.pointerEvents = "auto";
  sidebarToggle.setAttribute("aria-expanded", "true");
}

function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarBackdrop.style.opacity = 0;
  sidebarBackdrop.style.pointerEvents = "none";
  sidebarToggle.setAttribute("aria-expanded", "false");
}

sidebarToggle?.addEventListener("click", () => {
  sidebar.classList.contains("open") ? closeSidebar() : openSidebar();
});

sidebarClose?.addEventListener("click", closeSidebar);
sidebarBackdrop?.addEventListener("click", closeSidebar);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeSidebar();
});

sidebar?.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-nav]");
  if (!a) return;

  const nav = a.dataset.nav;

  let listaFiltrada = [...dadosCache];

  if (nav === "all-softwares") {
  }

  if (nav === "licenses-soon") {
    listaFiltrada = dadosCache.filter((d) => {
      const diff = d.__valDate - Date.now();
      const months = diff / (1000 * 60 * 60 * 24 * 30);
      return months > 0 && months <= 6;
    });
  }

  if (nav === "licenses-expired") {
    listaFiltrada = dadosCache.filter((d) => d.__valDate < Date.now());
  }

  if (nav === "new-softwares") {
    listaFiltrada = [...dadosCache].sort((a, b) => b.__valDate - a.__valDate);
  }

  resultadosAtuais = listaFiltrada;
  renderizarCards(resultadosAtuais);
  closeSidebar();
});
