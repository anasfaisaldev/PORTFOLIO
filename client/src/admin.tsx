import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus, Pencil, Trash2, LogOut, Mail, RefreshCw, Eye, EyeOff, ChevronLeft, ChevronRight, CheckCircle2, UserRound, FolderOpen, X } from 'lucide-react';
import { api, ApiError, errorText, json, safeUrl } from './lib/api';
import { type Profile, type Project, type ContactMessage, type MessagePage } from './data';
import { Notice, Shell } from './components';

type AdminContext = { email: string; expired: () => void };
const useAdmin = () => useOutletContext<AdminContext>();
function AdminLayout({children,wide=false}:{children:ReactNode;wide?:boolean}) {
  return <Shell><main id="main-content" className={'admin-wrap'+(wide?' wide':'')} tabIndex={-1}>{children}</main></Shell>;
}
function Loading({text='Loading…'}:{text?:string}) { return <div className="loading" role="status"><span className="spinner"/>{text}</div>; }
function getError(e:unknown) { return e instanceof ApiError ? Object.values(e.fields).join(' · ') || e.message : errorText(e); }

export function RequireAdmin(){
  const [state,setState]=useState<{loading:boolean;email?:string;error?:string;unauthorized?:boolean}>({loading:true});
  const [version,setVersion]=useState(0);
  const location=useLocation();
  useEffect(()=>{
    const ctrl=new AbortController();
    setState({loading:true});
    api<{email:string}>('/admin/me',{signal:ctrl.signal}).then(result=>setState({loading:false,email:result.email})).catch(e=>{
      if(e.name==='AbortError')return;
      setState({loading:false,error:errorText(e),unauthorized:e instanceof ApiError&&e.status===401});
    });
    return ()=>ctrl.abort();
  },[version]);
  if(state.loading)return <AdminLayout><Loading text="Verifying your session…"/></AdminLayout>;
  if(state.unauthorized)return <Navigate to="/admin/login" replace state={{from:location.pathname}}/>;
  if(!state.email)return <AdminLayout><h1>Cannot open dashboard</h1><Notice kind="error">{state.error}</Notice><button className="button primary" onClick={()=>setVersion(v=>v+1)}>Try again <RefreshCw size={16}/></button></AdminLayout>;
  return <Outlet context={{email:state.email,expired:()=>setState({loading:false,unauthorized:true})} satisfies AdminContext}/>;
}
export function Login(){
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [visible,setVisible]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState('');
  const nav=useNavigate();
  const location=useLocation();
  const lock=useRef(false);
  const from=location.state?.from;
  const destination=typeof from==='string'&&from.startsWith('/admin')&&from!=='/admin/login'&&!from.startsWith('//')?from:'/admin';
  useEffect(()=>{
    const ctrl=new AbortController();
    api('/admin/me',{signal:ctrl.signal}).then(()=>nav(destination,{replace:true})).catch(()=>{});
    return ()=>ctrl.abort();
  },[destination,nav]);
  async function submit(e:FormEvent){
    e.preventDefault();
    if(lock.current)return;
    lock.current=true;setPending(true);setError('');
    try{await api('/admin/login',json('POST',{email,password}));setPassword('');nav(destination,{replace:true});}
    catch(e){setError(getError(e));}
    finally{lock.current=false;setPending(false);}
  }
  return <AdminLayout><div className="login-card">
    <Link className="text-link back-link" to="/"><ArrowLeft size={16}/> Portfolio</Link>
    <span className="eyebrow">ADMINISTRATION</span><h1>Welcome back.</h1><p className="muted">Sign in to manage your projects, profile and contact messages.</p>
    <form className="admin-form" onSubmit={submit} aria-busy={pending}>
      <fieldset disabled={pending}>
        <label htmlFor="login-email">Email address</label><input id="login-email" name="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="username" required maxLength={200}/>
        <label htmlFor="login-password">Password</label><div className="password-input"><input id="login-password" name="password" type={visible?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required maxLength={72}/><button type="button" className="icon-button" aria-label={visible?'Hide password':'Show password'} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
        {error&&<Notice kind="error">{error}</Notice>}
        <button className="button primary" type="submit" disabled={pending}>{pending?'Signing in…':'Sign in'} {pending?<span className="spinner"/>:<ArrowRight size={18}/>}</button>
      </fieldset>
    </form>
  </div></AdminLayout>;
}

function ConfirmDelete({item,busy,onCancel,onConfirm}:{item:{title:string;type:'project'|'message'};busy:boolean;onCancel:()=>void;onConfirm:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const cancel=useRef<HTMLButtonElement>(null);
  useEffect(()=>{const el=dialog.current;const previous=document.activeElement as HTMLElement|null;if(el&&!el.open){el.showModal();cancel.current?.focus();}return()=>{if(el?.open)el.close();previous?.focus();};},[]);
  return <dialog className="confirm-delete" ref={dialog} aria-labelledby="delete-title" aria-describedby="delete-description" onCancel={event=>{event.preventDefault();if(!busy)onCancel();}}>
    <div><h3 id="delete-title">Delete {item.type}?</h3><p id="delete-description">{item.title} will be permanently removed.</p></div>
    <div className="row-actions"><button className="button secondary" ref={cancel} disabled={busy} onClick={onCancel}>Cancel</button><button className="button danger" disabled={busy} onClick={onConfirm}>{busy?'Deleting…':'Delete permanently'}</button></div>
  </dialog>;
}
export function Dashboard(){
  const {email,expired}=useAdmin();
  const nav=useNavigate();
  const [projects,setProjects]=useState<Project[]>([]);
  const [messages,setMessages]=useState<MessagePage>();
  const [page,setPage]=useState(1);
  const [loading,setLoading]=useState(true);
  const [loadingMessages,setLoadingMessages]=useState(true);
  const [projectError,setProjectError]=useState('');
  const [messageError,setMessageError]=useState('');
  const [notice,setNotice]=useState<{kind:'error'|'success';text:string}>();
  const [busy,setBusy]=useState('');
  const busyRef=useRef(false);
  const [confirmDelete,setConfirmDelete]=useState<{id:string;title:string;type:'project'|'message'}>();
  const expiredRef=useRef(expired);expiredRef.current=expired;
  const onError=useCallback((e:unknown)=>{
    if(e instanceof ApiError && e.status===401){expiredRef.current();return true;}
    return false;
  },[]);
  const loadProjects=useCallback(async(signal?:AbortSignal)=>{
    setLoading(true);setProjectError('');
    try{setProjects(await api<Project[]>('/admin/projects',{signal}));}
    catch(e){if((e as Error).name!=='AbortError'&&!onError(e))setProjectError(errorText(e));}
    finally{if(!signal?.aborted)setLoading(false);}
  },[onError]);
  const loadMessages=useCallback(async(targetPage:number,signal?:AbortSignal)=>{
    setLoadingMessages(true);setMessageError('');
    try{
      const result=await api<MessagePage>('/admin/messages?page='+targetPage+'&limit=20',{signal});
      if(targetPage>1&&!result.items.length){setPage(targetPage-1);return;}
      setMessages(result);
    }catch(e){if((e as Error).name!=='AbortError'&&!onError(e))setMessageError(errorText(e));}
    finally{if(!signal?.aborted)setLoadingMessages(false);}
  },[onError]);
  useEffect(()=>{const ctrl=new AbortController();void loadProjects(ctrl.signal);return ()=>ctrl.abort();},[loadProjects]);
  useEffect(()=>{const ctrl=new AbortController();void loadMessages(page,ctrl.signal);return ()=>ctrl.abort();},[loadMessages,page]);
  async function action(key:string,fn:()=>Promise<void>){
    if(busyRef.current)return;
    busyRef.current=true;setBusy(key);setNotice(undefined);
    try{await fn();}
    catch(e){if(!onError(e)){setConfirmDelete(undefined);setNotice({kind:'error',text:errorText(e)});}}
    finally{busyRef.current=false;setBusy('');}
  }
  function deleteSelected(){
    const item=confirmDelete;
    if(!item)return;
    void action(item.id,async()=>{
      await api('/admin/'+(item.type==='project'?'projects/':'messages/')+item.id,json('DELETE'));
      setConfirmDelete(undefined);
      setNotice({kind:'success',text:item.type==='project'?'Project deleted.':'Message deleted.'});
      if(item.type==='project')await loadProjects();else await loadMessages(page);
    });
  }
  function logout(){void action('logout',async()=>{await api('/admin/logout',json('POST'));nav('/admin/login',{replace:true});});}
  function toggleRead(m:ContactMessage){void action(m._id,async()=>{await api('/admin/messages/'+m._id+'/read',json('PATCH',{read:!m.read}));await loadMessages(page);});}
  function retry(m:ContactMessage){void action(m._id,async()=>{await api('/admin/messages/'+m._id+'/retry',json('POST'));setNotice({kind:'success',text:'Email notification queued.'});await loadMessages(page);});}
  return <AdminLayout wide>
    <div className="admin-header">
      <div><span className="eyebrow">PORTFOLIO ADMIN</span><h1>Dashboard</h1><p className="muted">{email}</p></div>
      <button className="button secondary" disabled={!!busy} onClick={logout}><LogOut size={17}/>{busy==='logout'?'Signing out…':'Sign out'}</button>
    </div>
    <div className="admin-stats">
      <div><span>Projects</span><strong>{loading?'—':projectError?'—':projects.length}</strong><FolderOpen size={22}/></div>
      <div><span>Messages</span><strong>{loadingMessages?'—':messages?.total??'—'}</strong><Mail size={22}/></div>
      <div><span>Unread</span><strong>{loadingMessages?'—':messages?.unread??'—'}</strong><span className="status-dot"/></div>
    </div>
    {notice&&<div className="admin-toast"><Notice kind={notice.kind}>{notice.text}</Notice><button className="icon-button" aria-label="Dismiss notification" onClick={()=>setNotice(undefined)}><X size={18}/></button></div>}
    {confirmDelete&&<ConfirmDelete item={confirmDelete} busy={!!busy} onCancel={()=>setConfirmDelete(undefined)} onConfirm={deleteSelected}/>}
    <section className="admin-panel">
      <div className="panel-head"><div><h2>Projects</h2><p>Manage the work shown publicly.</p></div><div className="row-actions"><Link className="button secondary" to="/admin/profile"><UserRound size={16}/> Edit profile</Link><Link className="button primary" to="/admin/projects/new"><Plus size={17}/> Add project</Link></div></div>
      {loading?<Loading/>:projectError?<><Notice kind="error">{projectError}</Notice><button className="button secondary" onClick={()=>void loadProjects()}>Retry</button></>:!projects.length?<Notice>No projects yet. Add your first project.</Notice>:<div className="admin-list">{projects.map(p=><article className="admin-row" key={p._id}><div className="admin-row-main"><strong>{p.title}</strong><span>{p.category} · Order {p.order??0}</span></div>{p.featured&&<span className="pill">Featured</span>}<div className="row-actions"><Link className="icon-button" title="Edit project" aria-label={'Edit '+p.title} to={'/admin/projects/'+p._id+'/edit'}><Pencil size={17}/></Link><button className="icon-button destructive" title="Delete project" aria-label={'Delete '+p.title} disabled={!!busy} onClick={()=>setConfirmDelete({id:p._id!,title:p.title,type:'project'})}><Trash2 size={17}/></button></div></article>)}</div>}
    </section>
    <section className="admin-panel">
      <div className="panel-head"><div><h2>Contact inbox</h2><p>{messages?.mailEnabled?'Email notifications enabled. “SMTP accepted” means accepted by the mail provider, not guaranteed inbox delivery.':'Messages are saved here. SMTP notifications are currently disabled.'}</p></div><button className="button secondary" onClick={()=>void loadMessages(page)} disabled={loadingMessages||!!busy}><RefreshCw size={16}/> Refresh</button></div>
      {loadingMessages?<Loading/>:messageError?<><Notice kind="error">{messageError}</Notice><button className="button secondary" onClick={()=>void loadMessages(page)}>Retry</button></>:!messages?.items.length?<Notice>Your inbox is empty.</Notice>:<div className="message-list">{messages.items.map(m=><article className={'message-row'+(m.read?'':' unread')} key={m._id}>
        <div className="message-head"><div><strong>{m.name}</strong><a href={'mailto:'+encodeURIComponent(m.email)}>{m.email}</a><time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleString()}</time></div><div className="pills"><span className={'pill'+(!m.read?' new':'')}>{m.read?'Read':'Unread'}</span><span className={'pill mail '+(m.mailStatus||'disabled')}>{({disabled:'Inbox only',queued:'Email queued',sending:'Sending email',sent:'SMTP accepted',failed:'Email failed'} as const)[m.mailStatus||'disabled']}</span></div></div>
        <p className="message-body">{m.message}</p>
        <div className="row-actions"><a className="button secondary small" href={'mailto:'+encodeURIComponent(m.email)}><Mail size={16}/> Reply</a><button className="button secondary small" disabled={!!busy} onClick={()=>toggleRead(m)}>{m.read?'Mark unread':'Mark read'}</button>{messages.mailEnabled&&['disabled','failed'].includes(m.mailStatus||'disabled')&&<button className="button secondary small" disabled={!!busy} onClick={()=>retry(m)}><RefreshCw size={15}/> Queue email</button>}<button className="icon-button destructive" aria-label={'Delete message from '+m.name} disabled={!!busy||m.mailStatus==='sending'} onClick={()=>setConfirmDelete({id:m._id,title:'Message from '+m.name,type:'message'})}><Trash2 size={16}/></button></div>
      </article>)}</div>}
      {messages&&messages.total>messages.limit&&<div className="pagination"><span>Page {page} of {Math.ceil(messages.total/messages.limit)}</span><div className="row-actions"><button className="icon-button" aria-label="Previous page" disabled={page<=1||loadingMessages||!!busy} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={20}/></button><button className="icon-button" aria-label="Next page" disabled={page*messages.limit>=messages.total||loadingMessages||!!busy} onClick={()=>setPage(p=>p+1)}><ChevronRight size={20}/></button></div></div>}
    </section>
  </AdminLayout>;
}
const emptyProject={title:'',slug:'',category:'',description:'',stack:'',liveUrl:'',githubUrl:'',featured:false,order:0};
type EditorForm=typeof emptyProject;
const slugify=(s:string)=>s.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
export function ProjectEditor(){
  const {id}=useParams();
  const {expired}=useAdmin();
  const nav=useNavigate();
  const [form,setForm]=useState<EditorForm>(emptyProject);
  const [loading,setLoading]=useState(!!id);
  const [loadError,setLoadError]=useState('');
  const [error,setError]=useState('');
  const [fields,setFields]=useState<Record<string,string>>({});
  const [pending,setPending]=useState(false);
  const [slugEdited,setSlugEdited]=useState(!!id);
  const [retry,setRetry]=useState(0);
  const lock=useRef(false);
  const expireRef=useRef(expired);expireRef.current=expired;
  useEffect(()=>{
    if(!id){setForm(emptyProject);setLoading(false);setSlugEdited(false);return;}
    const ctrl=new AbortController();setLoading(true);setLoadError('');setSlugEdited(true);
    api<Project>('/admin/projects/'+id,{signal:ctrl.signal}).then(p=>setForm({title:p.title,slug:p.slug,category:p.category,description:p.description,stack:p.stack.join(', '),liveUrl:p.liveUrl||'',githubUrl:p.githubUrl||'',featured:!!p.featured,order:p.order??0})).catch(e=>{
      if(e.name==='AbortError')return;
      if(e instanceof ApiError&&e.status===401)expireRef.current();else setLoadError(errorText(e));
    }).finally(()=>{if(!ctrl.signal.aborted)setLoading(false);});
    return()=>ctrl.abort();
  },[id,retry]);
  function set<K extends keyof EditorForm>(key:K,value:EditorForm[K]){setForm(f=>({...f,[key]:value}));setFields(f=>({...f,[key]:''}));}
  async function submit(e:FormEvent){
    e.preventDefault();if(lock.current)return;
    const stack=form.stack.split(',').map(v=>v.trim()).filter(Boolean);
    if(!stack.length){setError('Enter at least one technology.');return;}
    if(stack.length>20||stack.some(v=>v.length>50)){setError('Use up to 20 technologies, each at most 50 characters.');return;}
    if((form.liveUrl&&!safeUrl(form.liveUrl))||(form.githubUrl&&!safeUrl(form.githubUrl))){setError('Project links must be valid HTTP or HTTPS URLs.');return;}
    lock.current=true;setPending(true);setError('');setFields({});
    try{await api('/admin/projects'+(id?'/'+id:''),json(id?'PUT':'POST',{...form,stack}));nav('/admin',{replace:true});}
    catch(e){if(e instanceof ApiError&&e.status===401)expired();else{setError(getError(e));if(e instanceof ApiError)setFields(e.fields);}}
    finally{setPending(false);lock.current=false;}
  }
  return <AdminLayout><Link className="text-link back-link" to="/admin"><ArrowLeft size={17}/> Dashboard</Link><h1>{id?'Edit project':'Add project'}</h1><p className="muted">Project details will appear on your public portfolio.</p>
    {loading?<Loading/>:loadError?<><Notice kind="error">{loadError}</Notice><button className="button primary" onClick={()=>setRetry(v=>v+1)}>Retry</button></>:<form className="admin-form editor" onSubmit={submit} aria-busy={pending}>
      <fieldset disabled={pending}>
        <label htmlFor="project-title">Project title</label><input id="project-title" required minLength={2} maxLength={100} value={form.title} onChange={e=>{const title=e.target.value;setForm(f=>({...f,title,...(!slugEdited?{slug:slugify(title)}:{})}));}} aria-invalid={!!fields.title}/>
        <label htmlFor="project-slug">URL slug</label><input id="project-slug" required minLength={2} maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.slug} onChange={e=>{setSlugEdited(true);set('slug',e.target.value);}} aria-invalid={!!fields.slug}/><span className="field-hint">Lowercase words separated by hyphens. Must be unique.</span>
        <label htmlFor="project-category">Category</label><input id="project-category" required minLength={2} maxLength={80} value={form.category} placeholder="Full stack / Web application" onChange={e=>set('category',e.target.value)}/>
        <label htmlFor="project-description">Description</label><textarea id="project-description" required rows={5} minLength={10} maxLength={1500} value={form.description} onChange={e=>set('description',e.target.value)}/><span className="field-hint">{form.description.length}/1500 characters</span>
        <label htmlFor="project-stack">Technologies</label><input id="project-stack" required maxLength={1020} value={form.stack} onChange={e=>set('stack',e.target.value)} placeholder="React, Node.js, MongoDB"/><span className="field-hint">Separate technologies with commas.</span>
        <label htmlFor="project-live">Live URL (optional)</label><input id="project-live" type="url" maxLength={2048} value={form.liveUrl} onChange={e=>set('liveUrl',e.target.value)} placeholder="https://example.com"/>
        <label htmlFor="project-github">Source URL (optional)</label><input id="project-github" type="url" maxLength={2048} value={form.githubUrl} onChange={e=>set('githubUrl',e.target.value)} placeholder="https://github.com/…"/>
        <label htmlFor="project-order">Display order</label><input id="project-order" type="number" required min={0} max={9999} step={1} value={form.order} onChange={e=>set('order',Number(e.target.value))}/>
        <label className="checkbox-label"><input type="checkbox" checked={form.featured} onChange={e=>set('featured',e.target.checked)}/> Featured project</label>
        {error&&<Notice kind="error">{error}</Notice>}
        <div className="row-actions"><Link className="button secondary" to="/admin">Cancel</Link><button type="submit" className="button primary" disabled={pending}>{pending?'Saving…':'Save project'}<CheckCircle2 size={17}/></button></div>
      </fieldset>
    </form>}
  </AdminLayout>;
}
export function ProfileEditor(){
  const {expired}=useAdmin();
  const nav=useNavigate();
  const [profile,setProfile]=useState<Profile>();
  const [error,setError]=useState('');
  const [pending,setPending]=useState(false);
  const [loading,setLoading]=useState(true);
  const [retry,setRetry]=useState(0);
  const lock=useRef(false);
  useEffect(()=>{
    const ctrl=new AbortController();setLoading(true);setError('');
    api<Profile>('/profile',{signal:ctrl.signal}).then(setProfile).catch(e=>{if(e.name!=='AbortError')setError(errorText(e));}).finally(()=>{if(!ctrl.signal.aborted)setLoading(false);});
    return()=>ctrl.abort();
  },[retry]);
  async function save(e:FormEvent){
    e.preventDefault();if(!profile||lock.current)return;
    lock.current=true;setPending(true);setError('');
    try{await api('/admin/profile',json('PUT',{name:profile.name,role:profile.role,location:profile.location,summary:profile.summary}));nav('/admin',{replace:true});}
    catch(e){if(e instanceof ApiError&&e.status===401)expired();else setError(getError(e));}
    finally{setPending(false);lock.current=false;}
  }
  return <AdminLayout><Link className="text-link back-link" to="/admin"><ArrowLeft size={17}/> Dashboard</Link><h1>Edit profile</h1><p className="muted">Update the public introduction and about section.</p>
    {loading?<Loading/>:!profile?<><Notice kind="error">{error||'Could not load profile.'}</Notice><button className="button primary" onClick={()=>setRetry(v=>v+1)}>Retry</button></>:<form className="admin-form editor" onSubmit={save}>
      <fieldset disabled={pending}>
        {(['name','role','location','summary'] as const).map(key=><div className="form-field" key={key}><label htmlFor={'profile-'+key}>{key[0].toUpperCase()+key.slice(1)}</label>{key==='summary'?<textarea id={'profile-'+key} required minLength={10} maxLength={1000} rows={5} value={profile[key]} onChange={e=>setProfile({...profile,[key]:e.target.value})}/>:<input id={'profile-'+key} required minLength={2} maxLength={100} value={profile[key]} onChange={e=>setProfile({...profile,[key]:e.target.value})}/>}</div>)}
        {error&&<Notice kind="error">{error}</Notice>}
        <div className="row-actions"><Link className="button secondary" to="/admin">Cancel</Link><button className="button primary" disabled={pending} type="submit">{pending?'Saving…':'Save profile'}<CheckCircle2 size={17}/></button></div>
      </fieldset>
    </form>}
  </AdminLayout>;
}
