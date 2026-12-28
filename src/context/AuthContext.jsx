import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../services/supabaseClient";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setCargando(false);
      return;
    }

    // Supabase emite INITIAL_SESSION al suscribirse. Usamos ese único flujo
    // para evitar la carrera entre getSession() y el listener de autenticación.
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        if (event === "INITIAL_SESSION") setCargando(false);
      }
    );

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  async function login(email, password) {
    if (!supabase) {
      return { error: "Supabase no está configurado." };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { error: error.message };
    }

    if (data.user?.app_metadata?.role !== "admin") {
      await supabase.auth.signOut();
      setUser(null);
      return { error: "Esta cuenta no tiene permisos de administrador." };
    }

    setUser(data.user);
    return { error: null };
  }

  async function logout() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, cargando, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
