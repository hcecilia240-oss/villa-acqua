// ============================================================
// DATOS PARA EDITAR
// ============================================================
const WHATSAPP_BIDONES = "5491164437613"; // pedidos de bidones y consultas generales
const WHATSAPP_RED = "5491132145336"; // VillaAcqua RED y promo

// precio 0 = "Precio a confirmar"
const productos = [
  { nombre: "Bidón 20 L", precio: 0 },
  { nombre: "Bidón 12 L", precio: 0 },
  { nombre: "Sifón de soda", precio: 1200 }
];

// dias: por ejemplo "lunes y jueves". Vacío = a confirmar
// lado: hacia dónde se escribe el nombre en el mapa
const zonas = [
  { nombre: "Canning", dias: "", lat: -34.8774, lng: -58.5075, lado: "right" },
  { nombre: "El Jagüel", dias: "", lat: -34.8309, lng: -58.4949, lado: "left" },
  { nombre: "Ezeiza", dias: "", lat: -34.8544, lng: -58.5248, lado: "left" },
  { nombre: "Llavallol", dias: "", lat: -34.7931, lng: -58.4263, lado: "right" },
  { nombre: "Lomas de Zamora", dias: "", lat: -34.7596, lng: -58.3995, lado: "top" },
  { nombre: "Luis Guillón", dias: "", lat: -34.8026, lng: -58.4507, lado: "left" },
  { nombre: "Monte Grande", dias: "", lat: -34.8164, lng: -58.4683, lado: "right" },
  { nombre: "Spegazzini", dias: "", lat: -34.9117, lng: -58.5922, lado: "bottom" },
  { nombre: "Temperley", dias: "", lat: -34.7726, lng: -58.3896, lado: "left" },
  { nombre: "Tristán Suárez", dias: "", lat: -34.891, lng: -58.5666, lado: "top" }
];

// La promo se ve entre estas fechas (el mes 11 es diciembre, el 0 es enero)
const promoDesde = new Date(2026, 11, 1);
const promoHasta = new Date(2027, 0, 1);

const LITROS_POR_PERSONA = 2; // por día

// ============================================================
// AYUDAS
// ============================================================
const $ = (id) => document.getElementById(id);
const linkWa = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
const pesos = (n) => "$" + n.toLocaleString("es-AR");

function guardar(tipo, clave, valor) {
  try { window[tipo].setItem(clave, valor); } catch (e) {}
}
function leer(tipo, clave) {
  try { return window[tipo].getItem(clave); } catch (e) { return null; }
}

// ============================================================
// INTRO (una vez por visita)
// ============================================================
(function () {
  const intro = $("intro");
  if (leer("sessionStorage", "intro")) {
    intro.remove();
    iniciarVaso();
    return;
  }
  guardar("sessionStorage", "intro", "1");

  const video = intro.querySelector("video");
  let cerrada = false;
  function entrar() {
    if (cerrada) return;
    cerrada = true;
    iniciarVaso();
    intro.style.opacity = 0;
    intro.style.pointerEvents = "none";
    setTimeout(() => intro.remove(), 700);
  }
  intro.onclick = entrar;
  video.muted = true;
  video.onended = entrar;
  video.onerror = entrar;
  video.play().catch(entrar);
  setTimeout(entrar, 7000);
})();

// ============================================================
// VIDEO DEL VASO EN LA PORTADA
// Se llena, queda lleno 3 segundos y vuelve a empezar
// ============================================================
function iniciarVaso() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; // queda la foto
  const vaso = $("video-vaso");
  vaso.muted = true;

  function llenar() {
    vaso.currentTime = 0;
    vaso.style.opacity = 1;
    vaso.play().catch(() => {});
  }
  vaso.onended = () => {
    setTimeout(() => {
      vaso.style.opacity = 0;
      setTimeout(llenar, 500);
    }, 3000);
  };
  llenar();
}

// ============================================================
// PROMO
// Para mostrarla fuera de fecha: agregar ?promo al final del link
// ============================================================
const hoy = new Date();
const verPromo = new URLSearchParams(location.search).has("promo");
$("promo").hidden = !(verPromo || (hoy >= promoDesde && hoy < promoHasta));
$("wa-promo").href = linkWa(WHATSAPP_RED, "Hola, quiero consultar por la promo de diciembre.");

// ============================================================
// PEDIDO
// ============================================================
const cantidades = productos.map(() => 0);

productos.forEach((p, i) => {
  $("lista").insertAdjacentHTML("beforeend", `
    <div class="item">
      <div><b>${p.nombre}</b><br>${p.precio ? pesos(p.precio) : "Precio a confirmar"}</div>
      <div>
        <button type="button" data-i="${i}" data-d="-1" aria-label="Quitar ${p.nombre}">−</button>
        <output id="q${i}">0</output>
        <button type="button" data-i="${i}" data-d="1" aria-label="Sumar ${p.nombre}">+</button>
      </div>
    </div>`);
});

