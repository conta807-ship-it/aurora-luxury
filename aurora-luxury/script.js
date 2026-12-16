const linkPlanilhaCSV = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQxIph7YIHFhXKEtgNQBIq8DOaOT24Lj8W-46nNnqWMZ1I7ECjK9VV0dY_-qYrahk6aRT3zJ30eFeVs/pub?output=csv";
const whatsappLoja = "5595981268370";

let sacola = JSON.parse(localStorage.getItem("aurora_sacola")) || [];
let valorFreteAtual = 0;
let cepInformado = "";
let todosProdutos = [];

async function carregarProdutosDaPlanilha() {
    const container = document.getElementById("lista-produtos");
    if (!container) return;
    container.innerHTML = "<p style='text-align:center; width:100%;'>Carregando coleção...</p>";

    try {
        const resposta = await fetch(linkPlanilhaCSV);
        if (!resposta.ok) throw new Error("Erro ao acessar planilha");

        const textoCSV = await resposta.text();
        const linhas = textoCSV.split(/\r?\n/).slice(1);

        todosProdutos = linhas
            .filter(linha => linha.trim() !== "")
            .map((linha, index) => {
                const colunas = linha.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(col => col.replace(/^"|"$/g, '').trim());
                return {
                    id: index + 1,
                    nome: colunas[0] || "",
                    categoria: colunas[1] || "",
                    precoTexto: colunas[2] || "R$ 0,00",
                    precoNumero: converterPrecoParaNumero(colunas[2] || "0"),
                    imagem: colunas[3] || "",
                    tipo: (colunas[4] || "sacola").toLowerCase(),
                    descricao: colunas[4] || "",
                    linkAfiliado: colunas[5] || ""
                };
            });

        renderizarProdutos(todosProdutos);
    } catch (erro) {
        console.error("Detalhe do erro:", erro);
        container.innerHTML = "<p style='text-align:center; width:100%;'>Não foi possível carregar os produtos. Verifique o link da planilha.</p>";
    }
}

function converterPrecoParaNumero(texto) {
    return parseFloat(texto.replace("R$", "").replace(/\./g, "").replace(",", ".").trim()) || 0;
}

function formatarMoeda(valor) {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function renderizarProdutos(lista) {
    const container = document.getElementById("lista-produtos");
    if (!container) return;
    container.innerHTML = "";

    lista.forEach(produto => {
        const card = document.createElement("div");
        card.className = "card-produto";

        const botaoHtml = produto.linkAfiliado
            ? `<a href="${produto.linkAfiliado}" target="_blank" rel="noopener noreferrer" class="btn-comprar">Comprar na Loja Parceira</a>`
            : `<button class="btn-comprar" onclick="adicionarNaSacola(${produto.id})">Adicionar à Sacola</button>`;

        card.innerHTML = `
            <div class="link-produto" onclick="abrirDetalhesProduto(${produto.id})">
                <img src="${produto.imagem}" alt="${produto.nome}" class="foto-produto">
                <h4>${produto.nome}</h4>
            </div>
            <p class="preco">${formatarMoeda(produto.precoNumero)}</p>
            ${botaoHtml}
        `;
        container.appendChild(card);
    });
}

function abrirDetalhesProduto(idProduto) {
    const produto = todosProdutos.find(p => p.id === idProduto);
    if (!produto) return;

    let modal = document.getElementById("modal-detalhes-produto");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "modal-detalhes-produto";
        modal.className = "modal-produto-overlay";
        modal.addEventListener("click", (e) => {
            if (e.target === modal) fecharDetalhesProduto();
        });
        document.body.appendChild(modal);
    }

    const listaImagens = produto.imagens && produto.imagens.length > 0
        ? produto.imagens
        : [produto.imagem];

    const miniaturasHtml = listaImagens.length > 1
        ? `<div class="modal-produto-miniaturas">
            ${listaImagens.map((url, idx) => `
                <img src="${url}" alt="${produto.nome} - foto ${idx + 1}" class="modal-miniatura ${idx === 0 ? "ativa" : ""}" onclick="trocarFotoModal(this, '${url}')">
            `).join("")}
        </div>`
        : "";

    const descricaoTexto = produto.descricao && produto.descricao.toLowerCase() !== "sacola"
        ? produto.descricao
        : "Peça selecionada da coleção GA Group Aurora Luxury.";

    const botaoModalHtml = produto.linkAfiliado
        ? `<a href="${produto.linkAfiliado}" target="_blank" rel="noopener noreferrer" class="btn-comprar modal-produto-btn">Comprar na Loja Parceira</a>`
        : `<button type="button" class="btn-comprar modal-produto-btn" onclick="adicionarNaSacola(${produto.id}); fecharDetalhesProduto();">Adicionar à Sacola</button>`;

    modal.innerHTML = `
        <div class="modal-produto-caixa">
            <button type="button" class="modal-produto-fechar" onclick="fecharDetalhesProduto()" aria-label="Fechar">&times;</button>
            <img id="modal-foto-principal" src="${listaImagens[0]}" alt="${produto.nome}" class="modal-produto-foto">
            ${miniaturasHtml}
            <div class="modal-produto-info">
                <span class="modal-produto-categoria">${produto.categoria}</span>
                <h3>${produto.nome}</h3>
                <p class="modal-produto-descricao">${descricaoTexto}</p>
                <p class="preco">${formatarMoeda(produto.precoNumero)}</p>
                ${botaoModalHtml}
            </div>
        </div>
    `;

    modal.classList.add("ativo");
}

