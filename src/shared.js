export const languages = {
  tr: { name:'Türkçe', locale:'tr-TR' }, en: { name:'English', locale:'en-GB' },
  de: { name:'Deutsch', locale:'de-DE' }, ru: { name:'Русский', locale:'ru-RU' },
  ar: { name:'العربية', locale:'ar', og:'ar_SA', dir:'rtl' }, fr: { name:'Français', locale:'fr-FR' },
  es: { name:'Español', locale:'es-ES' }
};
export const currencies = ['EUR','TRY','USD'];
export const localize = (pack, key, values = {}) => pack[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
export const normalize = value => String(value ?? '').toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu,'').replaceAll('ı','i').replaceAll('ё','е').replace(/[أإآ]/g,'ا')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim();

export function makeQuote(config, pack, lang, details = {}) {
  const currency = details.currency || config.defaultCurrency;
  const lines = ['from','to','province','airport','service','vehicle']
    .filter(key => details[key]).map(key => `${pack[key]}: ${details[key]}`);
  const message = [pack.greeting, ...lines, `${pack.currency}: ${currency}`, `${pack.lang}: ${languages[lang].name} (${lang.toUpperCase()})`];
  return `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(message.join('\n'))}`;
}

export function getReference(config, lang, range, requestedCurrency = config.defaultCurrency) {
  if (!range) return null;
  const currency = config.ratesPerEUR[requestedCurrency] ? requestedCurrency : 'EUR';
  const rate = config.ratesPerEUR[currency];
  const format = new Intl.NumberFormat(languages[lang].locale, { style:'currency', currency, maximumFractionDigits:0 });
  return { label:format.formatRange(range[0]*rate,range[1]*rate), currency, converted:currency !== 'EUR' };
}
