import { atlas } from './atlas-data.mjs';

// The Japanese country names come from the local runtime. All other labels
// travel with the app; no locale, coordinates or address is sent to a service.
const names = new Intl.DisplayNames('ja', { type: 'region' });
export const countries = Object.entries(atlas)
  .map(([code, [english]]) => ({
    code,
    name: names.of(code),
    english,
  }))
  .sort((a, b) => a.name.localeCompare(b.name, 'ja'));

const labels = new Map();
export function regions(country) {
  if (!Object.hasOwn(atlas, country) || !atlas[country][1]) return [];
  if (!labels.has(country)) {
    const rows = atlas[country][1].split('|').map((pair) => {
      const space = pair.indexOf(' ');
      return { code: pair.slice(0, space), name: pair.slice(space + 1) };
    });
    if (country !== 'JP') rows.sort((a, b) => a.name.localeCompare(b.name, 'en'));
    labels.set(country, rows);
  }
  return labels.get(country);
}

// Art direction only. Each country gets a starting motif. A regional setting
// can change either the terrain or the seasonal palette independently.
function invert(groups) {
  const table = new Map();
  for (const [setting, places] of Object.entries(groups)) {
    for (const key of places.trim().split(/\s+/)) table.set(key, setting);
  }
  return table;
}

const scenes = invert({
  coast: `AL AS AU AX BM BZ CA CL CY DK ES FK FO GG GI GR HR IE IM IS JE KR LB MC ME MT NF NO NZ PA PM PT TR ZA
    JP-04 JP-12 JP-14 JP-17 JP-18 JP-22 JP-24 JP-28 JP-30 JP-32 JP-34 JP-35 JP-37 JP-38 JP-39 JP-42 JP-45 JP-46
    US-CA US-CT US-DE US-FL US-MA US-MD US-ME US-NC US-NJ US-OR US-RI US-SC
    CA-BC CA-NB CA-NL CA-NS CA-PE GB-CON GB-DEV GB-DOR GB-ESX GB-IOW GB-PEM GB-POR
    FR-BRE FR-NOR FR-PAC DE-SH DE-MV IT-42 IT-57 IT-72 IT-75 IT-78 NL-ZE SE-O
    BR-AL BR-BA BR-CE BR-ES BR-PB BR-PE BR-RJ BR-RN BR-SC BR-SE AR-U
    CN-FJ CN-GD CN-LN CN-SD CN-ZJ KR-26 KR-28 KR-46 TW-HUA TW-KEE TW-KHH TW-TTT
    IN-AP IN-GA IN-GJ IN-KL IN-OD IN-PY IN-TN VN-13 VN-34 TH-20 TH-21 TH-81 AE-FU
    MX-BCN MX-BCS MX-GRO MX-ROO MX-VER EG-ALX EG-BA KE-14 KE-19 KE-28 ZA-EC ZA-KZN
    RU-PRI RU-SAK TR-07 TR-17 TR-35 UA-51`,
  island: `AG AI AW BB BL BQ BS CC CK CU CV CW CX DM DO FJ FM GD GP GU HT ID IO JM KI KM KN KY LC LK MF MH MP MQ MS MU MV NC NR NU PF PH PN PR PW RE SB SC SH ST SX TC TK TL TO TT TV UM VC VG VI VU WF WS YT
    JP-47 US-AS US-GU US-HI US-MP US-PR US-UM US-VI NZ-CIT GB-IOS
    FR-20R FR-971 FR-972 FR-974 FR-976 FR-BL FR-CP FR-MF FR-NC FR-PF FR-WF
    ES-CN ES-IB IT-82 IT-88 PT-20 PT-30 NL-AW NL-BQ1 NL-BQ2 NL-BQ3 NL-CW NL-SX
    GR-F GR-K GR-L GR-M IN-AN IN-LD CN-HI KR-49 TW-KIN TW-LIE TW-PEN TH-83
    EC-W VE-O MY-07 MY-15 TZ-06 TZ-07 TZ-10 TZ-11`,
  mountain: `AD AF AM AT AZ BA BO BT CH CO EC ET GE KG LS MK NP PE SK TJ TW
    JP-03 JP-06 JP-09 JP-10 JP-16 JP-19 JP-20 JP-21 JP-43 JP-44
    US-CO US-ID US-MT US-UT US-WV US-WY CA-AB AR-A AR-J AR-M AR-Q AR-R AR-Y AR-Z BR-MG
    AU-TAS NZ-OTA NZ-TKI NZ-WTC FR-ARA ES-AR ES-AS DE-BY IT-21 IT-23 IT-32 GB-SCT GB-HLD GB-WLS
    CN-GZ CN-SC CN-XZ CN-YN KR-42 TW-NAN ID-PE ID-SB
    IN-AR IN-HP IN-JK IN-LA IN-SK IN-UK PK-GB PK-JK TH-50 VN-02
    RU-AL RU-ALT RU-KAM EC-H EC-P EC-X GR-D KE-36 TZ-09 PL-12 UA-21`,
  forest: `BN BY CF CM CR EE GA GF GN GQ GW GY HN KP LR LV MG MY PG RU SE SI SL SR
    JP-02 JP-05 JP-29 JP-36 US-AR US-NH US-PA US-VT US-WA US-WI CA-QC CA-YT
    GB-PKN FI-05 DE-BW SE-AC NZ-TAS BR-AC BR-AM BR-AP BR-PA BR-RO AR-N
    CN-HL CN-JL CN-GX ID-KA ID-KB ID-KI ID-KT ID-KU ID-SM ID-SU MY-12 MY-13
    IN-CG IN-JH IN-MZ IN-NL EC-D EC-N EC-Y PE-AMA PE-MDD PE-UCA VE-Z MX-CHP FR-973 CL-AR`,
  city: `HK MO SG US VA
    JP-13 JP-23 JP-27 JP-40 US-DC US-IL US-NY
    AU-ACT AU-VIC NZ-AUK NZ-WGN BR-DF BR-SP AR-C CL-RM MX-CMX PE-LMA VE-A ZA-GP
    GB-LND GB-WSM GB-GLG GB-EDH GB-MAN GB-BIR DE-BE DE-HH FR-IDF FR-75C IT-62 ES-MD
    PT-11 NO-03 DK-101 DK-84 SE-AB FI-18 AT-9 CH-BS RU-MOW RU-SPE UA-30 TR-06 TR-34
    CN-BJ CN-SH CN-HK CN-MO CN-TJ KR-11 KR-27 TW-TPE TW-NWT TW-TXG
    IN-DL IN-CH IN-MH PK-IS ID-JK PH-00 MY-14 MY-16 TH-10 VN-HN VN-SG
    AE-DU EG-C SA-01 KE-30 TZ-02`,
  village: `BE BG CZ GB IL IT LI LU MD PS RO SM
    JP-26 JP-33 US-KY US-TN GB-HEF GB-OXF GB-SOM FR-BFC IT-55 ES-GA CH-AI
    AR-T TW-MIA ID-YO KR-47 IN-MN NZ-NSN`,
  desert: `AE BH DJ DZ EG EH IQ IR JO KW LY MA ML MR NA NE OM QA SA SD SO SY TM TN UZ YE
    JP-31 US-AZ US-NM US-NV AU-SA AU-WA CL-AN CL-AP CL-AT CL-TA AR-F
    CN-GS CN-NX CN-XJ IN-RJ PK-BA ZA-NC MX-CHH MX-SON PE-ICA`,
  savanna: `AO BF BW ER KE KZ MN NG SN SS SZ TD TZ ZM ZW
    US-TX US-OK AU-NT ZA-LP ZA-MP ZA-NW BR-TO BR-GO CN-NM IN-MP ID-NT`,
  river: `BD BR CD CG CN GM IN KH LA MM MZ PK PY RS TH VE VN
    JP-11 US-AL US-LA US-MO US-MS US-OH FR-CVL FR-PDL DE-NW DE-HB NL-ZH
    BR-MS AR-E AR-W RU-AMU RU-AST RU-SAM CN-CQ CN-HB IN-AS IN-UP IN-WB
    VN-44 ID-KS ID-JA PE-LOR EG-ASN EG-LX VE-Y`,
  polar: `AQ BV GL GS HM SJ TF US-AK CA-NT CA-NU NO-21 NO-22 SE-BD FI-10 RU-CHU RU-MUR RU-YAN FR-TF`,
  fields: `AR BJ CI DE FR GH GT HU JP LT MX NL PL SV TG UA UY
    JP-01 JP-08 JP-15 JP-41 US-GA US-IA US-IN US-KS US-ND US-NE US-SD US-VA CA-SK
    NZ-CAN NZ-HKB NZ-WKO AR-B AR-L AR-S BR-PR BR-RS ZA-FS GB-CAM GB-NFK FR-GES
    DE-NI IT-45 IT-52 ES-CL ES-CM NL-FL SE-M KR-44 KR-45 TW-CHA TW-YUN
    CN-AH CN-HA CN-HE IN-BR IN-HR IN-PB PK-PB NP-P2 TH-14`,
  lake: `BI FI MW NI RW UG
    JP-07 JP-25 US-MI US-MN CA-MB CA-ON CH-GE CH-LU CH-ZH IT-25 PL-28 NO-34
    RU-BU RU-IRK RU-KR CN-HN CN-JX CN-QH CL-LL PE-PUN KE-17 TZ-18`,
});

