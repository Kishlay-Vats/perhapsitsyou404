/**
 * Reusable Hinglish Roast & Reaction System
 * Cooldown-protected, non-repetitive, viewport-safe animated speech bubbles
 * starring Panda teasing Miss Chandani Jha (friendly, playful best-friend humor).
 */
export const ROAST_BANK = {
  s01_entrance: [
    'Finally! Madam ki royal entry ho gayi! 😂',
  ],
  s01_panda: [
    'Kya dekh rahi ho? Main tumse zyada handsome hoon.',
    'Oye! Cap ko haath mat lagao, VIP look hai! 😎',
    'Haan haan, attitude match kar raha hai na?',
  ],
  s01_sign: [
    'MISSWISS KIYAAAA KI NHIIIII? 👀',
    'Itna soch kya rahi ho? Portal dabao madam! →',
  ],
  s01_portal: [
    'Chalo Chandani, tumhare nakhre ka kingdom dikhata hoon!',
  ],
  s02_panda: [
    'Welcome madam! Sab aapke hi standard ka banaya hai 😎',
    'Ab mat kehna effort nahi dikhta! ✨',
  ],
  s02_skyship: [
    'Chandani, ticket le lo… free mein attitude allowed nahi hai.',
    'First-class drama suite ready hai upar! 🎈',
  ],
  s02_castle: [
    'Tumhare nakhre ke liye bhi itna bada castle chahiye?',
    'WiFi full signal hai, bas ego chhota rakhna! 🏰',
  ],
  s02_bridge: [
    'Aaram se chalna, overconfidence mein gir mat jaana.',
    'Neeche baadal hain, phone pakad ke chalna! 🌉',
  ],
  s02_back: [
    'Itni jaldi bhaag rahi ho? Abhi toh shuru kiya tha!',
  ],
  s02_explore: [
    'Chalo madam, aage aur beizzati baaki hai!',
  ],
  s03_entrance: [
    'Map khul gaya madam! Ab smart choice lena 😂',
  ],
  s03_panda: [
    'Leader main hoon, bas ungli follow karo! 😎',
    'Google Maps bhi mere saamne fail hai!',
  ],
  s03_riddle: [
    'Riddle Grove? Dimag charge karke jaana Chandani! 😂',
    'Yahan shortcut nahi, dimag lagta hai madam!',
  ],
  s03_gadget: [
    'Gadget Peaks! Phone gir gaya toh meri galti nahi 📱',
    'Tech zone hai madam, selfie kam, focus zyada!',
  ],
  s03_memory: [
    'Memory Lake! Overacting mat karna, paani dekhna hai sirf 😂',
    'Thoda nostalgic vibe, zero drama allowed! ✨',
  ],
  s03_next: [
    'Ready ho? Ab asli maza shuru hone wala hai! →',
  ],
};

export class RoastSystem {
  constructor() {
    this._idx = new Map();
    this._lastShownAt = 0;
    this._cooldownMs = 380;
    this._timer = null;
  }

  pick(key) {
    const list = ROAST_BANK[key];
    if (!list || !list.length) return '';
    const i = this._idx.get(key) || 0;
    this._idx.set(key, (i + 1) % list.length);
    return list[i];
  }

  show(bubbleEl, key, xPx, yPx, { force = false, duration = 2900 } = {}) {
    if (!bubbleEl) return '';
    const now = performance.now();
    if (!force && now - this._lastShownAt < this._cooldownMs) return '';
    this._lastShownAt = now;

    const text = this.pick(key);
    if (!text) return '';

    const padX = Math.min(138, window.innerWidth * 0.36);
    const cx = Math.max(padX, Math.min(window.innerWidth - padX, xPx));
    const cy = Math.max(82, Math.min(window.innerHeight - 175, yPx));

    bubbleEl.textContent = text;
    bubbleEl.style.left = `${cx}px`;
    bubbleEl.style.top = `${cy}px`;
    bubbleEl.classList.remove('show');
    // Force clean re-trigger animation
    void bubbleEl.offsetWidth;
    bubbleEl.classList.add('show');

    if (this._timer) clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      if (bubbleEl) bubbleEl.classList.remove('show');
    }, duration);
    return text;
  }
}
