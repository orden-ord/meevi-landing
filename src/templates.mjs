import { icon, mark } from './icons.mjs';
import { legal, SITE_URL, PARTNER_TEXT_RU } from './content.mjs';

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const attrJson = (obj) => esc(JSON.stringify(obj));

function head(c, { title, description, pagePath, isPrivacy = false, jsonLd }) {
  const canonical = `${SITE_URL}${pagePath}`;
  const ruUrl = `${SITE_URL}${isPrivacy ? '/privacy.html' : '/'}`;
  const enUrl = `${SITE_URL}${isPrivacy ? '/en/privacy.html' : '/en/'}`;
  return `<!doctype html>
<html lang="${c.htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#1F47F5">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="alternate" hreflang="ru" href="${esc(ruUrl)}">
  <link rel="alternate" hreflang="en" href="${esc(enUrl)}">
  <link rel="alternate" hreflang="x-default" href="${esc(ruUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Meevi">
  <meta property="og:title" content="${esc(isPrivacy ? title : c.meta.ogTitle)}">
  <meta property="og:description" content="${esc(isPrivacy ? description : c.meta.ogDescription)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(SITE_URL)}/assets/img/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(c.meta.imageAlt)}">
  <meta property="og:locale" content="${c.ogLocale}">
  <meta property="og:locale:alternate" content="${c.ogLocaleAlt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(isPrivacy ? title : c.meta.ogTitle)}">
  <meta name="twitter:description" content="${esc(isPrivacy ? description : c.meta.ogDescription)}">
  <meta name="twitter:image" content="${esc(SITE_URL)}/assets/img/og-image.png">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preload" href="/assets/fonts/unbounded-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/unbounded-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/onest-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/onest-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/styles.css">
  <script src="/assets/js/app.js" defer></script>${jsonLd ? `\n  <script type="application/ld+json">${jsonLd}</script>` : ''}
</head>`;
}

function header(c, { homePrefix, isPrivacy }) {
  const links = c.nav
    .map(([hash, label]) => `<a class="nav-link" href="${homePrefix}${hash}">${esc(label)}</a>`)
    .join('');
  const mobileLinks = c.nav
    .map(([hash, label], i) => `<a class="mobile-link" href="${homePrefix}${hash}"><span class="mobile-link-num" aria-hidden="true">0${i + 1}</span>${esc(label)}</a>`)
    .join('');
  const langHref = isPrivacy ? c.enPrivacyPath : c.enPath;
  return `<header class="site-header" id="site-header">
    <div class="container header-inner">
      <a class="brand" href="${c.brandHome}" aria-label="Meevi — ${c.code === 'ru' ? 'на главную' : 'home'}">${mark('brand-mark--header')}<span class="brand-word">meevi</span></a>
      <nav class="nav-desktop" aria-label="${esc(c.navLabel)}">${links}</nav>
      <div class="header-actions">
        <a class="lang-link" href="${langHref}" hreflang="${c.code === 'ru' ? 'en' : 'ru'}" lang="${c.code === 'ru' ? 'en' : 'ru'}" aria-label="${esc(c.switchLabel)}">${c.switchShort}</a>
        <a class="btn btn--primary btn--sm header-cta" href="${homePrefix}#apply">${esc(c.hero.primary)}</a>
        <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="${esc(c.menuOpen)}" data-open-label="${esc(c.menuOpen)}" data-close-label="${esc(c.menuClose)}">
          <span class="menu-icon menu-icon--open">${icon('menu')}</span>
          <span class="menu-icon menu-icon--close">${icon('close')}</span>
        </button>
      </div>
    </div>
    <div class="mobile-menu" id="mobile-menu" hidden>
      <nav class="mobile-nav" aria-label="${esc(c.navLabel)}">${mobileLinks}</nav>
      <a class="btn btn--primary btn--lg mobile-cta" href="${homePrefix}#apply">${esc(c.hero.primary)} ${icon('arrow')}</a>
      <a class="lang-link lang-link--mobile" href="${langHref}" hreflang="${c.code === 'ru' ? 'en' : 'ru'}" lang="${c.code === 'ru' ? 'en' : 'ru'}">${esc(c.switchLabel)}</a>
    </div>
  </header>`;
}