zonas.forEach((z) => $("zona").add(new Option(z.nombre, z.nombre)));
$("zona").add(new Option("Otra localidad", "Otra localidad"));

function actualizar() {
  const lineas = [];
  let total = 0;
  let unidades = 0;
  let faltaPrecio = false;

  cantidades.forEach((c, i) => {
    $("q" + i).textContent = c;
    if (!c) return;
    lineas.push(`${c} x ${productos[i].nombre}`);
    unidades += c;
    total += c * productos[i].precio;
    if (!productos[i].precio) faltaPrecio = true;
  });

  // Zona
  const zona = $("zona").value;
  const datosZona = zonas.find((z) => z.nombre === zona);
  let textoZona = "";
  if (datosZona) {
    textoZona = datosZona.dias
      ? `Pasamos por ${zona} los ${datosZona.dias}.`
      : `${zona} está en la zona de reparto. Los días te los confirman por WhatsApp.`;
  } else if (zona) {
    textoZona = "Consultá por WhatsApp si llegan a tu localidad.";
  }
  $("dias").textContent = textoZona;

  // Barra de abajo
  let resumen = "Tu pedido está vacío";
  if (unidades) {
    resumen = unidades === 1 ? "1 producto" : `${unidades} productos`;
    if (total) resumen += ` · ${pesos(total)}`;
    if (faltaPrecio) resumen += total ? " + precios a confirmar" : " · precio a confirmar";
  }
  $("resumen").textContent = resumen;
  $("wa").textContent = unidades ? "Enviar pedido" : "Consultar por WhatsApp";

  // Mensaje
  const nombre = $("nom").value.trim();
  const direccion = $("dir").value.trim();
  let mensaje = "Hola, quiero hacer una consulta.";
  if (unidades) {
    mensaje = "Hola, quiero pedir:\n" + lineas.join("\n");
    if (nombre) mensaje += "\n\nNombre: " + nombre;
    if (direccion) mensaje += "\nDirección: " + direccion;
    if (zona) mensaje += "\nLocalidad: " + zona;
    if ($("envases").checked) mensaje += "\nTengo envases vacíos para devolver.";
  }
  $("wa").href = linkWa(WHATSAPP_BIDONES, mensaje);
}

$("lista").onclick = (e) => {
  const boton = e.target.closest("button");
  if (!boton) return;
  const i = boton.dataset.i;
  cantidades[i] = Math.max(0, cantidades[i] + Number(boton.dataset.d));
  actualizar();
};

// Campos: al completarlos se borra el aviso
["nom", "dir", "zona"].forEach((id) => {
  $(id).addEventListener("input", () => {
    $(id).classList.remove("falta");
    $("error").textContent = "";
    actualizar();
  });
});
$("envases").onchange = actualizar;

// Enviar: revisa los datos y guarda el pedido para la próxima
$("wa").onclick = (e) => {
  if (!cantidades.some((c) => c > 0)) return; // es solo una consulta

  const faltan = ["zona", "nom", "dir"].filter((id) => !$(id).value.trim());
  ["zona", "nom", "dir"].forEach((id) => $(id).classList.toggle("falta", faltan.includes(id)));

  if (faltan.length) {
    e.preventDefault();
    const nombres = { zona: "la localidad", nom: "tu nombre", dir: "la dirección" };
    $("error").textContent = "Falta completar: " + faltan.map((id) => nombres[id]).join(", ") + ".";
    $(faltan[0]).scrollIntoView({ block: "center" });
    $(faltan[0]).focus({ preventScroll: true });
    return;
  }

  guardar("localStorage", "ultimoPedido", JSON.stringify({
    productos: productos.map((p, i) => [p.nombre, cantidades[i]]),
    nom: $("nom").value,
    dir: $("dir").value,
    zona: $("zona").value
  }));
  $("repetir").hidden = false;
};

// ============================================================
// REPETIR ÚLTIMO PEDIDO
// ============================================================
$("repetir").hidden = !leer("localStorage", "ultimoPedido");
$("repetir").onclick = () => {
  let ultimo;
  try { ultimo = JSON.parse(leer("localStorage", "ultimoPedido")); } catch (e) {}
  if (!ultimo) return;
  productos.forEach((p, i) => {
    const guardado = ultimo.productos.find(([nombre]) => nombre === p.nombre);
    cantidades[i] = guardado ? guardado[1] : 0;
  });
  $("nom").value = ultimo.nom;
  $("dir").value = ultimo.dir;
  $("zona").value = ultimo.zona;
  $("zona").dispatchEvent(new Event("input"));
  $("pedido").scrollIntoView();
};

