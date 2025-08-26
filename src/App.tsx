import React, { createContext, useContext, useEffect, useState } from 'react';
import './App.css';

/* ==============================
   Types
   ============================== */
type Route = 'home' | 'market' | 'chatbot' | 'news' | 'trade' | 'profile';
type RiskProfile = 'Conservador' | 'Moderado' | 'Arriesgado';
type User = {
  id: string;
  name: string;
  email: string;
  photoDataUrl?: string;
  risk: RiskProfile;
};

/* ==============================
   Local storage helpers (demo)
   ============================== */
const storage = {
  get<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  set<T>(key: string, value: T) {
    localStorage.setItem(key, JSON.stringify(value));
  },
  remove(key: string) {
    localStorage.removeItem(key);
  },
};

/* ==============================
   Theme Context (light/dark)
   ============================== */
type Theme = 'light' | 'dark';
const ThemeContext = createContext<{
  theme: Theme;
  setTheme: (t: Theme) => void;
}>({ theme: 'light', setTheme: () => {} });

function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(
    () => storage.get<Theme>('theme') || 'light'
  );
  const setTheme = (t: Theme) => {
    setThemeState(t);
    storage.set('theme', t);
  };
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);
  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
const useTheme = () => useContext(ThemeContext);

/* ==============================
   Auth Context
   ============================== */
const AuthContext = createContext<{
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (patch: Partial<User>) => void;
}>({
  user: null,
  login: async () => {},
  logout: () => {},
  updateUser: () => {},
});

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => storage.get<User>('user'));
  const login = async (email: string, _pwd: string) => {
    const demo: User = {
      id: 'u_1',
      name: email.split('@')[0] || 'Usuario',
      email,
      risk: (storage.get<RiskProfile>('risk') as RiskProfile) || 'Moderado',
      photoDataUrl: storage.get<string>('photo') || undefined,
    };
    setUser(demo);
    storage.set('user', demo);
    storage.set('auth', { token: 'demo-token' });
  };
  const logout = () => {
    storage.remove('auth');
    storage.remove('user');
    setUser(null);
  };
  const updateUser = (patch: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch } as User;
      storage.set('user', next);
      if (patch.photoDataUrl !== undefined) storage.set('photo', patch.photoDataUrl!);
      if (patch.risk !== undefined) storage.set('risk', patch.risk);
      return next;
    });
  };
  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}
const useAuth = () => useContext(AuthContext);

/* ==============================
   App Shell
   ============================== */
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </ThemeProvider>
  );
}

function Root() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen app-bg transition-colors duration-200">
      {user ? <AuthenticatedApp /> : <LoginScreen />}
    </div>
  );
}

/* ==============================
   Header + Sidebar + Drawer móvil
   ============================== */
function Header({
  onNavigate,
  onOpenMobile,
}: {
  onNavigate: (r: Route) => void;
  onOpenMobile: () => void;
}) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-color bg-[var(--surface)]/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        {/* Izquierda: Hamburguesa (solo móvil) + Logo + Menú superior (solo escritorio) */}
        <div className="flex items-center gap-3">
          {/* ☰ solo en móviles */}
          <button
            onClick={onOpenMobile}
            className="md:hidden btn btn-outline"
            aria-label="Abrir menú"
          >
            ☰
          </button>

          <Logo onClick={() => onNavigate('home')} />

          {/* Menú superior solo en escritorio */}
          <nav className="hidden md:flex gap-1">
            <TopNav label="Mercado" onClick={() => onNavigate('market')} />
            <TopNav label="Chatbot" onClick={() => onNavigate('chatbot')} />
            <TopNav label="Noticias" onClick={() => onNavigate('news')} />
            <TopNav label="Trade del Día" onClick={() => onNavigate('trade')} />
          </nav>
        </div>

        {/* Derecha: Tema + Perfil + Cerrar sesión */}
        <div className="flex items-center gap-3">
          <button
            className="btn btn-outline"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Cambiar tema"
          >
            {theme === 'dark' ? '☀️ Claro' : '🌙 Oscuro'}
          </button>

          <button
            onClick={() => onNavigate('profile')}
            className="flex items-center gap-2"
            aria-label="Abrir perfil"
          >
            <Avatar src={user?.photoDataUrl} name={user?.name || ''} />
            <div className="hidden sm:block text-sm">
              <div className="font-medium leading-4">{user?.name}</div>
              <div className="text-xs text-muted capitalize">{user?.risk}</div>
            </div>
          </button>

          <button onClick={logout} className="btn btn-danger">
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  );
}

