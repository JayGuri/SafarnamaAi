import credits from "./photo-credits.json";

export type Destination = {
  slug: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  tz: string;
  /** Suggested length of a first trip, in days. */
  days: [number, number];
  /** Months (1 to 12) with the most reliable weather. */
  months: number[];
  season: string;
  line: string;
  intro: string;
  stops: { name: string; lat: number; lng: number; note: string }[];
  eat: string;
  around: string;
  know: string;
};
export type PhotoCredit = { width: number; height: number; artist: string; license: string; licenseUrl: string | null; page: string; alt: string };

export const DESTINATIONS: Destination[] = [
  {
    slug: "jaipur", name: "Jaipur", country: "India", lat: 26.912, lng: 75.787, tz: "Asia/Kolkata", days: [2, 4], months: [10, 11, 12, 1, 2, 3],
    season: "October to March is dry and mild. April to June regularly passes 40 °C, so forts become early-morning visits.",
    line: "Hill forts, pink arcades and observatories you can walk through",
    intro: "Jaipur was laid out in 1727 on a grid that still organises the old city, so the bazaars, the palace and the observatory sit within a short walk of each other. The forts stand on the ridge above, which makes it easy to pair a morning up high with an afternoon in the lanes.",
    stops: [
      { name: "Amber Fort", lat: 26.9855, lng: 75.8513, note: "A hilltop palace of courtyards and mirrored halls. Arrive at opening time to have the first courtyard nearly to yourself." },
      { name: "Hawa Mahal", lat: 26.9239, lng: 75.8267, note: "The five-storey honeycomb front is best seen from across the street; the inside is a quick climb for views of the bazaar." },
      { name: "City Palace", lat: 26.9258, lng: 75.8237, note: "Painted gates, royal textiles and arms, with part of the complex still a royal residence." },
      { name: "Jantar Mantar", lat: 26.9247, lng: 75.8246, note: "An eighteenth-century observatory of building-sized instruments and a UNESCO World Heritage Site. A guide makes it far better." },
      { name: "Nahargarh Fort", lat: 26.9373, lng: 75.8155, note: "The ridge-top ramparts look straight down on the city. Go for sunset and arrange the ride back first." },
    ],
    eat: "Dal baati churma, laal maas and pyaaz kachori, with ghewar from the old sweet shops.",
    around: "Autos and app cabs cover the city. The old town is walkable, and a metro line reaches Badi Chaupar.",
    know: "A composite ticket covers several monuments, including Amber, Hawa Mahal and Jantar Mantar, and is worth it if you plan to see three or more.",
  },
  {
    slug: "goa", name: "Goa", country: "India", lat: 15.491, lng: 73.828, tz: "Asia/Kolkata", days: [3, 6], months: [11, 12, 1, 2, 3],
    season: "November to March is dry and breezy. June to September is full monsoon: green and quiet, with rough seas and many beach shacks closed.",
    line: "Beaches up the coast, Portuguese houses inland",
    intro: "Goa is a small state rather than one town, and where you stay decides the trip. The north around Anjuna and Vagator is louder, the south around Palolem and Agonda is slower, and Panjim sits between them with cafés and tiled houses.",
    stops: [
      { name: "Basilica of Bom Jesus", lat: 15.5009, lng: 73.9116, note: "The best known of the churches of Old Goa, a UNESCO World Heritage Site, and home to the relics of St Francis Xavier." },
      { name: "Fontainhas", lat: 15.4966, lng: 73.8318, note: "Panjim's Latin quarter: ochre and blue houses, small galleries and bakeries." },
      { name: "Chapora Fort", lat: 15.606, lng: 73.736, note: "Little is left but the walls, and the view over Vagator is the point." },
      { name: "Palolem Beach", lat: 15.01, lng: 74.023, note: "A sheltered crescent in the far south with calm water for swimming and kayaks." },
      { name: "Dudhsagar Falls", lat: 15.3144, lng: 74.3143, note: "A four-tiered waterfall on the Karnataka border, strongest just after the monsoon." },
    ],
    eat: "Fish curry rice, prawn balchão, pork vindaloo and bebinca, with poi from a village baker.",
    around: "Most visitors rent a scooter or car. North to south takes two hours or more, so pick one base or split your stay.",
    know: "There are two airports, Dabolim in the middle and Mopa in the north. Check which one is closer to your stay before you book.",
  },
  {
    slug: "varanasi", name: "Varanasi", country: "India", lat: 25.318, lng: 82.974, tz: "Asia/Kolkata", days: [2, 3], months: [10, 11, 12, 1, 2, 3],
    season: "October to March is comfortable, with foggy mornings in late December and January. High water in the monsoon can stop boats and cover the lower steps.",
    line: "Sunrise from a boat, lamps on the river at night",
    intro: "Varanasi faces the Ganges along more than eighty ghats, the stone steps where the city bathes, prays, argues and cremates its dead. The days run early: be on the water before sunrise, rest at noon and return to the river for the evening aarti.",
    stops: [
      { name: "Dashashwamedh Ghat", lat: 25.3069, lng: 83.0104, note: "The nightly Ganga aarti, with fire, bells and chanting. Arrive an hour early or watch from a boat." },
      { name: "Assi Ghat", lat: 25.2886, lng: 83.0067, note: "The southern end, with a gentler morning aarti and an easy start for a walk north along the river." },
      { name: "Kashi Vishwanath Temple", lat: 25.3109, lng: 83.0107, note: "One of the holiest Shiva temples. Phones and bags stay outside, so travel light." },
      { name: "Sarnath", lat: 25.3811, lng: 83.0214, note: "Where the Buddha gave his first sermon, about ten kilometres out, with ruins and an excellent museum." },
      { name: "Ramnagar Fort", lat: 25.2692, lng: 83.0247, note: "A riverside fort across the water with a wonderfully dusty museum." },
    ],
    eat: "Kachori sabzi for breakfast, tamatar chaat, lassi in clay cups, malaiyo in winter and a Banarasi paan to finish.",
    around: "Walk the ghats and lanes. Vehicles can't enter much of the old city, so expect to carry bags the last stretch.",
    know: "Never photograph the cremations at Manikarnika or Harishchandra Ghat, and ignore anyone asking for wood donations there.",
  },
  {
    slug: "munnar", name: "Munnar", country: "India", lat: 10.089, lng: 77.06, tz: "Asia/Kolkata", days: [2, 4], months: [9, 10, 11, 12, 1, 2, 3],
    season: "September to March is clear and cool. June to August brings heavy rain, with leeches on the trails and occasional landslides.",
    line: "Tea hills at 1,500 metres, with cloud coming up the valleys",
    intro: "Munnar is the high, cool part of a Kerala trip: tea estates rolled over the hills, shola forest in the folds and mountain goats on the ridges. Most people pair it with Kochi and the backwaters.",
    stops: [
      { name: "Eravikulam National Park", lat: 10.15, lng: 77.06, note: "Home of the Nilgiri tahr. It usually closes for calving around February and March, so check first." },
      { name: "Kolukkumalai", lat: 10.075, lng: 77.222, note: "One of the highest tea estates in the world, reached by a rough jeep track. Go for sunrise above the clouds." },
      { name: "Tea Museum, Munnar", lat: 10.094, lng: 77.05, note: "A short, useful look at how the leaf becomes tea, with a tasting." },
      { name: "Top Station", lat: 10.123, lng: 77.245, note: "A viewpoint on the Tamil Nadu border over the Western Ghats. Mornings are clearest." },
      { name: "Mattupetty Dam", lat: 10.106, lng: 77.124, note: "A reservoir between tea slopes, and an easy stop on the way to Top Station." },
    ],
    eat: "Appam with stew, puttu and kadala, banana-leaf meals and estate tea at every bend.",
    around: "Hire a car or auto by the day. Sights are strung along three roads out of town, so do one road at a time.",
    know: "The drive from Kochi airport takes about four hours on winding roads. Leave by early afternoon to arrive in daylight.",
  },
  {
    slug: "leh", name: "Leh", country: "India", lat: 34.153, lng: 77.577, tz: "Asia/Kolkata", days: [6, 9], months: [6, 7, 8, 9],
    season: "June to September, when the high passes are normally open. Winter is severe and flights are the only dependable way in.",
    line: "Monasteries, high passes and a lake at 4,250 metres",
    intro: "Leh sits at about 3,500 metres in the rain shadow of the Himalaya, so the light is hard and the hills are bare. The altitude sets the pace: the first two days are for doing very little, and the big drives come after.",
    stops: [
      { name: "Shanti Stupa", lat: 34.1737, lng: 77.5746, note: "A white stupa above town with a wide evening view, and stairs that will tell you how acclimatised you are." },
      { name: "Thiksey Monastery", lat: 34.0567, lng: 77.6667, note: "A twelve-storey hillside monastery with early prayers that visitors may attend." },
      { name: "Leh Palace", lat: 34.1656, lng: 77.5865, note: "Nine storeys of seventeenth-century mud brick over the old town." },
      { name: "Pangong Tso", lat: 33.75, lng: 78.65, note: "A long, saline lake that changes colour through the day. Stay a night rather than rushing it as a day trip." },
      { name: "Nubra Valley", lat: 34.58, lng: 77.56, note: "Sand dunes and Diskit monastery on the far side of Khardung La." },
    ],
    eat: "Thukpa, momos, skyu and apricots in every form, with butter tea at least once.",
    around: "Shared or private taxis run at union rates. Motorbikes are popular but wait until you have acclimatised.",
    know: "Rest for 48 hours after flying in. Some areas need a permit, and foreign visitors have extra rules, so check the current list before you go.",
  },
  {
    slug: "rishikesh", name: "Rishikesh", country: "India", lat: 30.087, lng: 78.268, tz: "Asia/Kolkata", days: [2, 4], months: [9, 10, 11, 2, 3, 4, 5],
    season: "February to May and mid-September to November suit both walking and rafting. Rafting stops in the monsoon, roughly July to mid-September.",
    line: "White water by day, temple bells by evening",
    intro: "At Rishikesh the Ganges leaves the mountains, cold, green and fast. The town is two things at once, a centre for yoga and ashrams and the easiest place in north India to go rafting, and a good trip leaves room for both.",
    stops: [
      { name: "Parmarth Niketan", lat: 30.1167, lng: 78.3119, note: "The riverside aarti here is open to all, and calmer than the one in Haridwar." },
      { name: "Beatles Ashram", lat: 30.1103, lng: 78.3126, note: "The abandoned ashram where the band stayed in 1968, now covered in murals and forest." },
      { name: "Triveni Ghat", lat: 30.1036, lng: 78.2989, note: "The main bathing ghat in town, with its own evening aarti." },
      { name: "Shivpuri", lat: 30.136, lng: 78.389, note: "The usual start for rafting back to town. Choose a licensed operator and check the helmets." },
      { name: "Neer Garh Waterfall", lat: 30.143, lng: 78.338, note: "A short uphill walk to clear pools, best early in the day." },
    ],
    eat: "Simple thalis, aloo puri and café breakfasts above the river. The town is vegetarian and alcohol-free.",
    around: "Autos run along the main road, and most of the ashram side is on foot across the footbridges.",
    know: "The river is colder and stronger than it looks. Swim only where locals do, and not after rain.",
  },
  {
    slug: "kyoto", name: "Kyoto", country: "Japan", lat: 35.012, lng: 135.768, tz: "Asia/Tokyo", days: [3, 5], months: [3, 4, 5, 10, 11],
    season: "Late March to May, and October to November. Cherry blossom and autumn colour weeks are the busiest and need booking months ahead.",
    line: "Vermilion gates, moss gardens and very good noodles",
    intro: "Kyoto was the imperial capital for more than a thousand years and holds seventeen World Heritage monuments. They ring the city rather than cluster, so choose one side for each day and walk it.",
    stops: [
      { name: "Fushimi Inari Taisha", lat: 34.9671, lng: 135.7727, note: "Thousands of gates up a wooded hill. It never closes, so go at dawn or after dinner and keep climbing past the crowds." },
      { name: "Kiyomizu-dera", lat: 34.9949, lng: 135.785, note: "A great wooden stage over the trees, with the lanes of Higashiyama below." },
      { name: "Kinkaku-ji", lat: 35.0394, lng: 135.7292, note: "The gold-leafed pavilion on its pond. The visit is short and the light is best in the morning." },
      { name: "Arashiyama Bamboo Grove", lat: 35.017, lng: 135.6717, note: "Pair the grove with Tenryū-ji's garden and the river. Be there before eight." },
      { name: "Nishiki Market", lat: 35.005, lng: 135.7649, note: "A narrow arcade of pickles, knives and skewers. Eat at the stall rather than while walking." },
    ],
    eat: "Yudofu, obanzaki small plates, matcha sweets and a counter seat for soba or ramen.",
    around: "Trains and subway for distance, buses for the gaps, and a bicycle on flat days.",
    know: "Some private lanes in Gion are closed to visitors, and photographing geiko without consent is not welcome.",
  },
  {
    slug: "bali", name: "Bali", country: "Indonesia", lat: -8.409, lng: 115.189, tz: "Asia/Makassar", days: [5, 9], months: [4, 5, 6, 7, 8, 9, 10],
    season: "April to October is the dry season, busiest in July and August. The wet months bring warm afternoon downpours and lower prices.",
    line: "Rice terraces inland, temples on the edge of the sea",
    intro: "Bali rewards two bases. Ubud is for rice terraces, temples and craft villages; the coast is for surf, sunsets and sleep. Distances look small on the map, and traffic makes them long.",
    stops: [
      { name: "Tegallalang Rice Terrace", lat: -8.4312, lng: 115.2793, note: "Steep terraces watered by the subak system. Go early for soft light and cool air." },
      { name: "Uluwatu Temple", lat: -8.8291, lng: 115.0849, note: "A clifftop sea temple with a kecak fire dance at sunset. Hold on to your glasses: the monkeys are practised thieves." },
      { name: "Tirta Empul", lat: -8.4155, lng: 115.3153, note: "A spring temple where Balinese Hindus bathe to purify. Join only if you are willing to follow the ritual." },
      { name: "Mount Batur", lat: -8.242, lng: 115.375, note: "A two-hour climb in the dark for sunrise over the caldera lake." },
      { name: "Tanah Lot", lat: -8.6212, lng: 115.0868, note: "A temple on a rock in the surf, reached on foot at low tide." },
    ],
    eat: "Babi guling, bebek betutu, nasi campur from a warung and sambal matah on everything.",
    around: "Hire a driver for the day, or ride a scooter only if you already know how and are licensed.",
    know: "Carry a sarong for temples. On Nyepi, the day of silence each March or so, the whole island closes, airport included.",
  },
  {
    slug: "istanbul", name: "Istanbul", country: "Turkey", lat: 41.009, lng: 28.978, tz: "Europe/Istanbul", days: [3, 5], months: [4, 5, 6, 9, 10, 11],
    season: "April to June and September to November. Summer is hot and crowded; winter is grey, cheap and good for museums.",
    line: "Two continents, one ferry ticket",
    intro: "Istanbul is best understood from the water. The great domes stand on the old peninsula, the nightlife climbs the hills across the Golden Horn, and a ferry to the Asian side costs little more than a tea.",
    stops: [
      { name: "Hagia Sophia", lat: 41.0086, lng: 28.9802, note: "Church, mosque, museum and mosque again since the year 537. Dress modestly and avoid prayer times." },
      { name: "Topkapı Palace", lat: 41.0115, lng: 28.9834, note: "The Ottoman court in four courtyards. The Harem ticket is separate and worth it." },
      { name: "Basilica Cistern", lat: 41.0084, lng: 28.9779, note: "A sixth-century reservoir of 336 columns, dim and cool in the middle of the day." },
      { name: "Grand Bazaar", lat: 41.0107, lng: 28.968, note: "One of the oldest covered markets in the world, with some 4,000 shops. It closes on Sundays." },
      { name: "Kadıköy", lat: 40.9903, lng: 29.0291, note: "Take the ferry over for the food market, record shops and a long lunch." },
    ],
    eat: "A slow Turkish breakfast, balık ekmek by the water, meyhane mezes and künefe.",
    around: "Trams, metro and ferries share one card, the Istanbulkart. Taxis are slow at rush hour.",
    know: "The city has two airports on opposite sides. A transfer between them can take two hours.",
  },
  {
    slug: "lisbon", name: "Lisbon", country: "Portugal", lat: 38.722, lng: -9.139, tz: "Europe/Lisbon", days: [3, 5], months: [3, 4, 5, 6, 9, 10],
    season: "March to June and September to October: warm, bright and less crowded than August.",
    line: "Tiled hills, tram bells and a river that looks like sea",
    intro: "Lisbon is a city of viewpoints. The pleasure is in climbing to one, stopping for a coffee and walking down a different way. Leave a day for the palaces at Sintra.",
    stops: [
      { name: "Alfama", lat: 38.7118, lng: -9.1303, note: "The oldest quarter, which survived the 1755 earthquake. Get lost here on purpose." },
      { name: "Belém Tower", lat: 38.6916, lng: -9.216, note: "A river fortress from the age of voyages. Check for restoration closures before you go." },
      { name: "Jerónimos Monastery", lat: 38.6979, lng: -9.2068, note: "Lace-like stonework and the tomb of Vasco da Gama. Buy tickets ahead." },
      { name: "Miradouro da Senhora do Monte", lat: 38.7191, lng: -9.1327, note: "The highest of the central viewpoints, and the one for sunset." },
      { name: "Sintra", lat: 38.7876, lng: -9.3906, note: "Palaces in a damp green forest, about forty minutes away by train." },
    ],
    eat: "Bacalhau à Brás, grilled sardines in June, bifanas and a warm pastel de nata.",
    around: "Walk, then use the metro and trams. Tram 28 is lovely and packed, so ride it early.",
    know: "The pavements are polished stone on steep hills. Bring shoes with grip.",
  },
  {
    slug: "cape-town", name: "Cape Town", country: "South Africa", lat: -33.925, lng: 18.424, tz: "Africa/Johannesburg", days: [4, 7], months: [11, 12, 1, 2, 3],
    season: "November to March is warm and dry with strong afternoon wind. June to November is the season for whales along the coast.",
    line: "A flat-topped mountain with a city around its feet",
    intro: "Few cities put this much landscape within half an hour: a national park in the middle, two oceans' worth of beaches and vineyards behind. Watch the mountain each morning, and go up the first time it is clear.",
    stops: [
      { name: "Table Mountain", lat: -33.9628, lng: 18.4098, note: "Take the cable car or climb Platteklip Gorge. High wind closes the cable car, so go on the first clear day." },
      { name: "Boulders Beach", lat: -34.197, lng: 18.451, note: "African penguins among granite boulders, seen from boardwalks." },
      { name: "Cape of Good Hope", lat: -34.3568, lng: 18.474, note: "Cliffs, ostriches and empty beaches at the end of a fine coastal drive." },
      { name: "Bo-Kaap", lat: -33.9205, lng: 18.4153, note: "Bright houses and Cape Malay cooking on the slope of Signal Hill." },
      { name: "Robben Island", lat: -33.8067, lng: 18.3662, note: "Tours are led by former political prisoners. Boats sell out and are cancelled in rough seas." },
    ],
    eat: "Cape Malay curry, bobotie, snoek, a proper braai and wine from Stellenbosch.",
    around: "A hire car is best for the peninsula. Use app cabs in town and at night.",
    know: "Ask your host which areas and trails are fine to walk, and hike in a group.",
  },
  {
    slug: "cusco", name: "Cusco", country: "Peru", lat: -13.532, lng: -71.967, tz: "America/Lima", days: [5, 8], months: [4, 5, 6, 7, 8, 9, 10],
    season: "April to October is dry, with cold nights. The classic Inca Trail closes every February.",
    line: "Inca walls, Andean markets and the way to Machu Picchu",
    intro: "Cusco was the Inca capital, and its walls still hold up the Spanish city above them. At about 3,400 metres it is higher than Machu Picchu, so many travellers sleep in the Sacred Valley first and return to the city once they have adjusted.",
    stops: [
      { name: "Machu Picchu", lat: -13.1631, lng: -72.545, note: "Tickets are for a set time and circuit. Book weeks ahead, and months ahead for the dry season." },
      { name: "Sacsayhuamán", lat: -13.5078, lng: -71.9817, note: "Zigzag walls of enormous fitted stones above the city." },
      { name: "Qorikancha", lat: -13.52, lng: -71.9753, note: "The Inca temple of the sun, with a convent built on top of it." },
      { name: "Ollantaytambo", lat: -13.258, lng: -72.2643, note: "A living Inca town with terraces, and the station for the train to Machu Picchu." },
      { name: "San Pedro Market", lat: -13.5214, lng: -71.9821, note: "Juice stalls, soups and bread the size of a wheel." },
    ],
    eat: "Lomo saltado, trout from the highland lakes, quinoa soup and, for the curious, cuy.",
    around: "The centre is on foot. Shared vans and trains link the Sacred Valley.",
    know: "Take the first two days gently, drink plenty of water and save the high hikes for the end.",
  },
  {
    slug: "reykjavik", name: "Reykjavík", country: "Iceland", lat: 64.147, lng: -21.942, tz: "Atlantic/Reykjavik", days: [4, 8], months: [6, 7, 8, 9],
    season: "June to August has near-endless light and open highland roads. September to March has the dark needed for the northern lights.",
    line: "Hot springs, black sand and light that won't go down",
    intro: "Reykjavík is a small, warm-hearted base for a very large landscape. One day covers the city. The rest belongs to waterfalls, lava and the south coast.",
    stops: [
      { name: "Hallgrímskirkja", lat: 64.1417, lng: -21.9266, note: "The basalt-column church on the hill. The tower gives the best view of the coloured roofs." },
      { name: "Þingvellir National Park", lat: 64.2559, lng: -21.1295, note: "Walk the rift between tectonic plates where Iceland's parliament first met in 930." },
      { name: "Gullfoss", lat: 64.3271, lng: -20.1199, note: "A two-step waterfall into a canyon, on the Golden Circle with Geysir." },
      { name: "Seljalandsfoss", lat: 63.6156, lng: -19.9886, note: "A path runs behind the falling water. Bring a waterproof." },
      { name: "Reynisfjara", lat: 63.4057, lng: -19.0716, note: "Black sand and basalt columns. Sudden waves here have killed people: stay well back." },
    ],
    eat: "Lamb soup, Arctic char, skyr, rye bread and a hot dog with everything.",
    around: "The city is walkable. Beyond it, hire a car or join day tours, and check road and weather alerts every morning.",
    know: "It is expensive. Supermarkets and public swimming pools are the local answer to both food and evenings out.",
  },
  {
    slug: "queenstown", name: "Queenstown", country: "New Zealand", lat: -45.031, lng: 168.663, tz: "Pacific/Auckland", days: [4, 7], months: [12, 1, 2, 3, 4],
    season: "December to April for hiking and lakes, with gold poplars in April. June to September is ski season.",
    line: "A mountain lake with an adventure on every shore",
    intro: "Queenstown is where commercial bungy jumping began, and the town still runs on nerve. The quieter reasons to come are just as good: beech-forest walks, old gold towns and the road to the fiords.",
    stops: [
      { name: "Milford Sound", lat: -44.6414, lng: 167.8974, note: "A fiord of sheer walls and waterfalls. The drive takes about four hours each way, so stay in Te Anau or fly back." },
      { name: "Skyline Queenstown", lat: -45.0262, lng: 168.6489, note: "The gondola up Bob's Peak, with luge tracks and the classic view of the Remarkables." },
      { name: "Glenorchy", lat: -44.8506, lng: 168.3867, note: "One of the finest lakeside drives in the country leads to this small town and the Routeburn Track." },
      { name: "Arrowtown", lat: -44.9427, lng: 168.8335, note: "A gold-rush main street and a preserved Chinese settlement, best in autumn." },
      { name: "Kawarau Bridge", lat: -45.0092, lng: 168.8989, note: "The original bungy bridge. Watching is free." },
    ],
    eat: "Central Otago pinot noir, blue cod, lamb and a burger worth the queue.",
    around: "A car opens up everything. Without one, buses and tour coaches cover the main sights.",
    know: "Mountain weather turns quickly, and the Milford road can close. Check conditions the evening before.",
  },
];

export const getDestination = (slug: string) => DESTINATIONS.find((d) => d.slug === slug);
export const photoOf = (d: Destination) => ({ src: `/destinations/${d.slug}.webp`, ...(credits as Record<string, PhotoCredit>)[d.slug] });

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_NAMES = MONTHS;
export const planHref = (d: { name: string; country: string }) => `/plan?to=${encodeURIComponent(`${d.name}, ${d.country}`)}`;