function footer(c, { homePrefix }) {
  const links = c.nav.map(([hash, label]) => `<li><a class="footer-link" href="${homePrefix}${hash}">${esc(label)}</a></li>`).join('');
  return `<footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <a class="brand brand--footer" href="${c.brandHome}" aria-label="Meevi">${mark('brand-mark--header')}<span class="brand-word">meevi</span></a>
        <p class="footer-desc">${esc(c.footer.desc)}</p>
      </div>
      <nav class="footer-col" aria-label="${esc(c.footer.navTitle)}">
        <h2 class="footer-title">${esc(c.footer.navTitle)}</h2>
        <ul class="footer-list">${links}</ul>
      </nav>
      <div class="footer-col">
        <h2 class="footer-title">${esc(c.footer.contactsTitle)}</h2>
        <ul class="footer-list">
          <li><a class="footer-link" href="mailto:${legal.email}">${icon('mail')}<span>${legal.email}</span></a></li>
          <li><a class="footer-link" href="${legal.telegramUrl}" target="_blank" rel="noopener noreferrer">${icon('telegram')}<span>${legal.telegram}</span></a></li>
          <li><span class="footer-text">${icon('pin')}<span>${esc(legal.location)}</span></span></li>
        </ul>
      </div>
      <div class="footer-col">
        <h2 class="footer-title">${esc(c.footer.docsTitle)}</h2>
        <ul class="footer-list">
          <li><a class="footer-link" href="${c.privacyPath}">${esc(c.footer.privacy)}</a></li>
          <li><a class="footer-link" href="${homePrefix}#apply">${esc(c.footer.request)}</a></li>
        </ul>
      </div>
    </div>
    <div class="container footer-legal">
      <p>© 2026 ${esc(legal.company)}. ${esc(c.footer.rights)}</p>
      <p>${esc(c.footer.inn)} ${esc(legal.inn)} · ${esc(c.footer.ogrn)} ${esc(legal.ogrn)}</p>
    </div>
    <div class="footer-word" aria-hidden="true">meevi</div>
  </footer>`;
}

function hero(c) {
  const demoConfig = {
    greeting: c.chat.greeting,
    script: c.chat.script,
    quick: c.chat.quick,
    fallback: c.chat.fallback,
    typing: c.chat.typing,
  };
  const chips = c.chat.quick
    .slice(0, 3)
    .map((item, i) => `<button class="chat-chip" type="button" data-q="${i}">${esc(item.q)}</button>`)
    .join('');
  const points = c.hero.points.map((p) => `<li>${icon('check')}<span>${esc(p)}</span></li>`).join('');
  return `<section class="hero" id="top" aria-labelledby="hero-title">
      <div class="hero-grid-bg" aria-hidden="true"></div>
      <div class="container hero-grid">
        <div class="hero-copy">
          <p class="hero-badge"><span class="hero-badge-dot" aria-hidden="true"></span>${esc(c.hero.badge)}</p>
          <h1 class="hero-title" id="hero-title">${esc(c.hero.h1a)}<br><span class="hero-title-accent">${esc(c.hero.h1b)}</span></h1>
          <p class="hero-sub">${esc(c.hero.sub)}</p>
          <div class="hero-actions">
            <a class="btn btn--primary btn--lg" href="#apply">${esc(c.hero.primary)} ${icon('arrow')}</a>
            <a class="btn btn--ghost btn--lg" href="#how">${esc(c.hero.secondary)}</a>
          </div>
          <ul class="hero-points">${points}</ul>
          <p class="hero-proof"><span class="hero-proof-dot" aria-hidden="true"></span>${esc(c.hero.proof)}</p>
        </div>
        <div class="hero-demo">
          <div class="demo-stage">
            <div class="demo-backdrop" aria-hidden="true"></div>
            <div class="chat-card" id="chat-demo" data-config="${attrJson(demoConfig)}">
              <div class="chat-head">
                <span class="chat-avatar">${mark('brand-mark--sm')}</span>
                <span class="chat-who"><strong>${esc(c.chat.name)}</strong><span class="chat-status"><span class="online-dot" aria-hidden="true"></span>${esc(c.chat.role)} · ${esc(c.chat.online)}</span></span>
                <span class="chat-demo-tag">${esc(c.chat.demoTag)}</span>
              </div>
              <div class="chat-log" id="chat-log" role="log" aria-live="polite" aria-label="${esc(c.chat.logLabel)}" tabindex="0"><noscript><p class="chat-noscript">${esc(c.chat.noscript)}</p></noscript></div>
              <div class="chat-quick" id="chat-quick" hidden>
                <span class="chat-quick-title">${esc(c.chat.quickTitle)}</span>
                <div class="chat-chips">${chips}</div>
              </div>
              <form class="chat-form" id="chat-form" novalidate>
                <label class="sr-only" for="chat-input">${esc(c.chat.inputLabel)}</label>
                <input class="chat-input" id="chat-input" name="question" type="text" placeholder="${esc(c.chat.inputPlaceholder)}" autocomplete="off" maxlength="300">
                <button class="chat-send" type="submit" aria-label="${esc(c.chat.sendLabel)}">${icon('send')}</button>
              </form>
            </div>
          </div>
          <template id="tpl-bot-avatar">${mark('brand-mark--sm')}</template>
        </div>
      </div>
    </section>`;
}

