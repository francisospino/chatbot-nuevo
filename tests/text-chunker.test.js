const {
    dividirEnFragmentos
} = require("../src/utils/text-chunker");


describe("Pruebas de dividirEnFragmentos", () => {

    test("Debe dividir un texto en fragmentos", () => {

        const texto =
            "uno dos tres cuatro cinco seis";

        const resultado = dividirEnFragmentos(
            texto,
            4,
            1
        );

        expect(resultado.length).toBe(2);

        expect(resultado[0]).toBe(
            "uno dos tres cuatro"
        );

        expect(resultado[1]).toBe(
            "cuatro cinco seis"
        );

    });


    test("Debe rechazar un overlap inválido", () => {

        expect(() => {

            dividirEnFragmentos(
                "Texto de prueba",
                10,
                10
            );

        }).toThrow("Configuración de fragmentos inválida");

    });

});