var height = 6; //tentativas
var width = 5; //letras

var row = 0; //tentativa atual
var col = 0; //letra atual

var jogoEncerrado = false;
var palavraSecreta = "";

window.onload = async function() {
    configurarModal();
    await carregarPalavraSecreta();
    iniciarJogo();
}

async function carregarPalavraSecreta() {
    try {
        const response = await fetch("src/palavras5.txt");
        const texto = await response.text();
        const palavras = texto.trim().split("\n").map(p => p.trim().toUpperCase()).filter(p => p.length > 0);
        palavraSecreta = palavras[Math.floor(Math.random() * palavras.length)];
    } catch (erro) {
        console.error("Erro ao carregar palavras:", erro);
        palavraSecreta = "TESTE"; // fallback
    }
}


function iniciarJogo() {
    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
            let bloco = document.createElement("span");
            bloco.id = r.toString() + "-" + c.toString();
            bloco.classList.add("bloco");
            
            // Apenas a primeira linha é ativa
            if (r === 0) {
                bloco.setAttribute("data-row", "ativo");
            } else {
                bloco.setAttribute("data-row", r.toString());
            }
            
            bloco.innerText = "";
            document.getElementById("quadro").appendChild(bloco);
        }
    }
    // renderizar teclado virtual após criar quadro
    renderKeyboard();
}

let teclado = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L", "⌫"],
    ["Z", "X", "C", "V", "B", "N", "M", "ENTER"]
];

function renderKeyboard() {
    const container = document.getElementById("teclado");
    if (!container) return;

    for (let i = 0; i < teclado.length; i++) {
        const linhaAtual = teclado[i];
        const linhaTeclado = document.createElement("div");
        linhaTeclado.classList.add("linha_teclado");

        for (let j = 0; j < linhaAtual.length; j++) {
            const tecla = document.createElement("div");
            const valor = linhaAtual[j];
            tecla.classList.add("tecla");
            // data-tecla usado para selecionar e para estilizar Enter
            tecla.setAttribute("data-tecla", valor);
            tecla.innerText = valor === "ENTER" ? "ENTER" : valor;

            tecla.setAttribute("data-tecla", valor);
            tecla.innerText = valor === "⌫" ? "⌫" : valor;

            // clique da tecla virtual
            tecla.addEventListener("click", () => {
                handleVirtualKey(valor);
            });

            linhaTeclado.appendChild(tecla);
        }

        container.appendChild(linhaTeclado);
    }
}

function handleVirtualKey(key) {
    if (jogoEncerrado) return;

    if (key === "⌫") {
        // Backspace
        if (col > 0) col -= 1;
        const blocoAtual = document.getElementById(row.toString() + "-" + col.toString());
        if (blocoAtual) blocoAtual.innerText = "";
        return;
    }

    if (key === "ENTER") {
        if (col === width) {
            const palavraDigitada = obterPalavraDigitada();
            verificarPalavraAsync(palavraDigitada);
        }
        return;
    }

    // letra
    if (key.length === 1 && /[A-Z]/.test(key)) {
        if (col < width) {
            const blocoAtual = document.getElementById(row.toString() + "-" + col.toString());
            if (blocoAtual && blocoAtual.innerText === "") {
                blocoAtual.innerText = key;
                col += 1;
            }
        }
    }
}

document.addEventListener("keyup", (e) => {
    if (jogoEncerrado) return;

    if (e.code.startsWith("Key")) {
        const letra = e.code[3];
        handleVirtualKey(letra);
    } else if (e.code === "Backspace") {
        handleVirtualKey("⌫");
    } else if (e.code === "Enter") {
        handleVirtualKey("ENTER");
    }
});

async function verificarPalavraAsync(palavraDigitada) {
    const existe = await palavraExisteNaLista(palavraDigitada);
    if (!existe) {
        mostrarMensagem("Palavra não encontrada na lista!");
        return;
    }

    verificarPalavra();

    if (!jogoEncerrado) {
        row += 1;
        col = 0;

        // Atualizar data-row para a nova linha ativa
        for (let c = 0; c < width; c++) {
            const el = document.getElementById(row.toString() + "-" + c.toString());
            if (el) el.setAttribute("data-row", "ativo");
        }
    }
}

function obterPalavraDigitada() {
    let palavra = "";
    for (let c = 0; c < width; c++) {
        let bloco = document.getElementById(row.toString() + "-" + c.toString());
        palavra += bloco.innerText;
    }
    return removerAcentos(palavra).toUpperCase();
}