function ticker(c) {
  const group = c.ticker.map((item) => `<span class="ticker-item">${esc(item)}${icon('spark')}</span>`).join('');
  return `<div class="ticker" aria-hidden="true">
      <div class="ticker-track">
        <div class="ticker-group">${group}</div>
        <div class="ticker-group">${group}</div>
      </div>
    </div>`;
}

function problemVisual(card) {
  if (card.kind === 'questions') {
    return `<div class="pv-bubbles">${card.bubbles.map((b, i) => `<span class="pv-bubble pv-bubble--${i + 1}">${esc(b)}</span>`).join('')}</div>`;
  }
  if (card.kind === 'inbox') {
    return `<div class="pv-inbox">${card.notes.map((n) => `<div class="pv-note"><span class="pv-note-dot" aria-hidden="true"></span><span class="pv-note-text">${esc(n.text)}</span><span class="pv-note-time">${esc(n.time)}</span></div>`).join('')}</div>`;
  }
  return `<div class="pv-schedule">
      <div class="pv-slot pv-slot--old"><span>${esc(card.old)}</span></div>
      <div class="pv-arrow" aria-hidden="true">${icon('arrowDown')}</div>
      <div class="pv-slot pv-slot--new"><span>${esc(card.now)}</span><span class="pv-tag">${esc(card.tag)}</span></div>
    </div>`;
}

function problem(c) {
  const cards = c.problem.cards
    .map((card) => `<article class="problem-card problem-card--${card.kind}">
        <div class="problem-visual">${problemVisual(card)}</div>
        <h3 class="problem-title">${esc(card.title)}</h3>
        <p class="problem-text">${esc(card.text)}</p>
      </article>`)
    .join('');
  return `<section class="section problem" id="problem" aria-labelledby="problem-title">
      <div class="container">
        <div class="section-head section-head--split">
          <div><p class="kicker">${esc(c.problem.kicker)}</p><h2 id="problem-title">${esc(c.problem.title)}</h2></div>
          <p class="section-lead">${esc(c.problem.lead)}</p>
        </div>
        <div class="problem-grid">${cards}</div>
      </div>
    </section>`;
}

function stepVisual(kind, v) {
  if (kind === 'docs') {
    return `<div class="sv-docs">${v.docs.map((d, i) => `<span class="sv-doc sv-doc--${i + 1}">${icon('doc')}<span>${esc(d)}</span></span>`).join('')}</div>`;
  }
  if (kind === 'bot') {
    return `<div class="sv-bot">${mark('brand-mark--md')}<span class="sv-bot-text"><strong>${esc(v.botName)}</strong><span><i class="online-dot" aria-hidden="true"></i>${esc(v.botStatus)}</span></span></div>`;
  }
  if (kind === 'ask') {
    return `<div class="sv-ask"><span class="sv-bubble sv-bubble--user">${esc(v.askQ)}</span><span class="sv-bubble sv-bubble--bot">${esc(v.askA)}</span></div>`;
  }
  return `<div class="sv-handoff">${icon('handoff')}<span><strong>${esc(v.handoff)}</strong><small>${esc(v.handoffSub)}</small></span></div>`;
}

