// js/quiz.js
// Lógica del quiz: inicio, preguntas, retroalimentación, puntaje, temporizador y resultado final

// 1. Datos y configuración
// Las preguntas están en formato JSON dentro del HTML (<script id="datos-preguntas">)
const PREGUNTAS = JSON.parse(document.querySelector('#datos-preguntas').textContent);
const TIEMPO_POR_PREGUNTA = 60; // segundos
const PAUSA_TIEMPO_AGOTADO = 1500; // milisegundos que se muestra la respuesta correcta antes de pasar

// 2. Elementos de la página
const pantallaInicio = document.querySelector('#pantalla-inicio');
const pantallaPregunta = document.querySelector('#pantalla-pregunta');
const pantallaFinal = document.querySelector('#pantalla-final');

const textoPregunta = document.querySelector('#texto-pregunta');
const contenedorOpciones = document.querySelector('#opciones');
const retro = document.querySelector('#retroalimentacion');
const botonSiguiente = document.querySelector('#btn-siguiente');
const tiempoTexto = document.querySelector('#tiempo-restante');
const barraTiempo = document.querySelector('#barra-tiempo-relleno');

// 3. Estado del quiz (lo que cambia mientras se juega)
let indice = 0;          // pregunta actual
let puntaje = 0;
let resultados = [];     // una entrada por pregunta: { elegida, correcta }
let bloqueada = false;   // true cuando la pregunta ya se respondió (evita doble respuesta)
let tiempoRestante = TIEMPO_POR_PREGUNTA;
let intervalo = null;    // el temporizador de cada segundo
let pausa = null;        // la espera antes de pasar a la siguiente cuando se acaba el tiempo

// 4. Mostrar una pantalla y ocultar las otras
function mostrarPantalla(pantalla) {
  [pantallaInicio, pantallaPregunta, pantallaFinal].forEach(function (p) {
    p.classList.toggle('d-none', p !== pantalla);
  });
}

// 5. Temporizador
function detenerTemporizador() {
  clearInterval(intervalo);
  intervalo = null;
}

function pintarTiempo() {
  tiempoTexto.textContent = tiempoRestante;
  barraTiempo.style.width = (tiempoRestante / TIEMPO_POR_PREGUNTA * 100) + '%';
  barraTiempo.classList.toggle('poco-tiempo', tiempoRestante <= 10);
}

function iniciarTemporizador() {
  detenerTemporizador();
  tiempoRestante = TIEMPO_POR_PREGUNTA;
  pintarTiempo();

  intervalo = setInterval(function () {
    tiempoRestante--;
    pintarTiempo();
    if (tiempoRestante <= 0) {
      tiempoAgotado();
    }
  }, 1000);
}

// 6. Mostrar una pregunta
function mostrarPregunta() {
  const actual = PREGUNTAS[indice];
  bloqueada = false;

  document.querySelector('#num-actual').textContent = indice + 1;
  document.querySelector('#puntaje-actual').textContent = puntaje;
  // La barra de progreso muestra cuántas preguntas ya se terminaron
  document.querySelector('#barra-progreso').style.width = (indice / PREGUNTAS.length * 100) + '%';

  textoPregunta.textContent = actual.pregunta;
  contenedorOpciones.innerHTML = '';

  // Cada opción es un botón dentro de la tarjeta
  actual.opciones.forEach(function (texto, posicion) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'opcion';
    boton.textContent = texto; // textContent: seguro aunque la opción tenga símbolos como < >
    boton.dataset.posicion = posicion;
    contenedorOpciones.appendChild(boton);
  });

  retro.classList.add('d-none');
  botonSiguiente.classList.add('d-none');
  iniciarTemporizador();
}

// 7. Pintar los botones cuando ya se respondió: verde la correcta, rojo la que elegiste mal
function pintarResultado(elegida) {
  const correcta = PREGUNTAS[indice].correcta;

  contenedorOpciones.querySelectorAll('.opcion').forEach(function (boton) {
    const posicion = Number(boton.dataset.posicion);
    boton.disabled = true; // ya no se puede volver a elegir
    if (posicion === correcta) boton.classList.add('correcta');
    if (posicion === elegida && elegida !== correcta) boton.classList.add('incorrecta');
  });
}

// 8. Responder (el usuario hizo clic en una opción)
function responder(elegida) {
  if (bloqueada) return;
  bloqueada = true;
  detenerTemporizador();

  const correcta = PREGUNTAS[indice].correcta;
  const acerto = elegida === correcta;

  if (acerto) puntaje++;
  resultados.push({ elegida: elegida, correcta: correcta });
  pintarResultado(elegida);

  document.querySelector('#puntaje-actual').textContent = puntaje;
  retro.className = 'retro ' + (acerto ? 'ok' : 'mal');
  retro.textContent = acerto
    ? '¡Correcto! +1 punto'
    : 'Incorrecto. La respuesta correcta era: ' + PREGUNTAS[indice].opciones[correcta];

  botonSiguiente.textContent = indice === PREGUNTAS.length - 1 ? 'Ver resultados' : 'Siguiente';
  botonSiguiente.classList.remove('d-none');
}

