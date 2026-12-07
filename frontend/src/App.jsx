import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000";
const CATEGORIAS = ["Desayunos", "Platos fuertes", "Bebidas", "Postres"];
const precio = (n) => "$" + Number(n).toLocaleString("es-CO");

export default function App() {
  const [salud, setSalud] = useState(null);
  const [platos, setPlatos] = useState([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ nombre: "", categoria: CATEGORIAS[1], precio: "" });

  async function cargar() {
    try {
      const [h, p] = await Promise.all([
        fetch(`${API}/api/health`).then((r) => r.json()),
        fetch(`${API}/api/platos`).then((r) => r.json()),
      ]);
      setSalud(h);
      setPlatos(p);
      setError("");
    } catch {
      setSalud(null);
      setError(`No se pudo conectar con la API en ${API}. Revisa que el contenedor api esté en ejecución.`);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  async function agregar(e) {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/api/platos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, precio: Number(form.precio) }),
      });
      if (res.ok) {
        setForm({ ...form, nombre: "", precio: "" });
        cargar();
      } else {
        const d = await res.json();
        setError(d.error || "No se pudo agregar el plato.");
      }
    } catch {
      setError("No se pudo agregar el plato: la API no responde.");
    }
  }

  return (
    <>
      <header className="cabecera">
        <div className="contenedor">
          <h1>{salud ? salud.restaurante : "NexoFood"}</h1>
          <p>Menú digital para restaurantes. Proyecto formativo ADSO, SENA CIES.</p>
        </div>
      </header>

      <main className="contenedor">
        {salud ? (
          <p className="estado ok">
            API conectada. Respondió el contenedor <code>{salud.contenedor}</code>
          </p>
        ) : (
          <p className="estado mal">{error || "Conectando con la API…"}</p>
        )}

        <h2 className="titulo-menu">Menú del día</h2>

        {CATEGORIAS.map((cat) => {
          const items = platos.filter((p) => p.categoria === cat);
          if (!items.length) return null;
          return (
            <section key={cat} className="categoria">
              <h3>{cat}</h3>
              <ul>
                {items.map((p) => (
                  <li key={p.id}>
                    <span className="nombre">{p.nombre}</span>
                    <span className="guia" aria-hidden="true"></span>
                    <span className="precio">{precio(p.precio)}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <h2 className="titulo-menu">Agregar plato</h2>
        <form className="formulario" onSubmit={agregar}>
          <label>
            Nombre
            <input
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              required
            />
          </label>
          <label>
            Categoría
            <select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
              {CATEGORIAS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Precio
            <input
              type="number"
              min="1"
              value={form.precio}
              onChange={(e) => setForm({ ...form, precio: e.target.value })}
              required
            />
          </label>
          <button type="submit">Agregar plato</button>
        </form>
        {salud && error && <p className="estado mal">{error}</p>}
      </main>
    </>
  );
}
