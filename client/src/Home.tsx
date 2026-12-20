import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowUpRight, Github, Linkedin, Mail, CheckCircle2, Code2, Database, Server, GitBranch, MapPin, Download } from 'lucide-react';
import { api, ApiError, errorText, json, safeUrl } from './lib/api';
import { contactEmail, defaultProfile, fallbackProjects, socials, type Profile, type Project } from './data';
import { Notice, ProjectCard, SectionLabel, Shell } from './components';

const toolkit = [
  { title:'Frontend', icon:Code2, skills:['HTML5','CSS3','JavaScript ES6+','React','Bootstrap','Responsive design'] },
  { title:'Backend', icon:Server, skills:['Node.js','Express.js','REST APIs','JWT','CRUD','Role-based access'] },
  { title:'Database', icon:Database, skills:['MongoDB','PostgreSQL','Supabase'] },
  { title:'Workflow', icon:GitBranch, skills:['Git','GitHub','Vercel','Netlify','VS Code'] },
];
export function Home() {
  const [projects,setProjects] = useState<Project[]>(fallbackProjects);
  const [profile,setProfile] = useState<Profile>(defaultProfile);
  const [offline,setOffline] = useState(false);
  const [loading,setLoading] = useState(true);
  useEffect(() => {
    const ctrl = new AbortController();
    api<Project[]>('/projects',{signal:ctrl.signal}).then(data => {setProjects(data); setOffline(false);}).catch(e=>{if(e.name!=='AbortError')setOffline(true);}).finally(()=> {if (!ctrl.signal.aborted) setLoading(false);});
    api<Profile>('/profile',{signal:ctrl.signal}).then(setProfile).catch(()=>{});
    return () => ctrl.abort();
  },[]);
  const liveProjects = projects.map(p=>({_id:p._id,slug:p.slug,title:p.title,url:safeUrl(p.liveUrl)})).filter(p=>p.url).slice(0,2);
  return <Shell name={profile.name}><main id="main-content" tabIndex={-1}>
    <section className="hero wrap" aria-labelledby="hero-heading">
      <div className="hero-top"><span className="mono"><span className="accent-dot"/> AVAILABLE FOR WORK</span><span className="mono location"><MapPin size={15}/> {profile.location}</span></div>
      <div className="hero-layout">
        <div>
          <p className="hero-label">Hi, I'm {profile.name}.</p>
          <h1 id="hero-heading">Building<br/>for the <em>web.</em></h1>
          <p className="hero-description">{profile.role} focused on thoughtful interfaces, dependable systems, and meaningful digital products.</p>
          <div className="hero-actions">
            <a className="button primary" href="#work">Explore my work <ArrowDownRight size={19}/></a>
            <a className="button secondary" href="#contact">Get in touch <ArrowUpRight size={18}/></a>
          </div>
        </div>
        <aside className="hero-card" aria-label="Profile summary">
          <div className="hc-top"><span>PROFILE</span><span>MERN</span></div>
          <div className="hc-id">
            <span className="hc-avatar" aria-hidden="true">{profile.name.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase()}.</span>
            <div><strong>{profile.name}</strong><span>{profile.role}</span></div>
          </div>
          <dl className="hc-rows">
            <div><dt>Based in</dt><dd>{profile.location}</dd></div>
            <div><dt>Experience</dt><dd>Frontend Intern, Code Alpha · 3 months</dd></div>
            <div><dt>Education</dt><dd>HSC, Computer Science · 2024–2026</dd></div>
          </dl>
          <ul className="tags" aria-label="Main technologies">{['React','Node.js','Express','MongoDB','JWT'].map(s=><li key={s}>{s}</li>)}</ul>
          {liveProjects.length>0 && <div className="hc-live">{liveProjects.map(p=><a key={p._id||p.slug} href={p.url} target="_blank" rel="noopener noreferrer" aria-label={p.title+' live project (opens in new tab)'}><span><small>LIVE PROJECT</small>{p.title}</span><ArrowUpRight size={16}/></a>)}</div>}
          <div className="hc-actions">
            <a className="button primary" href="/Muhammad-Anas-CV.pdf" download>Download CV <Download size={18}/></a>
            <a className="button secondary" href={socials.github} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={18}/></a>
          </div>
        </aside>
      </div>
      <div className="hero-bottom"><span>REACT <span>·</span> NODE.JS <span>·</span> MONGODB</span><div className="hero-socials"><a aria-label="GitHub profile (opens in new tab)" href={socials.github} target="_blank" rel="noopener noreferrer"><Github size={19}/></a><a aria-label="LinkedIn profile (opens in new tab)" href={socials.linkedin} target="_blank" rel="noopener noreferrer"><Linkedin size={19}/></a><a aria-label="Email" href={'mailto:'+contactEmail}><Mail size={19}/></a></div></div>
    </section>
    <section id="work" className="section wrap">
      <SectionLabel>Selected work</SectionLabel>
      <div className="section-intro"><h2>Ideas into <em>impact.</em></h2><p>A collection of projects spanning customer-facing commerce, business tools and interactive web experiences.</p></div>
      <div className="work-status" aria-live="polite">{loading?'Checking for project updates…':offline?'Showing the saved project selection while the API is unavailable.':''}</div>
      {projects.length ? <div className="projects-grid">{projects.map(project=><ProjectCard project={project} key={project._id || project.slug}/>)}</div> : <Notice>New projects will be available here soon.</Notice>}
    </section>
    <section id="about" className="about-section">
      <div className="wrap section">
        <SectionLabel>About me</SectionLabel>
        <div className="about-grid">
          <div><h2>Curious by nature.<br/><em>Builder by choice.</em></h2><div className="about-identity"><span className="initials" aria-hidden="true">{profile.name.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase()}</span><div><strong>{profile.name}</strong><span>{profile.location}</span></div></div></div>
          <div className="about-body"><p className="about-lead">{profile.summary}</p><p>I enjoy making the pieces work together: accessible responsive interfaces, REST APIs and databases. My current focus is the MERN stack, with additional familiarity in PostgreSQL and Supabase.</p><p>I'm always learning, refining my craft and looking for problems worth solving.</p>
            <div className="about-facts"><div><span>Experience</span><strong>Code Alpha</strong><p>Frontend Intern · 3 months</p></div><div><span>Education</span><strong>HSC · Computer Science</strong><p>2024–2026</p></div></div>
          </div>
        </div>
      </div>
    </section>
    <section id="stack" className="section wrap">
      <SectionLabel>Toolkit</SectionLabel>
      <div className="section-intro"><h2>Tools of the <em>trade.</em></h2><p>The technologies I work with across development, from first idea to deployment.</p></div>
      <div className="toolkit-grid">{toolkit.map(({title,icon:Icon,skills})=><article className="tool-card" key={title}><Icon size={27} strokeWidth={1.7}/><h3>{title}</h3><ul className="tags">{skills.map(skill=><li key={skill}>{skill}</li>)}</ul></article>)}</div>
    </section>
    <Contact/>
  </main></Shell>;
}
function Contact() {
  const [sending,setSending]=useState(false);
  const [success,setSuccess]=useState(false);
  const [error,setError]=useState('');
  const [fields,setFields]=useState<Record<string,string>>({});
  const [length,setLength]=useState(0);
  const lock=useRef(false);
  const lastRequest=useRef<{payload:string;id:string}>();
  const feedback=useRef<HTMLDivElement>(null);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(lock.current)return;
    const form=e.currentTarget;
    const formData=new FormData(form);
    lock.current=true;
    setSending(true);setSuccess(false);setError('');setFields({});
    try {
      const payload={name:String(formData.get('name')||'').trim(),email:String(formData.get('email')||'').trim(),message:String(formData.get('message')||'').trim(),website:String(formData.get('website')||'')};
      const serialized=JSON.stringify(payload);
      if(crypto.randomUUID && lastRequest.current?.payload!==serialized)lastRequest.current={payload:serialized,id:crypto.randomUUID()};
      await api('/contact',json('POST',{...payload,...(lastRequest.current?{requestId:lastRequest.current.id}:{})}));
      lastRequest.current=undefined;
      form.reset();setLength(0);setSuccess(true);
    } catch(err) {
      setError(errorText(err));
      if(err instanceof ApiError)setFields(err.fields);
    } finally { lock.current=false;setSending(false);requestAnimationFrame(()=>feedback.current?.focus()); }
  }
  function clearFeedback() { if(success)setSuccess(false); if(error){setError('');setFields({});} }
  return <section id="contact" className="contact-section">
    <div className="wrap section">
      <SectionLabel>Get in touch</SectionLabel>
      <div className="contact-grid">
        <div className="contact-intro">
          <h2>Let's build<br/><em>something.</em></h2>
          <p>Have a project, an opportunity, or a question about my work? Send a message or reach out directly.</p>
          <a className="contact-email" href={'mailto:'+contactEmail}>{contactEmail}<ArrowUpRight size={20}/></a>
          <div className="contact-socials"><a href={socials.github} target="_blank" rel="noopener noreferrer"><Github size={18}/> GitHub <ArrowUpRight size={14}/></a><a href={socials.linkedin} target="_blank" rel="noopener noreferrer"><Linkedin size={18}/> LinkedIn <ArrowUpRight size={14}/></a></div>
        </div>
        <form className="contact-form" onSubmit={submit} onInput={clearFeedback} aria-busy={sending}>
          <div className="form-heading"><h3>Send me a message</h3><p>All fields are required.</p></div>
          <fieldset disabled={sending}>
            <label htmlFor="contact-name">Your name</label><input id="contact-name" name="name" autoComplete="name" placeholder="Jane Doe" required minLength={2} maxLength={100} aria-invalid={!!fields.name} aria-describedby={fields.name?'name-error':undefined}/>{fields.name&&<span id="name-error" className="field-error">{fields.name}</span>}
            <label htmlFor="contact-email">Email address</label><input id="contact-email" name="email" type="email" autoComplete="email" placeholder="jane@example.com" required maxLength={200} aria-invalid={!!fields.email} aria-describedby={fields.email?'email-error':undefined}/>{fields.email&&<span id="email-error" className="field-error">{fields.email}</span>}
            <label htmlFor="contact-message">Message</label><textarea id="contact-message" name="message" placeholder="Tell me a little about your idea…" rows={5} required minLength={10} maxLength={3000} onChange={e=>setLength(e.target.value.length)} aria-invalid={!!fields.message} aria-describedby={'message-count'+(fields.message?' message-error':'')}/><span className="field-hint" id="message-count">{length}/3000 characters</span>{fields.message&&<span id="message-error" className="field-error">{fields.message}</span>}
            <div className="honeypot" aria-hidden="true"><label htmlFor="contact-website">Leave this empty</label><input id="contact-website" name="website" tabIndex={-1} autoComplete="off"/></div>
            <p className="privacy-note">Your details are stored privately to respond to your inquiry.</p>
            <button className="button primary" type="submit" disabled={sending}>{sending?'Sending…':'Send message'}{sending?<span className="spinner"/>:<ArrowUpRight size={19}/>}</button>
          </fieldset>
          <div tabIndex={-1} ref={feedback} className="feedback">
            {error&&<Notice kind="error">{error} Your message text is kept so you can retry, or <a href={'mailto:'+contactEmail}>email me directly</a>.</Notice>}
            {success&&<Notice kind="success"><CheckCircle2 size={18}/> Thanks! Your message has been received.</Notice>}
          </div>
        </form>
      </div>
    </div>
  </section>;
}
