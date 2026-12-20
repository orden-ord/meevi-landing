/* Meevi landing interactions: mobile menu, chat demo, pricing handoff, FAQ, application form. */
(() => {
  'use strict';

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => motionQuery.matches;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /* ---------------- Mobile menu ---------------- */
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  if (menuToggle && mobileMenu) {
    const setMenu = (open) => {
      mobileMenu.hidden = !open;
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', menuToggle.dataset[open ? 'closeLabel' : 'openLabel']);
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) {
        const firstLink = mobileMenu.querySelector('a');
        if (firstLink) firstLink.focus();
      }
    };

    menuToggle.addEventListener('click', () => setMenu(mobileMenu.hidden));

    mobileMenu.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !mobileMenu.hidden) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    const desktop = window.matchMedia('(min-width: 1021px)');
    const onDesktop = (event) => {
      if (event.matches && !mobileMenu.hidden) setMenu(false);
    };
    if (desktop.addEventListener) desktop.addEventListener('change', onDesktop);
    else desktop.addListener(onDesktop);
  }

  /* ---------------- FAQ: one open item at a time ---------------- */
  const faqItems = Array.from(document.querySelectorAll('.faq-item'));
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  /* ---------------- Hero chat demo ---------------- */
  const demoRoot = document.getElementById('chat-demo');
  if (demoRoot) initDemo(demoRoot);

  function initDemo(root) {
    let config;
    try {
      config = JSON.parse(root.dataset.config || '{}');
    } catch (error) {
      return;
    }

    const log = root.querySelector('#chat-log');
    const quickBox = root.querySelector('#chat-quick');
    const chipsBox = root.querySelector('.chat-chips');
    const form = root.querySelector('#chat-form');
    const input = root.querySelector('#chat-input');
    const send = root.querySelector('.chat-send');
    const avatarTemplate = document.getElementById('tpl-bot-avatar');
    if (!log || !form || !input || !send) return;

    let runId = 0;
    let answering = false;
    let currentTyping = null;

    const scrollToLatest = () => {
      log.scrollTop = log.scrollHeight;
    };

    const avatarNode = () => {
      const wrap = document.createElement('span');
      wrap.className = 'msg-avatar';
      wrap.setAttribute('aria-hidden', 'true');
      if (avatarTemplate) wrap.appendChild(avatarTemplate.content.cloneNode(true));
      return wrap;
    };

    const addMessage = (from, text, tag) => {
      const row = document.createElement('div');
      row.className = `msg msg--${from}`;
      if (from === 'bot') row.appendChild(avatarNode());

      const bubble = document.createElement('div');
      bubble.className = 'msg-bubble';
      bubble.appendChild(document.createTextNode(text));

      if (tag) {
        const badge = document.createElement('span');
        badge.className = 'msg-tag';
        badge.textContent = tag;
        bubble.appendChild(badge);
      }

      row.appendChild(bubble);
      log.appendChild(row);
      scrollToLatest();
      return row;
    };

    const removeTyping = () => {
      if (currentTyping) {
        currentTyping.remove();
        currentTyping = null;
      }
      log.querySelectorAll('.msg--typing').forEach((node) => node.remove());
    };

    const showTyping = () => {
      removeTyping();
      const row = document.createElement('div');
      row.className = 'msg msg--bot msg--typing';
      row.appendChild(avatarNode());

      const bubble = document.createElement('div');
      bubble.className = 'msg-bubble typing-bubble';
      bubble.setAttribute('role', 'status');
      bubble.setAttribute('aria-label', config.typing || 'typing');
      for (let i = 0; i < 3; i += 1) {
        const dot = document.createElement('span');
        dot.className = 'typing-dot';
        dot.setAttribute('aria-hidden', 'true');
        bubble.appendChild(dot);
      }
      row.appendChild(bubble);
      log.appendChild(row);
      currentTyping = row;
      scrollToLatest();
      return row;
    };

    const showQuick = () => {
      if (quickBox) quickBox.hidden = false;
    };

    const normalize = (value) => String(value).toLowerCase().replace(/ё/g, 'е').trim();

    const findAnswer = (question) => {
      const normalized = normalize(question);
      if (!normalized) return null;
      return (config.quick || []).find((item) =>
        (item.keywords || []).some((keyword) => normalized.includes(normalize(keyword)))
      );
    };

    const playIntro = async () => {
      const id = (runId += 1);

      if (reduced()) {
        addMessage('bot', config.greeting || '');
        (config.script || []).forEach((item) => addMessage(item.from, item.text, item.tag));
        showQuick();
        return;
      }

      await wait(550);
      if (id !== runId) return;
      addMessage('bot', config.greeting || '');
      await wait(750);

      for (const item of config.script || []) {
        if (id !== runId) return;

        if (item.from === 'user') {
          await wait(600);
          if (id !== runId) return;
          addMessage('user', item.text);
        } else {
          await wait(380);
          if (id !== runId) return;
          showTyping();
          await wait(900);
          if (id !== runId) return;
          removeTyping();
          addMessage('bot', item.text, item.tag);
          await wait(450);
        }
      }

      if (id !== runId) return;
      showQuick();
    };

    const ask = async (question, chip) => {
      const text = String(question || '').trim();
      if (!text || answering) return;

      runId += 1; // interrupting the auto-play cancels it
      removeTyping();
      answering = true;
      input.disabled = true;
      send.disabled = true;

      if (chip) chip.hidden = true;
      addMessage('user', text);
      input.value = '';

      if (!reduced()) {
        showTyping();
        await wait(700);
        removeTyping();
      }

      const match = findAnswer(text);
      addMessage('bot', match ? match.a : config.fallback);

      answering = false;
      input.disabled = false;
      send.disabled = false;
    };

    if (chipsBox) {
      chipsBox.addEventListener('click', (event) => {
        const chip = event.target.closest('.chat-chip');
        if (!chip) return;
        const item = (config.quick || [])[Number(chip.dataset.q)];
        if (item) ask(item.q, chip);
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!input.value.trim()) {
        input.focus();
        return;
      }
      ask(input.value);
    });

    playIntro();
  }

  /* ---------------- Pricing → application form ---------------- */
  const planInput = document.getElementById('plan-input');
  const planNote = document.getElementById('plan-note');
  const planName = document.getElementById('plan-note-name');
  const planReset = document.getElementById('plan-reset');
  let lastPlanButton = null;
  let restoreFormView = null;

  document.querySelectorAll('.js-plan').forEach((button) => {
    button.addEventListener('click', () => {
      if (typeof restoreFormView === 'function') restoreFormView(false);
      lastPlanButton = button;
      if (planInput) planInput.value = button.dataset.plan || '';
      if (planName) planName.textContent = button.dataset.planLabel || '';
      if (planNote) planNote.hidden = false;
    });
  });

  if (planReset) {
    planReset.addEventListener('click', () => {
      if (planInput) planInput.value = '';
      if (planNote) planNote.hidden = true;
      if (lastPlanButton) lastPlanButton.focus();
    });
  }

  /* ---------------- Application form ---------------- */
  const applyForm = document.getElementById('apply-form');
  if (applyForm) initForm(applyForm);

  function initForm(form) {
    let config;
    try {
      config = JSON.parse(form.dataset.config || '{}');
    } catch (error) {
      config = {};
    }
    const errors = config.errors || {};

    const statusEl = document.getElementById('form-status');
    const submitBtn = document.getElementById('form-submit');
    const successEl = document.getElementById('form-success');
    const againBtn = document.getElementById('form-again');
    const originalButtonNodes = submitBtn ? Array.from(submitBtn.childNodes).map((node) => node.cloneNode(true)) : [];

    const fields = {
      name: form.querySelector('#f-name'),
      company: form.querySelector('#f-company'),
      contact: form.querySelector('#f-contact'),
      date: form.querySelector('#f-date'),
      scale: form.querySelector('#f-scale'),
      consent: form.querySelector('#f-consent'),
    };
    const honeypot = form.querySelector('#hp-website');
    const keys = ['name', 'company', 'contact', 'date', 'scale', 'consent'];

    let submitting = false;

    const todayISO = () => {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    };
    if (fields.date) fields.date.min = todayISO();

    const setError = (key, message) => {
      const field = fields[key];
      const errorEl = document.getElementById(`err-${key}`);
      const text = message || '';
      if (errorEl) {
        errorEl.textContent = text;
        errorEl.hidden = !text;
      }
      if (field) {
        if (text) field.setAttribute('aria-invalid', 'true');
        else field.removeAttribute('aria-invalid');
      }
    };

    const validateField = (key) => {
      const field = fields[key];
      if (!field) return true;
      let message = '';
      const value = key === 'consent' ? '' : String(field.value || '').trim();

      if (key === 'name' && value.length < 2) message = errors.name;
      if (key === 'company' && value.length < 2) message = errors.company;

      if (key === 'contact') {
        if (value.length < 3) {
          message = errors.contact;
        } else {
          const digits = value.replace(/\D/g, '');
          const isPhone = /^[+\d][\d\s\-()]{8,}$/.test(value) && digits.length >= 10 && digits.length <= 15;
          const isTelegram = /^@?[A-Za-z][A-Za-z0-9_]{4,31}$/.test(value);
          if (!isPhone && !isTelegram) message = errors.contactFormat;
        }
      }

      if (key === 'date') {
        if (!value) {
          message = errors.date;
        } else {
          const [y, m, d] = value.split('-').map(Number);
          const chosen = new Date(y, (m || 1) - 1, d || 1);
          const now = new Date();
          const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          if (!y || !m || !d || Number.isNaN(chosen.getTime())) message = errors.date;
          else if (chosen < today) message = errors.datePast;
        }
      }

      if (key === 'scale' && !value) message = errors.scale;
      if (key === 'consent' && !field.checked) message = errors.consent;

      setError(key, message || '');
      return !message;
    };

    const showStatus = (message) => {
      if (!statusEl) return;
      statusEl.textContent = message || '';
      statusEl.hidden = !message;
    };

    const restoreForm = (focusField) => {
      if (successEl) successEl.hidden = true;
      form.hidden = false;
      if (focusField) {
        const target = focusField === true ? fields.name : focusField;
        if (target) target.focus();
      }
    };
    restoreFormView = restoreForm;

    keys.forEach((key) => {
      const field = fields[key];
      if (!field) return;
      const eventName = field.tagName === 'SELECT' || field.type === 'checkbox' || field.type === 'date' ? 'change' : 'input';
      field.addEventListener(eventName, () => {
        showStatus('');
        if (field.getAttribute('aria-invalid') === 'true') validateField(key);
      });
      field.addEventListener('blur', () => {
        if (field.type === 'checkbox') return;
        if (field.value && field.getAttribute('aria-invalid') === 'true') validateField(key);
      });
    });

    if (againBtn) {
      againBtn.addEventListener('click', () => {
        restoreForm(true);
        showStatus('');
        if (successEl) successEl.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
      });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submitting) return;
      showStatus('');

      let firstInvalid = null;
      keys.forEach((key) => {
        const valid = validateField(key);
        if (!valid && !firstInvalid) firstInvalid = fields[key];
      });

      if (firstInvalid) {
        showStatus(errors.validation || '');
        firstInvalid.focus();
        return;
      }

      const payload = {
        name: fields.name.value.trim(),
        company: fields.company.value.trim(),
        contact: fields.contact.value.trim(),
        event_date: fields.date.value,
        scale: fields.scale.value,
        consent: fields.consent.checked,
        plan: planInput ? planInput.value : '',
        website: honeypot ? honeypot.value : '',
        locale: document.documentElement.lang === 'en' ? 'en' : 'ru',
      };

      submitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = config.sending || '…';
      }

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        const response = await fetch('/api/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        let data = null;
        try {
          data = await response.json();
        } catch (error) {
          data = null;
        }

        if (response.ok && data && data.ok) {
          form.reset();
          keys.forEach((key) => setError(key, ''));
          if (planInput) planInput.value = '';
          if (planNote) planNote.hidden = true;
          showStatus('');
          form.hidden = true;
          if (successEl) {
            successEl.hidden = false;
            successEl.focus({ preventScroll: true });
            successEl.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
          }
          return;
        }

        if (response.status === 429) {
          showStatus(errors.rate);
        } else if (response.status === 422) {
          const serverFields = (data && data.fields) || {};
          let firstKey = null;
          keys.forEach((key) => {
            if (serverFields[key]) {
              setError(key, serverFields[key]);
              if (!firstKey) firstKey = key;
            }
          });
          showStatus((data && data.message) || errors.validation);
          if (firstKey && fields[firstKey]) fields[firstKey].focus();
        } else {
          showStatus(errors.server);
        }
      } catch (error) {
        showStatus(errors.network);
      } finally {
        submitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.replaceChildren(...originalButtonNodes.map((node) => node.cloneNode(true)));
        }
      }
    });
  }
})();