// ============================================================
// CALCULADORA (solo bidones)
// ============================================================
let diasSemana = 7; // Casa = 7, Empresa = 5

function personas() {
  const n = Math.floor(Number($("p").value));
  return n > 0 ? Math.min(n, 999) : 0;
}
function bidones() {
  return Math.ceil((personas() * LITROS_POR_PERSONA * diasSemana) / 20);
}
function calcular() {
  const n = personas();
  const b = bidones();
  $("usar").hidden = !n;
  $("res").textContent = n
    ? `${n} ${n === 1 ? "persona" : "personas"}, a ${LITROS_POR_PERSONA} L por día: ${b} ${b === 1 ? "bidón" : "bidones"} de 20 L por semana.`
    : "";
}

document.querySelectorAll(".modo").forEach((boton) => {
  boton.onclick = () => {
    diasSemana = Number(boton.dataset.d);
    document.querySelectorAll(".modo").forEach((x) => x.classList.toggle("on", x === boton));
    calcular();
  };
});
$("p").oninput = calcular;
$("usar").onclick = () => {
  cantidades[0] = bidones(); // el primer producto es el bidón de 20 L
  actualizar();
};

// ============================================================
// VILLAACQUA RED
// ============================================================
function mensajeRed() {
  const lugar = document.querySelector("#lugares .on").textContent;
  $("wa-red").href = linkWa(WHATSAPP_RED, `Hola, quiero consultar por la instalación de VillaAcqua RED.\nLugar: ${lugar}`);
}
document.querySelectorAll("#lugares .chip").forEach((chip) => {
  chip.onclick = () => {
    document.querySelectorAll("#lugares .chip").forEach((x) => x.classList.toggle("on", x === chip));
    mensajeRed();
  };
});

// ============================================================
// DISPENSER ANIMADO
// ============================================================
function vaciar() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const avance = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  document.documentElement.style.setProperty("--nivel", 96 - 90 * avance + "%");
  document.querySelector(".disp").classList.toggle("vacio", avance > 0.85);
}
addEventListener("scroll", vaciar, { passive: true });
addEventListener("resize", vaciar);

document.querySelectorAll(".disp .cuerpo button").forEach((boton, i) => {
  boton.onclick = () => {
    for (let k = 0; k < 4; k++) {
      setTimeout(() => {
        const gota = document.createElement("span");
        gota.className = i ? "gota" : "gota vapor";
        gota.style.left = (i ? 63 : 19) + "px";
        boton.parentNode.appendChild(gota);
        setTimeout(() => gota.remove(), 1100);
      }, k * 160);
    }
  };
});

// ============================================================
// MAPA
// ============================================================
function iniciarMapa() {
  const caja = $("mapa");
  if (!window.L) { // si el mapa no carga, queda la lista
    caja.hidden = true;
    return;
  }

  const mapa = L.map(caja, {
    scrollWheelZoom: false, // la rueda sigue bajando la página
    dragging: !L.Browser.mobile, // en el celular, el dedo también
    zoomSnap: 0.25
  });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);

  const limites = L.latLngBounds(zonas.map((z) => [z.lat, z.lng]));
  const verTodo = () => mapa.fitBounds(limites, { padding: [48, 40] });
  verTodo();

  const separacion = { top: [0, -10], left: [-10, 0], right: [10, 0], bottom: [0, 10] };
  const marcas = zonas.map((z) =>
    L.circleMarker([z.lat, z.lng], { radius: 11, weight: 3 })
      .addTo(mapa)
      .bindTooltip(z.nombre, {
        permanent: true,
        interactive: true,
        direction: z.lado,
        offset: separacion[z.lado],
        className: "zona-nombre"
      })
      .on("click", () => {
        $("zona").value = z.nombre;
        $("zona").dispatchEvent(new Event("input"));
      })
  );

  function pintar() {
    marcas.forEach((marca, i) => {
      const activa = zonas[i].nombre === $("zona").value;
      const color = activa ? "#d81f68" : "#0a56e0";
      marca.setStyle({ color: color, fillColor: color, fillOpacity: activa ? 0.7 : 0.35 });
      marca.setRadius(activa ? 15 : 11);
      marca.getTooltip().getElement().classList.toggle("activa", activa);
      if (activa) marca.bringToFront();
    });
  }
  $("zona").addEventListener("input", pintar);
  pintar();

  let ancho = caja.clientWidth;
  new ResizeObserver(() => {
    if (caja.clientWidth === ancho) return;
    ancho = caja.clientWidth;
    mapa.invalidateSize();
    verTodo();
  }).observe(caja);
}
addEventListener("load", iniciarMapa);

// ============================================================
// ARRANQUE
// ============================================================
actualizar();
calcular();
mensajeRed();
vaciar();