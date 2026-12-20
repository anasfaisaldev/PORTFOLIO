import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { fallbackProjects, defaultProfile, type Project } from '../src/data';

async function mockAPI(page: Page) {
  const state = { signedIn: false, failContact: false, contacts: 0 };
  const projects: Project[] = fallbackProjects.map((p, i) => ({ ...p, _id: String(i + 1), order: i + 1 }));
  const profile = { ...defaultProfile };
  const messages = [{ _id: 'message1', name: 'Example Visitor', email: 'visitor@example.test', message: 'I have a project inquiry.', read: false, createdAt: new Date().toISOString(), mailStatus: 'failed' }];
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace('/api', '');
    const method = route.request().method();
    let status = 200;
    let body: unknown = {};
    if (path === '/projects') body = projects;
    else if (path === '/profile') body = profile;
    else if (path === '/contact') {
      state.contacts++;
      status = state.failContact ? 503 : 201;
      body = { message: state.failContact ? 'Test server unavailable.' : 'Message received.' };
    } else if (path === '/admin/login') {
      state.signedIn = true; body = { email:'admin@example.test' };
    } else if (!state.signedIn) {
      status = 401; body = {message:'Sign in required.'};
    } else if (path === '/admin/me') body = { email:'admin@example.test' };
    else if (path === '/admin/logout') { state.signedIn = false; body = {message:'Signed out.'}; }
    else if (path === '/admin/projects') {
      if (method === 'GET') body = projects;
      else { const newProject = { ...route.request().postDataJSON(), _id:'new-project' }; projects.push(newProject); body = newProject; status = 201; }
    } else if (path.startsWith('/admin/projects/')) {
      const index = projects.findIndex(p=>p._id===path.split('/').pop());
      if (index < 0) { status = 404; body={message:'Not found.'}; }
      else if (method === 'GET') body=projects[index];
      else if (method === 'PUT') {projects[index]={...projects[index], ...route.request().postDataJSON()};body=projects[index];}
      else if (method === 'DELETE') {projects.splice(index,1);body={message:'Deleted.'};}
    } else if (path === '/admin/messages') body = {items:messages,total:messages.length,unread:messages.filter(m=>!m.read).length,page:1,limit:20,mailEnabled:true};
    else if (path.endsWith('/read')) {messages[0].read=route.request().postDataJSON().read;body=messages[0];}
    else if (path.endsWith('/retry')) {messages[0].mailStatus='queued';body={message:'Queued.'};}
    else if (path === '/admin/profile') {Object.assign(profile,route.request().postDataJSON());body=profile;}
    else {status=404;body={message:'Not found.'};}
    await route.fulfill({status,json:body});
  });
  return state;
}

for (const width of [320,390,768,1024,1440]) {
  test(`responsive layout and light/dark theme at ${width}px`, async ({page})=>{
    const errors:string[]=[];
    page.on('pageerror', e => errors.push(e.message));
    await mockAPI(page);
    await page.setViewportSize({width,height:900});
    await page.goto('/');
    await expect(page.getByRole('heading',{name:'Zindani'})).toBeVisible();
    await expect(page.getByText('Checking for project updates…')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByRole('button',{name:'Switch to dark mode'}).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if(width<761){
      await page.getByRole('button',{name:'Open menu'}).click();
      await page.getByRole('navigation').getByRole('link',{name:'Contact'}).click();
      await expect(page.getByRole('button',{name:'Open menu'})).toBeVisible();
      await expect(page).toHaveURL(/#contact$/);
    }
    expect(errors).toEqual([]);
  });
}

test('contact form preserves input on failure, then shows confirmation and resets',async({page})=>{
  const state=await mockAPI(page);await page.goto('/');
  await page.getByLabel('Your name').fill('Example Visitor');
  await page.getByLabel('Email address').fill('visitor@example.test');
  await page.getByLabel('Message',{exact:true}).fill('A test project inquiry with enough characters.');
  state.failContact=true;
  await page.getByRole('button',{name:'Send message'}).click();
  await expect(page.getByRole('alert')).toContainText('Test server unavailable.');
  await expect(page.getByLabel('Message',{exact:true})).toHaveValue('A test project inquiry with enough characters.');
  state.failContact=false;
  await page.getByRole('button',{name:'Send message'}).click();
  await expect(page.getByText('Thanks! Your message has been received.')).toBeVisible();
  await expect(page.getByLabel('Message',{exact:true})).toHaveValue('');
  expect(state.contacts).toBe(2);
});

test('admin guard, project CRUD, message actions, profile editing and logout',async({page})=>{
  await mockAPI(page);await page.goto('/admin');
  await expect(page.getByRole('heading',{name:'Welcome back.'})).toBeVisible();
  await page.getByLabel('Email address').fill('admin@example.test');
  await page.getByLabel('Password',{exact:true}).fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Dashboard'})).toBeVisible();
  await page.getByRole('link',{name:'Add project'}).click();
  await page.getByLabel('Project title').fill('Temporary Test');
  await expect(page.getByLabel('URL slug')).toHaveValue('temporary-test');
  await page.getByLabel('Category').fill('Web application');
  await page.getByLabel('Description').fill('A project used only in this mocked browser test.');
  await page.getByLabel('Technologies').fill('React, TypeScript');
  await page.getByRole('button',{name:'Save project'}).click();
  await page.getByRole('link',{name:'Edit Temporary Test'}).click();
  await page.getByLabel('Project title').fill('Updated Test');
  await page.getByRole('button',{name:'Save project'}).click();
  await page.getByRole('button',{name:'Delete Updated Test'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(page.getByText('Updated Test',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Delete Updated Test'}).click();
  await page.getByRole('button',{name:'Delete permanently'}).click();
  await expect(page.getByText('Project deleted.',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Mark read',exact:true}).click();
  await expect(page.getByRole('button',{name:'Mark unread',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Queue email',exact:true}).click();
  await expect(page.getByText('Email queued',{exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Edit profile'}).click();
  await page.getByLabel('Summary').fill('An updated profile summary for the automated test.');
  await page.getByRole('button',{name:'Save profile'}).click();
  await expect(page.getByRole('heading',{name:'Dashboard'})).toBeVisible();
  await page.getByRole('button',{name:'Sign out'}).click();
  await expect(page.getByRole('heading',{name:'Welcome back.'})).toBeVisible();
  await page.goto('/admin');await expect(page.getByRole('heading',{name:'Welcome back.'})).toBeVisible();
});

test('automated WCAG A/AA checks on both homepage themes and admin login',async({page})=>{
  await mockAPI(page);await page.goto('/');
  await expect(page.getByRole('heading',{name:'Zindani'})).toBeVisible();
  const scan=async()=>new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect((await scan()).violations).toEqual([]);
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  expect((await scan()).violations).toEqual([]);
  await page.goto('/admin/login');
  await expect(page.getByRole('heading',{name:'Welcome back.'})).toBeVisible();
  expect((await scan()).violations).toEqual([]);
  await page.getByLabel('Email address').fill('admin@example.test');
  await page.getByLabel('Password',{exact:true}).fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByText('Example Visitor',{exact:true})).toBeVisible();
  expect((await scan()).violations).toEqual([]);
});
