import type { AppRouterContext } from "tanstack/start";
import { startTransition, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Outlet, Link, useLocation, useNavigation, Navigate, RouterProvider, Route, createMemoryHistory, Routes } from "@tanstack/react-router";

// Re-export router context for SSR (if used), fallback to empty for SPA:
export const routerContext: AppRouterContext = typeof window === "undefined" ? { routeId: "" as const } : { routeId: "" as const };

// Client-side entry point for static SPA hosting.
// This mounts the app when DOM is ready, or SSRs if window.__PRERENDER__ is set.
const hydrate = async () => {
  const el = document.getElementById("root");
  if (!el) return;
  // Mount client-side (pure SPA mode for GitHub Pages compatibility).
  const root = createRoot(el);
  startTransition(() => {
    root.render(
      <StrictMode>
        <AppRouter />
      </StrictMode>
    );
  });
};

const AppRouter = () => {
  const location = useLocation();
  const navigation = useNavigation();
  return (
    <Routes history={createMemoryHistory()}>
      <Route id="__root" path="/" element={<RootLayout />}>
        <Route index element={<Index />} />
      </Route>
    </Routes>
  );
};

const RootLayout = () => (
  <>
    <nav style="position:fixed;top:0;left:0;right:0;height:64px;background:#1a1732;display:flex;align-items:center;padding-inline:1rem;z-index:999;font-family:system-ui,sans-serif">
      <Link to="/" style="color:#f3b6d4;text-decoration:none;font-weight:600;font-size:1.1rem;white-space:nowrap">Tanya Wake-Up</Link>
      <div style="margin-left:auto;display:flex;gap:.5rem"><Link to="/" className="navlink" style={navStyle}>Home</Link></div>
    </nav>
    <main id="main" className="main" style={{marginTop:"64px"}}><Outlet /></main>
  </>
);

const navStyle = {position:"relative",padding:".75em 1.25em",background:"#c9b6f5",color:"#171629",fontWeight:600,textDecoration:"none"};

// Home page component (Index route).
const Index = () => (
  <div className="main" style={{textAlign:"center"}}>
    <h1 style={{fontSize:"2.25rem",fontWeight:700,marginBottom:".5rem"}}>Tanya Wake-Up</h1>
    <p style={{color:"#b4c6d9",marginBottom:"1.5rem"}}>A dreamy endless runner where you pilot Tanya through a surreal dreamscape.</p>
    <div className="button" onClick={() => document.getElementById("play-cta")?.click()} style={{display:"inline-flex",cursor:"pointer",padding:".75em 1.5em",borderRadius:".5em"}}>Start Playing</div>
    <div id="play-cta" className="button" onClick={() => void location.reload()} style={{display:"none;background:"#9ee0c8";color:"#171629"}}>Play Now</div>
  </div>
);

// Root element for client mounting.
export default hydrate;