function how(c) {
  const steps = c.how.steps
    .map((s, i) => `<li class="step step--${s.kind}">
        <span class="step-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <h3 class="step-title">${esc(s.title)}</h3>
        <p class="step-text">${esc(s.text)}</p>
        <div class="step-visual">${stepVisual(s.kind, c.how.visuals)}</div>
      </li>`)
    .join('');
  return `<section class="section how" id="how" aria-labelledby="how-title">
      <div class="container">
        <div class="section-head section-head--split">
          <div><p class="kicker">${esc(c.how.kicker)}</p><h2 id="how-title">${esc(c.how.title)}</h2></div>
          <p class="section-lead">${esc(c.how.lead)}</p>
        </div>
        <ol class="steps">${steps}</ol>
      </div>
    </section>`;
}

function featureVisual(card) {
  if (card.kind === 'answers') {
    return `<div class="fv-chat">
        <div class="fv-bubble fv-bubble--user">${esc(card.q)}</div>
        <div class="fv-bubble fv-bubble--bot">${esc(card.a)}<span class="fv-typing" aria-hidden="true"><i></i><i></i><i></i></span></div>
      </div>`;
  }
  if (card.kind === 'schedule') {
    return `<div class="fv-schedule">${card.rows.map(([t, name], i) => `<div class="fv-row${i === card.rows.length - 1 ? ' fv-row--active' : ''}"><span class="fv-time">${esc(t)}</span><span class="fv-event">${esc(name)}</span>${i === card.rows.length - 1 ? `<span class="fv-remind">${icon('clock')}${esc(card.remind)}</span>` : ''}</div>`).join('')}</div>`;
  }
  if (card.kind === 'broadcast') {
    return `<div class="fv-broadcast">
        <div class="fv-bc-top">${icon('megaphone')}<span>${esc(card.to)}</span></div>
        <div class="fv-bc-msg">${esc(card.msg)}</div>
        <div class="fv-bc-sent">${icon('check')}<span>${esc(card.sent)}</span></div>
      </div>`;
  }
  if (card.kind === 'stats') {
    return `<div class="fv-stats">
        <span class="fv-stats-label">${esc(card.label)}</span>
        <div class="fv-bars" role="img" aria-label="${esc(card.label)}">${card.bars.map(([name, val, color]) => `<div class="fv-bar-col"><span class="fv-bar-val">${val}%</span><span class="fv-bar fv-bar--${color} fv-bar--h${val}"></span><span class="fv-bar-name">${esc(name)}</span></div>`).join('')}</div>
      </div>`;
  }
  if (card.kind === 'knowledge') {
    return `<div class="fv-knowledge"><span class="fv-shield">${icon('shield')}</span><div class="fv-chips">${card.chips.map((ch) => `<span>${esc(ch)}</span>`).join('')}</div></div>`;
  }
  return `<div class="fv-dialog">
      <div class="fv-bubble fv-bubble--user">${esc(card.q)}</div>
      <div class="fv-bubble fv-bubble--bot">${esc(card.a)}</div>
      <span class="fv-handoff">${icon('handoff')}${esc(card.tag)}</span>
    </div>`;
}

function features(c) {
  const spanClass = {
    answers: 'feature--answers',
    schedule: 'feature--schedule',
    broadcast: 'feature--broadcast',
    stats: 'feature--stats',
    knowledge: 'feature--knowledge',
    handoff: 'feature--handoff',
  };
  const cards = c.features.cards
    .map((card) => `<article class="feature ${spanClass[card.kind]}">
        <div class="feature-head">
          <span class="feature-icon">${icon(card.icon)}</span>
          <h3 class="feature-title">${esc(card.title)}</h3>
        </div>
        <p class="feature-text">${esc(card.text)}</p>
        <div class="feature-visual">${featureVisual(card)}</div>
      </article>`)
    .join('');
  return `<section class="section features" id="features" aria-labelledby="features-title">
      <div class="container">
        <div class="section-head section-head--split">
          <div><p class="kicker">${esc(c.features.kicker)}</p><h2 id="features-title">${esc(c.features.title)}</h2></div>
          <p class="section-lead">${esc(c.features.lead)}</p>
        </div>
        <div class="bento">${cards}</div>
      </div>
    </section>`;
}

