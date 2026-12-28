import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/AdminLogin.css";

function AdminLogin() {
  const { login, user, cargando: verificandoSesion, logout } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [preparando, setPreparando] = useState(true);

  const destino = "/admin";

  // Abrir explícitamente "Ingresar" siempre muestra el formulario.
  // Si quedó una sesión anterior, se cierra una sola vez al entrar a esta ruta.
  useEffect(() => {
    if (verificandoSesion) return;
    let vigente = true;
    async function prepararAcceso() {
      if (user) await logout();
      if (vigente) setPreparando(false);
    }
    prepararAcceso();
    return () => { vigente = false; };
  }, [verificandoSesion]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setEnviando(true);

    const { error } = await login(email, password);

    setEnviando(false);

    if (error) {
      setError(error === "Invalid login credentials"
        ? "Email o contraseña incorrectos."
        : error);
      return;
    }

    navigate(destino, { replace: true });
  }

  if (preparando || verificandoSesion) return <div className="admin-login-wrapper"><p className="admin-login-loading">Preparando acceso seguro...</p></div>;

  return (
    <div className="admin-login-wrapper">
      <form className="admin-login-form" onSubmit={handleSubmit}>
        <h1>Acceso admin</h1>

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
        </label>

        <label>
          Contraseña
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {error && <p className="admin-login-error">{error}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}

export default AdminLogin;
