import { posix } from 'node:path';
import config from '../config.mjs';
import { airports, airportSource, provinces, routes, vehicles, services, priceSources } from './data/transport.mjs';
import { currencies, getReference, languages, localize, makeQuote } from './shared.js';
import { icon } from './icons.mjs';

const origin = 'https://' + config.domain;
const active = airports.filter(airport => airport.status === 'active');
const provinceBy = new Map(provinces.map(item => [item.code,item]));
const airportBy = new Map(airports.map(item => [item.code,item]));
const navigation = ['home','airports','provinces','services','fleet','faq'];
export const pathFor = (page, lang) => [lang === 'tr' ? '' : lang, page].filter(Boolean).join('/');
const absolute = (page, lang) => origin + '/' + (pathFor(page,lang) ? pathFor(page,lang)+'/' : '');
const identity = origin + '/#organization';
export const escape = value => String(value ?? '').replace(/[&<>"']/g,
  char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
export const json = value => JSON.stringify(value).replaceAll('<','\\u003c');
const provincePath = item => 'provinces/' + item.code;
const airportPath = item => 'airports/' + item.code.toLowerCase();
const routePath = item => 'routes/' + item.id;
const servicePath = item => 'services/' + item.id;
const airportLabel = item => item.name + ' (' + item.code + ')';
const routeLabel = item => airportLabel(airportBy.get(item.airport)) + ' → ' + item.to;
const range = ([first,last]) => first + '–' + last;

export const pages = [
  ...navigation.map(id=>({id:id==='home'?'':id,kind:id})),
  ...provinces.map(item=>({id:provincePath(item),kind:'province',item})),
  ...airports.map(item=>({id:airportPath(item),kind:'airport',item})),
  ...routes.map(item=>({id:routePath(item),kind:'route',item})),
  ...services.map(item=>({id:servicePath(item),kind:'service',item}))
];

const organization = {
  '@type':'Organization', '@id':identity, name:config.brand, url:origin+'/',
  sameAs:[config.mainSite], logo:origin+'/assets/brand.svg', telephone:'+'+config.whatsapp
};

export function render(page, lang, pack, version) {
  const { id, kind, item } = page;
  const root = pathFor(id,lang);
  const canonical = absolute(id,lang);
  const locale = languages[lang];
  const rtl = locale.dir === 'rtl';
  const t = (key, values) => localize(pack,key,values);
  const e = escape;
  const rel = target => posix.relative(root, target);
  const asset = file => rel('assets/'+file);
  const url = (target, code=lang) => {
    const path = rel(pathFor(target,code));
    return path ? path+'/' : './';
  };
  const provinceText = code => provinceBy.get(code)?.name;
  const serviceName = id => id ? t('s-'+id) : '';
  const vehicleName = id => id ? t('v-'+id) : '';
  const sortedProvinces = [...provinces].sort((a,b)=>a.name.localeCompare(b.name,locale.locale));
  const sortedAirports = [...active].sort((a,b)=>a.name.localeCompare(b.name,locale.locale));
  const option = (value,label,selected) => `<option value="${e(value)}"${value===selected?' selected':''}>${e(label)}</option>`;
  const link = (target,label,cls='')=>`<a class="${cls}" href="${url(target)}">${e(label)}</a>`;
  const quote = (context={}, cls='btn quote', data={}) => {
    const { from,to,province,airport,service,vehicle } = context;
    const details = {
      from,to,province:provinceText(province),airport:airport?airportLabel(airportBy.get(airport)):'',
      service:serviceName(service),vehicle:vehicleName(vehicle)
    };
    const attrs = Object.entries({...context,...data}).map(([key,value])=>` data-q-${key}="${e(value)}"`).join('');
    return `<a class="${cls}" data-quote${attrs} href="${e(makeQuote(config,pack,lang,details))}" target="_blank" rel="noopener noreferrer">${icon('wa',18)} ${e(t('quote'))}</a>`;
  };
  const routeContext = route => {
    const airport = airportBy.get(route.airport);
    return { from:airportLabel(airport),to:route.to,airport:airport.code,province:airport.province,service:'airport',vehicle:'sedan' };
  };
  const itemTitle = {
    home:()=>t('hero'), province:()=>t('provinceTitle',{name:item.name}),
    airport:()=>t('airportTitle',{name:item.name,code:item.code}),
    route:()=>routeLabel(item), service:()=>serviceName(item.id)
  };
  const title = itemTitle[kind]?.() ?? t(kind);
  const descriptions = {
    home:()=>t('intro'), airports:()=>t('airportsText'), provinces:()=>t('provincesText'),
    services:()=>t('servicesText'), fleet:()=>t('capacityNote'), faq:()=>t('faqText'),
    province:()=>t('provinceCopy',{name:item.name}), service:()=>t('d-'+item.id),
    route:()=>t('routeCopy',{from:airportLabel(airportBy.get(item.airport)),to:item.to}),
    airport:()=>item.status==='suspended'?t('suspended'):t('airportCopy',{code:item.code,area:item.area})
  };
  const description = descriptions[kind]();
  const parent = { province:'provinces',airport:'airports',route:'airports',service:'services' }[kind];
  const crumbs = kind === 'home' ? [] : [['',t('home')],...(parent?[[parent,t(parent)]]:[]),[id,title]];
  const breadcrumbs = () => `<nav class="breadcrumbs wrap" aria-label="${e(t('nav'))}"><ol>${crumbs.map(([path,label],i)=>
    `<li>${i===crumbs.length-1?`<span aria-current="page">${e(label)}</span>`:link(path,label)}</li>`).join('')}</ol></nav>`;
  const navLinks = navItems => navItems.map(key=>{
    const dest = key==='home'?'':key;
    return `<a href="${url(dest)}"${dest===id?' aria-current="page"':''}${parent===dest?' data-section=""':''}>${e(t(key))}</a>`;
  }).join('');
  const languageMenu = () => `<details class="language">
    <summary aria-label="${e(t('lang'))} ${e(locale.name)}">${icon('globe',18)} <span dir="ltr">${lang.toUpperCase()}</span> ${icon('chevron',14)}</summary>
    <div class="language-list">${Object.entries(languages).map(([code,data])=>`<a data-language="${code}" href="${url(id,code)}" hreflang="${code}" lang="${code}" dir="auto"${code===lang?' aria-current="page"':''}>${e(data.name)}</a>`).join('')}</div>
  </details>`;
  const brand = `<a class="brand" href="${url('')}" aria-label="Get to Turkey Transfer · ${e(t('home'))}"><img src="${asset('brand.svg')}" alt="" width="40" height="48"><span>Get to Turkey <small>TRANSFER</small></span></a>`;
  const mainLink = `<a class="main-link" href="${config.mainSite}">${e(t('main'))} ${icon('out',15)}</a>`;
  const header = `<a class="skip" href="#main">${e(t('skip'))}</a>
    <header class="header"><div class="wrap header-inner">${brand}
      <nav class="desktop-nav" aria-label="${e(t('nav'))}">${navLinks(navigation)}</nav>
      <div class="header-tools">${mainLink}${languageMenu()}
      <details class="mobile-menu"><summary aria-label="${e(t('menu'))}">${icon('menu',22)}</summary>
        <nav aria-label="${e(t('nav'))}">${navLinks(navigation)}${mainLink}</nav></details></div>
    </div></header>`;
  const footer = `<footer class="footer"><div class="wrap footer-inner">
      <div>${brand}<p>${e(t('legal'))}</p></div>
      <nav aria-label="${e(t('footer'))}">${navLinks(['home','provinces','airports','services','fleet','faq'])}</nav>
      <div class="footer-tools">${mainLink}${languageMenu()}</div>
    </div><div class="wrap footer-end">© ${new Date().getFullYear()} Get to Turkey Travel Agency</div></footer>`;
  const heroSet = [640,1024,1536].map(width=>`${asset('coast-'+width+'.webp')} ${width}w`).join(', ');

  function planner(context={}) {
    const [service,vehicle] = [context.service || '',context.vehicle || ''];
    const filterValue = vehicle ? 'v:'+vehicle : service ? 's:'+service : '';
    return `<section class="planner wrap" id="planner" aria-labelledby="plan-title"><div class="planner-panel">
     <div class="planner-head"><h2 id="plan-title">${icon('route',23)} ${e(t('plan'))}</h2>
       <label class="currency">${e(t('currency'))}<select name="currency" form="planner-form">${currencies.map(code=>option(code,code,config.defaultCurrency)).join('')}</select></label></div>
     <form id="planner-form" aria-describedby="planner-hint">
       <div class="journey-fields">
         <label>${e(t('from'))}<span class="field">${icon('pin',19)}<input name="from" type="text" list="places" placeholder="${e(t('fromHint'))}" maxlength="100" autocomplete="off" value="${e(context.from)}"></span></label>
         <span class="direction">${icon('right',18)}</span>
         <label>${e(t('to'))}<span class="field">${icon('pin',19)}<input name="to" type="text" list="places" placeholder="${e(t('toHint'))}" maxlength="100" autocomplete="off" value="${e(context.to)}"></span></label>
       </div>
       <div class="filter-fields">
        <label>${e(t('province'))}<select name="province">${option('',t('all'))}${sortedProvinces.map(p=>option(p.code,p.name,context.province)).join('')}</select></label>
        <label>${e(t('airport'))}<select name="airport">${option('',t('all'))}${sortedAirports.map(a=>option(a.code,airportLabel(a),context.airport)).join('')}</select></label>
        <label>${e(t('type'))}<select name="type">${option('',t('all'))}<optgroup label="${e(t('services'))}">${services.map(s=>option('s:'+s.id,serviceName(s.id),filterValue)).join('')}</optgroup><optgroup label="${e(t('fleet'))}">${vehicles.map(v=>option('v:'+v.id,vehicleName(v.id),filterValue)).join('')}</optgroup></select></label>
        <button type="submit" class="btn primary search-button" disabled>${icon('search',19)} ${e(t('search'))}</button>
       </div>
       <datalist id="places"></datalist>
       <div class="planner-end"><p id="planner-hint">${e(t('formHint'))}</p><button type="reset" class="text-button" hidden>${e(t('clear'))}</button>${quote(context,'text-link quote', {mode:'planner'})}</div>
       <p id="planner-error" class="search-error" role="status" hidden>${e(t('error'))}</p>
     </form>
    </div></section>`;
  }

  function reference(route) {
    const price = getReference(config,lang,route.eur);
    return price
      ? `<div class="fare"><span>${e(t('reference'))}</span><strong data-price="${route.eur.join(',')}" dir="ltr">${e(price.label)}</strong><small data-rate${price.converted?'':' hidden'}>${price.converted?e(t('conversion',{date:config.ratesDate})):''}</small></div>`
      : `<p class="muted fare">${e(t('quoteNote'))}</p>`;
  }

  function routeCard(route, visible) {
    const airport = airportBy.get(route.airport);
    return `<article class="route-card" data-route="${route.id}"${visible?'':' hidden'}>
      <a class="route-image" href="${url(routePath(route))}" aria-label="${e(routeLabel(route))}">
        <img src="${asset(route.photo+'.webp')}" width="720" height="420" alt="" loading="lazy"><bdi class="iata">${e(airport.code)}</bdi>
      </a><div class="route-content"><span class="location">${icon('pin',15)} ${e(provinceText(airport.province))}</span>
        <h3>${link(routePath(route),routeLabel(route))}</h3>${reference(route)}
        <div class="route-actions">${quote(routeContext(route),'text-link quote',{mode:'route'})}
          <a href="${url(routePath(route))}" aria-label="${e(t('details')+' · '+routeLabel(route))}">${icon('right',20)}</a></div>
      </div></article>`;
  }

  function routeList(items=routes, searchable=false, context={}) {
    const visible = route => (!context.id||route.id===context.id)&&(!context.airport||route.airport===context.airport)&&
      (!context.province||airportBy.get(route.airport).serves.includes(context.province))&&
      (!context.service||['airport','vip','group','hotel'].includes(context.service));
    const hasRoutes = items.some(visible);
    return `<section class="wrap section" id="route-results" aria-labelledby="routes-title">
      <div class="section-head"><h2 id="routes-title" tabindex="-1">${e(t('popular'))}</h2>
      ${searchable?link('airports',t('airports'),'text-link'):''}</div>
      ${searchable?`<p class="result-status" role="status"></p><div class="empty-result"${hasRoutes?' hidden':''}>
         <p>${e(t('noResults'))}</p>${quote(Object.fromEntries(Object.entries(context).filter(([key])=>key!=='id')),'btn quote',{mode:'planner'})}</div>`:''}
      <div class="route-grid">${items.map(route=>routeCard(route,visible(route))).join('')}</div>
      ${items.some(route=>route.eur)?`<p class="muted footnote" data-route-price-note${items.some(route=>visible(route)&&route.eur)?'':' hidden'}>${e(t('priceBasis'))} <span data-currency-note ${config.defaultCurrency!=='EUR'&&!config.ratesPerEUR[config.defaultCurrency]?'':'hidden'}>${e(t('priceCurrency'))}</span></p>`:''}
    </section>`;
  }

  function serviceCards(items, context={}) {
    return `<div class="service-grid">${items.map(service=>`<article class="service-card">
      <span class="service-icon">${icon(service.icon,23)}</span>
      <h3>${link(servicePath(service),serviceName(service.id))}</h3><p>${e(t('d-'+service.id))}</p>
      ${quote({...context,service:service.id},'text-link quote',{mode:'item'})}
      </article>`).join('')}</div>`;
  }

  function capacity(ids=vehicles.map(v=>v.id),context={}) {
    return `<div class="table-scroll"><table><caption>${e(t('capacity'))}</caption>
      <thead><tr><th scope="col">${e(t('vehicle'))}</th><th scope="col">${e(t('seats'))}</th><th scope="col">${e(t('bags'))}</th><th scope="col">${e(t('usage'))}</th><th scope="col">${e(t('contact'))}</th></tr></thead>
      <tbody>${vehicles.filter(v=>ids.includes(v.id)).map(v=>`<tr><th scope="row">${icon(v.icon,17)} ${e(vehicleName(v.id))}</th><td><bdi>${range(v.seats)}</bdi></td><td><bdi>${range(v.bags)}</bdi></td><td>${e(t('u-'+v.id))}</td>
        <td>${quote({...context,vehicle:v.id},'text-link quote',{mode:'item'})}</td></tr>`).join('')}</tbody>
      </table></div><p class="muted footnote">${e(t('capacityNote'))}</p>`;
  }

  function listingRow(entry, isAirport) {
    const path = isAirport ? airportPath(entry) : provincePath(entry);
    const name = isAirport ? airportLabel(entry) : entry.name;
    const subtitle = isAirport ? entry.area : t(entry.region);
    const context = isAirport ? { airport:entry.code,province:entry.province,service:'airport' } : { province:entry.code };
    return `<li class="directory-row" data-entry="${entry.code}">
      <a class="entry-link" href="${url(path)}"><bdi class="code">${entry.code}</bdi><span><strong>${e(name)}</strong><small>${e(subtitle)}</small></span></a>
      ${entry.status==='suspended'?link(path,t('details'),'text-link'):quote(context,'text-link quote',{mode:'item'})}</li>`;
  }

  function directory(isAirport) {
    const groups = isAirport ? [['',sortedAirports],['suspendedSection',airports.filter(a=>a.status==='suspended')]]
      : [...new Set(sortedProvinces.map(p=>p.region))].map(region=>[region,sortedProvinces.filter(p=>p.region===region)]);
    return `<section class="wrap section" data-directory="${isAirport?'airports':'provinces'}" data-error="${e(t('error'))}">
      <label class="directory-search" hidden>${e(t('findPlace'))}<span class="field">${icon('search',20)}<input type="search" placeholder="${e(isAirport?t('airport'):t('province'))}"></span></label>
      <p class="directory-status" role="status"></p>
      ${groups.map(([label,entries])=>`<section data-entry-group>${label?`<h2>${e(t(label))}</h2>`:`<h2>${e(t('airports'))} <span class="inline-count">${active.length}</span></h2>`}
        <ul class="directory-list">${entries.map(entry=>listingRow(entry,isAirport)).join('')}</ul></section>`).join('')}
      ${isAirport?`<p class="muted footnote">${e(t('scope'))} <a class="text-link" href="${airportSource.url}">${airportSource.label}</a></p>`:''}
    </section>`;
  }

  function steps() {
    return `<section class="how section"><div class="wrap"><h2>${e(t('how'))}</h2><ol class="steps">${[1,2,3].map((n)=>`<li>
      <span class="step-icon">${icon(['route','wa','check'][n-1],23)}</span><div><h3>${e(t('step'+n))}</h3><p>${e(t('step'+n+'Text'))}</p></div></li>`).join('')}</ol></div></section>`;
  }

  const faqItems = Array.from({length:9},(_,i)=>[t('q'+(i+1)),t('a'+(i+1))]);
  function faqList(items) {
    return `<div class="faq-list">${items.map(([q,a])=>`<details><summary>${e(q)} ${icon('chevron',19)}</summary><p>${e(a)}</p></details>`).join('')}</div>`;
  }
  const pageHero = context => `<div class="subhero">${breadcrumbs()}<div class="wrap subhero-inner">
    <h1>${e(title)}</h1><p>${e(description)}</p>
    ${context?`<div class="subhero-action">${quote(context,'btn quote',{mode:'item'})}</div>`:''}
   </div></div>`;

  function home() {
    return `<section class="hero">
       <img class="hero-photo" src="${asset('coast-1024.webp')}" srcset="${heroSet}" sizes="100vw" width="1536" height="1024" alt="" fetchpriority="high">
       <div class="wrap hero-inner"><p class="hero-label">${icon('pin',17)} ${e(t('country'))}</p><h1>${e(title)}</h1><p class="hero-copy">${e(description)}</p></div>
      </section>${planner()}
      <nav class="wrap shortcuts" aria-label="${e(t('services'))}">${services.slice(0,4).map(s=>`<a href="${url(servicePath(s))}">${icon(s.icon,18)} ${e(serviceName(s.id))}</a>`).join('')}</nav>
      ${routeList(routes,true)}
      <section class="wrap section"><div class="section-head"><h2>${e(t('services'))}</h2>${link('services',t('viewAll'),'text-link')}</div>${serviceCards(services.slice(0,4))}</section>
      ${steps()}
      <section class="wrap section"><div class="coverage"><div><h2>${e(t('coverage'))}</h2><p>${e(t('provincesText'))}</p></div>
       <div>${link('provinces',t('provinces'),'btn primary')}${link('airports',t('airports'),'btn secondary')}</div></div></section>
      <section class="wrap section"><div class="section-head"><h2>${e(t('capacity'))}</h2>${link('fleet',t('fleet'),'text-link')}</div>${capacity(['sedan','vito','sprinter','coach'])}</section>
      <section class="wrap section"><div class="section-head"><h2>${e(t('faq'))}</h2>${link('faq',t('viewAll'),'text-link')}</div>${faqList(faqItems.slice(0,3))}</section>`;
  }

  function province() {
    const context = { province:item.code };
    const linked = sortedAirports.filter(a=>a.serves.includes(item.code));
    return pageHero(context)+planner(context)+
     `<section class="wrap section"><h2>${e(t('services'))}</h2>${serviceCards(services.filter(s=>['taxi','hourly','daily','intercity'].includes(s.id)),context)}</section>
      <section class="wrap section"><h2>${e(t('includedAirports'))}</h2>${linked.length?`<ul class="directory-list">${linked.map(a=>listingRow(a,true)).join('')}</ul>`:`<p>${e(t('otherAirports'))}</p>`}</section>`+
     routeList(routes,true,context);
  }

  function airport() {
    const context = { airport:item.code,province:item.province,service:'airport' };
    if (item.status==='suspended') return pageHero()+`<section class="wrap section"><p>${e(t('otherAirports'))}</p>
      ${link('airports',t('airports'),'btn primary')} ${link(provincePath(provinceBy.get(item.province)),provinceText(item.province),'btn secondary')}</section>`;
    return pageHero(context)+planner(context)+
     `<section class="wrap section"><h2>${e(t('services'))}</h2><p class="muted section-copy">${e(t('note-'+item.note))}</p>
       ${serviceCards(services.filter(s=>['airport','taxi','shuttle','hotel'].includes(s.id)),context)}</section>`+
      routeList(routes,true,context);
  }

  function route() {
    const context = routeContext(item);
    return pageHero(context)+`<section class="wrap section route-detail"><img src="${asset(item.photo+'.webp')}" width="720" height="420" alt="${e(item.to)}">
     <div class="route-detail-copy"><h2>${e(t('route'))}</h2>${reference(item)}
      ${item.eur?`<p class="muted">${e(t('priceBasis'))}</p><p>${e(t('priceSources'))}: ${item.refs.map((source,i)=>`<a class="text-link" href="${priceSources[source]}">${e(new URL(priceSources[source]).hostname)}${item.refs.length>1?' '+(i+1):''}</a>`).join(' · ')}</p>`:''}
      ${link(airportPath(airportBy.get(item.airport)),airportLabel(airportBy.get(item.airport)),'text-link')}</div></section>`+
      planner(context)+routeList(routes,true,{...context,id:item.id})+`<section class="wrap section"><h2>${e(t('fleet'))}</h2>${capacity(services[0].vehicleIds,context)}</section>`;
  }

  const content = {
    home, province, airport, route,
    provinces:()=>pageHero()+directory(false), airports:()=>pageHero()+directory(true),
    services:()=>pageHero()+`<section class="wrap section"><h2>${e(t('services'))}</h2>${serviceCards(services)}</section>`+steps(),
    service:()=>pageHero({service:item.id})+planner({service:item.id})+
     `<section class="wrap section"><h2>${e(t('fleet'))}</h2>${capacity(item.vehicleIds,{service:item.id})}</section>`+routeList(routes,true,{service:item.id})+steps(),
    fleet:()=>pageHero()+`<section class="wrap section"><h2>${e(t('capacity'))}</h2>${capacity()}</section>`,
    faq:()=>pageHero()+`<section class="wrap section">${faqList(faqItems)}</section>`+steps()
  }[kind]();

  const graph = [organization];
  if (crumbs.length) graph.push({ '@type':'BreadcrumbList', '@id':canonical+'#breadcrumbs',
    itemListElement:crumbs.map(([path,name],i)=>({ '@type':'ListItem',position:i+1,name,item:absolute(path,lang) })) });
  if (kind === 'faq') graph.push({ '@type':'FAQPage', '@id':canonical, url:canonical, name:title, inLanguage:lang,
    mainEntity:faqItems.map(([name,text])=>({ '@type':'Question',name,acceptedAnswer:{ '@type':'Answer',text } })) });
  if (['home','route','service','province'].includes(kind)||(kind==='airport'&&item.status==='active')) graph.push({
    '@type':'Service', '@id':canonical+'#service', url:canonical,name:title,description,provider:{ '@id':identity },
    areaServed:kind==='province'?{ '@type':'AdministrativeArea',name:item.name }:{ '@type':'Country',name:t('country') }
  });
  const alternate = [...Object.keys(languages).map(code=>[code,absolute(id,code)]),['x-default',absolute(id,'tr')]];
  const share = origin+'/assets/'+(kind==='route'?item.photo+'.webp':'share.jpg');
  const fullTitle = title + ' | Get to Turkey Transfer';
  const ogCode = data => data.og || data.locale.replace('-','_');
  return { canonical, alternate, html:`<!doctype html>
<html lang="${lang}" dir="${rtl?'rtl':'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#122640">
<title>${e(fullTitle)}</title>
<meta name="description" content="${e(description)}">
<link rel="canonical" href="${canonical}">
${alternate.map(([code,href])=>`<link rel="alternate" hreflang="${code}" href="${href}">`).join('\n')}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Get to Turkey Transfer">
<meta property="og:title" content="${e(fullTitle)}">
<meta property="og:description" content="${e(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${share}">
<meta property="og:locale" content="${ogCode(locale)}">
${Object.entries(languages).filter(([code])=>code!==lang).map(([,data])=>`<meta property="og:locale:alternate" content="${ogCode(data)}">`).join('\n')}
<script type="application/ld+json">${json({ '@context':'https://schema.org','@graph':graph })}</script>
<link rel="icon" href="${asset('brand.svg')}" type="image/svg+xml">
${kind==='home'?`<link rel="preload" as="image" type="image/webp" href="${asset('coast-1024.webp')}" imagesrcset="${heroSet}" imagesizes="100vw" fetchpriority="high">`:''}
<link rel="stylesheet" href="${asset('site.css')}">
<script type="module" src="${asset('client.js')}?v=${version}"></script>
</head>
<body>${header}<main id="main" tabindex="-1">${content}</main>${footer}</body>
</html>
` };
}