// 9. Se acabó el tiempo: resta 1 punto, muestra la correcta y pasa sola a la siguiente
function tiempoAgotado() {
  if (bloqueada) return;
  bloqueada = true;
  detenerTemporizador();

  puntaje--;
  resultados.push({ elegida: null, correcta: PREGUNTAS[indice].correcta });
  pintarResultado(null);

  document.querySelector('#puntaje-actual').textContent = puntaje;
  retro.className = 'retro mal';
  retro.textContent = 'Se acabó el tiempo. -1 punto';

  pausa = setTimeout(siguientePregunta, PAUSA_TIEMPO_AGOTADO);
}

// 10. Pasar a la siguiente pregunta o terminar
function siguientePregunta() {
  indice++;
  if (indice < PREGUNTAS.length) {
    mostrarPregunta();
  } else {
    mostrarFinal();
  }
}

// 11. Resultado final
function mostrarFinal() {
  detenerTemporizador();
  mostrarPantalla(pantallaFinal);

  let correctas = 0;
  let incorrectas = 0;
  let sinResponder = 0;
  const lista = document.querySelector('#lista-resultados');
  lista.innerHTML = '';

  resultados.forEach(function (r, i) {
    const pregunta = PREGUNTAS[i];
    const item = document.createElement('li');
    const etiqueta = document.createElement('span');
    etiqueta.className = 'etiqueta-res';

    const enunciado = document.createElement('div');
    enunciado.textContent = pregunta.pregunta;
    const detalle = document.createElement('div');
    detalle.className = 'texto-suave';

    if (r.elegida === null) {
      sinResponder++;
      etiqueta.classList.add('vacia');
      etiqueta.textContent = 'Sin responder';
      detalle.textContent = 'Correcta: ' + pregunta.opciones[r.correcta];
    } else if (r.elegida === r.correcta) {
      correctas++;
      etiqueta.classList.add('ok');
      etiqueta.textContent = 'Correcta';
      detalle.textContent = 'Tu respuesta: ' + pregunta.opciones[r.elegida];
    } else {
      incorrectas++;
      etiqueta.classList.add('mal');
      etiqueta.textContent = 'Incorrecta';
      detalle.textContent = 'Tu respuesta: ' + pregunta.opciones[r.elegida] + ' · Correcta: ' + pregunta.opciones[r.correcta];
    }

    enunciado.appendChild(etiqueta);
    item.appendChild(enunciado);
    item.appendChild(detalle);
    lista.appendChild(item);
  });

  document.querySelector('#final-puntaje').textContent = puntaje;
  document.querySelector('#final-correctas').textContent = correctas;
  document.querySelector('#final-incorrectas').textContent = incorrectas;
  document.querySelector('#final-sin-responder').textContent = sinResponder;

  // Mensaje según el porcentaje de aciertos
  const porcentaje = correctas / PREGUNTAS.length * 100;
  let mensaje = 'Sigue practicando, ¡tú puedes!';
  if (porcentaje === 100) mensaje = '¡Perfecto! Respondiste todo bien.';
  else if (porcentaje >= 70) mensaje = '¡Muy bien! Dominas el tema.';
  else if (porcentaje >= 50) mensaje = 'Vas por buen camino, repasa lo que fallaste.';
  document.querySelector('#final-mensaje').textContent =
    mensaje + ' (' + correctas + ' de ' + PREGUNTAS.length + ' correctas)';
}

// 12. Iniciar o reiniciar el quiz
function iniciarQuiz() {
  clearTimeout(pausa);
  indice = 0;
  puntaje = 0;
  resultados = [];
  mostrarPantalla(pantallaPregunta);
  mostrarPregunta();
}

// 13. Eventos
// Un solo escuchador en el contenedor sirve para todos los botones de opción
contenedorOpciones.addEventListener('click', function (evento) {
  const boton = evento.target.closest('.opcion');
  if (boton) responder(Number(boton.dataset.posicion));
});

botonSiguiente.addEventListener('click', siguientePregunta);
document.querySelector('#btn-iniciar').addEventListener('click', iniciarQuiz);
document.querySelector('#btn-reiniciar').addEventListener('click', iniciarQuiz);

// Al abrir la página se escribe el total de preguntas
document.querySelector('#info-total').textContent = PREGUNTAS.length;
document.querySelector('#num-total').textContent = PREGUNTAS.length;
