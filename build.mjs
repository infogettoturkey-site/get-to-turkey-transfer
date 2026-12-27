import { cp, mkdir, readFile, writeFile, lstat, realpath, rm, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import config from './config.mjs';
import { airportSource, airports, provinces, provinceAliases, routes, vehicles, services, priceSources } from './src/data/transport.mjs';
import { currencies, languages, normalize } from './src/shared.js';
import { escape, json, pages, pathFor, render } from './src/render.mjs';

const project = await realpath(fileURLToPath(new URL('.',import.meta.url)));
const dist = join(project,'dist');
const marker = '.get-to-turkey-transfer-build';
const read = file=>readFile(join(project,file),'utf8');
const fail = message=>{throw new Error(message)};
const check = (condition,message)=>{if(!condition)fail(message)};
const ids = items=>new Set(items.map(item=>item.id));
const languageCodes = Object.keys(languages);
const active = airports.filter(airport=>airport.status==='active');
const suspended = airports.filter(airport=>airport.status==='suspended');

check(/^[1-9]\d{7,14}$/.test(config.whatsapp),'Set whatsapp in config.mjs to the full international number without +.');
check(currencies.includes(config.defaultCurrency),'defaultCurrency must be one of EUR, TRY or USD.');
check(config.ratesPerEUR.EUR===1,'The EUR base rate must be 1.');
for (const code of currencies) {
  const rate = config.ratesPerEUR[code];
  check(rate===null||(Number.isFinite(rate)&&rate>0),'Invalid currency rate: '+code);
}
if (currencies.slice(1).some(code=>config.ratesPerEUR[code]!==null)) {
  check(/^\d{4}-\d{2}-\d{2}$/.test(config.ratesDate),'Add an ISO rate date for converted market references.');
}

check(provinces.length===81,'Expected 81 provinces.');
for (let i=1;i<=81;i++) check(provinces[i-1].code===String(i).padStart(2,'0'),'Missing or duplicate province code '+i);
const provinceCodes = new Set(provinces.map(p=>p.code));
const airportCodes = new Set(airports.map(a=>a.code));
check(airportCodes.size===airports.length,'Duplicate airport code.');
for (const airport of airports) {
  check(/^[A-Z]{3}$/.test(airport.code)&&airport.name&&airport.area&&airport.note,'Incomplete airport: '+airport.code);
  check(airport.serves.every(code=>provinceCodes.has(code)),'Unknown province at '+airport.code);
}
const observed = (await read('src/data/dhmi-2026-11.txt')).trim().split(/\s+/).sort();
check(observed.join(' ')===Array.from(airportCodes).sort().join(' '),
  'Airport registry differs from the mapped DHMİ passenger snapshot. Review additions/removals and suspension status.');
for (const route of routes) {
  check(active.some(a=>a.code===route.airport)&&route.to&&route.photo,'Incomplete route: '+route.id);
  check(!route.eur||(route.eur.length===2&&route.eur[0]>0&&route.eur[0]<=route.eur[1]&&
    route.refs.length&&route.refs.every(key=>priceSources[key])),'Invalid fare reference: '+route.id);
}
check(new Set(pages.map(page=>page.id)).size===pages.length,'Duplicate page path.');
const vehicleIds = ids(vehicles);
for (const vehicle of vehicles) {
  check(vehicle.seats[0]>0&&vehicle.seats[0]<=vehicle.seats[1]&&vehicle.bags[0]>=0&&vehicle.bags[0]<=vehicle.bags[1],
    'Invalid capacity: '+vehicle.id);
}
for (const service of services) {
  check(service.vehicleIds.length&&service.vehicleIds.every(id=>vehicleIds.has(id)),'Unknown vehicle in '+service.id);
}

const packs = Object.fromEntries(await Promise.all(languageCodes.map(async code=>[
  code,JSON.parse((await read('src/i18n/'+code+'.json')).replace(/^\uFEFF/,''))
])));
const baseKeys = Object.keys(packs.tr).sort().join(' ');
function variables(value) {
  return (value.match(/\{\w+\}/g)||[]).sort().join(' ');
}
for (const [code,pack] of Object.entries(packs)) {
  check(Object.keys(pack).sort().join(' ')===baseKeys&&Object.values(pack).every(value=>typeof value==='string'&&value.trim()),
    'Translation keys missing, empty or inconsistent: '+code);
  for (const key of Object.keys(packs.tr)) check(variables(pack[key])===variables(packs.tr[key]),'Broken translation placeholder: '+code+'/'+key);
  for (const item of services) check(pack['s-'+item.id]&&pack['d-'+item.id],'Untranslated service: '+code+'/'+item.id);
  for (const item of vehicles) check(pack['v-'+item.id]&&pack['u-'+item.id],'Untranslated vehicle: '+code+'/'+item.id);
}

const provinceIndex = Object.fromEntries(provinces.map(p=>{
  const aliases = [p.name,...(provinceAliases[p.code]||[])].map(normalize);
  const terms = normalize([p.code,...aliases,...languageCodes.map(code=>packs[code][p.region])].join(' '));
  return [p.code,{name:p.name,aliases,terms}];
}));
const airportIndex = Object.fromEntries(airports.map(a=>[a.code,{
  label:a.name+' ('+a.code+')',province:a.province,serves:a.serves,status:a.status,
  terms:normalize([a.code,a.name,a.area,...a.serves.map(code=>provinceIndex[code].terms)].join(' '))
}]));
const routeServices = services.filter(item=>['airport','vip','group','hotel'].includes(item.id));
const routeIndex = Object.fromEntries(routes.map(r=>[r.id,{
  airport:r.airport, from:airportIndex[r.airport].terms, to:normalize([r.to,...r.aliases].join(' ')),
  destination:r.to, services:routeServices.map(item=>item.id),
  vehicles:[...new Set(routeServices.flatMap(item=>item.vehicleIds))]
}]));
const index = json({provinces:provinceIndex,airports:airportIndex,routes:routeIndex,config});
const version = createHash('sha256').update(index).update(json(packs)).digest('hex').slice(0,12);

try {
  const info = await lstat(dist);
  check(info.isDirectory()&&!info.isSymbolicLink()&&dirname(await realpath(dist))===project&&resolve(dist)===join(project,'dist'),
    'Refusing to overwrite a dist directory outside this project.');
  check((await readFile(join(dist,marker),'utf8')).trim()===config.domain,'Existing dist is not recognized as generated output.');
  await rm(dist,{recursive:true});
} catch (error) {
  if (error.code!=='ENOENT'||error.path!==dist) throw error;
}
await mkdir(join(dist,'assets','i18n'),{recursive:true});
const write = (file,value)=>writeFile(join(dist,file),value);
await write(marker,config.domain+'\n');
await cp(join(project,'public'),dist,{recursive:true});
await Promise.all([
  write('.nojekyll',''),
  write('CNAME',config.domain+'\n'),
  write('robots.txt',`User-agent: *\nAllow: /\nSitemap: https://${config.domain}/sitemap.xml\n`),
  write('assets/search-index.json',index),
  ...['client','shared'].map(async name=>write('assets/'+name+'.js',await read('src/'+name+'.js'))),
  ...languageCodes.map(code=>write('assets/i18n/'+code+'.json',json(packs[code])))
]);
const entries = [];
for (const page of pages) {
  for (const code of languageCodes) {
    const { canonical,alternate,html } = render(page,code,packs[code],version);
    const path = pathFor(page.id,code);
    await mkdir(join(dist,path),{recursive:true});
    await write(join(path,'index.html'),html);
    entries.push('  <url><loc>'+escape(canonical)+'</loc>\n'+alternate.map(([lang,url])=>
      `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escape(url)}"/>`).join('\n')+'\n  </url>');
  }
}
await write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n'+
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+entries.join('\n')+'\n</urlset>\n');
const report = {
  pages:entries.length,sitemapEntries:entries.length,routesPerLanguage:pages.length,
  languages:languageCodes,provinces:provinces.length,activeAirports:active.length,
  suspendedAirports:suspended.map(item=>item.code),passengerSnapshot:airportSource.period,
  serviceTypes:services.length,vehicleClasses:vehicles.length,featuredRoutes:routes.length,
  referenceFares:routes.filter(item=>item.eur).length,missingRequiredData:[],
  applicationPayloadBytes:Buffer.byteLength(index),
  beforePublishing:[
    'Confirm WhatsApp number in config.mjs (currently the public agency number).',
    'In the separate GitHub Pages repository, set custom domain '+config.domain+' and select GitHub Actions.',
    'At the DNS provider, point transfer CNAME directly to the GitHub Pages owner hostname.',
    'Enable HTTPS and submit https://'+config.domain+'/sitemap.xml in Google Search Console.'
  ]
};
await writeFile(join(project,'build-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