function pilot(c) {
  const stats = c.pilot.stats
    .map((s) => `<div class="case-stat"><span class="case-value">${esc(s.value)}</span><span class="case-stat-text"><span class="case-label">${esc(s.label)}</span><span class="case-sub">${esc(s.note)}</span></span></div>`)
    .join('');
  const tags = c.pilot.tags.map((t) => `<span class="case-tag-pill">${esc(t)}</span>`).join('');
  return `<section class="section pilot" id="case" aria-labelledby="pilot-title">
      <div class="container pilot-grid">
        <div class="pilot-copy">
          <p class="kicker kicker--light">${esc(c.pilot.kicker)}</p>
          <h2 id="pilot-title">${esc(c.pilot.title)}</h2>
          <p class="pilot-text">${esc(c.pilot.text)}</p>
          <div class="pilot-tags">${tags}</div>
        </div>
        <aside class="case-card" aria-label="${esc(c.pilot.cardTitle)}">
          <div class="case-card-head"><span class="case-card-title">${esc(c.pilot.cardTitle)}</span><span class="case-card-city">${icon('pin')}${esc(c.pilot.city)}</span></div>
          <p class="case-event">${esc(c.pilot.event)}</p>
          <div class="case-stats">${stats}</div>
          <p class="case-card-note">${esc(c.pilot.note)}</p>
        </aside>
      </div>
    </section>`;
}

function pricing(c) {
  const plans = c.pricing.plans
    .map((p) => `<article class="plan-card${p.featured ? ' plan-card--featured' : ''}">
        ${p.featured ? `<span class="plan-badge">${esc(c.pricing.badge)}</span>` : ''}
        <h3 class="plan-name">${esc(p.name)}</h3>
        <p class="plan-tagline">${esc(p.tagline)}</p>
        <p class="plan-price">${esc(c.pricing.priceLabel)}</p>
        <ul class="plan-features">${p.features.map((f) => `<li>${icon('check')}<span>${esc(f)}</span></li>`).join('')}</ul>
        <a class="btn ${p.featured ? 'btn--primary' : 'btn--outline'} btn--full js-plan" href="#apply" data-plan="${p.key}" data-plan-label="${esc(p.name)}" aria-label="${esc(c.pricing.planAria)} «${esc(p.name)}»">${esc(c.pricing.cta)} ${icon('arrow')}</a>
      </article>`)
    .join('');
  return `<section class="section pricing" id="pricing" aria-labelledby="pricing-title">
      <div class="container">
        <div class="section-head section-head--split">
          <div><p class="kicker">${esc(c.pricing.kicker)}</p><h2 id="pricing-title">${esc(c.pricing.title)}</h2></div>
          <p class="section-lead">${esc(c.pricing.lead)}</p>
        </div>
        <div class="plans">${plans}</div>
        <p class="pricing-note">${esc(c.pricing.footnote)}</p>
      </div>
    </section>`;
}

function faq(c) {
  const items = c.faq.items
    .map((it, i) => `<details class="faq-item"${i === 0 ? ' open' : ''}>
        <summary class="faq-q"><span>${esc(it.q)}</span><span class="faq-icon" aria-hidden="true">${icon('plus')}</span></summary>
        <div class="faq-a"><p>${esc(it.a)}</p></div>
      </details>`)
    .join('');
  return `<section class="section faq" id="faq" aria-labelledby="faq-title">
      <div class="container faq-grid">
        <div class="faq-intro">
          <p class="kicker">${esc(c.faq.kicker)}</p>
          <h2 id="faq-title">${esc(c.faq.title)}</h2>
          <p class="section-lead">${esc(c.faq.lead)}</p>
          <div class="faq-contacts">
            <a class="contact-link" href="${legal.telegramUrl}" target="_blank" rel="noopener noreferrer">${icon('telegram')}<span>${legal.telegram}</span></a>
            <a class="contact-link" href="mailto:${legal.email}">${icon('mail')}<span>${legal.email}</span></a>
          </div>
        </div>
        <div class="faq-list">${items}</div>
      </div>
    </section>`;
}

