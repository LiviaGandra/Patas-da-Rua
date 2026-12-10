const listaAnimais = document.querySelector(".animais-lista");

function cardAnimal(animal) {
    const detalhes = [ESPECIES[animal.especie], SEXOS[animal.sexo], animal.idade_aproximada].filter(Boolean).join(" • ");
    const foto = animal.foto
        ? el("img", { src: animal.foto, alt: `Foto de ${animal.nome}`, loading: "lazy" })
        : el("div", { class: "animal-sem-foto", "aria-hidden": "true" }, animal.especie === "gato" ? "🐱" : "🐶");

    return el("div", { class: "animal-card" },
        foto,
        el("div", { class: "animal-info" },
            el("h2", {}, animal.nome),
            el("p", {}, detalhes),
            el("a", { href: "#contato", class: "botao-adotar", "aria-label": `Quero conhecer ${animal.nome}` }, "Quero conhecer")));
}

buscarJson("/api/publico/animais")
    .then((animais) => {
        listaAnimais.replaceChildren(...(animais.length
            ? animais.map(cardAnimal)
            : [el("p", {}, "Nenhum animal esperando por um lar no momento.")]));
    })
    .catch(() => listaAnimais.replaceChildren(el("p", {}, "Não foi possível carregar os animais agora.")));
