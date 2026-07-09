const cardContainer = document.querySelector(".card-container");
const campoPesquisa = document.getElementById("campoPesquisa");
const botaoBusca = document.getElementById("botao-busca");

let dados = [];
let dadosCache = [];
let resultadosAtuais = [];

let filtroSidebar = "all-softwares";
let ordenacaoAtiva = null;

let sidebarThemeToggle = document.getElementById("sidebar-theme-toggle");
const themeToggle = document.getElementById("theme-toggle");

// Inicialização do GSAP e ScrollTrigger
if (typeof gsap !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);

  const iniciarAnimacoesHeaderEFiltros = () => {
    try {
      const logoImg = document.querySelector(".logo-img");
      let diffX = 0;
      let diffY = 0;
      
      if (logoImg) {
        const rect = logoImg.getBoundingClientRect();
        const logoCenterX = rect.left + rect.width / 2;
        const logoCenterY = rect.top + rect.height / 2;
        const viewportCenterX = window.innerWidth / 2;
        const viewportCenterY = window.innerHeight / 2;
        diffX = viewportCenterX - logoCenterX;
        diffY = viewportCenterY - logoCenterY;
      }

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.fromTo(".logo-img",
        { x: diffX, y: diffY, scale: 2.2, transition: "none" },
        { x: 0, y: 0, scale: 1, duration: 1.3, ease: "power4.inOut", clearProps: "transform,transition" }
      )
      .fromTo("header",
        { backgroundColor: "rgba(0,0,0,0)", borderBottomColor: "rgba(0,0,0,0)", backdropFilter: "blur(0px)", webkitBackdropFilter: "blur(0px)", transition: "none" },
        { backgroundColor: "", borderBottomColor: "", backdropFilter: "", webkitBackdropFilter: "", duration: 0.8, clearProps: "transition" },
        "-=0.7"
      )
      .fromTo("#sidebar-toggle",
        { opacity: 0, x: -20 },
        { opacity: 1, x: 0, duration: 0.5 },
        "-=0.7"
      )
      .fromTo(".search-container",
        { scaleX: 0.7, opacity: 0 },
        { scaleX: 1, opacity: 1, duration: 0.6 },
        "-=0.6"
      )
      .fromTo("#theme-toggle",
        { rotation: 180, opacity: 0 },
        { rotation: 0, opacity: 1, duration: 0.45 },
        "-=0.5"
      )
      .fromTo(".main-info-bar",
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6 },
        "-=0.4"
      )
      .fromTo(".tag-pill",
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.05, duration: 0.4 },
        "-=0.4"
      )
      .fromTo(".main-info-bar .filtro-dropdown",
        { x: 15, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.4 },
        "-=0.3"
      )
      .fromTo(".footer",
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.6 },
        "-=0.4"
      );
    } catch (err) {
      console.warn("Erro ao executar animações GSAP, ativando fallback:", err);
      // Fallback síncrono para garantir exibição dos elementos em caso de falha
      gsap.set(["header", ".logo-area", ".logo-img", ".search-container", "#theme-toggle", ".main-info-bar", ".tag-pill", ".main-info-bar .filtro-dropdown", ".footer"], {
        opacity: 1,
        y: 0,
        x: 0,
        scale: 1,
        scaleX: 1,
        rotation: 0
      });
    }
  };

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", iniciarAnimacoesHeaderEFiltros);
  } else {
    iniciarAnimacoesHeaderEFiltros();
  }
}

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

function atualizarPilulaAtiva(filtro) {
  document.querySelectorAll(".tag-pill").forEach((pill) => {
    if (pill.dataset.filter === filtro) {
      pill.classList.add("ativa");
    } else {
      pill.classList.remove("ativa");
    }
  });
}

// Filtros de Ordenação (Dropdown)
document.querySelectorAll(".filtro-option").forEach((el) => {
  el.addEventListener("click", (event) => {
    const filtro = el.dataset.filter;
    if (!filtro) return;

    event.preventDefault();
    if (dropdownOpcoes) dropdownOpcoes.classList.remove("show");
    if (btnOpcoesFiltro) btnOpcoesFiltro.setAttribute("aria-expanded", "false");

    if (["az", "za", "recente", "antiga"].includes(filtro)) {
      ordenacaoAtiva = filtro;
    }

    aplicarFiltrosEBuca();
  });
});

// Pílulas de filtro (Tag Pills)
document.querySelectorAll(".tag-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    filtroSidebar = pill.dataset.filter;
    atualizarPilulaAtiva(filtroSidebar);
    aplicarFiltrosEBuca();
  });
});

