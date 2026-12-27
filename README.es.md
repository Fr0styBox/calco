<p align="right"><a href="README.md">English</a></p>

# Calco

**Calca la guitarra de cualquier canción.** Busca una canción y Calco separa la guitarra, busca el ampli, la caja y los ajustes que más se acercan y te deja tocar con ellos, todo en el navegador.

### [Abrir Calco](https://leofdezzz.github.io/calco/)

![Calco con la canción de demostración, alternando entre el disco y el equipo](docs/demo.gif)

## Qué hace

1. **Acepta cualquier canción.** Búscala por nombre, ábrela en YouTube y Calco escucha esa pestaña 30 segundos (en Chrome o Edge). También puedes usar un archivo tuyo.
2. **Separa la guitarra.** Encuadras entre 8 y 45 segundos y [Demucs](https://github.com/facebookresearch/demucs) la extrae en tu propio ordenador.
3. **Busca el equipo.** La compara con siete amplis reales, capturados por [TONE3000](https://www.tone3000.com) con [Neural Amp Modeler](https://www.neuralampmodeler.com/) A2, a siete ganancias y con cuatro cajas.
4. **Apunta los ajustes.** Ganancia, cinco bandas de EQ y caja, marcados a rotulador como en una hoja de estudio. Puedes copiarlos como texto.
5. **Te deja tocarlo.** Conecta la guitarra o usa uno de los seis riffs, y alterna entre el disco y tu equipo al mismo volumen.

También puedes añadir cualquier archivo `.nam` y Calco lo comparará con los demás. No hay servidor ni cuentas: el audio no sale de tu ordenador; solo se envía al buscador de Apple el texto que escribes.

## ¿Cuánto se acerca?

Con riffs que el sistema no había visto, tocados por amplis conocidos con ganancia, caja y EQ al azar:

| | Acierta el ampli a la primera | Entre los tres primeros | Por azar |
| --- | --- | --- | --- |
| Guitarra sola (112 casos) | 63 % | 92 % | 14 % / 43 % |
| Guitarra extraída de una mezcla (21 casos) | 38 % | 81 % | 14 % / 43 % |

Es un buen punto de partida, no una identificación exacta: prueba los tres amplis y ajusta la ganancia de oído, que es lo menos fiable. No detecta efectos, y dos guitarras a la vez cuentan como una.

## Ejecutarlo

Necesita Node 24 o posterior.

```sh
git clone https://github.com/leofdezzz/calco
cd calco
npm install
npm run dev
```

El [README en inglés](README.md) explica el funcionamiento interno, la clave opcional de TONE3000 y cómo colaborar. Licencia MIT; créditos en [THIRD_PARTY.md](THIRD_PARTY.md).