function fieldInput(id, name, label, placeholder, autocomplete, maxlength, type = 'text', inputmode = '') {
  return `<div class="field">
      <label for="${id}">${esc(label)} <span class="req" aria-hidden="true">*</span></label>
      <input id="${id}" name="${name}" type="${type}"${inputmode ? ` inputmode="${inputmode}"` : ''} placeholder="${esc(placeholder)}" autocomplete="${autocomplete}"${maxlength ? ` maxlength="${maxlength}"` : ''} required aria-describedby="err-${name}">
      <p class="field-error" id="err-${name}" hidden></p>
    </div>`;
}

function applyForm(c) {
  const f = c.form;
  const cfg = { errors: f.errors, sending: f.sending, submit: f.submit };
  const inputs = fieldInput('f-name', 'name', f.fields.name.label, f.fields.name.placeholder, 'name', 80);
  const company = fieldInput('f-company', 'company', f.fields.company.label, f.fields.company.placeholder, 'organization', 120);
  const contact = fieldInput('f-contact', 'contact', f.fields.contact.label, f.fields.contact.placeholder, 'tel', 120, 'text', 'tel');
  const date = fieldInput('f-date', 'date', f.fields.date.label, '', 'off', 0, 'date');
  const options = f.scaleOptions.map(([v, label]) => `<option value="${v}">${esc(label)}</option>`).join('');
  const points = f.bullets.map((b, i) => `<li><span class="apply-point-num" aria-hidden="true">${i + 1}</span><span>${esc(b)}</span></li>`).join('');
  return `<section class="section apply" id="apply" aria-labelledby="apply-title">
      <div class="apply-grid-bg" aria-hidden="true"></div>
      <div class="container apply-grid">
        <div class="apply-copy">
          <p class="kicker kicker--light">${esc(f.kicker)}</p>
          <h2 id="apply-title">${esc(f.title)}</h2>
          <p class="apply-lead">${esc(f.lead)}</p>
          <ol class="apply-points">${points}</ol>
          <div class="apply-contacts">
            <p class="apply-contacts-label">${esc(f.contactLabel)}</p>
            <div class="apply-contact-links">
              <a class="contact-link contact-link--light" href="${legal.telegramUrl}" target="_blank" rel="noopener noreferrer">${icon('telegram')}<span>${legal.telegram}</span></a>
              <a class="contact-link contact-link--light" href="mailto:${legal.email}">${icon('mail')}<span>${legal.email}</span></a>
            </div>
          </div>
        </div>
        <div class="form-card">
          <div class="plan-note" id="plan-note" hidden>
            <span class="plan-note-text"><span>${esc(f.planPrefix)}</span> <strong id="plan-note-name"></strong></span>
            <button class="plan-reset" type="button" id="plan-reset" aria-label="${esc(f.planRemove)}">${icon('close')}</button>
          </div>
          <form class="apply-form" id="apply-form" data-config="${attrJson(cfg)}" novalidate>
            <input type="hidden" name="plan" id="plan-input" value="">
            <div class="hp-field" aria-hidden="true">
              <label for="hp-website">Website</label>
              <input id="hp-website" name="website" type="text" tabindex="-1" autocomplete="off">
            </div>
            <div class="form-row">${inputs}${company}</div>
            <div class="form-row">${contact}${date}</div>
            <div class="field">
              <label for="f-scale">${esc(f.fields.scale.label)} <span class="req" aria-hidden="true">*</span></label>
              <div class="select-wrap">
                <select id="f-scale" name="scale" required aria-describedby="err-scale">
                  <option value="">${esc(f.fields.scale.placeholder)}</option>
                  ${options}
                </select>
              </div>
              <p class="field-error" id="err-scale" hidden></p>
            </div>
            <div class="field field--consent">
              <label class="check">
                <input type="checkbox" id="f-consent" name="consent" required aria-describedby="err-consent">
                <span class="check-box" aria-hidden="true">${icon('check')}</span>
                <span class="check-text">${esc(f.consentBefore)} <a href="${c.privacyPath}">${esc(f.consentLink)}</a>${esc(f.consentAfter)}</span>
              </label>
              <p class="field-error" id="err-consent" hidden></p>
            </div>
            <p class="form-status" id="form-status" role="alert" hidden></p>
            <button class="btn btn--primary btn--lg btn--full form-submit" id="form-submit" type="submit">${esc(f.submit)} ${icon('arrow')}</button>
            <p class="form-note">${esc(f.note)}</p>
          </form>
          <div class="form-success" id="form-success" hidden tabindex="-1">
            <span class="success-icon" aria-hidden="true">${icon('check')}</span>
            <h3 class="success-title" id="success-title">${esc(f.successTitle)}</h3>
            <p class="success-text">${esc(f.successText)}</p>
            <button class="btn btn--outline" id="form-again" type="button">${esc(f.successAgain)}</button>
          </div>
        </div>
      </div>
    </section>`;
}

