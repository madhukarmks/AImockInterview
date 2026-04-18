import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LayoutDashboard, PlayCircle, History, LineChart, FileText, LogOut } from "lucide-react";
import { Button } from "../components/ui/button";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, testid: "nav-dashboard" },
  { to: "/interview/new", label: "New Interview", icon: PlayCircle, testid: "nav-new-interview" },
  { to: "/history", label: "History", icon: History, testid: "nav-history" },
  { to: "/analytics", label: "Analytics", icon: LineChart, testid: "nav-analytics" },
  { to: "/resume", label: "Resume", icon: FileText, testid: "nav-resume" },
];

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex bg-[#09090B] text-white">
      <aside className="w-64 shrink-0 border-r border-zinc-800/80 bg-zinc-950/80 hidden md:flex flex-col">
        <Link to="/dashboard" className="px-6 py-6 border-b border-zinc-800/80 block" data-testid="brand-link">
          <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">Mock Interview OS</div>
          <div className="font-display text-2xl mt-1">Interview<span className="text-blue-500">AI</span></div>
        </Link>
        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              data-testid={n.testid}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 text-sm rounded-[4px] transition-colors ${
                  isActive ? "bg-blue-600/10 text-blue-400 border-l-2 border-blue-500 pl-[10px]" : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                }`
              }
            >
              <n.icon size={16} strokeWidth={1.75} />
              <span className="tracking-wide">{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-zinc-800/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-[4px] bg-blue-600/20 text-blue-400 flex items-center justify-center font-medium">
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <div className="text-sm truncate" data-testid="user-name">{user?.name || user?.email}</div>
              <div className="text-[10px] uppercase tracking-widest text-zinc-500 truncate">{user?.email}</div>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full bg-transparent border-zinc-800 hover:bg-zinc-900 text-zinc-300 rounded-[4px] gap-2"
            onClick={async () => { await logout(); navigate("/"); }}
            data-testid="logout-btn"
          >
            <LogOut size={14} /> Logout
          </Button>
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <header className="md:hidden h-14 border-b border-zinc-800 flex items-center justify-between px-4 bg-zinc-950/80 backdrop-blur-xl sticky top-0 z-30">
          <div className="font-display text-lg">Interview<span className="text-blue-500">AI</span></div>
          <Button variant="ghost" size="sm" onClick={async () => { await logout(); navigate("/"); }} data-testid="mobile-logout-btn">
            <LogOut size={16} />
          </Button>
        </header>
        {children}
      </main>
    </div>
  );
}
