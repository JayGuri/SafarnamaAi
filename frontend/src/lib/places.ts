// Cities and regions people commonly travel from and to, so the planner can suggest names and the globe can
// answer at once, without a network call or an account. Anything not listed is looked up through /api/places.

export type City = { name: string; country: string; lat: number; lng: number };

const DATA = `India|Mumbai,19.08,72.88|Delhi,28.61,77.21|Bengaluru,12.97,77.59|Hyderabad,17.39,78.49|Chennai,13.08,80.27|Kolkata,22.57,88.36|Pune,18.52,73.86|Ahmedabad,23.02,72.57|Surat,21.17,72.83|Vadodara,22.31,73.18|Indore,22.72,75.86|Bhopal,23.26,77.41|Nagpur,21.15,79.09|Lucknow,26.85,80.95|Kanpur,26.45,80.33|Patna,25.59,85.14|Ranchi,23.34,85.31|Bhubaneswar,20.3,85.82|Puri,19.81,85.83|Guwahati,26.14,91.74|Shillong,25.58,91.89|Kohima,25.67,94.11|Gangtok,27.33,88.61|Darjeeling,27.04,88.26|Jaipur,26.91,75.79|Udaipur,24.59,73.71|Jodhpur,26.24,73.02|Jaisalmer,26.92,70.91|Pushkar,26.49,74.55|Goa,15.49,73.83|Hampi,15.34,76.46|Mysuru,12.3,76.64|Coorg,12.42,75.74|Gokarna,14.55,74.32|Kochi,9.93,76.27|Munnar,10.09,77.06|Alappuzha,9.5,76.34|Varkala,8.74,76.72|Thiruvananthapuram,8.52,76.94|Wayanad,11.69,76.13|Ooty,11.41,76.7|Kodaikanal,10.24,77.49|Madurai,9.93,78.12|Rameswaram,9.29,79.31|Puducherry,11.94,79.81|Mahabalipuram,12.62,80.19|Tirupati,13.63,79.42|Visakhapatnam,17.69,83.22|Port Blair,11.62,92.73|Havelock Island,12.02,93.0|Varanasi,25.32,82.97|Prayagraj,25.44,81.85|Ayodhya,26.8,82.2|Agra,27.18,78.01|Khajuraho,24.83,79.92|Amritsar,31.63,74.87|Chandigarh,30.73,76.78|Shimla,31.1,77.17|Manali,32.24,77.19|Dharamshala,32.22,76.32|Kasol,32.01,77.31|Spiti Valley,32.25,78.03|Rishikesh,30.09,78.27|Haridwar,29.95,78.16|Dehradun,30.32,78.03|Mussoorie,30.46,78.07|Nainital,29.38,79.46|Auli,30.53,79.57|Srinagar,34.08,74.8|Gulmarg,34.05,74.38|Leh,34.15,77.58|Jammu,32.73,74.86|Rann of Kutch,23.83,69.65|Dwarka,22.24,68.97|Lonavala,18.75,73.41|Mahabaleshwar,17.92,73.66|Nashik,19.99,73.79|Aurangabad,19.88,75.34|Alibag,18.64,72.87
Nepal|Kathmandu,27.72,85.32|Pokhara,28.21,83.99
Bhutan|Thimphu,27.47,89.64|Paro,27.43,89.42
Sri Lanka|Colombo,6.93,79.86|Kandy,7.29,80.64|Ella,6.87,81.05|Galle,6.03,80.22
Maldives|Malé,4.18,73.51
Thailand|Bangkok,13.76,100.5|Chiang Mai,18.79,98.99|Phuket,7.89,98.4|Krabi,8.09,98.91
Vietnam|Hanoi,21.03,105.85|Da Nang,16.05,108.2|Hoi An,15.88,108.34|Ho Chi Minh City,10.82,106.63
Cambodia|Siem Reap,13.36,103.86
Laos|Luang Prabang,19.89,102.13
Singapore|Singapore,1.35,103.82
Malaysia|Kuala Lumpur,3.14,101.69|Langkawi,6.35,99.8|Penang,5.41,100.33
Indonesia|Bali,-8.41,115.19|Ubud,-8.51,115.26|Jakarta,-6.21,106.85|Yogyakarta,-7.8,110.37
Philippines|Manila,14.6,120.98|El Nido,11.2,119.42
Japan|Tokyo,35.68,139.69|Kyoto,35.01,135.77|Osaka,34.69,135.5|Hiroshima,34.39,132.46|Sapporo,43.06,141.35
South Korea|Seoul,37.57,126.98|Busan,35.18,129.08|Jeju,33.5,126.53
China|Beijing,39.9,116.41|Shanghai,31.23,121.47|Hong Kong,22.32,114.17
Taiwan|Taipei,25.03,121.57
United Arab Emirates|Dubai,25.2,55.27|Abu Dhabi,24.45,54.38
Oman|Muscat,23.59,58.41
Qatar|Doha,25.29,51.53
Jordan|Petra,30.33,35.44|Amman,31.95,35.93
Turkey|Istanbul,41.01,28.98|Cappadocia,38.64,34.83|Antalya,36.9,30.71
Georgia|Tbilisi,41.72,44.79
Azerbaijan|Baku,40.41,49.87
Kazakhstan|Almaty,43.22,76.85
Uzbekistan|Samarkand,39.65,66.96|Tashkent,41.3,69.24
Egypt|Cairo,30.04,31.24|Luxor,25.69,32.64
Morocco|Marrakesh,31.63,-7.99|Fes,34.03,-5.0
Kenya|Nairobi,-1.29,36.82
Tanzania|Zanzibar,-6.17,39.2|Arusha,-3.39,36.68
South Africa|Cape Town,-33.92,18.42|Johannesburg,-26.2,28.05
Mauritius|Port Louis,-20.16,57.5
Seychelles|Victoria,-4.62,55.45
United Kingdom|London,51.51,-0.13|Edinburgh,55.95,-3.19|Manchester,53.48,-2.24
Ireland|Dublin,53.35,-6.26
France|Paris,48.86,2.35|Nice,43.7,7.27|Lyon,45.76,4.84
Spain|Barcelona,41.39,2.17|Madrid,40.42,-3.7|Seville,37.39,-5.98
Portugal|Lisbon,38.72,-9.14|Porto,41.15,-8.61
Italy|Rome,41.9,12.5|Florence,43.77,11.26|Venice,45.44,12.32|Milan,45.46,9.19|Naples,40.85,14.27
Greece|Athens,37.98,23.73|Santorini,36.39,25.46
Croatia|Dubrovnik,42.65,18.09|Split,43.51,16.44
Switzerland|Zurich,47.38,8.54|Interlaken,46.69,7.86|Zermatt,46.02,7.75
Austria|Vienna,48.21,16.37|Salzburg,47.81,13.06
Germany|Berlin,52.52,13.41|Munich,48.14,11.58|Frankfurt,50.11,8.68
Netherlands|Amsterdam,52.37,4.9
Belgium|Brussels,50.85,4.35
Czechia|Prague,50.08,14.44
Hungary|Budapest,47.5,19.04
Poland|Kraków,50.06,19.94
Denmark|Copenhagen,55.68,12.57
Sweden|Stockholm,59.33,18.07
Norway|Oslo,59.91,10.75|Bergen,60.39,5.32|Tromsø,69.65,18.96
Finland|Helsinki,60.17,24.94
Iceland|Reykjavík,64.15,-21.94
United States|New York,40.71,-74.01|San Francisco,37.77,-122.42|Los Angeles,34.05,-118.24|Las Vegas,36.17,-115.14|Chicago,41.88,-87.63|Miami,25.76,-80.19|Seattle,47.61,-122.33|Honolulu,21.31,-157.86
Canada|Toronto,43.65,-79.38|Vancouver,49.28,-123.12|Banff,51.18,-115.57|Montreal,45.5,-73.57
Mexico|Mexico City,19.43,-99.13|Oaxaca,17.07,-96.73|Cancún,21.16,-86.85
Cuba|Havana,23.11,-82.37
Costa Rica|San José,9.93,-84.08
Colombia|Cartagena,10.39,-75.48|Bogotá,4.71,-74.07
Peru|Cusco,-13.53,-71.97|Lima,-12.05,-77.04
Bolivia|Uyuni,-20.46,-66.82
Brazil|Rio de Janeiro,-22.91,-43.17|São Paulo,-23.55,-46.63
Argentina|Buenos Aires,-34.6,-58.38|El Calafate,-50.34,-72.26
Chile|Santiago,-33.45,-70.67
Australia|Sydney,-33.87,151.21|Melbourne,-37.81,144.96|Cairns,-16.92,145.77|Perth,-31.95,115.86
New Zealand|Auckland,-36.85,174.76|Queenstown,-45.03,168.66
Fiji|Nadi,-17.8,177.42`;