function trocarFotoModal(elemento, novaUrl) {
    const principal = document.getElementById("modal-foto-principal");
    if (principal) principal.src = novaUrl;

    document.querySelectorAll(".modal-miniatura").forEach(img => img.classList.remove("ativa"));
    elemento.classList.add("ativa");
}

function fecharDetalhesProduto() {
    const modal = document.getElementById("modal-detalhes-produto");
    if (modal) modal.classList.remove("ativo");
}

function filtrarCategoria(categoria) {
    if (categoria === "Todos") {
        renderizarProdutos(todosProdutos);
    } else {
        const filtrados = todosProdutos.filter(p => p.categoria.toLowerCase() === categoria.toLowerCase());
        renderizarProdutos(filtrados);
    }
    const vitrine = document.getElementById("vitrine");
    if (vitrine) vitrine.scrollIntoView({ behavior: "smooth" });
}

function alternarSacola() {
    document.getElementById("gaveta-sacola").classList.toggle("aberta");
    document.getElementById("overlay-sacola").classList.toggle("ativo");
}

function adicionarNaSacola(idProduto) {
    const item = todosProdutos.find(p => p.id === idProduto);
    if (!item) return;

    sacola.push(item);
    salvarEAtualizarSacola();
    alternarSacola();
}

function removerDaSacola(indice) {
    sacola.splice(indice, 1);
    salvarEAtualizarSacola();
}

function salvarEAtualizarSacola() {
    localStorage.setItem("aurora_sacola", JSON.stringify(sacola));
    const contador = document.getElementById("contador-carrinho");
    if (contador) contador.innerText = sacola.length;

    const listaHtml = document.getElementById("itens-sacola");
    if (!listaHtml) return;
    listaHtml.innerHTML = "";

    if (sacola.length === 0) {
        valorFreteAtual = 0;
        cepInformado = "";
        const elFrete = document.getElementById("valor-frete");
        const infoFrete = document.getElementById("resultado-frete");
        if (elFrete) elFrete.innerText = "A calcular";
        if (infoFrete) infoFrete.innerText = "";
        listaHtml.innerHTML = "<p style='text-align:center; color:#777;'>Sua sacola está vazia.</p>";
    }

    let subtotal = 0;
    sacola.forEach((item, index) => {
        subtotal += item.precoNumero;
        listaHtml.innerHTML += `
            <div class="item-salvo">
                <div>
                    <strong>${item.nome}</strong><br>
                    <small>${formatarMoeda(item.precoNumero)}</small>
                </div>
                <button class="btn-remover" onclick="removerDaSacola(${index})">Remover</button>
            </div>
        `;
    });

    const elSubtotal = document.getElementById("valor-subtotal");
    const elTotal = document.getElementById("valor-total");
    if (elSubtotal) elSubtotal.innerText = formatarMoeda(subtotal);
    if (elTotal) elTotal.innerText = formatarMoeda(subtotal + valorFreteAtual);
}

