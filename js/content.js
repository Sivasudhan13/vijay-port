/* =====================================================================
   Everything you'd edit lives here: words, links, projects, colours.
   ===================================================================== */
const short = id => `https://www.youtube.com/shorts/${id}`;

window.SITE = {
  wiki: 'https://en.wikipedia.org/wiki/Vijay_(actor)',
  imdb: 'https://en.wikipedia.org/wiki/Vijay_filmography',
  instagram: 'https://www.instagram.com/actorvijay/',
  brushes: 12,            // how many work on the page (the sunset calls in more)
  swarm: 42,              // how many extra arrive for the sunset
};

/* Tubes of paint. Each letter or stroke is loaded with three of these. */
window.PAINT = {
  canvas: '#F1F2F0', blue: '#1C2FD0', blueLight: '#3E63FF', blueDeep: '#101A86',
  yellow: '#FFC20E', yellowLight: '#FFDE45', orange: '#FF8A12',
  red: '#E5391B', redLight: '#FF6A3C', redDeep: '#A81C10',
  green: '#0B7F5C', rose: '#D22B66', violet: '#6432C4',
  white: '#FBFBF7', graphite: '#3A3A42',
};

/* id must match a picture made by tools/prepare_pictures.py */
window.WORK = [
  { id: 'ghilli', title: 'Ghilli', url: 'https://en.wikipedia.org/wiki/Ghilli', note: '2004 • All-Time Classic',
    text: 'Directed by Dharani. Vijay as Madurai Velu turned a high-octane kabaddi chase into Tamil cinema’s defining mass entertainer.' },
  { id: 'thuppakki', title: 'Thuppakki', url: 'https://en.wikipedia.org/wiki/Thuppakki', note: '2012 • ₹100Cr+ Club',
    text: 'Directed by A. R. Murugadoss. As Army intelligence officer Jagdish Dhanapal, Vijay delivered a razor-sharp action thriller.' },
  { id: 'mersal', title: 'Mersal', url: 'https://en.wikipedia.org/wiki/Mersal', note: '2017 • Triple Role',
    text: 'Directed by Atlee with music by A. R. Rahman. A grand blockbuster showcasing Vijay as Vetri, Maaran, and Vetrimaaran.' },
  { id: 'leo', title: 'Leo', url: 'https://en.wikipedia.org/wiki/Leo_(2023_Indian_film)', note: '2023 • Career-Best Gross',
    text: 'Directed by Lokesh Kanagaraj. A gritty LCU action drama starring Vijay as café owner Parthiban and his past as Leo Das.' },
];

window.APPS = [
  { title: 'Poove Unakkaga (1996)', text: 'Directed by Vikraman — the romantic drama that gave Vijay his first major breakthrough.', url: 'https://en.wikipedia.org/wiki/Poove_Unakkaga' },
  { title: 'Pokkiri (2007)', text: 'Prabhu Deva’s action sensation featuring iconic dialogue, dance, and a 200-day theatrical run.', url: 'https://en.wikipedia.org/wiki/Pokkiri' },
  { title: 'Kaththi (2014)', text: 'Dual roles as Kathiresan and Jeevanandham, blending mass action with a powerful social message.', url: 'https://en.wikipedia.org/wiki/Kaththi' },
  { title: 'Master (2021)', text: 'Vijay as Professor JD opposite Vijay Sethupathi — the post-pandemic box-office phenomenon.', url: 'https://en.wikipedia.org/wiki/Master_(2021_film)' },
];

window.STORY = [
  { year: '1984', title: 'Started as a child artist', text: 'First appeared on screen at age 10 in Vetri, followed by Kudumbam and Naan Sigappu Manithan.' },
  { year: '1992', title: 'Lead debut in Naalaiya Theerpu', text: 'Stepped into leading roles at 18 under his father S. A. Chandrasekhar’s direction.' },
  { year: '1996', title: 'Breakthrough with Poove Unakkaga', text: 'Won hearts across Tamil Nadu and followed it up with Kadhalukku Mariyadhai and Thulladha Manamum Thullum.' },
  { year: '2004', title: 'Mass superstardom with Ghilli', text: 'Shattered box-office records and cemented his status as one of Indian cinema’s biggest crowd-pullers.' },
  { year: '2012–23', title: 'Pan-Indian blockbusters', text: 'Delivered consecutive mega-hits from Thuppakki and Kaththi to Mersal, Master, and Leo.' },
];

window.POLITICS = [
  { year: 'Feb 2024', title: 'Launched Tamilaga Vettri Kazhagam (TVK)', text: 'Announced his entry into public life, founding TVK with a focus on social justice, education, and clean governance.' },
  { year: 'Aug 2024', title: 'Unveiled the Party Flag & Anthem', text: 'Introduced the maroon-and-gold flag featuring twin elephants and the Vaagai flower in Chennai.' },
  { year: 'Oct 2024 – 2026', title: 'Vikravandi Maanadu & 2026 Vision', text: 'Addressed a massive state conference in Vikravandi, outlining TVK’s ideological pillars ahead of the 2026 assembly polls.' },
];
