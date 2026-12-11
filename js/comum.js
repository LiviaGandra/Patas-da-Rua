// funções usadas pelas páginas públicas e pelo painel

async function buscarJson(url, opcoes = {}) {
    const resposta = await fetch(url, opcoes);
    const corpo = resposta.status === 204 ? null : await resposta.json().catch(() => null);
    if (!resposta.ok) {
        const erro = new Error(corpo?.erro || "Não foi possível falar com o servidor.");
        erro.status = resposta.status;
        throw erro;
    }
    return corpo;
}

const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const moeda = (valor) => formatoMoeda.format(valor);

const dataBr = (data) => (data ? data.split("-").reverse().join("/") : "");

function nomeMes(data) {
    const [ano, mes] = data.split("-").map(Number);
    return new Date(ano, mes - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

function situacaoMeta(painel) {
    if (painel.situacao === "sem_meta") return "Sem meta definida";
    const percentual = painel.percentual.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    if (painel.situacao === "superada") return `${percentual}% da meta (meta superada!)`;
    return `${percentual}% da meta alcançada`;
}

// cria um elemento HTML; o texto entra como texto puro, nunca como HTML (XSS)
function el(tag, atributos = {}, ...filhos) {
    const elemento = document.createElement(tag);
    for (const [nome, valor] of Object.entries(atributos)) {
        if (nome === "onclick") elemento.addEventListener("click", valor);
        else if (valor !== null && valor !== undefined) elemento.setAttribute(nome, valor);
    }
    elemento.append(...filhos.filter((filho) => filho !== null && filho !== undefined));
    return elemento;
}

function preencherPainel(card, painel) {
    const semMeta = painel.situacao === "sem_meta";
    card.querySelector(".valor-arrecadado").textContent = moeda(painel.arrecadado);
    card.querySelector(".meta-total").textContent = semMeta ? "Sem meta definida" : `de ${moeda(painel.meta)}`;
    card.querySelector(".progresso-meta").style.width = `${Math.min(painel.percentual ?? 0, 100)}%`;
    card.querySelector(".porcentagem-meta").textContent = semMeta ? "" : situacaoMeta(painel);
    card.querySelector(".falta-meta").textContent = semMeta ? "" : `Falta: ${moeda(painel.falta)}`;

    const calculo = card.querySelector(".calculo-meta");
    if (calculo) {
        calculo.textContent = `${painel.animais} animais abrigados × ${moeda(painel.custo)} = ${moeda(painel.meta)}`;
    }
}

const ESPECIES = { cao: "Cachorro", gato: "Gato" };
const SEXOS = { macho: "Macho", femea: "Fêmea" };
const FORMAS = { pix: "Pix", transferencia: "Transferência" };

// WhatsApp da ONG (DDI 55 + DDD + número, só os dígitos)
const WHATSAPP_ONG = "5533984431212";

// monta o link do WhatsApp já com a mensagem escrita
function linkWhatsapp(mensagem) {
    return `https://wa.me/${WHATSAPP_ONG}?text=${encodeURIComponent(mensagem)}`;
}

// links do rodapé marcados com data-whatsapp abrem a conversa com a mensagem
function ativarLinksWhatsapp() {
    document.querySelectorAll("a[data-whatsapp]").forEach((link) => {
        link.href = linkWhatsapp(link.dataset.whatsapp);
    });
}

ativarLinksWhatsapp();

// nas páginas públicas, troca o botão "Entrar" se já tiver alguém logado
function mostrarUsuarioLogado() {
    const botaoEntrar = document.querySelector("a.botao-login");
    if (!botaoEntrar) return;
    buscarJson("/api/eu")
        .then((usuario) => {
            if (!usuario) return;
            const doador = usuario.perfil === "doador";
            botaoEntrar.href = doador ? "/minha-conta.html" : "/painel/index.html";
            botaoEntrar.textContent = doador ? "Minha conta" : "Painel";
        })
        .catch(() => {});
}

mostrarUsuarioLogado();