function removerAcentos(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function palavraExisteNaLista(palavra) {
    const palavraSemAcento = removerAcentos(palavra);
    
    return fetch("src/palavras5.txt")
        .then(response => response.text())
        .then(texto => {
            const palavras = texto.trim().split("\n").map(p => {
                return removerAcentos(p.trim().toUpperCase());
            });
            return palavras.includes(palavraSemAcento);
        })
        .catch(() => true);
}


function verificarPalavra() {
    let correto = 0;
    const palavraSecretaSemAcento = removerAcentos(palavraSecreta).toUpperCase();
    const palavraDigitada = obterPalavraDigitada(); // já normalizada e em maiúsculas
    console.log("Palavra secreta:", palavraSecretaSemAcento);

    // Contar ocorrências de cada letra na palavra secreta
    const contagem = {};
    for (let i = 0; i < width; i++) {
        const ch = palavraSecretaSemAcento[i];
        contagem[ch] = (contagem[ch] || 0) + 1;
    }

    // Primeiro passo: marcar acertos exatos e reduzir contagem
    const status = new Array(width).fill("ausente"); // 'correto' | 'presente' | 'ausente'
    for (let i = 0; i < width; i++) {
        const letraDigitada = palavraDigitada[i];
        if (letraDigitada === palavraSecretaSemAcento[i]) {
            status[i] = "correto";
            contagem[letraDigitada] -= 1;
        }
    }

    // Segundo passo: marcar presentes respeitando a contagem restante
    for (let i = 0; i < width; i++) {
        const blocoAtual = document.getElementById(row.toString() + "-" + i.toString());
        const letraAtual = palavraDigitada[i];

        if (status[i] === "correto") {
            // Mostrar a letra do segredo (com acento, se houver)
            blocoAtual.innerText = palavraSecreta[i];
            blocoAtual.classList.add("correto");
            correto += 1;
            updateKeyColor(letraAtual, "correto");
        } else if (contagem[letraAtual] > 0) {
            // Mantém a letra digitada (sem acento) para presente
            blocoAtual.classList.add("presente");
            contagem[letraAtual] -= 1;
            updateKeyColor(letraAtual, "presente");
        } else {
            blocoAtual.classList.add("ausente");
            updateKeyColor(letraAtual, "ausente");
        }
    }

    if (correto == width) {
        jogoEncerrado = true;
        mostrarMensagem("Parabéns! Você acertou a palavra!");
    } else if (row == height - 1) {
        jogoEncerrado = true;
        mostrarMensagem("A palavra era: " + palavraSecreta);
    }

    // Atualiza a cor de uma tecla no teclado virtual respeitando prioridade: correto > presente > ausente
    function updateKeyColor(letra, status) {
        if (!letra || letra.length !== 1) return;
        const selec = document.querySelector(`[data-tecla="${letra}"]`);
        if (!selec) return;

        if (selec.classList.contains("correto")) return; // já tem prioridade máxima

        if (status === "correto") {
            selec.classList.remove("presente", "ausente");
            selec.classList.add("correto");
        } else if (status === "presente") {
            if (selec.classList.contains("ausente")) {
                selec.classList.remove("ausente");
            }
            if (!selec.classList.contains("presente")) selec.classList.add("presente");
        } else if (status === "ausente") {
            if (!selec.classList.contains("presente") && !selec.classList.contains("correto")) {
                selec.classList.add("ausente");
            }
        }
    }
}

function configurarModal() {
    // Criar overlay para escurecer o fundo
    const overlay = document.createElement("div");
    overlay.id = "modal-overlay";
    Object.assign(overlay.style, {
        position: "fixed",
        top: "0",
        left: "0",
        width: "100%",
        height: "100%",
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        display: "none",
        justifyContent: "center",
        alignItems: "center",
        zIndex: "1000"
    });

    // Obter ou criar o elemento resposta
    let resposta = document.getElementById("resposta");
    if (!resposta) {
        resposta = document.createElement("div");
        resposta.id = "resposta";
        document.body.appendChild(resposta);
    }

    // Estilizar o pop-up
    Object.assign(resposta.style, {
        backgroundColor: "#302a2c",
        color: "white",
        padding: "20px",
        borderRadius: "8px",
        textAlign: "center",
        fontSize: "1.2rem",
        boxShadow: "0 4px 6px rgba(0,0,0,0.3)",
        minWidth: "200px"
    });

    // Mover resposta para dentro do overlay
    if (resposta.parentNode) {
        resposta.parentNode.removeChild(resposta);
    }
    overlay.appendChild(resposta);
    document.body.appendChild(overlay);

    // Fechar ao clicar no overlay
    overlay.addEventListener("click", () => {
        overlay.style.display = "none";
    });
}

function mostrarMensagem(msg) {
    const resposta = document.getElementById("resposta");
    const overlay = document.getElementById("modal-overlay");
    if (resposta && overlay) {
        resposta.innerText = msg;
        overlay.style.display = "flex";
    }
}