export const CITIES: City[] = DATA.split("\n").flatMap((line) => {
  const [country, ...rows] = line.split("|");
  return rows.map((r) => {
    const [name, lat, lng] = r.split(",");
    return { name, country, lat: Number(lat), lng: Number(lng) };
  });
});

const fold = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").replace(/ø/g, "o").trim().toLowerCase();
const ALIAS: Record<string, string> = {
  bombay: "mumbai", bangalore: "bengaluru", calcutta: "kolkata", madras: "chennai", "new delhi": "delhi", pondicherry: "puducherry", mysore: "mysuru",
  cochin: "kochi", alleppey: "alappuzha", trivandrum: "thiruvananthapuram", benaras: "varanasi", kashi: "varanasi", allahabad: "prayagraj", saigon: "ho chi minh city",
  ladakh: "leh", nyc: "new york", "panaji": "goa", "swaraj dweep": "havelock island",
};
const BY_NAME = new Map(CITIES.map((c) => [fold(c.name), c]));

/** The listed city for a typed name: "jaipur", "Jaipur, India" and "Bombay" all match; "Paris, Texas" doesn't. */
export function findCity(typed: string): City | undefined {
  const [head, ...rest] = fold(typed).split(",").map((s) => s.trim());
  const city = BY_NAME.get(ALIAS[head] ?? head);
  return city && (!rest.length || rest.at(-1) === fold(city.country)) ? city : undefined;
}

/** Up to `max` suggestions for what has been typed so far; names that start with it come first. */
export function suggestCities(typed: string, max = 6): City[] {
  const q = fold(typed);
  if (!q) return [];
  const alias = Object.keys(ALIAS).filter((a) => a.startsWith(q)).map((a) => ALIAS[a]);
  const score = (c: City) => {
    const n = fold(c.name);
    return n.startsWith(q) ? 0 : alias.includes(n) ? 1 : n.includes(` ${q}`) ? 2 : fold(c.country).startsWith(q) ? 3 : 9;
  };
  return CITIES.map((c) => [score(c), c] as const)
    .filter(([s]) => s < 9)
    .sort((a, b) => a[0] - b[0])
    .slice(0, max)
    .map(([, c]) => c);
}