function partners(c) {
  const original = c.code === 'en' ? `<p class="partner-text partner-text--original" lang="ru">${esc(PARTNER_TEXT_RU)}</p>` : '';
  return `<section class="partners" id="support" aria-labelledby="partners-title">
      <div class="container">
        <div class="partners-card">
          <p class="kicker">${esc(c.partners.kicker)}</p>
          <h2 id="partners-title">${esc(c.partners.title)}</h2>
          <div class="partner-logos">
            <a class="partner-logo partner-logo--fund" href="https://fasie.ru/" target="_blank" rel="noopener noreferrer" aria-label="${esc(c.partners.fundAlt)}">
              <img src="/assets/img/fund-logo.png" width="376" height="211" alt="${esc(c.partners.fundAlt)}" loading="lazy">
            </a>
            <span class="partner-sep" aria-hidden="true"></span>
            <a class="partner-logo partner-logo--platform" href="https://univertechpred.ru/" target="_blank" rel="noopener noreferrer" aria-label="${esc(c.partners.platformAlt)}">
              <img src="/assets/img/platform-logo.svg" width="384" height="298" alt="" loading="lazy">
              <span class="partner-platform-name">${esc(c.partners.platformName)}</span>
            </a>
          </div>
          <p class="partner-text" lang="${c.code === 'en' ? 'en' : 'ru'}">${esc(c.code === 'en' ? c.partners.textEn : c.partners.text)}</p>
          ${original}
        </div>
      </div>
    </section>`;
}

export function renderHome(c) {
  const pagePath = c.path;
  const html = `${head(c, { title: c.meta.title, description: c.meta.description, pagePath })}
<body class="page-home">
  <a class="skip-link" href="#main">${esc(c.skip)}</a>
  ${header(c, { homePrefix: '', isPrivacy: false })}
  <main id="main" tabindex="-1">
    ${hero(c)}
    ${ticker(c)}
    ${problem(c)}
    ${how(c)}
    ${features(c)}
    ${pilot(c)}
    ${pricing(c)}
    ${faq(c)}
    ${applyForm(c)}
    ${partners(c)}
  </main>
  ${footer(c, { homePrefix: '' })}
</body>
</html>
`;
  return html;
}

export function renderPrivacy(c) {
  const pagePath = c.privacyPath;
  const sections = c.privacy.sections
    .map((s) => `<section class="legal-section"><h2>${esc(s.h)}</h2>${s.p.map((p) => `<p>${esc(p)}</p>`).join('')}</section>`)
    .join('');
  return `${head(c, { title: c.privacy.metaTitle, description: c.privacy.metaDescription, pagePath, isPrivacy: true })}
<body class="page-privacy">
  <a class="skip-link" href="#main">${esc(c.skip)}</a>
  ${header(c, { homePrefix: c.path, isPrivacy: true })}
  <main class="legal-page" id="main" tabindex="-1">
    <div class="container legal-wrap">
      <a class="back-link" href="${c.brandHome}"><span class="back-arrow" aria-hidden="true">${icon('arrow')}</span>${esc(c.privacy.back)}</a>
      <article class="legal-card">
        <p class="kicker">Meevi</p>
        <h1>${esc(c.privacy.title)}</h1>
        <p class="legal-updated">${esc(c.privacy.updated)}</p>
        <p class="legal-intro">${esc(c.privacy.intro)}</p>
        ${sections}
      </article>
    </div>
  </main>
  ${footer(c, { homePrefix: c.path })}
</body>
</html>
`;
}
