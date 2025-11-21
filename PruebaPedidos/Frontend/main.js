const NUMERO_RESTAURANTE = "50664304142";

let productos = [];
let carrito = [];
let categoriaActiva = null;

// ================== CARGAR PRODUCTOS DESDE BACKEND ==================
async function cargarProductos() {
  try {
    const res = await fetch("http://localhost:3000/products");
    productos = await res.json();

    // Definir la categoría activa por defecto (la primera que exista)
    const grupos = agruparPorCategoria(productos);
    const categorias = Object.keys(grupos);
    if (!categoriaActiva && categorias.length > 0) {
      categoriaActiva = categorias[0];
    }

    renderMenu(); // ahora renderiza SOLO la categoría activa
    renderBarraCategorias(); // barra de tabs
  } catch (error) {
    console.error("Error cargando productos:", error);
  }
}

// ================== UTILIDADES ==================
function formatearCRC(monto) {
  return monto.toLocaleString("es-CR");
}

// Mínimo 15 minutos a partir de ahora para el input datetime-local
function setMinFechaHora() {
  const input = document.getElementById("fechaHora");
  if (!input) return;

  const ahora = new Date();
  const MIN_MINUTOS_PREPARACION = 15;
  ahora.setMinutes(ahora.getMinutes() + MIN_MINUTOS_PREPARACION);

  const year = ahora.getFullYear();
  const month = String(ahora.getMonth() + 1).padStart(2, "0");
  const day = String(ahora.getDate()).padStart(2, "0");
  const hours = String(ahora.getHours()).padStart(2, "0");
  const minutes = String(ahora.getMinutes()).padStart(2, "0");

  const valor = `${year}-${month}-${day}T${hours}:${minutes}`;
  input.min = valor;
  input.value = valor;
}

