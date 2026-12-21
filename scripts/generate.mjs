// Build original SVGs for Mahmoud's public GitHub profile. No dependencies.
import { mkdir, writeFile } from 'node:fs/promises';

const login = 'mahmoud-alserhi';
const output = new URL('../assets/', import.meta.url);
const token = process.env.GITHUB_TOKEN;
if (!token && process.env.HEADER_ONLY !== '1') throw new Error('GITHUB_TOKEN is required');

const projects = [
  { repo: 'islamy_project', title: 'Islamy', description: 'Flutter app with authentication, localization, and GetX.', tags: ['Flutter', 'Dart'], wide: true },
  { repo: 'weather', title: 'Weather', description: 'Weather app with a localized home screen.', tags: ['Flutter', 'Dart'] },
  { repo: 'elancer_momma', title: 'Elancer Momma', description: 'Accessories storefront with categories and favorites.', tags: ['Flutter', 'Dart'] },
];

const palettes = {
  dark: { background: '#0b1020', background2: '#111a33', panel: '#121e38', border: '#263653', ink: '#edf4ff', muted: '#a6b4c9', accent: '#16b8ec', accent2: '#687dff', chip: '#1d3354', chipInk: '#b6e7ff' },
  light: { background: '#ffffff', background2: '#f1f7ff', panel: '#f5f9ff', border: '#d6e3f1', ink: '#1d2b3a', muted: '#56687e', accent: '#067daf', accent2: '#4d62c8', chip: '#e5f3fc', chipInk: '#125a80' },
};

const xml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const fonts = "font-family='Segoe UI,Arial,sans-serif'";
const mono = "font-family='Cascadia Code,Consolas,monospace'";
const compact = n => n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n);

async function graph(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`GitHub GraphQL returned ${response.status}`);
  const result = await response.json();
  if (result.errors?.length) throw new Error(result.errors.map(e => e.message).join('; '));
  return result.data;
}

