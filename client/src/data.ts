export type Project = {
  _id?: string; title: string; slug: string; category: string; description: string;
  stack: string[]; liveUrl?: string; githubUrl?: string; featured?: boolean; order?: number;
};
export type Profile = { name: string; role: string; location: string; summary: string };
export type ContactMessage = {
  _id: string; name: string; email: string; message: string; read: boolean; createdAt: string;
  mailStatus?: 'disabled' | 'queued' | 'sending' | 'sent' | 'failed'; mailAttempts?: number;
};
export type MessagePage = { items: ContactMessage[]; page: number; limit: number; total: number; unread: number; mailEnabled: boolean };
export const defaultProfile: Profile = {
  name: 'Muhammad Anas', role: 'Junior Full Stack Developer (MERN)', location: 'Karachi, Pakistan',
  summary: 'Building responsive interfaces and reliable full-stack applications, from accessible frontends to REST APIs and databases.',
};
export const fallbackProjects: Project[] = [
  { title:'Zindani',slug:'zindani',category:'Commerce / Full stack',description:'A full-stack fragrance storefront with product browsing, a cart, cash-on-delivery checkout, authentication and admin product management.',stack:['React','Node.js','Express','MongoDB','JWT'],liveUrl:'https://zindani-offical.vercel.app/',featured:true },
  { title:'HCM Lite',slug:'hcm-lite',category:'People / Full stack',description:'A lightweight human capital management system that gives administrators one place to manage employee records with role-based access.',stack:['React','Node.js','Express','MongoDB','JWT'],liveUrl:'https://fe-hcm-lite.vercel.app/',featured:true },
  { title:'Personal Portfolio Website',slug:'personal-portfolio',category:'Frontend / Web',description:'A responsive personal website built to present web projects and technical capabilities.',stack:['HTML5','CSS3','JavaScript','Bootstrap'],liveUrl:'https://muhammad-anas-ma.netlify.app/' },
  { title:'Interactive To-Do List',slug:'todo-list',category:'JavaScript / Experiment',description:'A focused task manager with create, update, filter and delete flows, with state persisted between browser sessions.',stack:['JavaScript ES6+','LocalStorage'] },
  { title:'Dynamic Web Calculator',slug:'calculator',category:'JavaScript / Experiment',description:'A responsive calculator with input validation for common edge cases.',stack:['HTML5','CSS3','JavaScript'] },
];
export const contactEmail = 'anasfaisal4388@gmail.com';
export const socials = { github: 'https://github.com/anasfaisaldev', linkedin: 'https://linkedin.com/in/muhammadanasdevs' };
