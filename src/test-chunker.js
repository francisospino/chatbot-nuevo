const {
    dividirEnFragmentos
} = require("./utils/text-chunker");

const texto = `
La universidad ofrece carreras profesionales.

Para ingresar se debe presentar DNI,
certificado de estudios secundarios
y ficha de inscripción.

El proceso de matrícula se realiza
mediante la plataforma virtual.
`;

const fragmentos = dividirEnFragmentos(
    texto,
    10,
    2
);

console.log("Cantidad de fragmentos:", fragmentos.length);

fragmentos.forEach((fragmento, index) => {

    console.log(`Fragmento ${index + 1}:`);

    console.log(fragmento);

});