function Sidebar({
  route,
  onNavigate,
}: {
  route: Route;
  onNavigate: (r: Route) => void;
}) {
  const items: { key: Route; label: string; emoji: string }[] = [
    { key: 'home', label: 'Inicio', emoji: '🏠' },
    { key: 'market', label: 'Mercado', emoji: '📈' },
    { key: 'chatbot', label: 'Chatbot', emoji: '🤖' },
    { key: 'news', label: 'Noticias', emoji: '📰' },
    { key: 'trade', label: 'Trade del Día', emoji: '⚡' },
    { key: 'profile', label: 'Perfil', emoji: '👤' },
  ];

  return (
    // Sidebar solo en escritorio
    <aside className="hidden md:block sticky top-[57px] h-[calc(100vh-57px)] w-64 shrink-0 border-r border-color bg-[var(--surface)] p-3">
      <div className="space-y-1">
        {items.map((it) => (
          <button
            key={it.key}
            onClick={() => onNavigate(it.key)}
            className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-[var(--surface-2)] ${
              route === it.key ? 'bg-[var(--surface-2)] font-medium' : ''
            }`}
          >
            <span className="text-base">{it.emoji}</span>
            <span>{it.label}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}

function MobileDrawer({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (r: Route) => void;
}) {
  if (!open) return null;
  const click = (r: Route) => {
    onNavigate(r);
    onClose();
  };
  return (
    // Drawer solo en móvil
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="absolute left-0 top-0 h-full w-72 bg-[var(--surface)] border-r border-color p-4">
        <div className="flex items-center justify-between mb-4">
          <Logo onClick={() => click('home')} />
          <button className="btn btn-ghost" onClick={onClose} aria-label="Cerrar menú">
            ✕
          </button>
        </div>
        <div className="flex flex-col gap-1">
          <button className="btn btn-ghost text-left" onClick={() => click('market')}>
            📈 Mercado
          </button>
          <button className="btn btn-ghost text-left" onClick={() => click('chatbot')}>
            🤖 Chatbot
          </button>
          <button className="btn btn-ghost text-left" onClick={() => click('news')}>
            📰 Noticias
          </button>
          <button className="btn btn-ghost text-left" onClick={() => click('trade')}>
            ⚡ Trade del Día
          </button>
          <button className="btn btn-ghost text-left" onClick={() => click('profile')}>
            👤 Perfil
          </button>
        </div>
      </div>
    </div>
  );
}

function TopNav({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="btn btn-ghost hover:bg-[var(--surface-2)]">
      {label}
    </button>
  );
}

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2 font-semibold">
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--text)] text-[var(--surface)]">
        R
      </span>
      <span>RavenTrade</span>
    </button>
  );
}

function Avatar({ src, name }: { src?: string; name: string }) {
  return (
    <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-full border border-color bg-[var(--surface-2)]">
      {src ? (
        <img src={src} alt={name} className="h-full w-full object-cover" />
      ) : (
        <span className="text-sm font-medium">{name?.charAt(0)?.toUpperCase() || 'U'}</span>
      )}
    </span>
  );
}

/* ==============================
   Authenticated App Layout
   ============================== */
function AuthenticatedApp() {
  const [route, setRoute] = useState<Route>('home');
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div>
      <Header onNavigate={setRoute} onOpenMobile={() => setMobileOpen(true)} />
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <Sidebar route={route} onNavigate={setRoute} />
        <main className="min-h-[60vh] flex-1">
          {route === 'home' && <Home onNavigate={setRoute} />}
          {route === 'market' && <Placeholder title="Mercado" description="Panel de mercado (placeholder)" />}
          {route === 'chatbot' && <Placeholder title="Chatbot" description="Interfaz de chat (placeholder)" />}
          {route === 'news' && <Placeholder title="Noticias" description="Listado de noticias (placeholder)" />}
          {route === 'trade' && <TradeDelDia onNavigate={setRoute} />}
          {route === 'profile' && <Profile />}
        </main>
      </div>

      {/* Drawer móvil */}
      <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} onNavigate={setRoute} />
    </div>
  );
}

/* ==============================
   Screens
   ============================== */
function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('demo@empresa.com');
  const [pwd, setPwd] = useState('demo123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await login(email, pwd);
    } catch {
      setError('No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-md p-6">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-2xl bg-[var(--text)] text-[var(--surface)]">
            R
          </div>
          <h1 className="text-xl font-semibold">Iniciar sesión</h1>
          <p className="text-sm text-muted">Usa cualquier correo y contraseña para entrar al demo.</p>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <label className="block text-sm">
            <span className="mb-1 block">Correo</span>
            <input
              className="w-full rounded-xl border border-color bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--brand)]"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block">Contraseña</span>
            <input
              className="w-full rounded-xl border border-color bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--brand)]"
              type="password"
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
              required
            />
          </label>
          {error && (
            <p className="text-sm" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}
          <button type="submit" disabled={loading} className="btn btn-brand w-full mt-2 disabled:opacity-60">
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}

function Home({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const shortcuts: { key: Route; title: string; desc: string; emoji: string }[] = [
    { key: 'market', title: 'Mercado', desc: 'Cotizaciones y activos', emoji: '📈' },
    { key: 'chatbot', title: 'Chatbot', desc: 'Asistente financiero', emoji: '🤖' },
    { key: 'news', title: 'Noticias', desc: 'Actualidad del mercado', emoji: '📰' },
    { key: 'trade', title: 'Trade del Día', desc: 'Idea operativa destacada', emoji: '⚡' },
  ];

  return (
    <div>
      <h2 className="mb-2 text-xl font-semibold">Menú principal</h2>
      <p className="mb-6 text-sm text-muted">Acceso directo a las secciones principales después de iniciar sesión.</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {shortcuts.map((s) => (
          <button key={s.key} onClick={() => onNavigate(s.key)} className="card p-5 text-left hover:shadow-md">
            <div className="mb-2 text-3xl">{s.emoji}</div>
            <div className="font-medium">{s.title}</div>
            <div className="text-sm text-muted">{s.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function Placeholder({ title, description }: { title: string; description: string }) {
  return (
    <div className="card p-10 text-center border-dashed">
      <h2 className="mb-2 text-xl font-semibold">{title}</h2>
      <p className="text-sm text-muted">{description}</p>
    </div>
  );
}

/* ==============================
   Trade del Día (listado + detalle simple)
   ============================== */
type Rec = {
  id: string;
  ticker: string;
  summary: string;
  rsi: number;
  movingAvg: number;
  return: number;
};
const sample: Rec[] = [
  { id: '1', ticker: 'AAPL', summary: 'Tendencia alcista sostenida.', rsi: 65, movingAvg: 150, return: 3.2 },
  { id: '2', ticker: 'TSLA', summary: 'Volatilidad alta con rebote.', rsi: 72, movingAvg: 220, return: -1.4 },
  { id: '3', ticker: 'NVDA', summary: 'Momentum fuerte en semis.', rsi: 68, movingAvg: 98, return: 4.5 },
  { id: '4', ticker: 'MSFT', summary: 'Rango estrecho; posible ruptura.', rsi: 55, movingAvg: 410, return: 1.1 },
  { id: '5', ticker: 'AMZN', summary: 'Recuperación sobre MA50.', rsi: 58, movingAvg: 135, return: 0.8 },
];

function TradeDelDia({}: { onNavigate: (r: Route) => void }) {
  const [selected, setSelected] = useState<Rec | null>(null);
  return (
    <div>
      <div className="mb-4">
        <h2 className="text-2xl font-bold">Trade del Día</h2>
        <p className="text-muted">Recomendaciones basadas en análisis técnico e histórico (hasta 10 por día).</p>
      </div>

      {!selected ? (
        <div className="grid gap-3">
          {sample.slice(0, 10).map((r) => (
            <button key={r.id} onClick={() => setSelected(r)} className="card p-4 text-left hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="badge">{r.ticker}</span>
                  <span className="text-muted">{r.summary}</span>
                </div>
                <span className="font-medium">{r.return}%</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="card p-5">
          <button className="link mb-4" onClick={() => setSelected(null)}>
            ← Volver
          </button>
          <h3 className="text-xl font-semibold mb-1">{selected.ticker}</h3>
          <p className="text-muted mb-4">{selected.summary}</p>
          <ul className="grid sm:grid-cols-2 gap-3">
            <li className="surface-2 p-3 rounded-lg"><strong>RSI:</strong> {selected.rsi}</li>
            <li className="surface-2 p-3 rounded-lg"><strong>Media móvil:</strong> {selected.movingAvg}</li>
            <li className="surface-2 p-3 rounded-lg"><strong>Retorno:</strong> {selected.return}%</li>
            <li className="surface-2 p-3 rounded-lg"><strong>Ticker:</strong> {selected.ticker}</li>
          </ul>
        </div>
      )}
    </div>
  );
}

/* ==============================
   Perfil: foto, riesgo y tema
   ============================== */
function Profile() {
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const onPhotoChange = async (file?: File | null) => {
    if (!file) return;
    const dataUrl = await fileToDataURL(file);
    updateUser({ photoDataUrl: dataUrl });
  };
  const onRiskChange = (risk: RiskProfile) => updateUser({ risk });

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Configuración de perfil</h2>

      <section className="card p-5">
        <h3 className="mb-3 font-medium">Foto de perfil</h3>
        <div className="flex items-center gap-4">
          <Avatar src={user?.photoDataUrl} name={user?.name || ''} />
          <label className="btn btn-outline cursor-pointer">
            <input type="file" accept="image/*" className="hidden" onChange={(e) => onPhotoChange(e.target.files?.[0])} />
            Subir imagen
          </label>
          {user?.photoDataUrl && (
            <button onClick={() => updateUser({ photoDataUrl: undefined })} className="btn btn-ghost">
              Quitar
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-muted">La imagen se guarda localmente en tu navegador (demo).</p>
      </section>

      <section className="card p-5">
        <h3 className="mb-3 font-medium">Perfil de riesgo</h3>
        <div className="flex flex-wrap gap-2">
          {(['Conservador', 'Moderado', 'Arriesgado'] as RiskProfile[]).map((r) => (
            <button
              key={r}
              onClick={() => onRiskChange(r)}
              className={`btn btn-outline ${user?.risk === r ? 'bg-[var(--brand)] text-white border-none' : ''}`}
            >
              {r}
            </button>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h3 className="mb-3 font-medium">Tema visual</h3>
        <div className="flex gap-2">
          <button
            onClick={() => setTheme('light')}
            className={`btn btn-outline ${theme === 'light' ? 'bg-[var(--brand)] text-white border-none' : ''}`}
          >
            Modo claro
          </button>
          <button
            onClick={() => setTheme('dark')}
            className={`btn btn-outline ${theme === 'dark' ? 'bg-[var(--brand)] text-white border-none' : ''}`}
          >
            Modo oscuro
          </button>
        </div>
      </section>
    </div>
  );
}

/* ==============================
   Utils
   ============================== */
async function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