// ================== MENÚ ==================
function renderMenu() {
  const contenedor = document.getElementById("menu");
  if (!contenedor) return;

  contenedor.innerHTML = "";
  if (!productos || productos.length === 0) return;

  const productosFiltrados = categoriaActiva
    ? productos.filter((p) => p.category === categoriaActiva)
    : productos;

  productosFiltrados.forEach((producto) => {
    const card = document.createElement("article");
    card.className = "tarjeta-producto";

    // ================== VARIANTES / STOCK ==================
    const variantsRaw = producto.variants || [];
    const variantes = variantsRaw.filter((v) => v.isActive !== false);
    const UMBRAL_POCAS = 5;

    const todasAgotadas =
      variantsRaw.length > 0 &&
      variantsRaw.every(
        (v) => v.isActive === false || v.stock === 0 || v.stock === null
      );

    // ================== IMAGEN + BADGE GENÉRICO ==================
    let badgeEstado = null;

    if (producto.imageUrl) {
      const imgWrapper = document.createElement("div");
      imgWrapper.className = "producto-imagen-wrapper";

      const img = document.createElement("img");
      img.src = producto.imageUrl;
      img.alt = producto.name;
      img.className = "producto-imagen";
      imgWrapper.appendChild(img);

      // Badge reutilizable para "Agotado" / "Pocas unidades"
      badgeEstado = document.createElement("span");
      badgeEstado.className = "badge-estado";
      badgeEstado.style.display = "none";
      imgWrapper.appendChild(badgeEstado);

      // Si todas las variantes están agotadas
      if (todasAgotadas) {
        badgeEstado.textContent = "Agotado";
        badgeEstado.classList.add("badge-agotado");
        badgeEstado.style.display = "inline-block";
      }

      card.appendChild(imgWrapper);
    }

    // ================== TÍTULO Y DESCRIPCIÓN ==================
    const titulo = document.createElement("h3");
    titulo.textContent = producto.name;
    card.appendChild(titulo);

    const desc = document.createElement("p");
    desc.textContent = producto.description ?? "";
    card.appendChild(desc);

    // ================== PRECIO Y BOTÓN ==================
    const spanPrecio = document.createElement("div");
    spanPrecio.className = "tarjeta-precio";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-primario";

    let varianteSeleccionada = null;

    // ================== SELECT DE VARIANTES ==================
    if (variantes.length > 0) {
      const labelVar = document.createElement("label");
      labelVar.textContent = "Elige opción:";
      labelVar.style.display = "block";
      labelVar.style.fontSize = "0.8rem";
      labelVar.style.marginBottom = "4px";
      card.appendChild(labelVar);

      const select = document.createElement("select");
      select.style.width = "100%";
      select.style.marginBottom = "8px";

      variantes.forEach((v) => {
        const opt = document.createElement("option");
        opt.value = v.id;

        const agotadoVar = v.stock !== null && v.stock <= 0;
        const pocasVar =
          v.stock !== null && v.stock > 0 && v.stock <= UMBRAL_POCAS;

        if (agotadoVar) {
          opt.textContent = v.label;
          opt.disabled = true;
        } else {
          let texto = `${v.label} – CRC ${formatearCRC(v.price)}`;
          if (pocasVar) texto += " (pocas unidades)";
          opt.textContent = texto;
        }

        select.appendChild(opt);
      });

      // Variante por defecto: primera con stock > 0 o null si todas agotadas
      varianteSeleccionada =
        variantes.find((v) => v.stock === null || v.stock > 0) || null;

      select.addEventListener("change", (e) => {
        const idVar = Number(e.target.value);
        const v = variantes.find((x) => x.id === idVar);
        if (!v) return;

        varianteSeleccionada = v;

        const agotado = v.stock !== null && v.stock <= 0;
        const pocas =
          v.stock !== null && v.stock > 0 && v.stock <= UMBRAL_POCAS;

        if (agotado) {
          // Texto precio y botón
          spanPrecio.textContent = "Agotado";
          btn.disabled = true;
          btn.textContent = "Agotado";

          // Badge "Agotado"
          if (badgeEstado) {
            badgeEstado.textContent = "Agotado";
            badgeEstado.classList.remove("badge-pocas");
            badgeEstado.classList.add("badge-agotado");
            badgeEstado.style.display = "inline-block";
          }
        } else {
          // Texto precio normal + "pocas unidades" si aplica
          let precioTxt = `CRC ${formatearCRC(v.price)}`;
          if (pocas) precioTxt;
          spanPrecio.textContent = precioTxt;
          btn.disabled = false;
          btn.textContent = "Agregar al carrito";

          // Badge dinámico según stock
          if (badgeEstado && !todasAgotadas) {
            if (pocas) {
              badgeEstado.textContent = "Pocas unidades";
              badgeEstado.classList.remove("badge-agotado");
              badgeEstado.classList.add("badge-pocas");
              badgeEstado.style.display = "inline-block";
            } else {
              badgeEstado.style.display = "none";
              badgeEstado.classList.remove("badge-pocas", "badge-agotado");
            }
          }
        }
      });

      card.appendChild(select);
    } else {
      // Producto sin variantes
      varianteSeleccionada = {
        id: null,
        label: "Normal",
        price: producto.price,
        stock: null,
      };
    }

    // ================== PRECIO INICIAL ==================
    if (!varianteSeleccionada) {
      // todas las variantes agotadas
      spanPrecio.textContent = "Agotado";
      btn.disabled = true;
      btn.textContent = "Agotado";

      if (badgeEstado) {
        badgeEstado.textContent = "Agotado";
        badgeEstado.classList.remove("badge-pocas");
        badgeEstado.classList.add("badge-agotado");
        badgeEstado.style.display = "inline-block";
      }
    } else {
      const stock = varianteSeleccionada.stock;
      const agotado = stock !== null && stock <= 0;
      const pocas = stock !== null && stock > 0 && stock <= UMBRAL_POCAS;

      if (agotado) {
        spanPrecio.textContent = "Agotado";
        btn.disabled = true;
        btn.textContent = "Agotado";

        if (badgeEstado) {
          badgeEstado.textContent = "Agotado";
          badgeEstado.classList.remove("badge-pocas");
          badgeEstado.classList.add("badge-agotado");
          badgeEstado.style.display = "inline-block";
        }
      } else {
        let texto = `CRC ${formatearCRC(varianteSeleccionada.price)}`;
        if (pocas) texto += " – Pocas unidades";
        spanPrecio.textContent = texto;
        btn.disabled = false;
        btn.textContent = "Agregar al carrito";

        if (badgeEstado && !todasAgotadas) {
          if (pocas) {
            badgeEstado.textContent = "Pocas unidades";
            badgeEstado.classList.remove("badge-agotado");
            badgeEstado.classList.add("badge-pocas");
            badgeEstado.style.display = "inline-block";
          } else {
            badgeEstado.style.display = "none";
            badgeEstado.classList.remove("badge-pocas", "badge-agotado");
          }
        }
      }
    }

    card.appendChild(spanPrecio);

    // ================== BOTÓN AGREGAR ==================
    btn.onclick = () => {
      if (!varianteSeleccionada) return;
      agregarAlCarrito(producto, varianteSeleccionada);
    };
    card.appendChild(btn);

    // ================== AÑADIR CARD ==================
    contenedor.appendChild(card);
  });
}

