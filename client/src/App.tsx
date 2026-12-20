import { Link, Route, Routes } from 'react-router-dom';
import { Home } from './Home';
import { Login, RequireAdmin, Dashboard, ProjectEditor, ProfileEditor } from './admin';
import { RouteEffects, Shell } from './components';
function NotFound(){return <Shell><main className="admin-wrap" id="main-content"><h1>Page not found.</h1><p>The page you're looking for doesn't exist.</p><Link className="button primary" to="/">Return home</Link></main></Shell>}
export default function App(){return <><RouteEffects/><Routes>
  <Route path="/" element={<Home/>}/>
  <Route path="/admin/login" element={<Login/>}/>
  <Route element={<RequireAdmin/>}>
    <Route path="/admin" element={<Dashboard/>}/>
    <Route path="/admin/projects/new" element={<ProjectEditor key="new"/>}/>
    <Route path="/admin/projects/:id/edit" element={<ProjectEditor/>}/>
    <Route path="/admin/profile" element={<ProfileEditor/>}/>
  </Route>
  <Route path="*" element={<NotFound/>}/>
</Routes></>}
