
import { createClient } from '@supabase/supabase-js';

// --- INSTRUCCIONES PARA EL USUARIO ---
// 1. Ve a Project Settings -> API en tu panel de Supabase.
// 2. Copia la 'Project URL' y pégala abajo en VITE_SUPABASE_URL.
// 3. Copia la 'anon public' Key y pégala abajo en VITE_SUPABASE_ANON_KEY.

const env = (import.meta as any).env || {};

// Credenciales configuradas por el usuario
const supabaseUrl = env.VITE_SUPABASE_URL || 'https://kihajbsppybimpogpywq.supabase.co';
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpaGFqYnNwcHliaW1wb2dweXdxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2NTQ4NzIsImV4cCI6MjA3OTIzMDg3Mn0.05H4ttH5VEZRdS_SvJ-LN1axyK33d8mE9E3cWx_af64';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