async function profileData() {
  const initial = await graph(`query($login:String!){
    user(login:$login){
      createdAt
      followers { totalCount }
      contributionsCollection { contributionYears }
      repositories(ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC,first:100){
        totalCount
        nodes { name languages(first:8,orderBy:{field:SIZE,direction:DESC}){
          edges { size node { name color } }
        } }
      }
    }
  }`, { login });
  const user = initial.user;
  if (!user) throw new Error('GitHub profile not found');
  let contributions = 0;
  for (const year of user.contributionsCollection.contributionYears) {
    const yearly = await graph(`query($login:String!,$from:DateTime!,$to:DateTime!){
      user(login:$login){ contributionsCollection(from:$from,to:$to){
        contributionCalendar { totalContributions }
      } }
    }`, { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` });
    contributions += yearly.user.contributionsCollection.contributionCalendar.totalContributions;
  }
  const repos = user.repositories.nodes;
  // This profile focuses on mobile work. Keep the chart aligned with the
  // technologies shown above, while leaving out incidental web files.
  const ignored = new Set(['JavaScript', 'TypeScript', 'HTML', 'CSS', 'SCSS', 'Sass', 'Less', 'Vue', 'Svelte', 'Astro', 'MDX', 'C++', 'CMake', 'C', 'Ruby', 'Shell', 'Batchfile', 'PowerShell', 'Makefile']);
  const languageMap = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages.edges) {
      if (ignored.has(edge.node.name)) continue;
      const old = languageMap.get(edge.node.name) || { size: 0, color: edge.node.color || '#8b949e' };
      old.size += edge.size;
      languageMap.set(edge.node.name, old);
    }
  }
  const sum = [...languageMap.values()].reduce((total, item) => total + item.size, 0) || 1;
  const languages = [...languageMap.entries()].map(([name, item]) => ({ name, color: item.color, percentage: item.size / sum * 100 }))
    .sort((a, b) => b.percentage - a.percentage).slice(0, 6);
  return {
    contributions,
    repos: user.repositories.totalCount,
    dartRepos: repos.filter(repo => repo.languages.edges.some(edge => edge.node.name === 'Dart')).length,
    followers: user.followers.totalCount,
    since: new Date(user.createdAt).getUTCFullYear(),
    languages,
  };
}

function base(width, height, theme, title, body) {
  const p = palettes[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${xml(title)}">
  <defs><linearGradient id="background" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${p.background}"/><stop offset="1" stop-color="${p.background2}"/></linearGradient>
  <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0"><stop stop-color="${p.accent}"/><stop offset="1" stop-color="${p.accent2}"/></linearGradient></defs>
  <rect x="1" y="1" width="${width-2}" height="${height-2}" rx="18" fill="url(#background)" stroke="${p.border}"/>
  ${body}
  </svg>`;
}

function header(theme) {
  const p = palettes[theme];
  return base(1000, 300, theme, 'Mahmoud Maher Al-Serhi — Senior Mobile App Developer at Malafi', `
    <style>
      .enter { animation: appear .75s ease-out both; }
      .delay-1 { animation-delay: .15s; }
      .delay-2 { animation-delay: .3s; }
      .delay-3 { animation-delay: .45s; }
      @keyframes appear { from { opacity: 0; } to { opacity: 1; } }
      .drift { animation: drift 14s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: center; }
      .drift-alt { animation-duration: 18s; animation-direction: alternate-reverse; }
      @keyframes drift { to { transform: translate(-34px, 18px) scale(1.12); } }
      .cursor { animation: blink 1s steps(1) infinite; }
      @keyframes blink { 50% { opacity: 0; } }
      @media (prefers-reduced-motion: reduce) {
        .enter, .drift, .cursor { animation: none !important; opacity: 1 !important; }
      }
    </style>
    <circle class="drift" cx="878" cy="8" r="160" fill="${p.accent}" opacity=".14"/>
    <circle class="drift drift-alt" cx="945" cy="284" r="135" fill="${p.accent2}" opacity=".13"/>
    <circle class="drift" cx="26" cy="320" r="120" fill="${p.accent}" opacity=".08"/>
    <g class="enter">
      <text x="54" y="69" ${fonts} font-size="14" font-weight="700" letter-spacing="2.3" fill="${p.muted}">HELLO, WORLD — I'M</text>
      <text x="52" y="130" ${fonts} font-size="46" font-weight="800" fill="${p.ink}">Mahmoud Maher <tspan fill="url(#accent)">Al-Serhi</tspan></text>
    </g>
    <g class="enter delay-1">
      <text x="54" y="174" ${fonts} font-size="18" fill="${p.muted}">Senior Flutter developer crafting fast, pixel-perfect mobile apps.</text>
    </g>
    <g class="enter delay-2" transform="translate(54 210)">
      <rect width="150" height="32" rx="16" fill="${p.chip}"/><text x="75" y="21" ${fonts} text-anchor="middle" font-size="13" font-weight="600" fill="${p.chipInk}">Gaza, Palestine</text>
      <rect x="162" width="120" height="32" rx="16" fill="${p.chip}"/><text x="222" y="21" ${fonts} text-anchor="middle" font-size="13" font-weight="600" fill="${p.chipInk}">Malafi</text>
      <rect x="294" width="150" height="32" rx="16" fill="${p.chip}"/><text x="369" y="21" ${fonts} text-anchor="middle" font-size="13" font-weight="600" fill="${p.chipInk}">iOS &amp; Android</text>
    </g>
    <g class="enter delay-3" transform="translate(708 63)">
      <rect width="250" height="180" rx="13" fill="${p.panel}" stroke="${p.border}"/>
      <circle cx="18" cy="18" r="5" fill="#ff5f57"/><circle cx="35" cy="18" r="5" fill="#febc2e"/><circle cx="52" cy="18" r="5" fill="#28c840"/>
      <text x="231" y="22" ${mono} text-anchor="end" font-size="11" fill="${p.muted}">main.dart</text>
      <text x="19" y="64" ${mono} font-size="13" fill="${p.accent2}">final developer = {</text>
      <text x="19" y="89" ${mono} font-size="13" fill="${p.muted}">  name: <tspan fill="${p.accent}">'Mahmoud'</tspan>,</text>
      <text x="19" y="114" ${mono} font-size="13" fill="${p.muted}">  focus: <tspan fill="${p.accent}">'Flutter'</tspan>,</text>
      <text x="19" y="139" ${mono} font-size="13" fill="${p.muted}">  design: <tspan fill="${p.accent2}">true</tspan>,</text>
      <text x="19" y="164" ${mono} font-size="13" fill="${p.accent2}">};</text>
      <rect class="cursor" x="38" y="150" width="7" height="14" fill="${p.accent}"/>
    </g>`);
}

function stats(theme, d) {
  const p = palettes[theme];
  const items = [
    ['Contributions', compact(d.contributions)],
    ['Public repos', compact(d.repos)],
    ['Dart repos', compact(d.dartRepos)],
    ['Followers', compact(d.followers)],
  ];
  const cards = items.map(([label, value], index) => {
    const x = 24 + index % 2 * 220, y = 68 + Math.floor(index / 2) * 70;
    return `<g transform="translate(${x} ${y})"><rect width="208" height="59" rx="11" fill="${p.panel}"/>
      <text x="17" y="30" ${fonts} font-size="23" font-weight="800" fill="${p.ink}">${xml(value)}</text>
      <text x="17" y="49" ${fonts} font-size="12" fill="${p.muted}">${xml(label)}</text></g>`;
  }).join('');
  return base(480, 230, theme, 'GitHub stats', `
    <text x="24" y="42" ${fonts} font-size="18" font-weight="700" fill="${p.ink}">GitHub stats</text>
    <text x="456" y="42" ${fonts} font-size="12" text-anchor="end" fill="${p.muted}">since ${d.since}</text>${cards}`);
}

function languages(theme, d) {
  const p = palettes[theme];
  let cursor = 0;
  const bars = d.languages.map(item => {
    const width = item.percentage * 4.32;
    const segment = `<rect x="${cursor.toFixed(1)}" width="${width.toFixed(1)}" height="10" fill="${xml(item.color)}"/>`;
    cursor += width;
    return segment;
  }).join('');
  const legend = d.languages.map((item, index) => {
    const x = 24 + index % 2 * 220, y = 116 + Math.floor(index / 2) * 32;
    return `<g transform="translate(${x} ${y})"><circle cy="-4" cx="6" r="6" fill="${xml(item.color)}"/>
      <text x="21" ${fonts} font-size="13" font-weight="600" fill="${p.ink}">${xml(item.name)}</text>
      <text x="205" ${fonts} font-size="12" text-anchor="end" fill="${p.muted}">${item.percentage.toFixed(1)}%</text></g>`;
  }).join('');
  return base(480, 230, theme, 'Mobile code languages in public original repositories', `
    <text x="24" y="42" ${fonts} font-size="18" font-weight="700" fill="${p.ink}">Mobile code languages</text>
    <text x="456" y="42" ${fonts} font-size="11" text-anchor="end" fill="${p.muted}">public original repos</text>
    <g transform="translate(24 69)"><rect width="432" height="10" rx="5" fill="${p.panel}"/>${bars}</g>${legend}`);
}

function project(theme, item) {
  const p = palettes[theme], width = item.wide ? 980 : 480;
  const tagShapes = item.tags.map((tag, index) => {
    const x = 24 + index * 88;
    return `<g transform="translate(${x} 130)"><rect width="78" height="23" rx="11" fill="${p.chip}"/>
      <text x="39" y="16" text-anchor="middle" ${fonts} font-size="12" font-weight="600" fill="${p.chipInk}">${xml(tag)}</text></g>`;
  }).join('');
  return base(width, 170, theme, item.title, `
    <rect x="24" y="0" width="66" height="3" rx="2" fill="url(#accent)"/>
    <text x="24" y="46" ${fonts} font-size="20" font-weight="750" fill="${p.ink}">${xml(item.title)}</text>
    <text x="24" y="90" ${fonts} font-size="14" fill="${p.muted}">${xml(item.description)}</text>
    ${tagShapes}
    <text x="${width-24}" y="146" ${fonts} text-anchor="end" font-size="12" font-weight="600" fill="${p.accent}">SOURCE &amp; SETUP  →</text>`);
}

await mkdir(new URL('projects/', output), { recursive: true });
for (const theme of Object.keys(palettes)) {
  await writeFile(new URL(`header-${theme}.svg`, output), header(theme));
}
if (process.env.HEADER_ONLY !== '1') {
  const data = await profileData();
  for (const theme of Object.keys(palettes)) {
    await writeFile(new URL(`stats-${theme}.svg`, output), stats(theme, data));
    await writeFile(new URL(`languages-${theme}.svg`, output), languages(theme, data));
    for (const item of projects) {
      await writeFile(new URL(`projects/${item.repo}-${theme}.svg`, output), project(theme, item));
    }
  }
}
console.log(`Updated public profile cards for ${login}`);

