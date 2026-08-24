import { NavLink, Outlet } from "react-router-dom";
import { ThemeToggle } from "../components/ThemeToggle";

const links = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/candidates", label: "Candidates" },
  { to: "/applications", label: "Applications" },
];

export function AppLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line/80 bg-paper/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-mist shadow-lg shadow-teal/20">
              <span className="font-display text-xl leading-none">H</span>
            </div>
            <div>
              <p className="font-display text-xl leading-none text-ink">
                Henhouse Task
              </p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-slate">
                Candidate tracker
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <nav className="flex items-center gap-1 rounded-full border border-line bg-mist/60 p-1">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                      isActive
                        ? "bg-ink text-mist shadow-sm"
                        : "text-slate hover:text-ink"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