function renderBarraCategorias() {
  const nav = document.getElementById("barra-categorias");
  if (!nav) return;
  if (!productos || productos.length === 0) {
    nav.innerHTML = "";
    return;
  }

  const grupos = agruparPorCategoria(productos);
  const categorias = Object.keys(grupos);

  // Si por alguna razón no hay categoría activa, tomamos la primera
  if (!categoriaActiva && categorias.length > 0) {
    categoriaActiva = categorias[0];
  }

  nav.innerHTML = "";

  categorias.forEach((categoria) => {
    const btn = document.createElement("button");
    btn.className = "chip-categoria";
    if (categoria === categoriaActiva) {
      btn.classList.add("chip-activa");
    }
    btn.textContent = categoria;

    btn.onclick = () => {
      categoriaActiva = categoria; // cambiamos la categoría activa
      renderBarraCategorias(); // se refrescan los estilos (chip-activa)
      renderMenu(); // se vuelve a dibujar el listado
    };

    nav.appendChild(btn);
  });
}

function agruparPorCategoria(productos) {
  const grupos = {};
  productos.forEach((p) => {
    const cat = p.category || "Otros";
    if (!grupos[cat]) grupos[cat] = [];
    grupos[cat].push(p);
  });
  return grupos;
}

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quitar tildes
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ================== CARRITO ==================
function agregarAlCarrito(producto, variante) {
  // Buscamos si ya existe el mismo producto + variante
  const existente = carrito.find(
    (item) => item.productId === producto.id && item.variantId === variante.id
  );

  if (existente) {
    existente.cantidad += 1;
  } else {
    carrito.push({
      productId: producto.id,
      variantId: variante.id,
      nombre: producto.name,
      variantLabel: variante.label,
      precio: variante.price, // unit price según variante
      cantidad: 1,
    });
  }
  renderCarrito();
}

function irAlCarrito() {
  if (carrito.length === 0) {
    alert("Tu carrito está vacío. Agrega al menos un producto.");
    return;
  }

  const bloqueCarrito = document.getElementById("carrito-titulo");
  if (bloqueCarrito) {
    bloqueCarrito.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function aumentarCantidad(productId, variantId) {
  const item = carrito.find(
    (p) => p.productId === productId && p.variantId === variantId
  );
  if (item) {
    item.cantidad += 1;
    renderCarrito();
  }
}

function disminuirCantidad(productId, variantId) {
  const item = carrito.find(
    (p) => p.productId === productId && p.variantId === variantId
  );
  if (!item) return;

  if (item.cantidad > 1) {
    item.cantidad -= 1;
  } else {
    carrito = carrito.filter(
      (p) => !(p.productId === productId && p.variantId === variantId)
    );
  }
  renderCarrito();
}

function quitarDelCarrito(productId, variantId) {
  carrito = carrito.filter(
    (p) => !(p.productId === productId && p.variantId === variantId)
  );
  renderCarrito();
}

function calcularSubtotal() {
  return carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
}

function actualizarHeaderCarritoCount() {
  const span = document.getElementById("header-carrito-count");
  if (!span) return;

  const totalItems = carrito.reduce((sum, item) => sum + item.cantidad, 0);

  span.textContent = String(totalItems);

  if (totalItems <= 0) {
    span.classList.add("badge-carrito-vacio");
  } else {
    span.classList.remove("badge-carrito-vacio");
  }
}

// Construir DTO para el backend
function buildOrderDTO(datosCliente) {
  return {
    code: generarCodigoPedido(),
    customerIdNumber: datosCliente.cedula || null,
    customerName: datosCliente.nombre,
    customerPhone: datosCliente.telefono,
    customerEmail: datosCliente.correo || null,
    orderType: datosCliente.tipoPedido,
    branch: datosCliente.sucursal,
    address: datosCliente.direccion || null,
    pickupDatetime: datosCliente.fechaHora || null,
    paymentMethod: datosCliente.metodoPago,
    items: carrito.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.cantidad,
    })),
  };
}

