import { backendDemo } from "./demo";
import { backendSupabase } from "./supabase";
import type { Backend } from "./tipos";

/** Si no hay llaves de Supabase configuradas, la app corre en modo demo (datos en el navegador). */
const conSupabase = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const api: Backend = conSupabase ? backendSupabase : backendDemo;