function calcularFrete() {
    const input = document.getElementById("input-cep").value.replace(/\D/g, "");
    const infoFrete = document.getElementById("resultado-frete");

    if (input.length !== 8) {
        infoFrete.innerText = "Digite um CEP válido com 8 números.";
        return;
    }

    cepInformado = `${input.slice(0, 5)}-${input.slice(5)}`;
    const primeiroDigito = input.slice(0, 1);
    const prefixo2 = input.slice(0, 2);

    // 1. Região Norte (RR, AM, PA, AP, AC, RO, TO)
    if (["66", "67", "68", "69", "76", "77"].includes(prefixo2)) {
        valorFreteAtual = 35.00;
        infoFrete.innerText = `Região Norte (CEP ${cepInformado}): ${formatarMoeda(valorFreteAtual)}`;
    }
    // 2. Região Nordeste (BA, SE, AL, PE, PB, RN, CE, PI, MA)
    else if (["4", "5"].includes(primeiroDigito) || ["60", "61", "62", "63", "64", "65"].includes(prefixo2)) {
        valorFreteAtual = 55.00;
        infoFrete.innerText = `Região Nordeste (CEP ${cepInformado}): ${formatarMoeda(valorFreteAtual)}`;
    }
    // 3. Região Centro-Oeste (DF, GO, MT, MS)
    else if (primeiroDigito === "7") {
        valorFreteAtual = 49.90;
        infoFrete.innerText = `Região Centro-Oeste (CEP ${cepInformado}): ${formatarMoeda(valorFreteAtual)}`;
    }
    // 4. Região Sudeste (SP, RJ, ES, MG)
    else if (["0", "1", "2", "3"].includes(primeiroDigito)) {
        valorFreteAtual = 49.90;
        infoFrete.innerText = `Região Sudeste (CEP ${cepInformado}): ${formatarMoeda(valorFreteAtual)}`;
    }
    // 5. Região Sul (PR, SC, RS)
    else {
        valorFreteAtual = 59.90;
        infoFrete.innerText = `Região Sul (CEP ${cepInformado}): ${formatarMoeda(valorFreteAtual)}`;
    }

    document.getElementById("valor-frete").innerText = formatarMoeda(valorFreteAtual);
    salvarEAtualizarSacola();
}

function prepararLinkWhatsApp() {
    if (sacola.length === 0) {
        alert("Adicione pelo menos um produto à sacola antes de finalizar.");
        return;
    }

    let texto = "*Olá! Gostaria de finalizar meu pedido na GA Group Aurora Luxury:*\n\n";
    let subtotal = 0;

    sacola.forEach(item => {
        texto += `• ${item.nome} - ${formatarMoeda(item.precoNumero)}\n`;
        subtotal += item.precoNumero;
    });

        texto += `\n*Subtotal:* ${formatarMoeda(subtotal)}`;
    if (cepInformado) {
        texto += `\n*CEP:* ${cepInformado}`;
        texto += `\n*Frete:* ${formatarMoeda(valorFreteAtual)}`;
    }
    texto += `\n*Total Estimado:* ${formatarMoeda(subtotal + valorFreteAtual)}`;

    const numeroLimpo = whatsappLoja.replace(/\D/g, "");
    const mensagem = encodeURIComponent(texto);
    const barra = String.fromCharCode(47);
    const destino = "https:" + barra + barra + "wa.me" + barra + numeroLimpo + "?text=" + mensagem;

    window.location.href = destino;
}

salvarEAtualizarSacola();
carregarProdutosDaPlanilha();
