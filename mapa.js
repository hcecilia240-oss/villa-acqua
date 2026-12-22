(function () {
  const contenedor = document.getElementById("mapa");
  const select = document.getElementById("zona");
  if (!contenedor || !select) return;

  // Sin conexión a Leaflet: se oculta el mapa y la lista sigue funcionando
  if (!window.L) {
    contenedor.classList.add("sin-mapa");
    return;
  }

  const AZUL = "#0a66ff";
  const ROSA = "#c2255c";

  // lado: hacia dónde se escribe el nombre, para que no se pisen
  // Los nombres tienen que coincidir con los del <select>
  const zonas = [
    { nombre: "Lomas de Zamora", lat: -34.7596, lng: -58.3995, lado: "top" },
    { nombre: "Temperley", lat: -34.7726, lng: -58.3896, lado: "left" },
    { nombre: "Llavallol", lat: -34.7931, lng: -58.4263, lado: "right" },
    { nombre: "Luis Guillón", lat: -34.8026, lng: -58.4507, lado: "left" },
    { nombre: "Monte Grande", lat: -34.8164, lng: -58.4683, lado: "right" },
    { nombre: "El Jagüel", lat: -34.8309, lng: -58.4949, lado: "left" },
    { nombre: "Ezeiza", lat: -34.8544, lng: -58.5248, lado: "left" },
    { nombre: "Canning", lat: -34.8774, lng: -58.5075, lado: "right" },
    { nombre: "Tristán Suárez", lat: -34.891, lng: -58.5666, lado: "top" },
    { nombre: "Spegazzini", lat: -34.9117, lng: -58.5922, lado: "bottom" }
  ];

  const mapa = L.map(contenedor, {
    scrollWheelZoom: false, // la rueda sigue bajando la página
    dragging: !L.Browser.mobile, // en el celular, el dedo sigue bajando la página
    zoomSnap: 0.25
  });

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);

  const limites = L.latLngBounds(zonas.map((z) => [z.lat, z.lng]));

  function verTodo() {
    mapa.fitBounds(limites, { padding: [48, 40] });
  }
  verTodo();

  const estilo = (color, activa) => ({
    radius: activa ? 15 : 11,
    color: color,
    weight: 3,
    fillColor: color,
    fillOpacity: activa ? 0.7 : 0.35
  });

  const separacion = {
    top: [0, -10],
    left: [-10, 0],
    right: [10, 0],
    bottom: [0, 10]
  };

  zonas.forEach((z) => {
    z.marca = L.circleMarker([z.lat, z.lng], estilo(AZUL, false))
      .addTo(mapa)
      .bindTooltip(z.nombre, {
        permanent: true,
        interactive: true,
        direction: z.lado,
        offset: separacion[z.lado],
        className: "zona-nombre"
      })
      .on("click", () => elegir(z.nombre));
  });

  function pintar(nombre) {
    zonas.forEach((z) => {
      const activa = z.nombre === nombre;
      z.marca.setStyle(estilo(activa ? ROSA : AZUL, activa));
      z.marca.setRadius(activa ? 15 : 11);
      const etiqueta = z.marca.getTooltip().getElement();
      if (etiqueta) etiqueta.classList.toggle("activa", activa);
      if (activa) z.marca.bringToFront();
    });
  }

  // Tocar el mapa cambia la lista y avisa a script.js
  function elegir(nombre) {
    const opcion = [...select.options].find(
      (o) => o.value.split("|")[0] === nombre
    );
    if (!opcion) return;
    select.value = opcion.value;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // Cambiar la lista pinta el mapa
  const sincronizar = () => pintar(select.value.split("|")[0]);
  select.addEventListener("change", sincronizar);
  sincronizar();

  // Reacomoda el mapa si cambia el ancho de la pantalla
  let ancho = contenedor.clientWidth;
  new ResizeObserver(() => {
    if (contenedor.clientWidth === ancho) return;
    ancho = contenedor.clientWidth;
    mapa.invalidateSize();
    verTodo();
  }).observe(contenedor);
})();