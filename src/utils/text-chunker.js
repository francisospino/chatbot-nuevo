function dividirEnFragmentos(
    texto,
    chunkSize = 120,
    overlap = 20
) {

    if (
        !Number.isInteger(chunkSize) ||
        !Number.isInteger(overlap) ||
        chunkSize <= 0 ||
        overlap < 0 ||
        overlap >= chunkSize
    ) {
        throw new Error("Configuración de fragmentos inválida");
    }

    const palabras = texto
        .trim()
        .split(/\s+/);

    const fragmentos = [];

    const paso = chunkSize - overlap;

    for (let inicio = 0; inicio < palabras.length; inicio += paso) {

        const fragmento = palabras.slice(
            inicio,
            inicio + chunkSize
        );

        fragmentos.push(fragmento.join(" "));

        if (inicio + chunkSize >= palabras.length) {
            break;
        }

    }

    return fragmentos;

}

module.exports = {
    dividirEnFragmentos
};