async function guardarOrdenEnBackend(dto) {
  try {
    const res = await fetch("http://localhost:3000/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dto),
    });

    if (!res.ok) {
      let msg = "Error guardando la orden en la base de datos.";
      try {
        const data = await res.json();
        if (data && data.message) {
          msg = Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message;
        }
      } catch (e) {
        // no pasa nada, usamos mensaje por defecto
      }
      alert(msg);
      throw new Error(msg);
    }

    const data = await res.json();
    return data;
  } catch (error) {
    console.error(error);
    if (!error.message) {
      alert("Error guardando la orden en la base de datos.");
    }
    throw error;
  }
}

function renderCarrito() {
  const vacio = document.getElementById("carrito-vacio");
  const contenido = document.getElementById("carrito-contenido");
  const tbody = document.getElementById("carrito-body");
  const subtotalTd = document.getElementById("subtotal");
  const bloqueFormulario = document.getElementById("bloque-formulario");

  if (!vacio || !contenido || !tbody || !subtotalTd) return;

  actualizarHeaderCarritoCount();

  if (carrito.length === 0) {
    vacio.style.display = "block";
    contenido.style.display = "none";

    // seguridad: si no hay carrito, el formulario no debe verse
    if (bloqueFormulario) {
      bloqueFormulario.style.display = "none";
    }
    return;
  }

  vacio.style.display = "none";
  contenido.style.display = "block";

  tbody.innerHTML = "";
  carrito.forEach((item) => {
    const tr = document.createElement("tr");

    const tdNombre = document.createElement("td");
    tdNombre.textContent = item.variantLabel
      ? `${item.nombre} (${item.variantLabel})`
      : item.nombre;

    const tdCant = document.createElement("td");
    const btnMenos = document.createElement("button");
    btnMenos.className = "btn btn-cantidad";
    btnMenos.textContent = "-";
    btnMenos.onclick = () => disminuirCantidad(item.productId, item.variantId);

    const spanCant = document.createElement("span");
    spanCant.style.margin = "0 6px";
    spanCant.textContent = item.cantidad;

    const btnMas = document.createElement("button");
    btnMas.className = "btn btn-cantidad";
    btnMas.textContent = "+";
    btnMas.onclick = () => aumentarCantidad(item.productId, item.variantId);

    tdCant.appendChild(btnMenos);
    tdCant.appendChild(spanCant);
    tdCant.appendChild(btnMas);

    const tdPrecio = document.createElement("td");
    tdPrecio.textContent = formatearCRC(item.precio);

    const tdTotalLinea = document.createElement("td");
    tdTotalLinea.textContent = formatearCRC(item.precio * item.cantidad);

    const tdAcciones = document.createElement("td");
    const btnQuitar = document.createElement("button");
    btnQuitar.className = "btn btn-peligro";
    btnQuitar.textContent = "Eliminar";
    btnQuitar.onclick = () => quitarDelCarrito(item.productId, item.variantId);
    tdAcciones.appendChild(btnQuitar);

    tr.appendChild(tdNombre);
    tr.appendChild(tdCant);
    tr.appendChild(tdPrecio);
    tr.appendChild(tdTotalLinea);
    tr.appendChild(tdAcciones);

    tbody.appendChild(tr);
  });

  const subtotal = calcularSubtotal();
  subtotalTd.textContent = formatearCRC(subtotal);
}

function irADatosPedido() {
  if (carrito.length === 0) {
    alert("Tu carrito está vacío. Agrega al menos un producto.");
    return;
  }

  const bloqueFormulario = document.getElementById("bloque-formulario");
  if (!bloqueFormulario) return;

  bloqueFormulario.style.display = "block";
  bloqueFormulario.scrollIntoView({ behavior: "smooth", block: "start" });
}

