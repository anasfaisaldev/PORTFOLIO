import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, Moon, Sun, X, ArrowUp, Github, Linkedin, Terminal, Layers3, ShoppingBag, UsersRound, ListChecks, Calculator, Monitor } from 'lucide-react';
import { type Project, defaultProfile, socials } from './data';
import { safeUrl } from './lib/api';

export function RouteEffects() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      requestAnimationFrame(() => {
        try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch { /* Ignore invalid URL fragments. */ }
      });
    } else window.scrollTo({top:0,behavior:'instant'});
  }, [location.pathname, location.hash]);
  useEffect(() => {
    const title = location.pathname === '/' ? 'Muhammad Anas | Full Stack Developer' : location.pathname.startsWith('/admin') ? 'Portfolio Administration | Muhammad Anas' : 'Page Not Found | Muhammad Anas';
    document.title=title;
    let robots=document.querySelector('meta[name=robots]');
    if(location.pathname.startsWith('/admin')){if(!robots){robots=document.createElement('meta');robots.setAttribute('name','robots');document.head.append(robots);}robots.setAttribute('content','noindex, nofollow');}
    else robots?.remove();
  },[location.pathname]);
  return null;
}
export function Shell({ children, name = defaultProfile.name }: { children: ReactNode; name?: string }) {
  const location = useLocation();
  const admin = location.pathname.startsWith('/admin');
  const [open,setOpen] = useState(false);
  const [theme,setTheme] = useState<'light'|'dark'>(() => {
    try {
      const saved = localStorage.getItem('portfolio-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch { /* Storage can be unavailable in private browsing. */ }
    return 'light';
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',theme==='dark'?'#141b16':'#f6f5ef');
    try { localStorage.setItem('portfolio-theme', theme); } catch {}
  },[theme]);
  useEffect(() => { setOpen(false); }, [location.pathname, location.hash]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown',close);
    return () => window.removeEventListener('keydown',close);
  },[]);
  const navItems = [['Work','work'],['About','about'],['Toolkit','stack'],['Contact','contact']];
  return <>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <header className="nav">
      <div className="nav-inner wrap">
        <Link to="/" className="brand" aria-label="ANAS. Full Stack Dev. — home">ANAS<span>.</span><small>FULL STACK DEV.</small></Link>
        <nav aria-label="Main navigation" id="main-navigation" className={open?'nav-links open':'nav-links'}>
          {navItems.map(([label,hash]) => <Link key={hash} onClick={() => setOpen(false)} to={'/#'+hash}>{label}</Link>)}
        </nav>
        <div className="nav-right">
          {admin && <Link className="nav-home" to="/">View portfolio <ArrowUpRight size={14}/></Link>}
          <button className="icon-button" aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} title={theme === 'light' ? 'Dark mode' : 'Light mode'} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
            {theme === 'light' ? <Moon size={19}/> : <Sun size={19}/>}
          </button>
          <button className="icon-button menu-btn" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(v => !v)}>{open?<X/>:<Menu/>}</button>
        </div>
      </div>
    </header>
    {children}
    <footer className="footer wrap">
      <span>© {new Date().getFullYear()} {name}</span>
      <div className="footer-social"><a aria-label="GitHub" href={socials.github} target="_blank" rel="noopener noreferrer"><Github size={18}/></a><a aria-label="LinkedIn" href={socials.linkedin} target="_blank" rel="noopener noreferrer"><Linkedin size={18}/></a></div>
      <button className="top-link" onClick={() => window.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}>Back to top <ArrowUp size={15}/></button>
    </footer>
  </>;
}
export function SectionLabel({children}:{children:ReactNode}) { return <div className="section-label"><span>{children}</span><span className="section-line" /></div>; }

const artwork = {
  zindani:{ icon:ShoppingBag, className:'art-commerce', mark:'Z.', text:'COMMERCE' },
  'hcm-lite':{ icon:UsersRound, className:'art-people', mark:'HCM', text:'PEOPLE & TEAMS' },
  'personal-portfolio':{ icon:Monitor, className:'art-web', mark:'MA.', text:'WEB EXPERIENCE' },
  'todo-list':{ icon:ListChecks, className:'art-task', mark:'✓', text:'TASK MANAGEMENT' },
  calculator:{ icon:Calculator, className:'art-calc', mark:'=+', text:'INTERACTIVE TOOL' },
};

const FRAME_W = 1440; // styles.css me `.project-preview iframe` ki width bhi yehi honi chahiye

// Live site ko asli desktop size par render karke card me chhota (scale) karta hai
function LivePreview({ url, title }: { url: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / FRAME_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="project-preview" style={{ '--s': scale } as React.CSSProperties}>
      <iframe
        src={url}
        title={`${title} live website preview`}
        loading="lazy"
        scrolling="no"
        tabIndex={-1}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}

export function ProjectCard({ project }: {project:Project}) {
  const art = artwork[project.slug as keyof typeof artwork] || {
    icon: Layers3,
    className: 'art-generic',
    mark: project.title.split(/\s+/).map(s=>s[0]).filter(Boolean).slice(0,3).join('').toUpperCase(),
    text: 'DIGITAL PROJECT'
  };

  const Icon = art.icon;
  const liveUrl = safeUrl(project.liveUrl);
  const githubUrl = safeUrl(project.githubUrl);

  return (
    <article className="project-card">
      {liveUrl ? (
        <LivePreview url={liveUrl} title={project.title} />
      ) : (
        <div className="project-preview">
          <div className={'project-art '+art.className} aria-hidden="true">
            <div className="art-top">
              <span>{art.text}</span>
              <Icon size={25}/>
            </div>
            <div className="art-mark">{art.mark}</div>
            <div className="art-bottom">
              <span>{project.stack.slice(0,3).join(' / ')}</span>
              <Terminal size={19}/>
            </div>
          </div>
        </div>
      )}

      <div className="project-copy">
        <div className="project-kicker">
          <span>{project.category}</span>
          {project.featured && <span className="featured">Featured</span>}
        </div>

        <h3>{project.title}</h3>
        <p>{project.description}</p>

        <ul className="tags" aria-label="Technologies">
          {project.stack.map(s=><li key={s}>{s}</li>)}
        </ul>

        <div className="project-links">
          {liveUrl && (
            <a className="text-link" href={liveUrl} target="_blank" rel="noopener noreferrer">
              Live project <ArrowUpRight size={17}/>
            </a>
          )}
          {githubUrl && (
            <a className="text-link" href={githubUrl} target="_blank" rel="noopener noreferrer">
              Source code <Github size={16}/>
            </a>
          )}
          {!liveUrl && !githubUrl && <span className="muted">No public demo linked</span>}
        </div>
      </div>
    </article>
  );
}

export function Notice({children, kind='info'}:{children:ReactNode; kind?:'info'|'error'|'success'}) { return <div className={'notice '+kind} role={kind==='error'?'alert':'status'}>{children}</div>; }
