// Writes work/<slug>.html, one detail page per project. Edit the words here.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
const SITE = 'https://yabetskifle.vercel.app'
const size = f => { // width and height from a lossy or extended webp header
  const b = readFileSync(`src/assets/work/${f}.webp`), t = b.toString('latin1', 12, 16)
  return t === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
}
const projects = [
  { slug: 'harifmoments', name: 'HarifMoments', bg: '#6d1a2d', fg: '#fff',
    lead: 'Wedding guests scan a code, then their wishes and photos appear on the big screen.',
    role: 'Co-founder, frontend lead', when: 'November 2025 to now', stack: 'Next.js, TypeScript, Supabase, Fabric.js, Tailwind CSS',
    link: ['https://harifmoments.com', 'Open harifmoments.com'], more: ['/blog/real-time-event-platform-nextjs-supabase', 'Read my article on it'],
    pics: [['harif-board', 'An earlier HarifMoments home page, showing a finished wedding board covered in guests’ wishes', 'The board guests write on, from the April 2026 home page'], ['harif-invites', 'HarifMoments invitation templates, several of them in Amharic', 'Invitation designs, in Amharic and English']],
    why: ['Paper guestbooks get lost and group chats get buried. Hosts wanted one place where every wish and photo from the day stays, without asking guests to install an app.'],
    built: ['A live signboard that updates while guests write', 'QR entry with no app and no login, for replies, wishes and photos', 'A canvas editor where hosts arrange the board', 'Exports that print at A3 and A2', 'An installable web app'],
    hard: [['Canvas instead of the page', 'I first drew the board with React elements. It got slow, so I rebuilt the rendering on canvas with Fabric.js.'], ['Sharp on every screen', 'Boards looked soft on high-density screens and in print. I fixed the scaling so they stay crisp.'], ['Guests test the limits', 'Anything a guest sends can land on a big screen in front of the family. The moderation queue needed more design time than I expected.']] },
  { slug: 'gojoline', name: 'Gojoline', bg: '#f4753f', fg: '#10222f',
    lead: 'An owner describes the business in a chat, in Amharic or English, and gets a working website.',
    role: 'Founder, built it alone', when: '2026 to now', stack: 'Next.js, TypeScript, PostgreSQL on Neon, Drizzle',
    link: ['https://gojoline.afridea.et/en', 'Open gojoline.afridea.et'],
    pics: [['gojoline-am', 'Gojoline home page in Amharic, with a chat box and a phone showing a finished café site', 'The whole product works in Amharic, not only the finished sites'], ['gojoline-cafe', 'The café template: an example site called Bole Buna House, with menu and table bookings', 'A café template. The business is an example']],
    why: ['A café, clinic or guest house needs a website that takes bookings. Gojoline is for owners who don’t have a developer, and who’d rather write in Amharic and pay with Telebirr.'],
    built: ['A chat that turns a description into a site, in about a minute', '32 ready templates, from cafés and clinics to schools', 'Booking and order forms that alert the owner on Telegram', 'Paid plans through Telebirr or bank transfer, priced in birr', 'A separate site for every business'],
    hard: [['Two languages from the start', 'The chat, the menus and the finished sites all work in Amharic and English, so every layout has to hold both scripts.'], ['Trusting what AI builds', 'I measured it on my own test builds in November 2026: 30 out of 30 came out right the first time. Those are tests, not customer sites.']] },
  { slug: 'afridea', name: 'Afridea', bg: '#edc44b', fg: '#10222f',
    lead: 'Where Ethiopia asks each other things: rent, passports, exams, which kitfo is best.',
    role: 'Founder, built it alone', when: '2026 to now', stack: 'Next.js, TypeScript, PostgreSQL on Neon, Drizzle',
    link: ['https://afridea.et', 'Open afridea.et'],
    pics: [['afridea-home', 'Afridea home page with a poll and a list of open questions', 'The home page, December 2026'], ['afridea-question', 'A question on Afridea about how many months of rent a landlord can ask for, written in English and Amharic', 'One question, in both languages']],
    why: ['Which papers do I need for a passport? Can my landlord raise the rent? People in Ethiopia have these answers, but they sit in group chats where nobody can find them again.'],
    built: ['Questions, discussions and polls, with the most useful answer on top', 'Communities by topic and by city', 'Events and place reviews', 'Asking anonymously', 'The whole interface in Amharic and English'],
    hard: [['Everything is mine to get right', 'I designed the database, the APIs and the interface, and I run the deployment. '], ['A new community starts quiet', 'It’s young: 168 posts and 59 replies by the end of December 2026. I post questions myself, and add the source when I answer one.']] },
  { slug: 'munich-tech-expo', name: 'Munich Tech Expo', bg: '#12407f', fg: '#fff',
    lead: 'The website of a deep tech summit in Germany, built from Addis Ababa.',
    role: 'Frontend developer intern at HOPn, remote', when: 'August 2025 to February 2026', stack: 'React, TypeScript, Tailwind CSS, REST APIs',
    link: ['https://munichtechexpo.com', 'Open munichtechexpo.com'],
    pics: [['munich-2026', 'The Munich Tech Expo 2026 site, with buttons to apply as an exhibitor and buy visitor tickets', 'The site for the 2026 event. Their team has changed it a lot since']],
    why: ['The expo needed one site for visitors, exhibitors, startups and investors.'],
    built: ['The first production version of the site', 'More than 15 reusable React and TypeScript components', 'Pages connected to the team’s REST APIs', 'Layouts for phone and desktop'],
    hard: [['Faster pages', 'Pages loaded 15% faster by the end of my internship than when I started.'], ['Working at a distance', 'I worked remotely from Addis Ababa, in an agile team spread across countries.']] },
  { slug: 'estateledger', name: 'EstateLedger', bg: '#22313b', fg: '#fff',
    lead: 'Find a property on the map, then check who really owns it before you pay.',
    role: 'Frontend developer', when: '2026, hackathon', stack: 'Map search, wallet signatures, ERC-721 records on a test network',
    link: ['https://swafri-blockchain-real-estate.vercel.app/', 'Open EstateLedger'],
    pics: [['estate-home', 'EstateLedger home page with an example title review record', 'The home page, with an example title record'], ['estate-flow', 'EstateLedger page explaining discovery, title records, leases and oversight', 'The four parts of the product']],
    why: ['Property deals are slow and hard to trust. Buyers can’t easily verify an owner, and the same paperwork repeats at every step. EstateLedger turns each risky step into a check you can see.'],
    built: ['Map search by area, price, amenities and verified title', 'Identity checks linked to a wallet signature', 'Title records on a blockchain, after an admin reviews the papers', 'Lease and escrow steps, tracked from application to release', 'Review queues, risk scores and an audit log for admins'],
    hard: [['Three kinds of user', 'Tenants, owners and admins each see a different product. The challenge was keeping that from sprawling into three dashboards.'], ['Honest waiting states', 'Money in escrow or a transaction not yet confirmed needs its own message, not a spinner.'], ['What it isn’t', 'It’s a proof of concept on a test network. It doesn’t transfer legal title.']] },
  { slug: 'stock-management', name: 'Stock management system', bg: '#22313b', fg: '#fff',
    lead: 'Inventory for a shop or warehouse, where staff and admins see different things.',
    role: 'Full-stack developer', when: '2025 to 2026, personal project', stack: 'Next.js, TypeScript, Prisma, PostgreSQL on Supabase',
    pics: [['stock-levels', 'Stock levels table: LED bulbs and jebenas are marked low, everything else in stock', 'What’s left in each warehouse. Low items come first. Sample data'], ['stock-reports', 'Reports page with revenue, spending and top categories', 'Reports, again with sample data']],
    why: ['I built it to work through a real inventory system from the database up: knowing what’s left before it runs out.'],
    built: ['Products, stock in and stock out, across several warehouses', 'Alerts when an item falls below its minimum', 'Four roles, from viewer to super admin', 'A log of every stock movement', 'Barcode scanning, and import from a spreadsheet', 'Reports on sales, spending and stock value'],
    hard: [['A real schema', 'I modelled products, movements and users in a normalised PostgreSQL schema with Prisma.'], ['Checking on the server', 'Recording stock in or out checks the user’s role on the server, not only in the page.']] },
]
mkdirSync('work', { recursive: true })
const fig = ([f, alt, cap], first) => { const [w, h] = size(f); return `<figure><img src="/src/assets/work/${f}.webp" width="${w}" height="${h}" alt="${alt}"${first ? '' : ' loading="lazy"'}><figcaption>${cap}</figcaption></figure>` }
projects.forEach((p, i) => {
  const next = projects[(i + 1) % projects.length]
  writeFileSync(`work/${p.slug}.html`, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${p.name}, by Yabets Kifle</title>
<meta name="description" content="${p.lead}">
<meta name="theme-color" content="${p.bg}">
<link rel="canonical" href="${SITE}/work/${p.slug}">
<meta property="og:type" content="article">
<meta property="og:title" content="${p.name}, by Yabets Kifle">
<meta property="og:description" content="${p.lead}">
<meta property="og:url" content="${SITE}/work/${p.slug}">
<meta property="og:image" content="${SITE}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/src/assets/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/src/style.css">
<link rel="stylesheet" href="/src/work.css">
</head>
<body class="work" style="--floor:${p.bg};--on:${p.fg}">
<a class="skip" href="#main">Skip to the content</a>
<header class="top">
  <a class="plate" href="/">Yabets Kifle</a>
  <nav class="plate" aria-label="Main"><a href="/#harifmoments">Work</a><a href="/#about">About</a><a href="/#contact">Contact</a></nav>
</header>
<main id="main" tabindex="-1">
  <div class="sign"><div>
    <h1>${p.name}</h1>
    <p class="lead">${p.lead}</p>
    ${p.link ? `<p class="actions"><a class="button" href="${p.link[0]}">${p.link[1]}</a>${p.more ? ` <a class="textlink" href="${SITE}${p.more[0]}">${p.more[1]}</a>` : ''}</p>` : ''}
  </div></div>
  <dl class="facts"><div><dt>My part</dt><dd>${p.role}</dd></div><div><dt>When</dt><dd>${p.when}</dd></div><div><dt>Built with</dt><dd>${p.stack}</dd></div></dl>
  ${p.pics[0] ? fig(p.pics[0], true) : ''}
  <section><h2>Why it exists</h2><div>${p.why.map(x => `<p class="lead">${x}</p>`).join('')}</div></section>
  <section><h2>What I built</h2><ul>${p.built.map(x => `<li>${x}</li>`).join('')}</ul></section>
  ${p.pics[1] ? fig(p.pics[1]) : ''}
  <section><h2>Worth knowing</h2><div>${p.hard.map(([h, t]) => `<h3>${h}</h3><p>${t}</p>`).join('')}</div></section>
  <nav class="next" aria-label="More projects"><a href="/work/${next.slug}"><span>Next project</span><b>${next.name}</b></a><a class="textlink" href="/#harifmoments">Back to the building</a></nav>
</main>
</body>
</html>
`)
})
export const slugs = projects.map(p => p.slug)