const climates = invert({
  south: `AQ AR AU BV CL FK GS HM LS NF NZ PY TF UY ZA
    AR-V BR-PR BR-RS BR-SC BR-SP FR-TF`,
  'monsoon-north': `AG AI AW BB BD BF BJ BL BM BQ BS BZ CI CR CU CV CW DM DO ER GD GH GM GN GP GT GU GW HN HT IN JM KH KN KY LA LC LR MF MM MP MQ MS MX NG NI PA PH PR SD SL SN SS SV SX TC TD TG TH TT TW UM VC VE VG VI VN
    JP-47 US-FL US-HI US-GU US-MP US-PR US-VI US-UM CN-GD CN-GX CN-HI CN-HK CN-MO
    FR-971 FR-972 FR-BL FR-MF NL-AW NL-BQ1 NL-BQ2 NL-BQ3 NL-CW NL-SX HK MO
    CO-ATL`,
  'monsoon-south': `AO AS BO BR BW CC CK CX FJ ID KM MG MU MW MZ NA NC NU PE PF PG RE SB SZ TL TO TV TZ VU WF WS YT ZM ZW
    AU-NT AU-QLD US-AS FR-974 FR-976 FR-NC FR-PF FR-WF`,
  equatorial: `BN CD CF CG CM CO EC FM GA GF GQ GY IO KE KI LK MH MV MY NR PW RW SG SO SR ST TK UG BI
    BR-AM BR-AP BR-PA BR-RR FR-973 ID-KA ID-KB ID-KI ID-KU ID-SM ID-SU PE-LOR`,
  north: `IN-HP IN-JK IN-LA IN-SK IN-UK MX-BCN MX-CHH MX-SON`,
});

export function profile(country, region = '') {
  const key = country + '-' + region;
  return {
    scene: scenes.get(key) ?? scenes.get(country) ?? 'lake',
    climate: climates.get(key) ?? climates.get(country) ?? 'north',
  };
}
