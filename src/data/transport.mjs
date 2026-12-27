const regions = {
  marmara: '10 Balıkesir|11 Bilecik|16 Bursa|17 Çanakkale|22 Edirne|34 İstanbul|39 Kırklareli|41 Kocaeli|54 Sakarya|59 Tekirdağ|77 Yalova',
  aegean: '03 Afyonkarahisar|09 Aydın|20 Denizli|35 İzmir|43 Kütahya|45 Manisa|48 Muğla|64 Uşak',
  mediterranean: '01 Adana|07 Antalya|15 Burdur|31 Hatay|32 Isparta|33 Mersin|46 Kahramanmaraş|80 Osmaniye',
  central: '06 Ankara|18 Çankırı|26 Eskişehir|38 Kayseri|40 Kırşehir|42 Konya|50 Nevşehir|51 Niğde|58 Sivas|66 Yozgat|68 Aksaray|70 Karaman|71 Kırıkkale',
  blacksea: '05 Amasya|08 Artvin|14 Bolu|19 Çorum|28 Giresun|29 Gümüşhane|37 Kastamonu|52 Ordu|53 Rize|55 Samsun|57 Sinop|60 Tokat|61 Trabzon|67 Zonguldak|69 Bayburt|74 Bartın|78 Karabük|81 Düzce',
  eastern: '04 Ağrı|12 Bingöl|13 Bitlis|23 Elazığ|24 Erzincan|25 Erzurum|30 Hakkâri|36 Kars|44 Malatya|49 Muş|62 Tunceli|65 Van|75 Ardahan|76 Iğdır',
  southeastern: '02 Adıyaman|21 Diyarbakır|27 Gaziantep|47 Mardin|56 Siirt|63 Şanlıurfa|72 Batman|73 Şırnak|79 Kilis'
};
export const provinces = Object.entries(regions).flatMap(([region, rows]) => rows.split('|').map(row => ({
  code: row.slice(0, 2), name: row.slice(3), region
}))).sort((a, b) => a.code.localeCompare(b.code));

export const airportSource = {
  period: '2026-11', label: 'DHMİ · 2026/11',
  url: 'https://www.dhmi.gov.tr/Sayfalar/Istatistikler.aspx',
  workbook: 'https://www.dhmi.gov.tr/Lists/Istatislikler/Attachments/445/T%C3%9CM%C3%9C.xlsx'
};

// IATA | host province | airport name | pickup area | pickup note | other provinces served
const airportRows = `
IST|34|İstanbul|Arnavutköy|metro
SAW|34|Sabiha Gökçen|Pendik|metro
ESB|06|Ankara Esenboğa|Akyurt|standard
ADB|35|İzmir Adnan Menderes|Gaziemir|metro
AYT|07|Antalya|Muratpaşa|resort
GZP|07|Gazipaşa-Alanya|Gazipaşa / Alanya|resort
DLM|48|Dalaman|Dalaman / Fethiye / Marmaris|resort
BJV|48|Milas-Bodrum|Milas / Bodrum|resort
COV|33|Çukurova|Tarsus / Adana / Mersin|regional|01
TZX|61|Trabzon|Ortahisar|standard
ERZ|25|Erzurum|Aziziye / Palandöken|resort
GZT|27|Gaziantep|Oğuzeli|standard
ADF|02|Adıyaman|Adıyaman|standard
AJI|04|Ağrı Ahmed-i Hani|Ağrı|standard
MZH|05|Amasya Merzifon|Merzifon|regional|19
EDO|10|Balıkesir Koca Seyit|Edremit / Ayvalık|resort
BAL|72|Batman|Batman|standard
BGG|12|Bingöl|Çeltiksuyu|closed
YEI|16|Bursa Yenişehir|Yenişehir|limited
CKZ|17|Çanakkale|Çanakkale|standard
DNZ|20|Denizli Çardak|Çardak / Pamukkale|regional
DIY|21|Diyarbakır|Bağlar|standard
EZS|23|Elazığ|Elazığ|standard
ERC|24|Erzincan Yıldırım Akbulut|Erzincan|standard
AOE|26|Eskişehir Hasan Polatkan|Tepebaşı|limited
YKO|30|Hakkâri Yüksekova Selahaddin Eyyubi|Yüksekova|closed
HTY|31|Hatay|Antakya / İskenderun|regional
IGD|76|Iğdır Şehit Bülent Aydın|Iğdır|standard
ISE|32|Isparta Süleyman Demirel|Keçiborlu / Isparta|regional|15
KCM|46|Kahramanmaraş|Dulkadiroğlu|standard
NAV|50|Kapadokya|Gülşehir / Göreme / Ürgüp|resort
KSY|36|Kars Harakani|Kars / Sarıkamış|resort
KFS|37|Kastamonu|Uzunyazı|standard
ASR|38|Kayseri|Kocasinan / Erciyes / Göreme|regional|50
KCO|41|Kocaeli Cengiz Topel|Kartepe|limited|54
KYA|42|Konya|Selçuklu|standard
MLX|44|Malatya|Akçadağ|standard
MQM|47|Mardin Prof. Dr. Aziz Sancar|Kızıltepe / Artuklu|regional
MSR|49|Muş Sultan Alparslan|Muş|regional|13
OGU|52|Ordu-Giresun|Gülyalı / Ordu / Giresun|regional|28
RZV|53|Rize-Artvin|Pazar / Rize / Hopa|regional|08
SZF|55|Samsun Çarşamba|Çarşamba / Samsun|regional
SXZ|56|Siirt|Pınarca / Siirt|limited
NOP|57|Sinop|Sinop|standard
VAS|58|Sivas Nuri Demirağ|Yazıbaşı / Sivas|standard
GNY|63|Şanlıurfa GAP|Haliliye / Göbeklitepe|regional
NKT|73|Şırnak Şerafettin Elçi|Cizre / Şırnak|regional
TEQ|59|Tekirdağ Çorlu Atatürk|Çorlu / Tekirdağ|limited
TJK|60|Tokat|Tokat|standard
VAN|65|Van Ferit Melen|Edremit / Van|standard
KZR|43|Zafer|Altıntaş / Kütahya / Afyonkarahisar / Uşak|limited|03,64
ONQ|67|Zonguldak Çaycuma|Çaycuma / Zonguldak / Bartın|regional|74
`.trim();
export const airports = airportRows.split('\n').map(row => {
  const [code, province, name, area, note, extra = ''] = row.split('|');
  return { code, province, name, area, note, serves: [province, ...extra.split(',').filter(Boolean)],
    status: note === 'closed' ? 'suspended' : 'active' };
});

