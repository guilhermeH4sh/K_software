const cardContainer = document.querySelector(".card-container");
const campoPesquisa = document.getElementById("campoPesquisa");
const botaoBusca = document.getElementById("botao-busca");

let dados = [];
let dadosCache = [];
let resultadosAtuais = [];

let filtroSidebar = "all-softwares";
let ordenacaoAtiva = null;

const sidebarThemeToggle = document.getElementById("sidebar-theme-toggle");
const themeToggle = document.getElementById("theme-toggle");

function setTheme(theme) {
  if (theme === "light") {
    document.documentElement.setAttribute("data-theme", "light");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  localStorage.setItem("theme", theme);
}

(function initTheme() {
  const saved = localStorage.getItem("theme") || "dark";
  setTheme(saved);
})();

function toggleThemeAction() {
  const isLight =
    document.documentElement.getAttribute("data-theme") === "light";
  setTheme(isLight ? "dark" : "light");
}

sidebarThemeToggle?.addEventListener("click", toggleThemeAction);
themeToggle?.addEventListener("click", toggleThemeAction);

async function iniciarBusca() {
  try {
    const resp = await fetch("data.json");
    const json = await resp.json();

    dados = json.map((item) => {
      const cleanedTags = (item.tags || []).map((t) => t.trim());
      return {
        ...item,
        tags: cleanedTags,
        __valDate: new Date(item.validade_licenca),
        __lower: (
          item.nome +
          " " +
          item.descricao +
          " " +
          item.validade_licenca +
          " " +
          item.link +
          " " +
          cleanedTags.join(" ")
        ).toLowerCase(),
      };
    });

    dadosCache = [...dados];
    resultadosAtuais = [...dadosCache];

    aplicarFiltrosEBuca();
  } catch (e) {
    console.error("Erro ao carregar JSON:", e);
    if (cardContainer) {
      cardContainer.innerHTML = "<p>Erro ao carregar dados.</p>";
    }
  }
}

iniciarBusca();

const btnOpcoesFiltro = document.getElementById("btn-opcoes-filtro");
const dropdownOpcoes = document.getElementById("dropdown-filtro-opcoes");

function toggleDropdown() {
  if (!dropdownOpcoes) return;
  dropdownOpcoes.classList.toggle("show");
  const isExpanded =
    btnOpcoesFiltro.getAttribute("aria-expanded") === "true" || false;
  btnOpcoesFiltro.setAttribute("aria-expanded", !isExpanded);
}

window.onclick = function (event) {
  if (btnOpcoesFiltro && !event.target.closest("#btn-opcoes-filtro")) {
    if (dropdownOpcoes && dropdownOpcoes.classList.contains("show")) {
      dropdownOpcoes.classList.remove("show");
      btnOpcoesFiltro.setAttribute("aria-expanded", "false");
    }
  }
};

btnOpcoesFiltro?.addEventListener("click", toggleDropdown);

document.querySelectorAll(".filtro-div, .filtro-option").forEach((el) => {
  el.addEventListener("click", (event) => {
    const filtro = el.dataset.filter;

    if (!filtro) {
      return;
    }

    if (el.classList.contains("filtro-option")) {
      event.preventDefault();
      if (dropdownOpcoes) {
        dropdownOpcoes.classList.remove("show");
      }
      if (btnOpcoesFiltro) {
        btnOpcoesFiltro.setAttribute("aria-expanded", "false");
      }
    }

    if (filtro === "limpar") {
      campoPesquisa.value = "";
      filtroSidebar = "all-softwares";
      ordenacaoAtiva = null;
    } else if (["az", "za", "recente", "antiga"].includes(filtro)) {
      ordenacaoAtiva = filtro;
    }

    aplicarFiltrosEBuca();
  });
});

campoPesquisa?.addEventListener("input", () => {
  aplicarFiltrosEBuca();
});

botaoBusca?.addEventListener("click", () => {
  aplicarFiltrosEBuca();
});

function obterStatus(valDate) {
  const hoje = Date.now();
  const diff = valDate - hoje;
  const meses = diff / (1000 * 60 * 60 * 24 * 30);

  if (valDate < hoje) {
    return { classe: "validade-vermelha", simbolo: "❗", statusTexto: "Expirada" };
  }
  if (meses < 6) {
    const diasRestantes = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return {
      classe: "validade-laranja",
      simbolo: "⚠",
      statusTexto: diasRestantes > 1 ? `Vence em ${diasRestantes} dias` : "Vence amanhã",
    };
  }
  return { classe: "validade-verde", simbolo: "✔", statusTexto: "Ativa" };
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
  if (!cardContainer) return;
  cardContainer.innerHTML = "";

  if (!lista.length) {
    cardContainer.innerHTML = "<p class='no-results'>Nenhum resultado encontrado.</p>";
    return;
  }

  const frag = document.createDocumentFragment();

  for (const item of lista) {
    const st = obterStatus(item.__valDate);

    const article = document.createElement("article");
    article.className = "card";

    const tagsHtml =
      item.tags && item.tags.length
        ? `<div class="card-tags-container">
            ${item.tags
              .map((t) => `<span class="card-tag">${escapeHtml(t)}</span>`)
              .join("")}
           </div>`
        : "";

    article.innerHTML = `
      <div class="card-header">
        <h2>${escapeHtml(item.nome)}</h2>
        <span class="status-badge ${st.classe}">${st.simbolo} ${st.statusTexto}</span>
      </div>
      <p class="card-validity">Validade: <strong>${escapeHtml(
        item.validade_licenca
      )}</strong></p>
      <p class="card-description">${escapeHtml(item.descricao)}</p>
      ${tagsHtml}
      <div class="card-footer">
        <a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer" class="product-link">
          Acessar Produto ↗
        </a>
      </div>
    `;

    frag.appendChild(article);
  }

  cardContainer.appendChild(frag);
}

function aplicarFiltrosEBuca() {
  let temp = [...dadosCache];

  // 1. Filtrar pela Sidebar
  if (filtroSidebar === "licenses-soon") {
    temp = temp.filter((d) => {
      const diff = d.__valDate - Date.now();
      const months = diff / (1000 * 60 * 60 * 24 * 30);
      return months > 0 && months <= 6;
    });
  } else if (filtroSidebar === "licenses-expired") {
    temp = temp.filter((d) => d.__valDate < Date.now());
  }

  // 2. Filtrar pelo termo de busca
  const termo = campoPesquisa ? campoPesquisa.value.trim().toLowerCase() : "";
  if (termo) {
    temp = temp.filter((d) => d.__lower.includes(termo));
  }

  // 3. Aplicar ordenação
  let ordenacaoParaUsar = ordenacaoAtiva;
  if (filtroSidebar === "new-softwares" && !ordenacaoParaUsar) {
    ordenacaoParaUsar = "recente";
  }

  if (ordenacaoParaUsar === "az") {
    temp.sort((a, b) => a.nome.localeCompare(b.nome));
  } else if (ordenacaoParaUsar === "za") {
    temp.sort((a, b) => b.nome.localeCompare(a.nome));
  } else if (ordenacaoParaUsar === "recente") {
    temp.sort((a, b) => b.__valDate - a.__valDate);
  } else if (ordenacaoParaUsar === "antiga") {
    temp.sort((a, b) => a.__valDate - b.__valDate);
  }

  resultadosAtuais = temp;
  renderizarCards(resultadosAtuais);
}



const sidebar = document.getElementById("app-sidebar");
const sidebarToggle = document.getElementById("sidebar-toggle");
const sidebarClose = document.getElementById("sidebar-close");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");

function openSidebar() {
  if (!sidebar) return;
  sidebar.classList.add("open");
  if (sidebarBackdrop) {
    sidebarBackdrop.style.opacity = 1;
    sidebarBackdrop.style.pointerEvents = "auto";
  }
  if (sidebarToggle) {
    sidebarToggle.setAttribute("aria-expanded", "true");
  }
}

function closeSidebar() {
  if (!sidebar) return;
  sidebar.classList.remove("open");
  if (sidebarBackdrop) {
    sidebarBackdrop.style.opacity = 0;
    sidebarBackdrop.style.pointerEvents = "none";
  }
  if (sidebarToggle) {
    sidebarToggle.setAttribute("aria-expanded", "false");
  }
}

sidebarToggle?.addEventListener("click", () => {
  sidebar && sidebar.classList.contains("open") ? closeSidebar() : openSidebar();
});

sidebarClose?.addEventListener("click", closeSidebar);
sidebarBackdrop?.addEventListener("click", closeSidebar);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeSidebar();
});

sidebar?.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-nav]");
  if (!a) return;

  filtroSidebar = a.dataset.nav;
  aplicarFiltrosEBuca();
  closeSidebar();
});
