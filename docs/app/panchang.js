// Zestseva Panchangam engine — sun & moon positions (Meeus), Lahiri ayanamsa, tithi/nakshatra/yoga/karana,
// sunrise/sunset, Rahu kalam etc., lunar months (Amanta/Purnimanta), solar months (Tamil/Malayalam/Bengali),
// samvatsara, festivals and muhurtham checks. Accuracy: a few minutes — always confirm important muhurthams with a purohit.
// © 2026 Abhiram Upadrashta · Mr Zestaro & Co · MIT
const PJ = (() => {
const R = Math.PI / 180, n360 = x => ((x % 360) + 360) % 360, sin = d => Math.sin(d * R), cos = d => Math.cos(d * R);
const jdOf = ms => ms / 864e5 + 2440587.5;          // ms since epoch (UTC) → Julian Day (UT)
const msOf = jd => (jd - 2440587.5) * 864e5;
function sunLon(jd) { const T = (jd + 0.0008 - 2451545) / 36525, L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M), om = 125.04 - 1934.136 * T;
  return n360(L0 + C - 0.00569 - 0.00478 * sin(om)); }
const MT = [[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],[2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],[2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],[0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],[2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],[2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],[2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537],[4,-1,0,0,520]];
function moonLon(jd) { const T = (jd + 0.0008 - 2451545) / 36525, Lp = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, Mp = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T, E = 1 - 0.002516 * T;
  let s = 0; for (const [d, m, mp, f, c] of MT) s += c * (Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1) * sin(d * D + m * M + mp * Mp + f * F);
  const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T; s += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);
  return n360(Lp + s / 1e6 - 0.00478 * sin(125.04 - 1934.136 * T)); }
const ayan = jd => 23.853 + (jd - 2451545) / 365.25 * 0.0139694;   // Lahiri (Chitrapaksha)
const sid = (lon, jd) => n360(lon - ayan(jd));
const elong = jd => n360(moonLon(jd) - sunLon(jd));
const yogaL = jd => n360(sid(sunLon(jd), jd) + sid(moonLon(jd), jd));
// find when f(jd) (degrees, increasing) reaches target, starting near jd with rate deg/day
function when(f, target, jd, rate) { for (let i = 0; i < 12; i++) { let d = target - f(jd); d = ((d + 540) % 360) - 180; jd += d / rate; if (Math.abs(d) < 1e-5) break; } return jd; }
// NOAA sunrise/sunset (UT ms) for a local calendar date
function sunTimes(y, mo, d, lat, lon) {
  const out = []; for (const rise of [true, false]) { let jd = jdOf(Date.UTC(y, mo, d, 12)) - lon / 360;
    for (let i = 0; i < 3; i++) { const T = (jd - 2451545) / 36525, L = n360(280.46646 + 36000.76983 * T), M = 357.52911 + 35999.05029 * T, e = 0.016708634 - 0.000042037 * T;
      const C = 1.914602 * sin(M) + 0.019993 * sin(2 * M), lam = L + C - 0.00569, eps = 23.439 - 0.013 * T, dec = Math.asin(sin(eps) * sin(lam)) / R;
      const y2 = Math.tan(eps / 2 * R) ** 2, eqt = 4 / R * (y2 * sin(2 * L) - 2 * e * sin(M) + 4 * e * y2 * sin(M) * cos(2 * L) - 0.5 * y2 * y2 * sin(4 * L) - 1.25 * e * e * sin(2 * M));
      const ha = Math.acos(Math.max(-1, Math.min(1, cos(90.833) / (cos(lat) * cos(dec)) - Math.tan(lat * R) * Math.tan(dec * R)))) / R;
      const mins = 720 - 4 * (lon + (rise ? ha : -ha)) - eqt; jd = jdOf(Date.UTC(y, mo, d)) + mins / 1440; }
    out.push(msOf(jd)); } return out; }

