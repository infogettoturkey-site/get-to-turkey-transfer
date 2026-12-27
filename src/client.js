import { getReference, localize, makeQuote, normalize } from './shared.js';

const lang = document.documentElement.lang;
const version = new URL(import.meta.url).searchParams.get('v');
const dataURL = name => new URL(name+'?v='+encodeURIComponent(version),import.meta.url);
const form = document.querySelector('#planner-form');
const directory = document.querySelector('[data-directory]');
const cards = [...document.querySelectorAll('[data-route]')];
const status = document.querySelector('.result-status');
const empty = document.querySelector('.empty-result');
const draftKey = 'gtt-transfer-draft';
const searchKey = 'gtt-transfer-index';
let packRequest;
let indexRequest;
let searchRevision = 0;
let quoteSelections = JSON.stringify(selections());

function readStorage(key) {
  try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
}
function writeStorage(key,value) {
  try { sessionStorage.setItem(key,JSON.stringify(value)); } catch {}
}
async function loadJSON(file) {
  const response = await fetch(dataURL(file));
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
function messages() {
  packRequest ??= loadJSON('i18n/'+lang+'.json').catch(error=>{packRequest=null;throw error});
  return packRequest;
}
function searchIndex() {
  indexRequest ??= (async ()=>{
    const cache = readStorage(searchKey);
    if (cache?.version===version) return cache.data;
    const data = await loadJSON('search-index.json');
    writeStorage(searchKey,{version,data});
    return data;
  })().catch(error=>{indexRequest=null;throw error});
  return indexRequest;
}

function setFilterOptions(data) {
  const province = form.elements.province.value;
  const airport = form.elements.airport;
  for (const option of airport.options) {
    const visible = !province || !option.value || data.airports[option.value]?.serves.includes(province);
    option.hidden = !visible;
    option.disabled = !visible;
  }
  if (airport.selectedOptions[0]?.disabled) airport.value='';
}
function selections() {
  return form ? Object.fromEntries(new FormData(form)) : {};
}
function inferred(values,data) {
  const matchAirport = value => Object.entries(data.airports).find(([code,item])=>
    normalize(code)===normalize(value)||normalize(item.label)===normalize(value))?.[0];
  const airport = values.airport || matchAirport(values.from) || matchAirport(values.to);
  const province = values.province || data.airports[airport]?.province || Object.entries(data.provinces)
    .find(([,item])=>item.aliases.includes(normalize(values.from))||item.aliases.includes(normalize(values.to)))?.[0];
  const [kind,type] = (values.type||'').split(':');
  return { ...values, airport, province, service:kind==='s'?type:'', vehicle:kind==='v'?type:'' };
}

function updateQuotes(pack,data) {
  const values = inferred(selections(),data);
  const airportName = code => data.airports[code]?.label;
  const serviceName = id => id ? pack['s-'+id] : '';
  const vehicleName = id => id ? pack['v-'+id] : '';
  for (const anchor of document.querySelectorAll('[data-quote]')) {
    const { qMode,qFrom,qTo,qProvince,qAirport,qService,qVehicle } = anchor.dataset;
    const base = {from:qFrom,to:qTo,province:qProvince,airport:qAirport,service:qService,vehicle:qVehicle};
    const chosen = qMode==='planner'?{...base,...values}:{...values,...Object.fromEntries(
      Object.entries(base).filter(([,value])=>value!==undefined)
    )};
    if (qMode==='route') {
      chosen.vehicle = values.vehicle || qVehicle;
      chosen.service = values.service || qService;
    }
    if (qMode==='item' && chosen.airport && values.province && data.airports[chosen.airport]?.serves.includes(values.province)) {
      chosen.province=values.province;
    }
    anchor.href=makeQuote(data.config,pack,lang,{
      ...chosen,province:data.provinces[chosen.province]?.name,
      airport:airportName(chosen.airport),service:serviceName(chosen.service),vehicle:vehicleName(chosen.vehicle)
    });
  }
  quoteSelections=JSON.stringify(selections());
}
function updatePrices(pack,data) {
  const requested = form?.elements.currency.value || data.config.defaultCurrency;
  for (const node of document.querySelectorAll('[data-price]')) {
    const price = getReference(data.config,lang,node.dataset.price.split(',').map(Number),requested);
    node.textContent = price.label;
    const rate = node.parentElement.querySelector('[data-rate]');
    if (rate) {
      rate.hidden = !price.converted;
      rate.textContent = price.converted ? localize(pack,'conversion',{date:data.config.ratesDate}) : '';
    }
  }
  for (const note of document.querySelectorAll('[data-currency-note]')) {
    note.hidden = requested==='EUR'||Boolean(data.config.ratesPerEUR[requested]);
  }
}

const matches = (text,term) => !term || term.split(' ').every(word=>text.includes(word));
function filterRoutes(pack,data,moveFocus) {
  const values = selections();
  const from = normalize(values.from);
  const to = normalize(values.to);
  const keys = [from,to,values.province,values.airport,values.type];
  const [kind,type] = (values.type||'').split(':');
  let count = 0;
  for (const card of cards) {
    const route = data.routes[card.dataset.route];
    const airport = data.airports[route.airport];
    card.hidden = !(matches(route.from,from)&&matches(route.to,to)&&
      (!values.province||airport.serves.includes(values.province))&&(!values.airport||route.airport===values.airport)&&
      (!kind||(kind==='s'?route.services:route.vehicles).includes(type)));
    if (!card.hidden) count++;
  }
  if (status) {
    status.textContent = keys.some(Boolean)&&count ? localize(pack,'count',{n:new Intl.NumberFormat(lang).format(count)}) : '';
    empty.hidden = count>0;
    if (moveFocus) document.querySelector('#routes-title')?.focus();
  }
  const priceNote=document.querySelector('[data-route-price-note]');
  if (priceNote) priceNote.hidden=!cards.some(card=>!card.hidden&&card.querySelector('[data-price]'));
}

async function updateForm({ applyFilters=false, moveFocus=false } = {}) {
  const revision = ++searchRevision;
  try {
    const [pack,data] = await Promise.all([messages(),searchIndex()]);
    if (revision!==searchRevision) return;
    setFilterOptions(data);
    updatePrices(pack,data);
    updateQuotes(pack,data);
    if (applyFilters) filterRoutes(pack,data,moveFocus);
  } catch {
    if (revision!==searchRevision) return;
    const error = form.querySelector('#planner-error');
    if (error) error.hidden=false;
    return;
  }
  form.querySelector('#planner-error').hidden=true;
}

function addSuggestions(data) {
  const datalist = document.querySelector('#places');
  if (datalist.children.length) return;
  const candidates = [...Object.values(data.provinces).map(item=>item.name),
    ...Object.values(data.airports).filter(a=>a.status==='active').map(item=>item.label),
    ...Object.values(data.routes).map(item=>item.destination)];
  for (const value of new Set(candidates)) {
    const option = document.createElement('option');
    option.value=value;
    datalist.append(option);
  }
}
if (form) {
  form.querySelector('[type=submit]').disabled=false;
  form.querySelector('[type=reset]').hidden=false;
  let timer;
  form.addEventListener('focusin',()=>{searchIndex().then(data=>{
    addSuggestions(data);
    setFilterOptions(data);
  }).catch(()=>{})});
  form.addEventListener('input',()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>updateForm({applyFilters:true}),120);
  });
  form.addEventListener('change',()=>{
    clearTimeout(timer);
    updateForm({applyFilters:true});
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    clearTimeout(timer);
    updateForm({applyFilters:true,moveFocus:true});
  });
  form.addEventListener('reset',()=>{
    clearTimeout(timer);
    setTimeout(()=>updateForm({applyFilters:true}),0);
  });
  // If the click precedes the input debounce, wait for the quote URL to catch up.
  for (const anchor of document.querySelectorAll('[data-q-mode=planner]')) {
    anchor.addEventListener('click',event=>{
      if (quoteSelections===JSON.stringify(selections())||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
      event.preventDefault();
      Promise.all([messages(),searchIndex()]).then(([pack,data])=>{
        setFilterOptions(data);
        updateQuotes(pack,data);
        location.href=anchor.href;
      }).catch(()=>{form.querySelector('#planner-error').hidden=false});
    });
  }

  const draft = readStorage(draftKey);
  if (draft?.path===location.pathname) {
    try { sessionStorage.removeItem(draftKey); } catch {}
    for (const [name,value] of Object.entries(draft.values)) {
      if (form.elements[name]) form.elements[name].value=value;
    }
    updateForm({applyFilters:true});
  }
  document.addEventListener('click',event=>{
    const link = event.target.closest('[data-language]');
    if (!link || link.getAttribute('aria-current')==='page'||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
    writeStorage(draftKey,{path:new URL(link.href).pathname,values:selections()});
  });
}

if (directory) {
  const input = directory.querySelector('input');
  const directoryStatus = directory.querySelector('.directory-status');
  directory.querySelector('.directory-search').hidden=false;
  let revision=0;
  input.addEventListener('input',async ()=>{
    const seq=++revision;
    try {
      const [pack,data]=await Promise.all([messages(),searchIndex()]);
      if (seq!==revision) return;
      directoryStatus.textContent='';
      const term=normalize(input.value);
      const records=data[directory.dataset.directory];
      for (const group of directory.querySelectorAll('[data-entry-group]')) {
        const entries=[...group.querySelectorAll('[data-entry]')];
        for (const entry of entries) entry.hidden=!matches(records[entry.dataset.entry].terms,term);
        group.hidden=entries.every(entry=>entry.hidden);
      }
      if ([...directory.querySelectorAll('[data-entry-group]')].every(group=>group.hidden)) {
        directoryStatus.textContent=pack.noEntries;
      }
    } catch {
      if (seq===revision) directoryStatus.textContent=directory.dataset.error;
    }
  });
}

for (const menu of document.querySelectorAll('.language,.mobile-menu')) {
  menu.addEventListener('keydown',event=>{
    if (event.key==='Escape'&&menu.open) {
      menu.open=false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click',event=>{
    if (menu.open&&!menu.contains(event.target)) menu.open=false;
  });
}