export const vehicles = [
  ['yellow','taxi',[1,4],[1,2]], ['turquoise','taxi',[1,4],[1,3]], ['luxury','taxi',[1,4],[1,3]],
  ['sedan','car',[1,3],[1,2]], ['van','van',[1,6],[1,5]], ['vito','van',[1,6],[1,6]],
  ['sprinter','bus',[10,16],[8,14]], ['midibus','bus',[17,30],[12,25]], ['coach','bus',[31,50],[25,45]]
].map(([id, icon, seats, bags]) => ({ id, icon, seats, bags }));

export const services = [
  ['airport','plane',['sedan','van','vito','sprinter']], ['shuttle','bus',['van','sprinter','midibus']],
  ['taxi','taxi',['yellow','turquoise','luxury']], ['intercity','route',['sedan','van','vito','sprinter','coach']],
  ['hourly','clock',['sedan','van','vito']], ['daily','calendar',['sedan','van','vito','sprinter']],
  ['vip','star',['vito','luxury','sprinter']], ['group','users',['sprinter','midibus','coach']],
  ['hotel','hotel',['sedan','van','vito','sprinter']], ['port','anchor',['sedan','van','sprinter']],
  ['fair','calendar',['vito','sprinter','midibus','coach']], ['hospital','cross',['sedan','van','vito']],
  ['event','users',['vito','sprinter','midibus','coach']]
].map(([id, icon, vehicleIds]) => ({ id, icon, vehicleIds }));

export const priceSources = {
  istanbul: 'https://istanbulrides.com/faq/',
  antalya: 'https://www.sootransfer.com/en/topics/antalya-transfer-prices-in-eur/',
  antalyaCity: 'https://istanbulrides.com/'
};
export const routes = [
  { id:'ist-taksim', airport:'IST', to:'Taksim', photo:'istanbul', eur:[45,55], refs:['istanbul'], aliases:['Beyoğlu','Таксим','تقسيم'] },
  { id:'ayt-belek', airport:'AYT', to:'Belek', photo:'antalya', eur:[35,45], refs:['antalya'], aliases:['Белек','بيليك'] },
  { id:'nav-goreme', airport:'NAV', to:'Göreme', photo:'cappadocia', eur:null, refs:[], aliases:['Kapadokya','Cappadocia','Каппадокия','كابادوكيا'] },
  { id:'saw-kadikoy', airport:'SAW', to:'Kadıköy', photo:'istanbul', eur:null, refs:[], aliases:['Кадыкёй','كاديكوي'] },
  { id:'ayt-lara', airport:'AYT', to:'Lara', photo:'antalya', eur:[29,35], refs:['antalya','antalyaCity'], aliases:['Лара','لارا'] },
  { id:'dlm-fethiye', airport:'DLM', to:'Fethiye', photo:'fethiye', eur:null, refs:[], aliases:['Фетхие','فتحية'] }
];
export const provinceAliases = {
  '34':['Istanbul','Стамбул','إسطنبول'], '07':['Antalya','Анталья','أنطاليا'],
  '06':['Ankara','Анкара','أنقرة'], '35':['Izmir','Измир','إزمير'],
  '50':['Cappadocia','Kapadokya','Capadocia','Kappadokien','Cappadoce','Каппадокия','كابادوكيا'],
  '48':['Mugla','Мугла','موغلا'], '61':['Trabzon','Трабзон','طرابزون'],
  '33':['Mersin','Мерсин','مرسين'], '01':['Adana','Адана','أضنة']
};