const N = {
 tithi: ["Pratipada","Dwitiya","Tritiya","Chaturthi","Panchami","Shashthi","Saptami","Ashtami","Navami","Dashami","Ekadashi","Dwadashi","Trayodashi","Chaturdashi","Purnima","Pratipada","Dwitiya","Tritiya","Chaturthi","Panchami","Shashthi","Saptami","Ashtami","Navami","Dashami","Ekadashi","Dwadashi","Trayodashi","Chaturdashi","Amavasya"],
 tithiTe: ["పాడ్యమి","విదియ","తదియ","చవితి","పంచమి","షష్ఠి","సప్తమి","అష్టమి","నవమి","దశమి","ఏకాదశి","ద్వాదశి","త్రయోదశి","చతుర్దశి","పౌర్ణమి","పాడ్యమి","విదియ","తదియ","చవితి","పంచమి","షష్ఠి","సప్తమి","అష్టమి","నవమి","దశమి","ఏకాదశి","ద్వాదశి","త్రయోదశి","చతుర్దశి","అమావాస్య"],
 nak: ["Ashwini","Bharani","Krittika","Rohini","Mrigashira","Ardra","Punarvasu","Pushya","Ashlesha","Magha","Purva Phalguni","Uttara Phalguni","Hasta","Chitra","Swati","Vishakha","Anuradha","Jyeshtha","Mula","Purva Ashadha","Uttara Ashadha","Shravana","Dhanishta","Shatabhisha","Purva Bhadrapada","Uttara Bhadrapada","Revati"],
 nakTe: ["అశ్విని","భరణి","కృత్తిక","రోహిణి","మృగశిర","ఆర్ద్ర","పునర్వసు","పుష్యమి","ఆశ్లేష","మఖ","పుబ్బ","ఉత్తర","హస్త","చిత్ర","స్వాతి","విశాఖ","అనూరాధ","జ్యేష్ఠ","మూల","పూర్వాషాఢ","ఉత్తరాషాఢ","శ్రవణం","ధనిష్ఠ","శతభిషం","పూర్వాభాద్ర","ఉత్తరాభాద్ర","రేవతి"],
 yoga: ["Vishkambha","Priti","Ayushman","Saubhagya","Shobhana","Atiganda","Sukarma","Dhriti","Shula","Ganda","Vriddhi","Dhruva","Vyaghata","Harshana","Vajra","Siddhi","Vyatipata","Variyan","Parigha","Shiva","Siddha","Sadhya","Shubha","Shukla","Brahma","Indra","Vaidhriti"],
 yogaTe: ["విష్కంభ","ప్రీతి","ఆయుష్మాన్","సౌభాగ్య","శోభన","అతిగండ","సుకర్మ","ధృతి","శూల","గండ","వృద్ధి","ధ్రువ","వ్యాఘాత","హర్షణ","వజ్ర","సిద్ధి","వ్యతీపాత","వరీయాన్","పరిఘ","శివ","సిద్ధ","సాధ్య","శుభ","శుక్ల","బ్రహ్మ","ఐంద్ర","వైధృతి"],
 kar: ["Bava","Balava","Kaulava","Taitila","Gara","Vanija","Vishti","Shakuni","Chatushpada","Naga","Kimstughna"],
 karTe: ["బవ","బాలవ","కౌలవ","తైతిల","గరజి","వణిజ","భద్ర (విష్టి)","శకుని","చతుష్పాద","నాగ","కింస్తుఘ్న"],
 month: ["Chaitra","Vaishakha","Jyeshtha","Ashadha","Shravana","Bhadrapada","Ashwayuja","Kartika","Margashira","Pushya","Magha","Phalguna"],
 monthTe: ["చైత్రం","వైశాఖం","జ్యేష్ఠం","ఆషాఢం","శ్రావణం","భాద్రపదం","ఆశ్వయుజం","కార్తీకం","మార్గశిరం","పుష్యం","మాఘం","ఫాల్గుణం"],
 rasi: ["Mesha","Vrishabha","Mithuna","Karkataka","Simha","Kanya","Tula","Vrischika","Dhanus","Makara","Kumbha","Meena"],
 rasiTe: ["మేషం","వృషభం","మిథునం","కర్కాటకం","సింహం","కన్య","తుల","వృశ్చికం","ధనుస్సు","మకరం","కుంభం","మీనం"],
 vara: ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"], varaTe: ["ఆదివారం","సోమవారం","మంగళవారం","బుధవారం","గురువారం","శుక్రవారం","శనివారం"],
 tamil: ["Chithirai","Vaikasi","Aani","Aadi","Avani","Purattasi","Aippasi","Karthigai","Margazhi","Thai","Maasi","Panguni"],
 mal: ["Medam","Edavam","Mithunam","Karkidakam","Chingam","Kanni","Thulam","Vrischikam","Dhanu","Makaram","Kumbham","Meenam"],
 beng: ["Boishakh","Joishtho","Asharh","Shrabon","Bhadro","Ashwin","Kartik","Ogrohayon","Poush","Magh","Falgun","Choitro"],
 ritu: ["Vasanta","Grishma","Varsha","Sharad","Hemanta","Shishira"], rituTe: ["వసంత","గ్రీష్మ","వర్ష","శరద్","హేమంత","శిశిర"],
 samv: ["Prabhava","Vibhava","Shukla","Pramoduta","Prajotpatti","Angirasa","Shrimukha","Bhava","Yuva","Dhatu","Ishvara","Bahudhanya","Pramathi","Vikrama","Vrisha","Chitrabhanu","Svabhanu","Tarana","Parthiva","Vyaya","Sarvajit","Sarvadhari","Virodhi","Vikriti","Khara","Nandana","Vijaya","Jaya","Manmatha","Durmukhi","Hevilambi","Vilambi","Vikari","Sharvari","Plava","Shubhakrit","Shobhakrit","Krodhi","Vishvavasu","Parabhava","Plavanga","Kilaka","Saumya","Sadharana","Virodhikrit","Paridhavi","Pramadicha","Ananda","Rakshasa","Nala","Pingala","Kalayukti","Siddharthi","Raudri","Durmati","Dundubhi","Rudhirodgari","Raktakshi","Krodhana","Akshaya"],
 samvTe: ["ప్రభవ","విభవ","శుక్ల","ప్రమోదూత","ప్రజోత్పత్తి","ఆంగీరస","శ్రీముఖ","భావ","యువ","ధాత","ఈశ్వర","బహుధాన్య","ప్రమాది","విక్రమ","వృష","చిత్రభాను","స్వభాను","తారణ","పార్థివ","వ్యయ","సర్వజిత్","సర్వధారి","విరోధి","వికృతి","ఖర","నందన","విజయ","జయ","మన్మథ","దుర్ముఖి","హేవిళంబి","విళంబి","వికారి","శార్వరి","ప్లవ","శుభకృత్","శోభకృత్","క్రోధి","విశ్వావసు","పరాభవ","ప్లవంగ","కీలక","సౌమ్య","సాధారణ","విరోధికృత్","పరీధావి","ప్రమాదీచ","ఆనంద","రాక్షస","నల","పింగళ","కాళయుక్తి","సిద్ధార్థి","రౌద్రి","దుర్మతి","దుందుభి","రుధిరోద్గారి","రక్తాక్షి","క్రోధన","అక్షయ"],
};
const CALS = { amanta: "Telugu / Kannada / Marathi — Amanta lunar (Shalivahana Shaka)", purnimanta: "North Indian — Purnimanta lunar (Vikram Samvat)", gujarati: "Gujarati — Amanta lunar (Vikram Samvat, Kartikadi)", tamil: "Tamil — solar (Thiruvalluvar / Shaka)", malayalam: "Malayalam — solar (Kollam era)", bengali: "Bengali / Odia — solar (Bangabda)" };
function newMoonBefore(jd) { const e = elong(jd); return when(elong, 0, jd - e / 12.19, 12.19); }
function lunarMonth(jd) { const nm = newMoonBefore(jd), nn = when(elong, 0, nm + 29.6, 12.19), r1 = Math.floor(sid(sunLon(nm), nm) / 30), r2 = Math.floor(sid(sunLon(nn), nn) / 30); return { idx: (r1 + 1) % 12, adhika: r1 === r2, start: nm, end: nn }; }
const cache = new Map();
// Full panchangam for a local date (y, m 0-11, d) at a place {lat, lon, tz (hours)}
function day(y, m, d, place = { lat: 17.385, lon: 78.4867, tz: 5.5 }, cal = "amanta") {
  const key = [y, m, d, place.lat, place.lon, place.tz, cal].join(); if (cache.has(key)) return cache.get(key);
  const [riseMs, setMs] = sunTimes(y, m, d, place.lat, place.lon), jr = jdOf(riseMs), tzMs = place.tz * 36e5;
  const el = elong(jr), ti = Math.floor(el / 12), tEnd = when(elong, (ti + 1) * 12, jr, 12.19), kshaya = msOf(when(elong, (ti + 2) * 12, tEnd + 0.5, 12.19)) < riseMs + 864e5;
  const ml = sid(moonLon(jr), jr), ni = Math.floor(ml / (360 / 27)), nEnd = when(j => sid(moonLon(j), j), (ni + 1) * 360 / 27, jr, 13.2);
  const yl = yogaL(jr), yi = Math.floor(yl / (360 / 27)), yEnd = when(yogaL, (yi + 1) * 360 / 27, jr, 14.2);
  const kh = Math.floor(el / 6), ki = kh === 0 ? 10 : kh >= 57 ? [7, 8, 9][kh - 57] : (kh - 1) % 7, kEnd = when(elong, (kh + 1) * 6, jr, 12.19);
  const sl = sid(sunLon(jr), jr), srasi = Math.floor(sl / 30), mrasi = Math.floor(ml / 30), lm = lunarMonth(jr), paksha = ti < 15 ? 0 : 1;
  const wd = new Date(Date.UTC(y, m, d)).getUTCDay(), dayLen = setMs - riseMs, part = dayLen / 8;
  const seg = idx => [riseMs + (idx - 1) * part, riseMs + idx * part];
  const shaka = (m <= 3 && lm.idx >= 9) ? y - 79 : y - 78, sIdx = (((shaka - 1946 + 37) % 60) + 60) % 60;
  let monthName, monthTe, monthIdx = lm.idx, era;
  if (cal === "purnimanta") { monthIdx = paksha ? (lm.idx + 1) % 12 : lm.idx; era = "Vikram Samvat " + (shaka + 135); }
  else if (cal === "gujarati") era = "Vikram Samvat " + (lm.idx >= 7 || (m >= 10 && lm.idx < 3) ? shaka + 135 : shaka + 134);
  else if (cal === "tamil") era = "Thiruvalluvar " + (y + (srasi >= 0 && m >= 3 ? 31 : 30));
  else if (cal === "malayalam") era = "Kollam " + (y - (srasi >= 4 && m >= 7 ? 824 : 825));
  else if (cal === "bengali") era = "Bangabda " + (y - (m >= 3 && srasi < 11 ? 593 : 594));
  else era = "Shalivahana Shaka " + shaka;
  monthName = N.month[monthIdx]; monthTe = N.monthTe[monthIdx];
  const solar = cal === "tamil" ? N.tamil[srasi] : cal === "malayalam" ? N.mal[srasi] : cal === "bengali" ? N.beng[srasi] : null;
  const res = { y, m, d, wd, rise: riseMs, set: setMs, tz: place.tz, cal,
    tithi: ti, tithiEnd: msOf(tEnd), kshaya, paksha, nak: ni, nakEnd: msOf(nEnd), yoga: yi, yogaEnd: msOf(yEnd), karana: ki, karanaEnd: msOf(kEnd),
    month: monthIdx, amantaMonth: lm.idx, adhika: lm.adhika, sunRasi: srasi, moonRasi: mrasi, solarMonth: solar, solarIdx: srasi, samvatsara: sIdx, shaka, era,
    ritu: Math.floor(((lm.idx + 12) % 12) / 2), ayana: sl >= 270 || sl < 90 ? "Uttarayana" : "Dakshinayana",
    rahu: seg([8, 2, 7, 5, 6, 4, 3][wd]), yama: seg([5, 4, 3, 2, 1, 7, 6][wd]), gulika: seg([7, 6, 5, 4, 3, 2, 1][wd]),
    abhijit: [riseMs + dayLen / 2 - dayLen / 30, riseMs + dayLen / 2 + dayLen / 30] };
  res.festivals = festivals(res, place, cal); res.muhurtham = muhurtham(res);
  cache.set(key, res); return res;
}
// Tithi number 1–30 used for matching (1–15 Shukla, 16–30 Krishna)
const tnum = p => p.tithi + 1;
function festivals(p, place, cal) {
  const t = tnum(p), M = p.amantaMonth, out = [], add = (en, te) => out.push({ en, te });
  const F = [[0, 1, "Ugadi / Gudi Padwa", "ఉగాది"], [0, 9, "Sri Rama Navami", "శ్రీరామ నవమి"], [0, 15, "Hanuman Jayanti", "హనుమాన్ జయంతి"], [1, 3, "Akshaya Tritiya", "అక్షయ తృతీయ"], [1, 14, "Narasimha Jayanti", "నృసింహ జయంతి"],
    [3, 11, "Tholi Ekadashi", "తొలి ఏకాదశి"], [3, 15, "Guru Purnima", "గురు పూర్ణిమ"], [4, 5, "Naga Panchami", "నాగ పంచమి"], [4, 15, "Raksha Bandhan / Shravana Purnima", "రాఖీ పౌర్ణమి"], [4, 23, "Sri Krishna Janmashtami", "శ్రీ కృష్ణ జన్మాష్టమి"],
    [5, 4, "Vinayaka Chavithi", "వినాయక చవితి"], [5, 30, "Mahalaya Amavasya", "మహాలయ అమావాస్య"], [6, 1, "Navaratri begins", "శరన్నవరాత్రులు ప్రారంభం"], [6, 8, "Durgashtami", "దుర్గాష్టమి"], [6, 10, "Vijaya Dashami (Dasara)", "విజయదశమి"],
    [6, 28, "Dhanteras", "ధన త్రయోదశి"], [6, 29, "Naraka Chaturdashi", "నరక చతుర్దశి"], [6, 30, "Deepavali", "దీపావళి"], [7, 15, "Karthika Purnima", "కార్తీక పౌర్ణమి"], [7, 12, "Ksheerabdi Dwadashi", "క్షీరాబ్ధి ద్వాదశి"],
    [8, 11, "Gita Jayanti", "గీతా జయంతి"], [10, 5, "Vasant Panchami", "వసంత పంచమి"], [10, 7, "Ratha Saptami", "రథ సప్తమి"], [10, 29, "Maha Shivaratri", "మహా శివరాత్రి"], [11, 15, "Holi", "హోళీ"]];
  // tithi at the festival's observance time: r = sunrise, n = noon (madhyahna), s = sunset (pradosha), m = midnight (nishitha)
  const at = (k, off = 0) => { const ms = off * 864e5 + (k === "a" ? p.rise + (p.set - p.rise) * 0.6 : k === "n" ? (p.rise + p.set) / 2 : k === "s" ? p.set : k === "m" ? p.set + (p.rise + 864e5 - p.set) / 2 : p.rise), j = jdOf(ms); return { t: Math.floor(elong(j) / 12) + 1, m: lunarMonth(j).idx }; };
  const MODE = { "Sri Rama Navami": "n", "Vinayaka Chavithi": "n", "Deepavali": "s", "Maha Shivaratri": "m", "Sri Krishna Janmashtami": "m", "Holi": "s", "Dhanteras": "s", "Naraka Chaturdashi": "r", "Ugadi / Gudi Padwa": "r", "Narasimha Jayanti": "s", "Vijaya Dashami (Dasara)": "a" };
  const seen = new Set();
  for (const [mm, tt, en, te] of F) { const mode = MODE[en] || "r", x = mode === "r" ? { t, m: M } : at(mode);
    const prev = mode === "r" ? null : at(mode, -1); if (prev && prev.m === mm && prev.t === tt) continue;
    if ((x.m === mm && x.t === tt) || (mode === "r" && p.kshaya && t % 30 + 1 === tt && (tt === 1 ? (M + 1) % 12 : M) === mm)) { add(en, te); seen.add(en); } }
  // a festival whose tithi starts after sunrise but is observed today (e.g. noon/evening ones) is shown on the observance day only

  if (t === 11 || t === 26) add("Ekadashi", "ఏకాదశి"); if (t === 15 && !out.length) add("Purnima", "పౌర్ణమి"); if (t === 30 && !out.length) add("Amavasya", "అమావాస్య"); if (t === 19) add("Sankashti Chaturthi", "సంకష్టహర చతుర్థి"); if (t === 13 || t === 28) add("Pradosham", "ప్రదోషం");
  if (t === 11 && p.sunRasi === 8) add("Vaikuntha Ekadashi", "వైకుంఠ ఏకాదశి");
  // Sankranti: sun changes sign today
  const prev = day0(p, place, -1); if (prev && prev.sunRasi !== p.sunRasi) { if (p.sunRasi === 9) add("Makara Sankranti", "మకర సంక్రాంతి"); else add(N.rasi[p.sunRasi] + " Sankranti", N.rasiTe[p.sunRasi] + " సంక్రమణం"); }
  return out;
}
function day0(p, place, off) { const dt = new Date(Date.UTC(p.y, p.m, p.d + off)); const [r] = sunTimes(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), place.lat, place.lon); return { sunRasi: Math.floor(sid(sunLon(jdOf(r)), jdOf(r)) / 30) }; }
// Classical guidelines for marriage / house-warming muhurthams (simplified — confirm with a purohit)
const GOOD_NAK = [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26];  // Rohini, Mrigashira, Magha, U.Phalguni, Hasta, Swati, Anuradha, Mula, U.Ashadha, U.Bhadrapada, Revati
function muhurtham(p) {
  const t = tnum(p), bad = [4, 9, 14, 19, 24, 29, 30].includes(t) || (t > 25), monthOk = ![3, 5, 9].includes(p.amantaMonth) && !p.adhika, wdOk = ![2, 6].includes(p.wd);
  const marriage = !bad && monthOk && wdOk && GOOD_NAK.includes(p.nak) && p.yoga !== 26 && p.yoga !== 16;
  const griha = !bad && ![3, 5, 6, 8, 9].includes(p.amantaMonth) && !p.adhika && wdOk && [3, 4, 11, 12, 13, 16, 20, 21, 22, 25, 26].includes(p.nak);
  return { marriage, griha, general: !bad && wdOk };
}
// When does a given tithi (1–30) of an amanta month (0–11) next fall (at aparahna, ~2 pm), for annual shraddha
function nextTithi(tithi, month, from, place, cal, days = 400) {
  for (let i = 0; i < days; i++) { const dt = new Date(from.getTime() + i * 864e5), y = dt.getFullYear(), m = dt.getMonth(), d = dt.getDate();
    const ms = Date.UTC(y, m, d, 14) - place.tz * 36e5, jd = jdOf(ms), tt = Math.floor(elong(jd) / 12) + 1, lm = lunarMonth(jd);
    if (tt === tithi && lm.idx === month && !lm.adhika) return { y, m, d }; } return null; }
function tithiOn(y, m, d, place) { const jd = jdOf(Date.UTC(y, m, d, 14) - place.tz * 36e5); return { tithi: Math.floor(elong(jd) / 12) + 1, month: lunarMonth(jd).idx }; }
return { day, N, CALS, nextTithi, tithiOn, jdOf };
})();
if (typeof module !== "undefined") module.exports = PJ;
