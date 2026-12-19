import Link from "next/link";
import { NavLink } from "@/components/nav-link";
import { requireAdmin } from "@/lib/auth";
import { Brand } from "@/components/brand";
import { resources, resourceGroups } from "@/lib/admin-config";
import { logout } from "../login/actions";
import { Icon } from "@/components/icons";
import "../admin.css";

function AdminNav() {
  return (
    <nav className="admin-nav" aria-label="Administración">
      <NavLink href="/admin">
        <Icon name="dashboard" size={18} />
        <span>Resumen</span>
      </NavLink>
      {resourceGroups.map((group) => (
        <div className="admin-nav-group" key={group}>
          <span className="admin-nav-title">{group}</span>
          {Object.entries(resources)
            .filter(([, r]) => r.group === group)
            .map(([key, r]) => (
              <NavLink key={key} href={`/admin/${key}`}>
                <Icon name={r.icon} size={18} />
                <span>{r.label}</span>
              </NavLink>
            ))}
          {group === "Configuración" && (
            <NavLink href="/admin/media">
              <Icon name="photo" size={18} />
              <span>Multimedia</span>
            </NavLink>
          )}
        </div>
      ))}
    </nav>
  );
}

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="admin-app">
      <header className="admin-header">
        <div className="container">
          <Link href="/admin" className="admin-brand" aria-label="SUMERCÉ TV, administración">
            <Brand />
            <span className="admin-brand-tag">Panel</span>
          </Link>
          <div className="actions">
            <Link className="button button-outline admin-header-button" href="/" target="_blank" rel="noopener">
              <Icon name="eye" size={18} />
              <span>Ver sitio</span>
            </Link>
            <form action={logout}>
              <button className="button button-yellow admin-header-button">
                <Icon name="logout" size={18} />
                <span>Salir</span>
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="container admin-shell">
        <aside className="admin-side">
          <details className="admin-menu">
            <summary>
              <Icon name="menu" size={20} />
              Menú del panel
            </summary>
            <AdminNav />
          </details>
          <div className="admin-side-desktop">
            <AdminNav />
          </div>
        </aside>
        <main className="admin-main" id="contenido">
          {children}
        </main>
      </div>
    </div>
  );
}