function volverAlCarrito() {
  const bloqueFormulario = document.getElementById("bloque-formulario");
  if (!bloqueFormulario) return;

  bloqueFormulario.style.display = "none";

  const bloqueCarrito = document.getElementById("carrito-titulo");
  if (bloqueCarrito) {
    bloqueCarrito.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function vaciarCarrito() {
  if (!confirm("¿Seguro que deseas vaciar el carrito?")) return;

  carrito = [];
  renderCarrito();

  // Si existía el formulario abierto, lo ocultamos
  const bloqueFormulario = document.getElementById("bloque-formulario");
  if (bloqueFormulario) {
    bloqueFormulario.style.display = "none";
  }
}

// ================== PEDIDO Y WHATSAPP ==================
function generarCodigoPedido() {
  const ts = Date.now().toString();
  return ts.slice(-8);
}

function obtenerDatosCliente() {
  return {
    cedula: document.getElementById("cedula").value.trim(),
    nombre: document.getElementById("nombre").value.trim(),
    telefono: document.getElementById("telefono").value.trim(),
    correo: document.getElementById("correo").value.trim(),
    tipoPedido: document.getElementById("tipoPedido").value,
    sucursal: document.getElementById("sucursal").value,
    direccion: document.getElementById("direccion").value.trim(),
    fechaHora: document.getElementById("fechaHora").value,
    metodoPago: document.getElementById("metodoPago").value,
  };
}

function generarMensajePedido(codigo, datosCliente) {
  const detalleLineas = carrito
    .map((item) => {
      const totalLinea = item.precio * item.cantidad;
      return `- ${item.cantidad} x ${item.nombre} (${item.variantLabel}) | precio ${item.precio} | total ${totalLinea}`;
    })
    .join("\n");

  const subtotal = calcularSubtotal();
  const urlDetalle = "https://mi-restaurante.com/pedido/" + codigo;

  const mensaje = `
_${codigo}_
Costa Rica
${urlDetalle}

--------------------

Datos para factura electrónica
${datosCliente.cedula || "N/D"}

Por favor indica tu nombre
${datosCliente.nombre}

Por favor indica tu WhatsApp
${datosCliente.telefono}

Correo electrónico
${datosCliente.correo || "N/D"}

Restaurantes para retirar tu pedido
${datosCliente.sucursal}

Indicanos la fecha y hora de recoleción de tu pedido
${datosCliente.fechaHora || "N/D"}

Tipo de pedido
${datosCliente.tipoPedido}

Dirección (si aplica)
${datosCliente.direccion || "N/D"}

Método de pago
${datosCliente.metodoPago}

Detalle
${detalleLineas}

--------------------

Sub-total CRC ${subtotal}
TOTAL DE LA ORDEN CRC ${subtotal}
  `.trim();

  return mensaje;
}

async function enviarPorWhatsApp() {
  if (carrito.length === 0) {
    alert("Tu carrito está vacío.");
    return;
  }

  const datosCliente = obtenerDatosCliente();

  if (!datosCliente.nombre || !datosCliente.telefono) {
    alert("Por favor indica tu nombre y tu número de WhatsApp.");
    return;
  }

  if (!datosCliente.fechaHora) {
    alert("Por favor indica la fecha y hora de recolección/entrega.");
    return;
  }

  if (
    datosCliente.tipoPedido === "Express a domicilio" &&
    !datosCliente.direccion
  ) {
    alert("Para pedidos a domicilio debes indicar la dirección.");
    return;
  }

  // 1. Construir DTO
  const codigo = generarCodigoPedido();
  const dto = buildOrderDTO(datosCliente);
  dto.code = codigo;

  // 2. Guardar en el backend
  let orderGuardada;
  try {
    orderGuardada = await guardarOrdenEnBackend(dto);
  } catch {
    return;
  }

  alert("Tu pedido fue registrado. Ahora se abrirá WhatsApp para confirmar.");

  // 3. Generar mensaje WhatsApp con el mismo código y detalles
  const mensaje = generarMensajePedido(codigo, datosCliente);

  // 4. Abrir WhatsApp
  const url =
    "https://wa.me/" +
    NUMERO_RESTAURANTE +
    "?text=" +
    encodeURIComponent(mensaje);

  // Limpiar carrito y formulario para la próxima orden
  carrito = [];
  renderCarrito();
  const form = document.getElementById("form-datos");
  if (form) form.reset();
  setMinFechaHora();

  const bloqueFormulario = document.getElementById("bloque-formulario");
  if (bloqueFormulario) {
    bloqueFormulario.style.display = "none";
  }

  window.location.href = url;
}

// ================== INICIALIZACIÓN ==================
document.addEventListener("DOMContentLoaded", () => {
  cargarProductos(); // trae el menú de Nest
  renderCarrito(); // inicia el carrito vacío
  setMinFechaHora(); // setea el mínimo de 15 min
});
