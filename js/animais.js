const listaAnimais = document.querySelector(".animais-lista");

function cardAnimal(animal) {
    const detalhes = [ESPECIES[animal.especie], SEXOS[animal.sexo], animal.idade_aproximada].filter(Boolean).join(" • ");
    const foto = animal.foto
        ? el("img", { src: animal.foto, alt: `Foto de ${animal.nome}`, loading: "lazy" })
        : el("div", { class: "animal-sem-foto", "aria-hidden": "true" }, animal.especie === "gato" ? "🐱" : "🐶");

    // mensagem pronta para o WhatsApp com o nome do animal
    let quem = animal.nome;
    if (animal.sexo === "macho") quem = `o ${animal.nome}`;
    if (animal.sexo === "femea") quem = `a ${animal.nome}`;
    const mensagem = `Olá, fiquei interessado em conhecer ${quem}, que vi no site da Patas da Rua.`;

    return el("div", { class: "animal-card" },
        foto,
        el("div", { class: "animal-info" },
            el("h2", {}, animal.nome),
            el("p", {}, detalhes),
            el("a", {
                href: linkWhatsapp(mensagem),
                target: "_blank",
                rel: "noopener",
                class: "botao-adotar",
                "aria-label": `Quero conhecer ${animal.nome} (abre o WhatsApp)`,
            }, "Quero conhecer")));
}

buscarJson("/api/publico/animais")
    .then((animais) => {
        listaAnimais.replaceChildren(...(animais.length
            ? animais.map(cardAnimal)
            : [el("p", {}, "Nenhum animal esperando por um lar no momento.")]));
    })
    .catch(() => listaAnimais.replaceChildren(el("p", {}, "Não foi possível carregar os animais agora.")));