campoPesquisa?.addEventListener("input", () => {
  aplicarFiltrosEBuca();
});

function obterStatus(valDate) {
  const hoje = Date.now();
  const diff = valDate - hoje;
  const meses = diff / (1000 * 60 * 60 * 24 * 30);

  if (valDate < hoje) {
    return { classe: "validade-vermelha", statusTexto: "Expirada" };
  }
  if (meses < 6) {
    const diasRestantes = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return {
      classe: "validade-laranja",
      statusTexto: diasRestantes > 1 ? `Vence em ${diasRestantes} dias` : "Vence amanhã",
    };
  }
  return { classe: "validade-verde", statusTexto: "Ativa" };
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
        <span class="status-badge ${st.classe}">${st.statusTexto}</span>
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

  // GSAP: Animação dos cards com ScrollTrigger.batch (Stagger ao rolar)
  if (typeof gsap !== "undefined") {
    // Define o estado inicial dos cards para animar
    gsap.set(".card", { opacity: 0, y: 30, scale: 0.96 });

    if (typeof ScrollTrigger !== "undefined") {
      // Limpa os triggers anteriores relacionados a .card para evitar conflitos
      const oldTriggers = ScrollTrigger.getAll().filter(
        (t) => t.vars.trigger === ".card" || (t.trigger && t.trigger.classList && t.trigger.classList.contains("card"))
      );
      oldTriggers.forEach((t) => t.kill());

      // Executa a animação em lotes conforme o scroll
      ScrollTrigger.batch(".card", {
        start: "top 92%",
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            scale: 1,
            stagger: 0.06,
            duration: 0.5,
            ease: "power2.out",
            overwrite: "auto",
          }),
        once: true,
      });

      // Recalcula posições do ScrollTrigger
      ScrollTrigger.refresh();
    } else {
      // Fallback simples sem o plugin ScrollTrigger
      gsap.to(".card", {
        opacity: 1,
        y: 0,
        scale: 1,
        stagger: 0.05,
        duration: 0.5,
        ease: "power2.out",
      });
    }
  }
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

let sidebarTimeline = null;

function openSidebar() {
  if (!sidebar) return;
  sidebar.classList.add("open");
  
  if (sidebarToggle) {
    sidebarToggle.setAttribute("aria-expanded", "true");
  }

  if (typeof gsap !== "undefined") {
    if (sidebarTimeline) sidebarTimeline.kill();

    sidebarTimeline = gsap.timeline();

    // Define estados de animação iniciais no GSAP
    gsap.set(sidebarBackdrop, { pointerEvents: "auto" });
    gsap.set(".sidebar-list li", { opacity: 0, x: -20 });

    sidebarTimeline
      .to(sidebarBackdrop, {
        opacity: 1,
        duration: 0.35,
        ease: "power2.out"
      })
      .to(sidebar, {
        x: "0%",
        duration: 0.45,
        ease: "power3.out"
      }, "-=0.25")
      .to(".sidebar-list li", {
        opacity: 1,
        x: 0,
        stagger: 0.04,
        duration: 0.3,
        ease: "power2.out"
      }, "-=0.25");
  } else {
    if (sidebarBackdrop) {
      sidebarBackdrop.style.opacity = 1;
      sidebarBackdrop.style.pointerEvents = "auto";
    }
  }
}

function closeSidebar() {
  if (!sidebar) return;
  sidebar.classList.remove("open");

  if (sidebarToggle) {
    sidebarToggle.setAttribute("aria-expanded", "false");
  }

  if (typeof gsap !== "undefined") {
    if (sidebarTimeline) sidebarTimeline.kill();

    sidebarTimeline = gsap.timeline({
      onComplete: () => {
        gsap.set(sidebarBackdrop, { pointerEvents: "none" });
      }
    });

    sidebarTimeline
      .to(".sidebar-list li", {
        opacity: 0,
        x: -15,
        duration: 0.2,
        ease: "power2.in"
      })
      .to(sidebar, {
        x: "-110%",
        duration: 0.35,
        ease: "power3.in"
      }, "-=0.1")
      .to(sidebarBackdrop, {
        opacity: 0,
        duration: 0.3,
        ease: "power2.in"
      }, "-=0.25");
  } else {
    if (sidebarBackdrop) {
      sidebarBackdrop.style.opacity = 0;
      sidebarBackdrop.style.pointerEvents = "none";
    }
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
  atualizarPilulaAtiva(filtroSidebar);
  aplicarFiltrosEBuca();
  closeSidebar();
});
