/* js/ui/contact-form.js · connected: js/main.js, js/data/projects.js (PROFILE.email), index.html (#contactForm)
   code type: ui module · exports: initContactForm
   purpose: validated contact form with real endpoint support, progress-morph button and mailto/copy fallback · last edit 2026-12-27 */

import { PROFILE } from '../data/projects.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * @param {{ showToast?: (msg: string) => void }} deps
 */
export function initContactForm({ showToast = () => { } } = {}) {
  const form = document.getElementById('contactForm');
  if (!form) return;

  const nameInput = form.querySelector('[name="name"]');
  const emailInput = form.querySelector('[name="email"]');
  const messageInput = form.querySelector('[name="message"]');
  const errorEl = form.querySelector('.form__error');
  const submitBtn = form.querySelector('#submitBtn');
  const label = submitBtn?.querySelector('.submit-btn__label');

  const copyBtn = document.getElementById('copyBriefBtn');

  // Optional real endpoint: set data-endpoint="https://formspree.io/f/xxxx" on the <form>
  const endpoint = form.dataset.endpoint || '';

  let busy = false;

  const setError = (msg, field = null) => {
    if (errorEl) errorEl.textContent = msg || '';
    [nameInput, emailInput, messageInput].forEach((el) => {
      if (el) el.removeAttribute('aria-invalid');
    });
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  };

  const setProgress = (value) => {
    submitBtn?.style.setProperty('--progress', String(Math.max(0, Math.min(1, value))));
  };

  const setLabel = (text) => {
    if (!label) return;
    const textNode = Array.from(label.childNodes).find((n) => n.nodeType === Node.TEXT_NODE);
    if (textNode) textNode.textContent = text;
    else label.textContent = text;
  };

  const resetButton = () => {
    busy = false;
    submitBtn?.classList.remove('is-loading', 'is-success');
    submitBtn?.removeAttribute('disabled');
    setProgress(0);
    setLabel('Transmit Brief →');
  };

  const validate = () => {
    const name = nameInput?.value.trim() || '';
    const email = emailInput?.value.trim() || '';
    const message = messageInput?.value.trim() || '';

    if (name.length < 2) {
      setError('Name — at least 2 characters.', nameInput);
      return null;
    }
    if (!EMAIL_RE.test(email)) {
      setError('Email — use the name@domain.com format.', emailInput);
      return null;
    }
    if (message.length < 10) {
      setError('Brief — at least 10 characters (problem, timeline, or constraint).', messageInput);
      return null;
    }
    setError('');
    return { name, email, message };
  };

  const openMailto = ({ name, email, message }) => {
    const subject = encodeURIComponent(`[MENT] Project brief from ${name}`);
    const body = encodeURIComponent(`From: ${name} <${email}>\n\n${message}`);
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;

    const data = validate();
    if (!data) return;

    busy = true;
    submitBtn?.classList.add('is-loading');
    submitBtn?.setAttribute('disabled', '');
    setLabel('Sending…');

    // Simulated progress ramp (interruptible: cancelled naturally when response arrives)
    let progress = 0;
    setProgress(0.08);
    const ramp = window.setInterval(() => {
      progress = Math.min(0.88, progress + 0.08);
      setProgress(progress);
    }, 120);

    const finish = (ok) => {
      window.clearInterval(ramp);
      setProgress(1);

      if (ok) {
        submitBtn?.classList.remove('is-loading');
        submitBtn?.classList.add('is-success');
        setLabel('✓ Brief Sent');
        form.reset();
        window.setTimeout(resetButton, 2600);
        return;
      }

      resetButton();
      setLabel('Open Mail App →');
      window.setTimeout(() => setLabel('Transmit Brief →'), 3200);
    };

    if (endpoint) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: JSON.stringify(data),
        });
        finish(res.ok);
      } catch {
        finish(false);
      }
      return;
    }

    // No endpoint configured → reliable mailto fallback
    window.setTimeout(() => {
      openMailto(data);
      finish(true);
      showToast?.('Opening your mail app — or copy the brief below.');
    }, 700);
  });

  /* Copy-brief fallback button (always available) */
  copyBtn?.addEventListener('click', async () => {
    const name = nameInput?.value.trim() || 'Anonymous';
    const email = emailInput?.value.trim() || 'no-email';
    const message = messageInput?.value.trim() || '(brief left empty)';
    const brief = `To: ${PROFILE.email}\nFrom: ${name} <${email}>\nSubject: [MENT] Project brief\n\n${message}`;
    try {
      await navigator.clipboard.writeText(brief);
      showToast?.('Brief copied — paste it into a mail to ' + PROFILE.email);
    } catch {
      window.prompt('Copy this brief:', brief);
    }
  });

  // Clear invalid state as the user types
  [nameInput, emailInput, messageInput].forEach((el) => {
    el?.addEventListener('input', () => {
      el.removeAttribute('aria-invalid');
      if (errorEl && errorEl.textContent) errorEl.textContent = '';
    });
  });

  if (submitBtn) submitBtn.type = 'submit';
}
