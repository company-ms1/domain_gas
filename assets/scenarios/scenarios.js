/* GasFree4you — interactive scenario maps.
 * One page, hash routes: /scenarios (map) and /scenarios#<scenario-id>.
 * Every scenario is data: nodes (actors), steps (effects) and a result card.
 * Strings are [ru, en] pairs; {placeholders} are filled from scenario vars. */

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE_MQ = matchMedia('(max-width: 720px)');
const PORTAL = 'https://user.gasfree4you.com/?utm_source=scenarios&utm_medium=cta&utm_content=';
const SVC_WALLET = 'TUztHVcVVwsvzXTWxFADQFhUUUMN3BuTRX';
const MOVE_MS = 1250;
const HOLD_MS = 1500;

/* ---------------- language ---------------- */
let LANG = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ru' || q === 'en') return q;
  try { const s = localStorage.getItem('gf4u-lang'); if (s === 'en' || s === 'ru') return s; } catch (e) {}
  try { const h = localStorage.getItem('landing_lang'); if (h) return h === 'ru' ? 'ru' : 'en'; } catch (e) {}
  return (navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'en';
})();
const isRu = () => LANG === 'ru';
const T = (a) => a == null ? '' : Array.isArray(a) ? (isRu() ? a[0] : (a[1] ?? a[0])) : String(a);
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
const fmt = (n) => Number(n).toLocaleString(isRu() ? 'ru-RU' : 'en-US', { maximumFractionDigits: 2 });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- icons ---------------- */
const IC = {
  wallet: '<path d="M4 7V6a2 2 0 0 1 2-2h11v3"/><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M16 13.5h2"/>',
  portal: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M6.5 6.5h.01M9 6.5h.01"/><path d="M7 13h6M7 16h9"/>',
  core: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  svc: '<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="m13 9-3 5h3l-1 3.5 3-5h-3z"/><path d="M6 6V5a2 2 0 0 1 2-2h8"/>',
  app: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m9 10-2.5 2.5L9 15M15 10l2.5 2.5L15 15"/>',
  server: '<rect x="4" y="3.5" width="16" height="7" rx="1.6"/><rect x="4" y="13.5" width="16" height="7" rx="1.6"/><path d="M8 7h.01M8 17h.01M12 7h4M12 17h4"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 7.9 7.5 9.5 4.3-1.6 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.9-4 3.8-6 7.5-6s6.6 2 7.5 6"/>',
  users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.8-3.6 3.3-5.3 6.5-5.3s5.7 1.7 6.5 5.3"/><path d="M15.5 5a3.5 3.5 0 0 1 0 7M17.5 14.9c2 .6 3.4 2.3 4 5.1"/>',
  doc: '<path d="M14 3H6.5A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h3.5"/>',
  fire: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-1.5-2-1.5-3C7 10 6 12.5 6 15a6 6 0 0 0 6 6z"/>',
  net: '<path d="M12 2.5 20.5 7.3v9.4L12 21.5l-8.5-4.8V7.3z"/><path d="M12 21.5V12M20.5 7.3 12 12 3.5 7.3"/>',
  bank: '<path d="M3 10 12 4.5 21 10"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
  coins: '<circle cx="9" cy="9" r="5.5"/><path d="M15 9.6a5.5 5.5 0 1 1-5.4 5.4"/>',
  mixer: '<circle cx="12" cy="12" r="9"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  webhook: '<circle cx="12" cy="6" r="2.5"/><circle cx="5.5" cy="17.5" r="2.5"/><circle cx="18.5" cy="17.5" r="2.5"/><path d="M10.8 8.2 7 15.2M8 17.5h8M13.2 8.2l3.8 7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  auto: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/><path d="m12.5 8-2.5 4h2.5l-1 3.5 2.5-4h-2.5z"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8S10.5 3.5 8 4.5 9 8 12 8zM12 8s1.5-4.5 4-3.5S15 8 12 8z"/>',
};
const svg = (name, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${IC[name] || IC.doc}</svg>`;
const TOKEN_GLYPH = {
  trx: 'T', usdt: '₮', dirty: '₮', energy: svg('core'), doc: svg('doc'), json: '{}',
  query: svg('search'), user: svg('user'), link: svg('link'), order: svg('core'),
};

/* ---------------- UI strings ---------------- */
const UI = {
  'meta.title': ['Сценарии работы с GasFree4you — интерактивная карта сервиса', 'GasFree4you scenarios — an interactive map of the service'],
  'nav.badge': ['СЦЕНАРИИ', 'SCENARIOS'],
  'nav.map': ['Карта', 'Map'],
  'nav.home': ['Главная', 'Home'],
  'nav.cta': ['Открыть портал', 'Open portal'],
  'hub.eyebrow': ['11 сценариев · каждый за 20 секунд', '11 scenarios · 20 seconds each'],
  'hub.title': ['Что можно сделать с GasFree4you — <em>показываем, а не рассказываем</em>', 'What you can do with GasFree4you — <em>shown, not told</em>'],
  'hub.lead': ['Каждая функция — короткая анимированная схема: кто участвует, что куда идёт и что вы получаете в итоге. Выберите функцию на карте или по цели.', 'Each feature is a short animated map: who takes part, what moves where and what you get in the end. Pick a feature on the map or by your goal.'],
  'goals.label': ['Ваша цель', 'Your goal'],
  'goals.all': ['Все', 'All'],
  'core.title': ['Выберите функцию', 'Pick a feature'],
  'core.sub': ['Наведите или нажмите на любую точку карты — здесь появится, зачем она нужна.', 'Hover or tap any point on the map to see what it is for.'],
  'core.cat': ['11 сценариев · 5 направлений', '11 scenarios · 5 areas'],
  'core.open': ['Смотреть сценарий →', 'Watch the scenario →'],
  'cards.go': ['Смотреть →', 'Watch →'],
  'side.back': ['← Вся карта', '← Full map'],
  'meta.price': ['Цена', 'Price'],
  'meta.where': ['Где', 'Where'],
  'meta.who': ['Кому', 'For'],
  'ctrl.prev': ['Предыдущий шаг', 'Previous step'],
  'ctrl.next': ['Следующий шаг', 'Next step'],
  'ctrl.play': ['Смотреть', 'Play'],
  'ctrl.pause': ['Пауза', 'Pause'],
  'ctrl.replay': ['Сначала', 'Replay'],
  'ctrl.step': ['Шаг', 'Step'],
  'ctrl.of': ['из', 'of'],
  'res.title': ['Итог', 'Result'],
  'pager.prev': ['← Предыдущий сценарий', '← Previous scenario'],
  'pager.next': ['Следующий сценарий →', 'Next scenario →'],
  'kbd': ['← → шаги · пробел — пауза', '← → steps · space — pause'],
  'copy': ['Копировать', 'Copy'],
  'copied': ['Скопировано ✓', 'Copied ✓'],
  'foot.note': ['Цифры в схемах — примеры. Актуальные цены — в портале.', 'Figures in the maps are examples. Current prices are in the portal.'],
  'foot.support': ['Поддержка', 'Support'],
};
const U = (k) => T(UI[k]);

/* ---------------- categories ---------------- */
const CATS = {
  save: { color: 'var(--c-save)', name: ['Экономия на переводах', 'Save on transfers'], goal: ['Сэкономить на переводе', 'Save on a transfer'] },
  check: { color: 'var(--c-check)', name: ['Проверки кошельков', 'Wallet screening'], goal: ['Проверить кошелёк', 'Check a wallet'] },
  integ: { color: 'var(--c-integ)', name: ['Интеграция и автоматизация', 'Integration & automation'], goal: ['Встроить в свой сервис', 'Build it into my product'] },
  books: { color: 'var(--c-books)', name: ['Учёт', 'Accounting'], goal: ['Отчитаться бухгалтеру', 'Report to my accountant'] },
  earn: { color: 'var(--c-earn)', name: ['Заработок', 'Earn'], goal: ['Заработать', 'Earn money'] },
};

/* ---------------- shared variants ---------------- */
const RECIP_OPT = {
  key: 'r', label: ['У получателя уже есть USDT?', 'Does the recipient already hold USDT?'],
  options: [{ id: 'none', label: ['Нет — новый кошелёк', 'No — new wallet'] }, { id: 'has', label: ['Да', 'Yes'] }],
};
const recipVars = (r) => (r === 'has'
  ? { e: isRu() ? '65 000' : '65,000', burn: '6.4', pay: '3', save: '3.4', pct: '−53%', bal: '47' }
  : { e: isRu() ? '131 000' : '131,000', burn: '13', pay: '6', save: '7', pct: '−54%', bal: '44' });
const CLEAN_OPT = (labelClean, labelBad, label) => ({
  key: 'w', label, options: [{ id: 'clean', label: labelClean }, { id: 'bad', label: labelBad }],
});

/* ---------------- scenarios ---------------- */
const SC = [
  /* 1 — Energy via the portal */
  {
    id: 'portal-energy', cat: 'save', icon: 'portal',
    short: ['Энергия через портал', 'Energy via portal'],
    title: ['Заказ энергии через портал', 'Order Energy in the portal'],
    tag: ['Пополнили баланс, заказали энергию — и переводите USDT со своего кошелька примерно вдвое дешевле.', 'Top up, order Energy and send USDT from your own wallet for about half the network fee.'],
    meta: { price: ['от 3 TRX за перевод', 'from 3 TRX per transfer'], where: ['Портал', 'Portal'], who: ['Всем, кто переводит USDT', 'Anyone sending USDT'] },
    opts: [RECIP_OPT],
    vars: (s) => recipVars(s.r),
    nodes: [
      { id: 'you', kind: 'wallet', label: ['Ваш кошелёк', 'Your wallet'], sub: 'TJ8q…k3Pz', x: 13, y: 64, mx: 25, my: 58, meter: true },
      { id: 'portal', kind: 'portal', label: ['Портал', 'Portal'], sub: 'user.gasfree4you.com', x: 40, y: 22, mx: 25, my: 15 },
      { id: 'core', kind: 'core', label: 'GasFree4you', sub: ['энергия', 'Energy'], x: 69, y: 22, mx: 75, my: 15 },
      { id: 'rcpt', kind: 'wallet', label: ['Получатель', 'Recipient'], sub: 'TQx7…9a2M', x: 87, y: 64, mx: 75, my: 78 },
    ],
    steps: [
      { t: ['Заходите в портал', 'Sign in to the portal'], d: ['Регистрация занимает пару минут. Кошелёк остаётся вашим — мы к нему не подключаемся.', 'Sign-up takes a couple of minutes. Your wallet stays yours — we never connect to it.'],
        fx: [['move', 'you', 'portal', 'user', ['вход', 'sign in']], ['state', 'portal', 'on']] },
      { t: ['Пополняете баланс', 'Top up your balance'], d: ['Переводите TRX на баланс кабинета — из него оплачиваются заказы.', 'Send TRX to your account balance — orders are paid from it.'],
        fx: [['move', 'you', 'portal', 'trx', '50 TRX'], ['badge', 'portal', ['Баланс 50 TRX', 'Balance 50 TRX']]] },
      { t: ['Заказываете энергию', 'Order Energy'], d: ['Указываете свой кошелёк: на перевод нужно {e} энергии. С баланса — {pay} TRX.', 'Enter your wallet: the transfer needs {e} Energy. {pay} TRX comes off the balance.'],
        fx: [['move', 'portal', 'core', 'order', '{e}'], ['state', 'core', 'on'], ['badge', 'portal', ['Баланс {bal} TRX', 'Balance {bal} TRX']]] },
      { t: ['Энергия приходит на ваш кошелёк', 'Energy lands on your wallet'], d: ['Делегирование занимает секунды. Держать TRX на кошельке для этого не нужно.', 'Delegation takes seconds. No TRX needs to sit on the wallet for it.'],
        fx: [['move', 'core', 'you', 'energy', '{e}'], ['meter', 'you', 100], ['badge', 'you', '+{e} ⚡', 'ok']] },
      { t: ['Переводите USDT как обычно', 'Send USDT as usual'], d: ['Из своего кошелька и своего приложения. Сеть берёт комиссию энергией, а не вашими TRX.', 'From your own wallet and app. The network takes its fee in Energy, not your TRX.'],
        fx: [['move', 'you', 'rcpt', 'usdt', '250 USDT'], ['meter', 'you', 0], ['state', 'rcpt', 'ok'], ['badge', 'rcpt', '+250 USDT', 'ok'], ['badge', 'you', ['сожжено 0 TRX', '0 TRX burned'], 'ok']] },
    ],
    result: {
      cells: [[['Без сервиса сеть сожжёт', 'Burned without us'], '{burn} TRX', 'bad'], [['С GasFree4you', 'With GasFree4you'], '{pay} TRX', 'good'], [['Экономия на переводе', 'Saved per transfer'], '{save} TRX · {pct}', 'gold']],
      note: ['Цены — пример. Актуальные тарифы — в портале.', 'Prices are an example. Current rates are in the portal.'],
    },
    cta: { label: ['Открыть портал', 'Open the portal'], href: PORTAL + 'portal_energy' },
  },

  /* 2 — Service wallet, no sign-up */
  {
    id: 'service-wallet', cat: 'save', icon: 'svc',
    short: ['Без регистрации', 'No sign-up'],
    title: ['Энергия без регистрации — через сервисный кошелёк', 'Energy without sign-up — via the service wallet'],
    tag: ['Отправили 3 или 6 TRX на наш кошелёк — и в течение часа переводите USDT со скидкой.', 'Send 3 or 6 TRX to our wallet — then send USDT at a discount within one hour.'],
    meta: { price: ['3 или 6 TRX', '3 or 6 TRX'], where: ['Любой кошелёк', 'Any wallet'], who: ['Для разового перевода', 'For a one-off transfer'] },
    opts: [RECIP_OPT],
    vars: (s) => recipVars(s.r),
    nodes: [
      { id: 'you', kind: 'wallet', label: ['Ваш кошелёк', 'Your wallet'], sub: 'TJ8q…k3Pz', x: 14, y: 64, mx: 25, my: 56, meter: true },
      { id: 'svc', kind: 'svc', label: ['Сервисный кошелёк', 'Service wallet'], sub: 'TUzt…uTRX', x: 50, y: 22, mx: 66, my: 15 },
      { id: 'rcpt', kind: 'wallet', label: ['Получатель', 'Recipient'], sub: 'TQx7…9a2M', x: 86, y: 64, mx: 75, my: 79 },
    ],
    steps: [
      { t: ['Ни регистрации, ни кабинета', 'No sign-up, no account'], d: ['Нужен только ваш кошелёк и несколько TRX на нём.', 'All you need is your wallet with a few TRX on it.'],
        fx: [['pulse', 'you'], ['state', 'you', 'on'], ['badge', 'you', ['без аккаунта', 'no account']]] },
      { t: ['Отправляете {pay} TRX на сервисный кошелёк', 'Send {pay} TRX to the service wallet'], d: ['3 TRX — если у получателя уже есть USDT, 6 TRX — если нет.', '3 TRX if the recipient already holds USDT, 6 TRX if not.'],
        fx: [['move', 'you', 'svc', 'trx', '{pay} TRX'], ['state', 'svc', 'on'], ['badge', 'svc', '+{pay} TRX']] },
      { t: ['Энергия приходит обратно за секунды', 'Energy comes back in seconds'], d: ['Мы делегируем {e} энергии на тот же адрес, с которого пришли TRX.', 'We delegate {e} Energy to the same address the TRX came from.'],
        fx: [['move', 'svc', 'you', 'energy', '{e}'], ['meter', 'you', 100], ['badge', 'you', '+{e} ⚡', 'ok']] },
      { t: ['В течение часа переводите USDT', 'Send USDT within one hour'], d: ['Энергии хватает на один перевод — сеть не сжигает {burn} TRX.', 'It covers one transfer — the network does not burn {burn} TRX.'],
        fx: [['badge', 'you', ['⏱ в течение часа', '⏱ within 1 hour'], 'gold'], ['wait', 600], ['move', 'you', 'rcpt', 'usdt', '250 USDT'], ['meter', 'you', 0], ['state', 'rcpt', 'ok'], ['badge', 'rcpt', '+250 USDT', 'ok'], ['badge', 'you', ['сожжено 0 TRX', '0 TRX burned'], 'ok']] },
    ],
    result: {
      cells: [[['Без сервиса сеть сожжёт', 'Burned without us'], '{burn} TRX', 'bad'], [['Отправили нам', 'Sent to us'], '{pay} TRX', 'good'], [['Экономия', 'You save'], '{save} TRX · {pct}', 'gold']],
      note: ['Энергия действует один перевод или до 1 часа.', 'Energy is valid for one transfer or up to 1 hour.'],
    },
    extra: 'svcWallet',
    cta: { label: ['Подробнее о разовой аренде', 'More on one-off rental'], href: '/instant_new.html' },
  },

  /* 3 — Auto Energy */
  {
    id: 'auto-energy', cat: 'save', icon: 'auto',
    short: ['Авто энергия', 'Auto Energy'],
    title: ['Авто энергия — кошелёк всегда готов к переводу', 'Auto Energy — your wallet is always ready'],
    tag: ['Мы постоянно держим на кошельке 131 000 энергии. Переводите когда угодно — пополним сами.', 'We keep 131,000 Energy on your wallet at all times. Send whenever you like — we refill it.'],
    meta: { price: ['по тарифу за перевод', 'per-transfer rate'], where: ['Кабинет', 'Account'], who: ['Тем, кто переводит часто', 'Frequent senders'] },
    vars: () => ({ e: isRu() ? '131 000' : '131,000' }),
    nodes: [
      { id: 'cab', kind: 'portal', label: ['Кабинет', 'Account'], sub: 'Auto Energy', x: 13, y: 22, mx: 25, my: 15 },
      { id: 'core', kind: 'core', label: 'GasFree4you', sub: ['следит 24/7', 'watches 24/7'], x: 46, y: 22, mx: 75, my: 15 },
      { id: 'you', kind: 'wallet', label: ['Ваш кошелёк', 'Your wallet'], sub: 'TJ8q…k3Pz', x: 46, y: 66, mx: 30, my: 56, meter: true },
      { id: 'rcpt', kind: 'users', label: ['Ваши получатели', 'Your recipients'], sub: ['кому угодно', 'anyone'], x: 86, y: 66, mx: 72, my: 80 },
    ],
    steps: [
      { t: ['Добавляете кошелёк и включаете Auto Energy', 'Add the wallet and switch Auto Energy on'], d: ['Без интеграций и разработки — один переключатель в кабинете.', 'No integration, no code — one toggle in your account.'],
        fx: [['state', 'cab', 'on'], ['move', 'cab', 'core', 'doc', 'Auto ON'], ['state', 'core', 'on'], ['badge', 'cab', ['Auto Energy: вкл', 'Auto Energy: on'], 'ok']] },
      { t: ['Держим на кошельке {e} энергии', 'We keep {e} Energy on it'], d: ['Хватает на перевод любому получателю — даже на новый кошелёк.', 'Enough for a transfer to any recipient, even a brand-new wallet.'],
        fx: [['move', 'core', 'you', 'energy', '{e}'], ['meter', 'you', 100], ['badge', 'you', '{e} ⚡', 'ok']] },
      { t: ['Вы переводите USDT, когда нужно', 'You send USDT whenever you need'], d: ['Комиссия оплачивается энергией, а не вашими TRX.', 'The fee is paid with Energy, not your TRX.'],
        fx: [['move', 'you', 'rcpt', 'usdt', '250 USDT'], ['meter', 'you', 6], ['badge', 'you', ['энергия потрачена', 'Energy used']]] },
      { t: ['Сразу пополняем — сами', 'We refill right away — automatically'], d: ['Ничего не нужно заказывать вручную.', 'Nothing to order by hand.'],
        fx: [['move', 'core', 'you', 'energy', '{e}'], ['meter', 'you', 100], ['badge', 'you', '{e} ⚡', 'ok']] },
      { t: ['И так после каждого перевода', 'And so after every transfer'], d: ['TRX на кошельке нужен только на bandwidth — около 0.35 TRX за перевод.', 'You only keep a little TRX for bandwidth — about 0.35 TRX per transfer.'],
        fx: [['move', 'you', 'rcpt', 'usdt', '80 USDT'], ['meter', 'you', 6], ['move', 'core', 'you', 'energy', '{e}'], ['meter', 'you', 100], ['state', 'you', 'ok'], ['badge', 'you', ['всегда готов ✓', 'always ready ✓'], 'ok']] },
    ],
    result: {
      cells: [[['Энергия на кошельке', 'Energy on the wallet'], '{e}', 'good'], [['Ручных заказов', 'Manual orders'], '0', 'good'], [['TRX на кошельке', 'TRX you keep'], ['только на bandwidth', 'bandwidth only'], 'gold']],
      note: ['Работает с любым вашим кошельком и приложением.', 'Works with any of your wallets and apps.'],
    },
    cta: { label: ['Включить Auto Energy', 'Turn on Auto Energy'], href: PORTAL + 'auto_energy' },
  },

  /* 4 — Calculator */
  {
    id: 'calculator', cat: 'save', icon: 'calc',
    short: ['Калькулятор', 'Calculator'],
    title: ['Калькулятор: сколько стоит перевод', 'Calculator: what a transfer costs'],
    tag: ['Сравните цену перевода с нашим сервисом и без, узнайте, сколько нужно энергии и bandwidth. Бесплатно.', 'Compare the cost of a transfer with and without us, and see how much Energy and bandwidth it needs. Free.'],
    meta: { price: ['бесплатно', 'free'], where: ['Портал и сайт', 'Portal and site'], who: ['Всем', 'Everyone'] },
    opts: [RECIP_OPT, { key: 'n', label: ['Переводов в месяц', 'Transfers per month'], options: [{ id: '1', label: '1' }, { id: '100', label: '100' }, { id: '1000', label: ['1 000', '1,000'] }] }],
    vars: (s) => {
      const v = recipVars(s.r); const n = Number(s.n);
      return { ...v, n: fmt(n), burnT: fmt(+v.burn * n), payT: fmt(+v.pay * n), saveT: fmt(+v.save * n) };
    },
    nodes: [
      { id: 'you', kind: 'doc', label: ['Ваши переводы', 'Your transfers'], sub: ['{n} в месяц', '{n} a month'], x: 13, y: 46, mx: 50, my: 14 },
      { id: 'calc', kind: 'calc', label: ['Калькулятор', 'Calculator'], sub: ['бесплатно', 'free'], x: 45, y: 46, mx: 50, my: 44 },
      { id: 'without', kind: 'fire', label: ['Без сервиса', 'Without us'], sub: ['сжигаются TRX', 'TRX burned'], x: 82, y: 20, mx: 23, my: 76 },
      { id: 'with', kind: 'core', label: ['С GasFree4you', 'With GasFree4you'], sub: ['аренда энергии', 'Energy rental'], x: 82, y: 68, mx: 77, my: 76 },
    ],
    steps: [
      { t: ['Указываете, кому и сколько переводов', 'Say who you send to and how often'], d: ['Больше ничего не нужно — ни адресов, ни подключения кошелька.', 'Nothing else — no addresses, no wallet connection.'],
        fx: [['move', 'you', 'calc', 'doc', ['{n} × USDT', '{n} × USDT']], ['state', 'calc', 'on']] },
      { t: ['Считаем ресурсы перевода', 'We count the resources'], d: ['Один перевод требует {e} энергии и около 345 bandwidth.', 'One transfer needs {e} Energy and about 345 bandwidth.'],
        fx: [['pulse', 'calc'], ['badge', 'calc', '{e} ⚡ · 345 bw', 'gold']] },
      { t: ['Цена без сервиса', 'Cost without us'], d: ['Сеть сожжёт {burn} TRX за каждый перевод.', 'The network burns {burn} TRX on every transfer.'],
        fx: [['move', 'calc', 'without', 'trx', '{burnT} TRX'], ['state', 'without', 'stop'], ['badge', 'without', '{burnT} TRX', 'bad']] },
      { t: ['Цена с GasFree4you', 'Cost with GasFree4you'], d: ['{pay} TRX за перевод — за аренду энергии.', '{pay} TRX per transfer — for Energy rental.'],
        fx: [['move', 'calc', 'with', 'energy', '{payT} TRX'], ['state', 'with', 'ok'], ['badge', 'with', '{payT} TRX', 'ok']] },
    ],
    result: {
      cells: [[['Без сервиса', 'Without us'], '{burnT} TRX', 'bad'], [['С GasFree4you', 'With GasFree4you'], '{payT} TRX', 'good'], [['Экономия', 'You save'], '{saveT} TRX', 'gold']],
      note: ['Цены — пример по текущим тарифам. Точный расчёт — в калькуляторе.', 'Example at typical rates. Use the calculator for an exact figure.'],
    },
    cta: { label: ['Открыть калькулятор', 'Open the calculator'], href: PORTAL + 'calculator' },
  },

  /* 5 — Sanctions screening */
  {
    id: 'sanctions', cat: 'check', icon: 'flag',
    short: ['Санкции', 'Sanctions'],
    title: ['Проверка на санкции — бесплатно', 'Sanctions screening — free'],
    tag: ['Базовая проверка любого кошелька по санкционным спискам США, ЕС и Израиля. Делайте её перед каждым новым контрагентом.', 'A basic check of any wallet against US, EU and Israeli sanctions lists. Run it before every new counterparty.'],
    meta: { price: ['бесплатно', 'free'], where: ['Портал', 'Portal'], who: ['Всем, всегда', 'Everyone, always'] },
    opts: [CLEAN_OPT(['Чистый', 'Clean'], ['В списке OFAC', 'On the OFAC list'], ['Проверяемый адрес', 'Address being checked'])],
    vars: (s) => {
      const bad = s.w === 'bad';
      return {
        oS: bad ? 'stop' : 'ok', oT: bad ? 'bad' : 'ok', oB: bad ? (isRu() ? '✗ найден' : '✗ listed') : (isRu() ? '✓ нет' : '✓ clear'),
        okB: isRu() ? '✓ нет' : '✓ clear',
        vS: bad ? 'stop' : 'ok', vT: bad ? 'bad' : 'ok',
        verdict: bad ? (isRu() ? '✗ в санкционном списке' : '✗ sanctioned') : (isRu() ? '✓ санкций нет' : '✓ no sanctions'),
        advice: bad ? (isRu() ? 'Не принимайте и не отправляйте средства' : 'Do not send or accept funds') : (isRu() ? 'Можно работать' : 'Safe to proceed'),
      };
    },
    nodes: [
      { id: 'portal', kind: 'portal', label: ['Вы в портале', 'You, in the portal'], x: 13, y: 47, mx: 50, my: 13 },
      { id: 'target', kind: 'search', label: ['Адрес', 'Address'], sub: 'TQx7…9a2M', x: 42, y: 47, mx: 50, my: 42 },
      { id: 'ofac', kind: 'flag', label: 'OFAC SDN', sub: ['🇺🇸 США', '🇺🇸 USA'], x: 80, y: 18, mx: 17, my: 77 },
      { id: 'eu', kind: 'flag', label: 'EU FSF', sub: ['🇪🇺 Евросоюз', '🇪🇺 EU'], x: 80, y: 47, mx: 50, my: 77 },
      { id: 'il', kind: 'flag', label: 'NBCTF', sub: ['🇮🇱 Израиль', '🇮🇱 Israel'], x: 80, y: 76, mx: 83, my: 77 },
    ],
    steps: [
      { t: ['Вставляете адрес — это бесплатно', 'Paste an address — it’s free'], d: ['Любой TRON-кошелёк: того, кто платит вам, или того, кому платите вы.', 'Any TRON wallet: someone paying you or someone you pay.'],
        fx: [['move', 'portal', 'target', 'query', 'TQx7…9a2M'], ['state', 'target', 'on']] },
      { t: ['Сверяем со списком OFAC (США)', 'Checking the OFAC list (USA)'], d: ['Самый строгий список: попадание блокирует счета на биржах.', 'The strictest list: a hit gets exchange accounts frozen.'],
        fx: [['move', 'target', 'ofac', 'query', 'OFAC'], ['state', 'ofac', '{oS}'], ['badge', 'ofac', '{oB}', '{oT}']] },
      { t: ['…и со списками ЕС и Израиля', '…then the EU and Israel lists'], d: ['Три страны — одна проверка.', 'Three jurisdictions — one check.'],
        fx: [['par', [['move', 'target', 'eu', 'query', 'EU'], ['move', 'target', 'il', 'query', 'NBCTF']]], ['state', 'eu', 'ok'], ['state', 'il', 'ok'], ['badge', 'eu', '{okB}', 'ok'], ['badge', 'il', '{okB}', 'ok']] },
      { t: ['Ответ — за секунды', 'Answer in seconds'], d: ['{advice}.', '{advice}.'],
        fx: [['state', 'target', '{vS}'], ['move', 'target', 'portal', 'doc', ['ответ', 'answer']], ['badge', 'portal', '{verdict}', '{vT}']] },
    ],
    result: {
      cells: [[['Цена', 'Price'], ['бесплатно', 'free'], 'good'], [['Списков', 'Lists'], ['3 — США, ЕС, Израиль', '3 — US, EU, Israel'], ''], [['Ответ', 'Answer'], '{verdict}', 'gold']],
      note: ['Санкции — это база. Чтобы узнать, откуда деньги, нужна AML-проверка.', 'Sanctions are the baseline. To see where money came from, run an AML check.'],
    },
    cta: { label: ['Проверить адрес', 'Check an address'], href: PORTAL + 'sanctions' },
  },

  /* 6 — AML */
  {
    id: 'aml', cat: 'check', icon: 'shield',
    short: ['AML-проверка', 'AML check'],
    title: ['AML-проверка кошелька', 'AML wallet check'],
    tag: ['Узнайте скор риска, откуда пришли деньги и куда кошелёк их отправлял — чтобы не принять грязную крипту.', 'See the risk score, where the money came from and where the wallet sent it — so you never take in dirty crypto.'],
    meta: { price: ['1.5–6 TRX', '1.5–6 TRX'], where: ['Портал', 'Portal'], who: ['Перед крупной сделкой', 'Before a large deal'] },
    opts: [CLEAN_OPT(['Чистый', 'Clean'], ['С грязными деньгами', 'With tainted funds'], ['Какой кошелёк проверяем', 'Which wallet we check'])],
    vars: (s) => {
      const bad = s.w === 'bad';
      return bad
        ? { p1: '40%', p2: '18%', p3: '42%', t3: 'dirty', s3: 'stop', score: '78', tone: 'bad', st: 'stop', main: isRu() ? 'миксер 42%' : 'mixer 42%',
            verdict: isRu() ? '✗ лучше не принимать' : '✗ better not accept', adv: isRu() ? 'Почти половина средств прошла через миксер — с такими деньгами биржа может заморозить ваш счёт.' : 'Nearly half the funds went through a mixer — an exchange may freeze your account over money like this.' }
        : { p1: '64%', p2: '30%', p3: '6%', t3: 'usdt', s3: 'ok', score: '12', tone: 'ok', st: 'ok', main: isRu() ? 'биржи 64%' : 'exchanges 64%',
            verdict: isRu() ? '✓ можно принимать' : '✓ safe to accept', adv: isRu() ? 'Деньги пришли с бирж и P2P, подозрительных связей нет.' : 'Funds came from exchanges and P2P, no suspicious links.' };
    },
    nodes: [
      { id: 'portal', kind: 'portal', label: ['Вы в портале', 'You, in the portal'], x: 50, y: 16, mx: 50, my: 13 },
      { id: 'target', kind: 'search', label: ['Проверяемый кошелёк', 'Wallet checked'], sub: 'TRx4…8kLp', x: 50, y: 58, mx: 50, my: 50 },
      { id: 's1', kind: 'bank', label: ['Биржи', 'Exchanges'], sub: '{p1}', x: 12, y: 20, mx: 16, my: 34 },
      { id: 's2', kind: 'coins', label: 'P2P', sub: '{p2}', x: 12, y: 47, mx: 16, my: 57 },
      { id: 's3', kind: (s) => (s.w === 'bad' ? 'mixer' : 'coins'), label: (s) => (s.w === 'bad' ? ['Миксер', 'Mixer'] : 'DeFi'), sub: '{p3}', x: 12, y: 74, mx: 16, my: 80 },
      { id: 'd1', kind: 'bank', label: ['Биржи', 'Exchanges'], sub: ['исходящие', 'outgoing'], x: 88, y: 20, mx: 84, my: 34 },
      { id: 'd2', kind: 'wallet', label: ['Кошельки', 'Wallets'], sub: ['исходящие', 'outgoing'], x: 88, y: 47, mx: 84, my: 57 },
      { id: 'd3', kind: (s) => (s.w === 'bad' ? 'flag' : 'bank'), label: (s) => (s.w === 'bad' ? ['Санкц. адрес', 'Sanctioned'] : ['Обменник', 'Exchanger']), sub: ['исходящие', 'outgoing'], x: 88, y: 74, mx: 84, my: 80 },
    ],
    steps: [
      { t: ['Вставляете адрес в портале', 'Paste the address in the portal'], d: ['Например, кошелёк, который собирается вам заплатить.', 'For example, a wallet that is about to pay you.'],
        fx: [['move', 'portal', 'target', 'query', 'TRx4…8kLp'], ['state', 'target', 'on']] },
      { t: ['Смотрим, откуда пришли деньги', 'We trace where the money came from'], d: ['Источники входящих средств и их доли.', 'Sources of incoming funds and their shares.'],
        fx: [['par', [['move', 's1', 'target', 'usdt', '{p1}'], ['move', 's2', 'target', 'usdt', '{p2}'], ['move', 's3', 'target', '{t3}', '{p3}']]], ['state', 's1', 'ok'], ['state', 's2', 'ok'], ['state', 's3', '{s3}']] },
      { t: ['…и куда кошелёк их отправлял', '…and where the wallet sent them'], d: ['Связи с биржами, обменниками и опасными адресами.', 'Links to exchanges, exchangers and risky addresses.'],
        fx: [['par', [['move', 'target', 'd1', 'usdt', ''], ['move', 'target', 'd2', 'usdt', ''], ['move', 'target', 'd3', '{t3}', '']]], ['state', 'd1', 'ok'], ['state', 'd2', 'ok'], ['state', 'd3', '{s3}']] },
      { t: ['Считаем скор риска', 'We compute a risk score'], d: ['{adv}', '{adv}'],
        fx: [['pulse', 'target'], ['state', 'target', '{st}'], ['badge', 'target', ['риск {score}/100', 'risk {score}/100'], '{tone}']] },
      { t: ['Решаете: принимать или нет', 'You decide: accept or not'], d: ['Отчёт остаётся в кабинете — его можно показать партнёру или бирже.', 'The report stays in your account — show it to a partner or an exchange.'],
        fx: [['move', 'target', 'portal', 'doc', ['отчёт', 'report']], ['badge', 'portal', '{verdict}', '{tone}']] },
    ],
    result: {
      cells: [[['Скор риска', 'Risk score'], '{score} / 100', '{tone}'], [['Главный источник', 'Main source'], '{main}', ''], [['Вывод', 'Verdict'], '{verdict}', 'gold']],
      note: ['Скор и доли — пример отчёта.', 'Score and shares are a sample report.'],
    },
    cta: { label: ['Проверить кошелёк', 'Check a wallet'], href: PORTAL + 'aml' },
  },

  /* 7 — Transfer API */
  {
    id: 'transfer-api', cat: 'integ', icon: 'app',
    short: ['API перевода', 'Transfer API'],
    title: ['Универсальный API: всё для перевода в одном вызове', 'One API call that prepares the transfer'],
    tag: ['Передаёте кошелёк отправителя и получателя — мы проверяем санкции, активируем, даём энергию и bandwidth и отвечаем: «можно переводить».', 'Send the sender and recipient wallets — we screen sanctions, activate, add Energy and bandwidth and answer “go ahead”.'],
    meta: { price: ['до −60% к комиссии', 'up to −60% on the fee'], where: ['API', 'API'], who: ['Приложениям, кошелькам, платёжкам', 'Apps, wallets, payment services'] },
    opts: [CLEAN_OPT(['Чистый', 'Clean'], ['Под санкциями', 'Sanctioned'], ['Получатель', 'Recipient'])],
    vars: (s) => (s.w === 'bad'
      ? { rS: 'stop', rT: 'bad', rB: isRu() ? '✗ получатель в списке' : '✗ recipient listed' }
      : { rS: 'on', rT: 'ok', rB: isRu() ? '✓ получатель чист' : '✓ recipient clear' }),
    nodes: [
      { id: 'app', kind: 'app', label: ['Ваше приложение', 'Your app'], sub: ['кошелёк, бот, касса', 'wallet, bot, checkout'], x: 12, y: 50, mx: 25, my: 15 },
      { id: 'core', kind: 'core', label: 'GasFree4you API', sub: ['один вызов', 'one call'], x: 42, y: 20, mx: 75, my: 15 },
      { id: 'lists', kind: 'flag', label: ['Санкц. списки', 'Sanctions lists'], sub: 'OFAC · EU · NBCTF', x: 42, y: 76, mx: 75, my: 46 },
      { id: 'sender', kind: 'wallet', label: ['Отправитель', 'Sender'], sub: 'TJ8q…k3Pz', x: 74, y: 20, mx: 25, my: 54, meter: true },
      { id: 'rcpt', kind: 'wallet', label: ['Получатель', 'Recipient'], sub: 'TQx7…9a2M', x: 88, y: 70, mx: 70, my: 80 },
    ],
    steps: [
      { t: ['Приложение передаёт два адреса', 'Your app sends two addresses'], d: ['Кошелёк отправителя и кошелёк получателя. Один вызов.', 'The sender wallet and the recipient wallet. One call.'],
        fx: [['move', 'app', 'core', 'json', ['отправитель + получатель', 'sender + recipient']], ['state', 'core', 'on']] },
      { t: ['Проверяем получателя по санкциям', 'We screen the recipient'], d: ['Если получатель в списке — дальше не идём.', 'If the recipient is listed, we stop here.'],
        fx: [['move', 'core', 'lists', 'query', ['получатель', 'recipient']], ['state', 'lists', '{rS}'], ['badge', 'lists', '{rB}', '{rT}']] },
      { when: (s) => s.w !== 'bad', t: ['…затем отправителя', '…then the sender'], d: ['Оба адреса чистые — готовим перевод.', 'Both addresses are clear — preparing the transfer.'],
        fx: [['move', 'core', 'lists', 'query', ['отправитель', 'sender']], ['state', 'lists', 'ok'], ['badge', 'lists', ['✓ оба чистые', '✓ both clear'], 'ok']] },
      { when: (s) => s.w !== 'bad', t: ['Готовим кошелёк отправителя', 'We prepare the sender wallet'], d: ['Активация, если нужна, плюс энергия и bandwidth — чтобы перевод точно прошёл.', 'Activation if needed, plus Energy and bandwidth — so the transfer goes through.'],
        fx: [['move', 'core', 'sender', 'energy', ['акт. + ⚡ + bw', 'act. + ⚡ + bw']], ['meter', 'sender', 100], ['state', 'sender', 'ok'], ['badge', 'sender', ['готов ✓', 'ready ✓'], 'ok']] },
      { when: (s) => s.w !== 'bad', t: ['Ответ: можно переводить', 'Answer: go ahead'], d: ['В ответе — разрешение и стоимость, списанная с баланса кабинета.', 'The answer carries the go-ahead and the cost charged to your balance.'],
        fx: [['move', 'core', 'app', 'json', ['МОЖНО · 5.2 TRX', 'GO · 5.2 TRX']], ['state', 'app', 'ok'], ['badge', 'app', ['✓ МОЖНО', '✓ GO'], 'ok']] },
      { when: (s) => s.w !== 'bad', t: ['Приложение отправляет USDT', 'Your app sends USDT'], d: ['Как обычно — из своего кошелька. Мы ключи не видим.', 'As usual, from its own wallet. We never see your keys.'],
        fx: [['move', 'sender', 'rcpt', 'usdt', '250 USDT'], ['meter', 'sender', 0], ['state', 'rcpt', 'ok'], ['badge', 'rcpt', '+250 USDT', 'ok']] },
      { when: (s) => s.w === 'bad', t: ['Ответ: перевод нельзя', 'Answer: stop'], d: ['Ничего не делегируется и ничего не списывается.', 'Nothing is delegated and nothing is charged.'],
        fx: [['state', 'rcpt', 'stop'], ['move', 'core', 'app', 'json', 'STOP'], ['state', 'app', 'stop'], ['badge', 'app', ['✗ СТОП · 0 TRX', '✗ STOP · 0 TRX'], 'bad']] },
    ],
    result: {
      cells: (s) => (s.w === 'bad'
        ? [[['Ответ', 'Answer'], 'STOP', 'bad'], [['Списано', 'Charged'], '0 TRX', 'good'], [['Делегировано', 'Delegated'], '0', 'good']]
        : [[['Комиссия сети без нас', 'Network fee without us'], '13 TRX', 'bad'], [['Через API', 'Via the API'], '5.2 TRX', 'good'], [['Плюс', 'Plus'], ['санкции + активация', 'sanctions + activation'], 'gold']]),
      note: ['Пример для нового получателя. Цена списывается с баланса кабинета.', 'Example for a new recipient. The cost comes off your account balance.'],
    },
    extra: 'api',
    cta: { label: ['Подробно о методе', 'How the method works'], href: '/transfer-check' },
  },

  /* 8 — Webhooks */
  {
    id: 'webhooks', cat: 'integ', icon: 'webhook',
    short: ['Вебхуки', 'Webhooks'],
    title: ['Вебхуки для автоматизации', 'Webhooks for automation'],
    tag: ['Подключаете свой URL и кошелёк — и получаете вебхук, как только на него придёт подтверждённый перевод TRX или USDT.', 'Connect your URL and wallet — get a webhook as soon as a confirmed TRX or USDT transfer arrives.'],
    meta: { price: ['по тарифу кабинета', 'account rate'], where: ['Кабинет', 'Account'], who: ['Магазинам, сервисам, ботам', 'Shops, services, bots'] },
    vars: () => ({}),
    nodes: [
      { id: 'server', kind: 'server', label: ['Ваш сервер', 'Your server'], sub: 'shop.example/hook', x: 13, y: 66, mx: 25, my: 80 },
      { id: 'core', kind: 'core', label: 'GasFree4you', sub: ['мониторинг', 'monitoring'], x: 42, y: 22, mx: 25, my: 15 },
      { id: 'wallet', kind: 'wallet', label: ['Ваш кошелёк', 'Your wallet'], sub: 'TQx7…9a2M', x: 72, y: 66, mx: 75, my: 50 },
      { id: 'payer', kind: 'user', label: ['Покупатель', 'Customer'], sub: 'TPay…Zk3E', x: 88, y: 22, mx: 75, my: 15 },
    ],
    steps: [
      { t: ['Подключаете URL и кошелёк', 'Connect your URL and wallet'], d: ['В кабинете: адрес вашего сервера и кошельки, за которыми следим.', 'In your account: your server address and the wallets to watch.'],
        fx: [['move', 'server', 'core', 'doc', ['URL + кошелёк', 'URL + wallet']], ['state', 'core', 'on'], ['badge', 'core', ['слежу за TQx7…', 'watching TQx7…']]] },
      { t: ['Вам платят USDT или TRX', 'Someone pays you USDT or TRX'], d: ['С любого кошелька или биржи.', 'From any wallet or exchange.'],
        fx: [['move', 'payer', 'wallet', 'usdt', '250 USDT'], ['state', 'wallet', 'on'], ['badge', 'wallet', '+250 USDT']] },
      { t: ['Ждём подтверждения в сети', 'We wait for network confirmation'], d: ['Уведомляем только о подтверждённых переводах — без ложных срабатываний.', 'We only notify about confirmed transfers — no false alarms.'],
        fx: [['move', 'wallet', 'core', 'query', 'tx'], ['state', 'wallet', 'ok'], ['badge', 'wallet', ['✓ подтверждено', '✓ confirmed'], 'ok']] },
      { t: ['Отправляем вебхук на ваш URL', 'We POST a webhook to your URL'], d: ['Сумма, токен, отправитель, хеш транзакции — всё в одном запросе.', 'Amount, token, sender, transaction hash — all in one request.'],
        fx: [['move', 'core', 'server', 'json', 'POST'], ['state', 'server', 'on']] },
      { t: ['Ваша автоматизация срабатывает', 'Your automation kicks in'], d: ['Отметить заказ оплаченным, выдать доступ, написать менеджеру — что угодно.', 'Mark the order paid, grant access, ping a manager — anything.'],
        fx: [['pulse', 'server'], ['state', 'server', 'ok'], ['badge', 'server', ['✓ заказ №1042 оплачен', '✓ order #1042 paid'], 'ok']] },
    ],
    result: {
      cells: [[['Событие', 'Event'], ['подтверждённый перевод', 'confirmed transfer'], 'good'], [['Токены', 'Tokens'], 'USDT · TRX', ''], [['Ручных проверок', 'Manual checks'], '0', 'gold']],
      note: ['Больше не нужно обновлять Tronscan в ожидании оплаты.', 'No more refreshing Tronscan while you wait for a payment.'],
    },
    extra: 'webhook',
    cta: { label: ['Подключить вебхук', 'Set up a webhook'], href: PORTAL + 'webhooks' },
  },

  /* 9 — Statements */
  {
    id: 'statements', cat: 'books', icon: 'doc',
    short: ['Выписки', 'Statements'],
    title: ['Выписки для бухгалтера в PDF', 'PDF statements for your accountant'],
    tag: ['Выписка по кошельку с контрагентами и назначением платежа — в привычном для бухгалтера формате. Бесплатно.', 'A wallet statement with counterparties and payment purpose, in the format accountants expect. Free.'],
    meta: { price: ['бесплатно', 'free'], where: ['Кабинет', 'Account'], who: ['Бизнесу и ИП', 'Businesses'] },
    vars: () => ({}),
    nodes: [
      { id: 'you', kind: 'user', label: ['Вы', 'You'], sub: ['кошелёк + период', 'wallet + period'], x: 12, y: 64, mx: 25, my: 15 },
      { id: 'tron', kind: 'net', label: ['Сеть TRON', 'TRON network'], sub: ['история', 'history'], x: 39, y: 20, mx: 75, my: 15 },
      { id: 'cab', kind: 'portal', label: ['Кабинет', 'Account'], sub: ['выписки', 'statements'], x: 39, y: 64, mx: 50, my: 46 },
      { id: 'pdf', kind: 'doc', label: ['PDF-выписка', 'PDF statement'], sub: ['ноябрь', 'November'], x: 65, y: 64, mx: 25, my: 79 },
      { id: 'acct', kind: 'user', label: ['Бухгалтер', 'Accountant'], x: 89, y: 64, mx: 75, my: 79 },
    ],
    steps: [
      { t: ['Выбираете кошелёк и период', 'Pick a wallet and a period'], d: ['Например, основной кошелёк за ноябрь.', 'For example, your main wallet for November.'],
        fx: [['move', 'you', 'cab', 'doc', ['ноябрь', 'November']], ['state', 'cab', 'on']] },
      { t: ['Собираем все переводы из сети', 'We pull every transfer from the chain'], d: ['Входящие и исходящие, USDT и TRX.', 'Incoming and outgoing, USDT and TRX.'],
        fx: [['move', 'tron', 'cab', 'usdt', ['42 перевода', '42 transfers']], ['badge', 'cab', ['42 транзакции', '42 transactions']]] },
      { t: ['Подписываете контрагентов и назначение', 'Label counterparties and purpose'], d: ['«ООО Альфа — оплата по договору №14» вместо безликого адреса.', '“Alpha Ltd — payment under contract #14” instead of a bare address.'],
        fx: [['pulse', 'cab'], ['badge', 'cab', ['контрагенты ✓', 'counterparties ✓'], 'ok']] },
      { t: ['Формируете PDF', 'Generate the PDF'], d: ['Дата, контрагент, назначение, сумма — как в банковской выписке.', 'Date, counterparty, purpose, amount — just like a bank statement.'],
        fx: [['move', 'cab', 'pdf', 'doc', 'PDF'], ['state', 'pdf', 'on']] },
      { t: ['Отдаёте бухгалтеру', 'Hand it to your accountant'], d: ['Никаких скриншотов из Tronscan и ручных таблиц.', 'No Tronscan screenshots, no hand-made spreadsheets.'],
        fx: [['move', 'pdf', 'acct', 'doc', 'PDF'], ['state', 'acct', 'ok'], ['badge', 'acct', ['✓ всё понятно', '✓ all clear'], 'ok']] },
    ],
    result: {
      cells: [[['Цена', 'Price'], ['бесплатно', 'free'], 'good'], [['Формат', 'Format'], 'PDF', ''], [['В выписке', 'Included'], ['контрагент, назначение', 'counterparty, purpose'], 'gold']],
      note: ['Выписка — не юридический документ и не подтверждает происхождение средств.', 'A statement is not a legal document and does not prove the source of funds.'],
    },
    extra: 'statement',
    cta: { label: ['Сделать выписку', 'Create a statement'], href: PORTAL + 'statements' },
  },

  /* 10 — Own service wallet (sub-rental) */
  {
    id: 'sub-rental', cat: 'earn', icon: 'svc',
    short: ['Свой кошелёк', 'Your own wallet'],
    title: ['Свой сервисный кошелёк — зарабатывайте на энергии', 'Your own service wallet — earn on Energy'],
    tag: ['Ваш кошелёк, ваша цена. Клиенты платят вам, энергию отправляем мы, разница — ваш профит.', 'Your wallet, your price. Customers pay you, we deliver the Energy, the difference is your profit.'],
    meta: { price: ['себестоимость с баланса', 'cost from your balance'], where: ['Кабинет', 'Account'], who: ['Партнёрам, обменникам, сообществам', 'Partners, exchangers, communities'] },
    opts: [{ key: 'p', label: ['Ваша цена за перевод', 'Your price per transfer'], options: [{ id: '3', label: '3 TRX' }, { id: '3.5', label: '3.5 TRX' }, { id: '4', label: '4 TRX' }] }],
    vars: (s) => { const p = Number(s.p); const pr = p - 2.5; return { price: fmt(p), profit: fmt(pr), monthly: fmt(pr * 1000) }; },
    nodes: [
      { id: 'you', kind: 'user', label: ['Вы', 'You'], sub: ['партнёр', 'partner'], x: 11, y: 22, mx: 25, my: 15 },
      { id: 'cab', kind: 'portal', label: ['Кабинет', 'Account'], sub: ['баланс и цена', 'balance & price'], x: 39, y: 22, mx: 75, my: 15 },
      { id: 'mw', kind: 'svc', label: ['Ваш кошелёк', 'Your wallet'], sub: ['для клиентов', 'for customers'], x: 77, y: 22, mx: 25, my: 79 },
      { id: 'core', kind: 'core', label: 'GasFree4you', sub: ['энергия', 'Energy'], x: 39, y: 68, mx: 75, my: 47 },
      { id: 'client', kind: 'users', label: ['Ваш клиент', 'Your customer'], sub: 'TCli…7nQe', x: 77, y: 68, mx: 75, my: 79, meter: true },
    ],
    steps: [
      { t: ['Создаёте чистый кошелёк', 'Create a clean wallet'], d: ['Новый адрес, который вы дадите своим клиентам или партнёрам.', 'A new address you give to your customers or partners.'],
        fx: [['pulse', 'mw'], ['state', 'mw', 'on'], ['badge', 'mw', ['новый адрес', 'new address']]] },
      { t: ['Добавляете адрес и цену в кабинете', 'Add the address and your price'], d: ['Например, {price} TRX за перевод — цену выбираете вы.', 'Say {price} TRX per transfer — you set the price.'],
        fx: [['move', 'you', 'cab', 'doc', ['адрес + {price} TRX', 'address + {price} TRX']], ['state', 'cab', 'on'], ['badge', 'cab', ['цена {price} TRX', 'price {price} TRX']]] },
      { t: ['Пополняете баланс кабинета', 'Top up your account balance'], d: ['Из него оплачивается энергия для ваших клиентов.', 'It pays for the Energy your customers get.'],
        fx: [['move', 'you', 'cab', 'trx', '100 TRX'], ['badge', 'cab', ['баланс 100 TRX', 'balance 100 TRX']]] },
      { t: ['Клиент платит на ваш кошелёк', 'A customer pays your wallet'], d: ['Отправляет {price} TRX — как на обычный сервисный кошелёк.', 'Sends {price} TRX, just like to any service wallet.'],
        fx: [['move', 'client', 'mw', 'trx', '{price} TRX'], ['badge', 'mw', '+{price} TRX', 'ok']] },
      { t: ['Мы отправляем клиенту энергию', 'We send the customer Energy'], d: ['Себестоимость — например, 2.5 TRX — списываем с вашего баланса.', 'The cost — say 2.5 TRX — comes off your balance.'],
        fx: [['move', 'cab', 'core', 'trx', '2.5 TRX'], ['badge', 'cab', ['баланс 97.5 TRX', 'balance 97.5 TRX']], ['state', 'core', 'on'], ['move', 'core', 'client', 'energy', '⚡'], ['meter', 'client', 100], ['state', 'client', 'ok'], ['badge', 'client', ['энергия ✓', 'Energy ✓'], 'ok']] },
      { t: ['Деньги на кошельке — ваши', 'The money on the wallet is yours'], d: ['Разница между вашей ценой и себестоимостью — ваш профит.', 'Your price minus the cost is your profit.'],
        fx: [['pulse', 'mw'], ['state', 'mw', 'ok'], ['badge', 'mw', ['профит +{profit} TRX', 'profit +{profit} TRX'], 'gold']] },
    ],
    result: {
      cells: [[['Клиент платит', 'Customer pays'], '{price} TRX', ''], [['Себестоимость', 'Cost'], '2.5 TRX', 'bad'], [['Ваш профит', 'Your profit'], '+{profit} TRX', 'gold']],
      note: ['1 000 переводов в месяц = {monthly} TRX. Себестоимость — пример, зависит от текущего тарифа.', '1,000 transfers a month = {monthly} TRX. The cost is an example and follows current rates.'],
    },
    cta: { label: ['Подключить свой кошелёк', 'Connect your wallet'], href: PORTAL + 'sub_rental' },
    more: { label: ['Подробнее о субаренде', 'More on sub-rental'], href: '/sub_rent.html' },
  },

  /* 11 — Referral */
  {
    id: 'referral', cat: 'earn', icon: 'gift',
    short: ['Рефералка', 'Referrals'],
    title: ['Реферальная программа', 'Referral program'],
    tag: ['Приглашайте пользователей по своей ссылке и получайте до 8% с их заказов энергии.', 'Invite users with your link and get up to 8% of their Energy orders.'],
    meta: { price: ['бесплатно', 'free'], where: ['Кабинет', 'Account'], who: ['Блогерам, сообществам, OTC', 'Bloggers, communities, OTC'] },
    opts: [{ key: 'v', label: ['Друг тратит в месяц', 'Friend spends a month'], options: [{ id: '100', label: '100 TRX' }, { id: '500', label: '500 TRX' }, { id: '2000', label: ['2 000 TRX', '2,000 TRX'] }] }],
    vars: (s) => ({ v: fmt(Number(s.v)), r: fmt(Number(s.v) * 0.08), y: fmt(Number(s.v) * 0.08 * 12) }),
    nodes: [
      { id: 'cab', kind: 'portal', label: ['Кабинет', 'Account'], sub: ['ваша ссылка', 'your link'], x: 12, y: 20, mx: 25, my: 15 },
      { id: 'you', kind: 'user', label: ['Вы', 'You'], x: 12, y: 66, mx: 25, my: 50 },
      { id: 'friend', kind: 'users', label: ['Друг', 'Friend'], sub: ['новый пользователь', 'new user'], x: 50, y: 66, mx: 75, my: 50 },
      { id: 'portal', kind: 'core', label: 'GasFree4you', sub: ['портал', 'portal'], x: 86, y: 30, mx: 50, my: 80 },
    ],
    steps: [
      { t: ['Берёте ссылку в кабинете', 'Copy your link from the account'], d: ['Она уникальная и всегда лежит в разделе для партнёров.', 'It is unique and always waits in the partner section.'],
        fx: [['move', 'cab', 'you', 'link', 'ref/…'], ['state', 'you', 'on']] },
      { t: ['Делитесь ею', 'Share it'], d: ['В чате, блоге, рассылке или с клиентами.', 'In a chat, blog, newsletter or with customers.'],
        fx: [['move', 'you', 'friend', 'link', 'ref/…']] },
      { t: ['Друг регистрируется по ссылке', 'Your friend signs up'], d: ['И навсегда закрепляется за вами.', 'And stays linked to you.'],
        fx: [['move', 'friend', 'portal', 'user', ['регистрация', 'sign-up']], ['state', 'friend', 'on'], ['badge', 'friend', ['закреплён за вами', 'linked to you'], 'ok']] },
      { t: ['Друг заказывает энергию', 'Your friend orders Energy'], d: ['Он экономит на переводах, как и вы.', 'They save on transfers, just like you.'],
        fx: [['move', 'friend', 'portal', 'trx', '{v} TRX'], ['state', 'portal', 'on']] },
      { t: ['Вы получаете до 8%', 'You get up to 8%'], d: ['С каждого его заказа энергии в портале.', 'From each of their Energy orders in the portal.'],
        fx: [['move', 'portal', 'you', 'trx', '+{r} TRX'], ['state', 'you', 'ok'], ['badge', 'you', '+{r} TRX', 'gold']] },
    ],
    result: {
      cells: [[['Друг тратит в месяц', 'Friend spends a month'], '{v} TRX', ''], [['Ваш процент', 'Your rate'], ['до 8%', 'up to 8%'], ''], [['Ваш доход', 'You earn'], ['{r} TRX / мес', '{r} TRX / mo'], 'gold']],
      note: ['За год с одного такого друга — до {y} TRX. Начисления — с заказов энергии в портале.', 'Up to {y} TRX a year from one such friend. Rewards come from Energy orders in the portal.'],
    },
    cta: { label: ['Получить ссылку', 'Get my link'], href: PORTAL + 'referral' },
    more: { label: ['О партнёрской программе', 'About the partner program'], href: '/partner.html' },
  },
];

/* ---------------- extras ---------------- */
const EXTRAS = {
  svcWallet: () => `
    <div class="xbox">
      <h4>${T(['Адрес сервисного кошелька', 'Service wallet address'])}</h4>
      <div class="addr"><code>${SVC_WALLET}</code>
        <button type="button" class="button small" data-copy="${SVC_WALLET}">${U('copy')}</button>
        <a class="button small" href="https://tronscan.org/#/address/${SVC_WALLET}" target="_blank" rel="noopener">Tronscan ↗</a></div>
      <div class="warn"><span aria-hidden="true">⚠</span><span>${T(['Отправляйте TRX со своего кошелька, а не с биржи: энергия приходит на адрес, с которого пришли TRX.', 'Send TRX from your own wallet, not from an exchange: Energy goes to the address the TRX came from.'])}</span></div>
    </div>`,
  api: () => `
    <div class="xbox">
      <h4>${T(['Что заменяет один вызов', 'What one call replaces'])}</h4>
      <div class="uses">${[['Проверка санкций', 'Sanctions screening'], ['Активация кошелька', 'Wallet activation'], ['Аренда энергии', 'Energy rental'], ['Bandwidth', 'Bandwidth'], ['Расчёт цены', 'Price calculation'], ['Решение «можно / нельзя»', 'Go / stop decision']].map((u) => `<span>✓ ${T(u)}</span>`).join('')}</div>
      <p>${T(['Ключи и кошельки остаются у вас: мы только готовим адрес, перевод делает ваше приложение.', 'Keys and wallets stay with you: we only prepare the address, your app makes the transfer.'])}</p>
    </div>`,
  webhook: () => `
    <div class="xbox">
      <h4>${T(['Примерно так выглядит уведомление', 'Roughly what a notification looks like'])}</h4>
      <pre class="json">{
  <span class="k">"event"</span>: <span class="s">"transfer.confirmed"</span>,
  <span class="k">"wallet"</span>: <span class="s">"TQx7…9a2M"</span>,
  <span class="k">"token"</span>: <span class="s">"USDT"</span>,
  <span class="k">"amount"</span>: <span class="s">"250.00"</span>,
  <span class="k">"from"</span>: <span class="s">"TPay…Zk3E"</span>,
  <span class="k">"tx_id"</span>: <span class="s">"9f3c…e21a"</span>
}</pre>
      <p>${T(['Иллюстрация. Точный формат — в документации.', 'Illustration only. The exact format is in the docs.'])}</p>
      <div class="uses">${[['Оплата заказа', 'Order paid'], ['Выдача доступа', 'Grant access'], ['Сообщение в Telegram', 'Telegram alert'], ['Запись в CRM', 'CRM entry'], ['Зачисление на баланс', 'Credit a balance']].map((u) => `<span>${T(u)}</span>`).join('')}</div>
    </div>`,
  statement: () => {
    const rows = [
      ['28.11', 'TPay…Zk3E', ['ООО «Альфа»', 'Alpha Ltd'], ['Оплата по договору №14', 'Payment, contract #14'], '+1 200.00', 'p'],
      ['27.11', 'TQ7e…mA2r', ['Поставщик «Бета»', 'Beta Supplies'], ['Закупка оборудования', 'Equipment purchase'], '−450.00', 'n'],
      ['26.11', 'TRx4…8kLp', ['Иван П.', 'John P.'], ['Возврат займа', 'Loan repayment'], '+300.00', 'p'],
    ];
    return `
    <div class="xbox">
      <h4>${T(['Так выглядит выписка', 'What the statement looks like'])}</h4>
      <div class="tbl-wrap"><table class="stmt"><thead><tr><th>${T(['Дата', 'Date'])}</th><th>${T(['Адрес', 'Address'])}</th><th>${T(['Контрагент', 'Counterparty'])}</th><th>${T(['Назначение', 'Purpose'])}</th><th style="text-align:right">USDT</th></tr></thead>
      <tbody>${rows.map((r) => `<tr><td class="m">${r[0]}</td><td class="m">${r[1]}</td><td>${T(r[2])}</td><td>${T(r[3])}</td><td class="${r[5]}">${r[4]}</td></tr>`).join('')}</tbody></table></div>
    </div>`;
  },
};

/* ---------------- DOM refs ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const hubEl = $('#hub');
const scnEl = $('#scn');

/* ================= HUB ================= */
const ORDER = SC.map((s) => s.id);
const numOf = (id) => String(ORDER.indexOf(id) + 1).padStart(2, '0');
let hubGoal = 'all';
let hubSel = null;
let sparkTimer = null;

function renderHub() {
  $('#goals').innerHTML = `<span class="goals-label">${U('goals.label')}</span>`
    + `<button type="button" class="chip" data-goal="all" aria-pressed="${hubGoal === 'all'}">${U('goals.all')}</button>`
    + Object.entries(CATS).map(([k, c]) => `<button type="button" class="chip" data-goal="${k}" style="--cc:${c.color}" aria-pressed="${hubGoal === k}"><span class="pip"></span>${T(c.goal)}</button>`).join('');

  const map = $('#map');
  const mobile = MOBILE_MQ.matches;
  const rx = mobile ? 38 : 39, ry = mobile ? 40 : 38;
  const n = SC.length;
  const pts = SC.map((s, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { s, x: 50 + rx * Math.cos(a), y: 50 + ry * Math.sin(a) };
  });
  map.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <ellipse class="ring" cx="50" cy="50" rx="${rx}" ry="${ry}"/>
      <ellipse class="ring" cx="50" cy="50" rx="${rx * 0.55}" ry="${ry * 0.55}"/>
      ${pts.map((p) => `<path class="mline" data-id="${p.s.id}" stroke="${CATS[p.s.cat].color}" d="M50 50 L${p.x.toFixed(2)} ${p.y.toFixed(2)}"/>`).join('')}
    </svg>
    ${pts.map((p) => `<button type="button" class="mnode" data-id="${p.s.id}" style="left:${p.x}%;top:${p.y}%;--cc:${CATS[p.s.cat].color}" aria-label="${esc(T(p.s.title))}">
        <span class="mic">${svg(p.s.icon)}<span class="mnum">${ORDER.indexOf(p.s.id) + 1}</span></span><span class="mlbl">${T(p.s.short)}</span></button>`).join('')}
    <div class="mcore" id="mcore" aria-live="polite"></div>`;
  map._pts = pts;
  renderCore();
  applyGoal();

  $('#cats').innerHTML = Object.entries(CATS).map(([k, c]) => {
    const items = SC.filter((s) => s.cat === k);
    return `<section class="cat" data-cat="${k}" style="--cc:${c.color}">
      <div class="cat-h"><span class="pip"></span><h2>${T(c.name)}</h2><small>${items.length}</small></div>
      <div class="cards">${items.map((s) => `<a class="card" href="#${s.id}" data-id="${s.id}" style="--cc:${c.color}">
        <div class="card-top"><span class="card-ic">${svg(s.icon)}</span><span class="card-n">${numOf(s.id)}</span></div>
        <h3>${T(s.title)}</h3><p>${T(s.tag)}</p>
        <div class="card-foot"><span class="price${/бесплатно|free/i.test(T(s.meta.price)) ? ' free' : ''}">${T(s.meta.price)}</span><span class="go">${U('cards.go')}</span></div></a>`).join('')}</div>
    </section>`;
  }).join('');
  startSparks();
}

function renderCore() {
  const el = $('#mcore'); if (!el) return;
  const s = SC.find((x) => x.id === hubSel);
  if (!s) {
    el.style.removeProperty('--cc');
    el.innerHTML = `<div class="core-bolt">${svg('core')}</div><div class="mc-cat">${U('core.cat')}</div><h3>${U('core.title')}</h3><p>${U('core.sub')}</p>`;
    return;
  }
  el.style.setProperty('--cc', CATS[s.cat].color);
  el.innerHTML = `<div class="core-bolt">${svg(s.icon)}</div><div class="mc-cat">${numOf(s.id)} · ${T(CATS[s.cat].name)}</div><h3>${T(s.title)}</h3><p>${T(s.tag)}</p><a class="button primary small" href="#${s.id}">${U('core.open')}</a>`;
}

function selectHub(id) {
  hubSel = id;
  $$('#map .mnode').forEach((b) => b.classList.toggle('hot', b.dataset.id === id));
  $$('#map .mline').forEach((l) => l.classList.toggle('hot', l.dataset.id === id));
  renderCore();
}

function applyGoal() {
  $$('#goals .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.goal === hubGoal)));
  const match = (id) => hubGoal === 'all' || SC.find((s) => s.id === id).cat === hubGoal;
  $$('#map .mnode').forEach((b) => b.classList.toggle('dim', !match(b.dataset.id)));
  $$('#map .mline').forEach((l) => l.classList.toggle('dim', !match(l.dataset.id)));
  $$('#cats .card').forEach((c) => c.classList.toggle('dim', !match(c.dataset.id)));
}

function startSparks() {
  clearInterval(sparkTimer);
  if (REDUCED) return;
  const fire = () => {
    const map = $('#map'); if (!map || hubEl.hidden || !map._pts) return;
    const pool = map._pts.filter((p) => hubGoal === 'all' || p.s.cat === hubGoal);
    const p = pool[Math.floor(Math.random() * pool.length)]; if (!p) return;
    const d = document.createElement('span');
    d.className = 'mspark'; d.style.color = CATS[p.s.cat].color;
    map.insertBefore(d, $('#mcore'));
    const a = d.animate([{ left: '50%', top: '50%', opacity: 0 }, { opacity: 1, offset: 0.2 }, { left: p.x + '%', top: p.y + '%', opacity: 0.9 }], { duration: 1600, easing: 'cubic-bezier(.4,0,.2,1)' });
    a.onfinish = () => d.remove();
  };
  sparkTimer = setInterval(fire, 420);
}

$('#goals').addEventListener('click', (e) => {
  const b = e.target.closest('[data-goal]'); if (!b) return;
  hubGoal = b.dataset.goal; applyGoal();
  if (hubGoal !== 'all' && (!hubSel || SC.find((s) => s.id === hubSel).cat !== hubGoal)) selectHub(SC.find((s) => s.cat === hubGoal).id);
});
$('#map').addEventListener('mouseover', (e) => { const b = e.target.closest('.mnode'); if (b && matchMedia('(hover: hover)').matches) selectHub(b.dataset.id); });
$('#map').addEventListener('focusin', (e) => { const b = e.target.closest('.mnode'); if (b) selectHub(b.dataset.id); });
$('#map').addEventListener('click', (e) => {
  const b = e.target.closest('.mnode'); if (!b) return;
  // touch: first tap previews, second tap opens
  if (!matchMedia('(hover: hover)').matches && hubSel !== b.dataset.id) { selectHub(b.dataset.id); return; }
  location.hash = b.dataset.id;
});

/* ================= PLAYER ================= */
const CANCEL = Symbol('cancel');
const P = { sc: null, sel: {}, vars: {}, steps: [], i: 0, playing: false, done: false, stepDone: false, run: 0, nodes: {}, finished: false };
const S = (x) => fill(T(x), P.vars);
const isMobile = () => MOBILE_MQ.matches;
const ev = (x) => (typeof x === 'function' ? x(P.sel) : x);

function openScenario(sc) {
  P.sc = sc;
  P.sel = {};
  (sc.opts || []).forEach((o) => { P.sel[o.key] = o.options[0].id; });
  if (sc.id === 'calculator') P.sel.n = '100';
  renderScenario();
  restart(!REDUCED);
}

function computeVars() {
  P.vars = P.sc.vars ? P.sc.vars(P.sel) : {};
  P.steps = P.sc.steps.filter((s) => !s.when || s.when(P.sel));
}

function renderScenario() {
  const sc = P.sc; const cat = CATS[sc.cat];
  computeVars();
  scnEl.style.setProperty('--cc', cat.color);
  document.title = `${T(sc.title)} — GasFree4you`;

  // sidebar
  $('#side').innerHTML = `<a class="side-back" href="#">${U('side.back')}</a>` + Object.entries(CATS).map(([k, c]) => `
    <div class="side-group" style="--cc:${c.color}"><h4><span class="pip"></span>${T(c.name)}</h4>
    ${SC.filter((s) => s.cat === k).map((s) => `<a href="#${s.id}" style="--cc:${c.color}" ${s.id === sc.id ? 'aria-current="page"' : ''}><span class="n">${numOf(s.id)}</span>${T(s.short)}</a>`).join('')}</div>`).join('');
  const cur = $('#side [aria-current]'); if (cur && cur.scrollIntoView && innerWidth <= 1120) cur.scrollIntoView({ block: 'nearest', inline: 'center' });

  const idx = ORDER.indexOf(sc.id);
  const prev = SC[idx - 1], next = SC[idx + 1];
  const price = T(sc.meta.price);
  $('#scn-main').innerHTML = `
    <header class="s-head">
      <div class="s-kicker"><span>${T(cat.name)}</span><span class="pos">${numOf(sc.id)} / ${SC.length}</span></div>
      <h1>${T(sc.title)}</h1>
      <p class="s-tag">${T(sc.tag)}</p>
      <div class="meta"><span class="${/бесплатно|free/i.test(price) ? 'free' : ''}"><b>${U('meta.price')}</b>${price}</span><span><b>${U('meta.where')}</b>${T(sc.meta.where)}</span><span><b>${U('meta.who')}</b>${T(sc.meta.who)}</span></div>
    </header>
    ${sc.opts ? `<div class="opts">${sc.opts.map((o) => `<div class="opt"><span class="opt-l">${T(o.label)}</span><div class="seg" role="group" aria-label="${esc(T(o.label))}">${o.options.map((op) => `<button type="button" data-opt="${o.key}" data-val="${op.id}" aria-pressed="${P.sel[o.key] === op.id}">${T(op.label)}</button>`).join('')}</div></div>`).join('')}</div>` : ''}
    <div class="player">
      <div class="stage-box">
        <div class="stage" id="stage" role="img" aria-label="${esc(T(sc.title))}"></div>
        <div class="progress"><i id="prog"></i></div>
        <div class="ctrl">
          <div class="ctrl-cap"><span class="cnum" id="cnum"></span><span class="ctit" id="ctit"></span></div>
          <div class="ctrl-btns">
            <button type="button" class="ib" id="bPrev" aria-label="${U('ctrl.prev')}"></button>
            <button type="button" class="ib play" id="bPlay"></button>
            <button type="button" class="ib" id="bNext" aria-label="${U('ctrl.next')}"></button>
            <button type="button" class="ib" id="bReplay" aria-label="${U('ctrl.replay')}"></button>
          </div>
        </div>
      </div>
      <div class="panel">
        <ol class="steps" id="steps"></ol>
        <div class="result" id="result"></div>
      </div>
    </div>
    <div class="extra">${sc.extra ? EXTRAS[sc.extra]() : ''}</div>
    <p class="kbd-hint">${U('kbd')}</p>
    <nav class="pager" aria-label="Scenarios">
      <a class="prev${prev ? '' : ' hide'}" href="#${prev ? prev.id : ''}"><small>${U('pager.prev')}</small><b>${prev ? T(prev.title) : ''}</b></a>
      <a class="next${next ? '' : ' hide'}" href="#${next ? next.id : ''}"><small>${U('pager.next')}</small><b>${next ? T(next.title) : ''}</b></a>
    </nav>`;
  $('#bPrev').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
  $('#bNext').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
  $('#bReplay').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
  buildStage();
  renderSteps();
  renderResult();
}

function nodePos(n) { return isMobile() ? { x: n.mx ?? n.x, y: n.my ?? n.y } : { x: n.x, y: n.y }; }

function allMoves(steps) {
  const out = [];
  const walk = (f) => { if (f[0] === 'move') out.push(f); else if (f[0] === 'par') f[1].forEach(walk); };
  steps.forEach((s) => s.fx.forEach(walk));
  return out;
}

function curve(a, b) {
  const A = P.sc.nodes.find((n) => n.id === a), B = P.sc.nodes.find((n) => n.id === b);
  const rev = a > b;
  const p = nodePos(rev ? B : A), q = nodePos(rev ? A : B);
  const dx = q.x - p.x, dy = q.y - p.y, k = 0.12;
  const c = { x: (p.x + q.x) / 2 - dy * k, y: (p.y + q.y) / 2 + dx * k };
  return { key: rev ? `${b}|${a}` : `${a}|${b}`, p, q, c, rev };
}

function buildStage() {
  const st = $('#stage'); if (!st) return;
  const edges = new Map();
  allMoves(P.steps).forEach((m) => { const c = curve(m[1], m[2]); edges.set(c.key, c); });
  st.innerHTML = `<svg class="edges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[...edges.values()].map((c) => `<path class="edge" data-k="${c.key}" d="M${c.p.x} ${c.p.y} Q${c.c.x} ${c.c.y} ${c.q.x} ${c.q.y}"/>`).join('')}</svg><div class="tokens" id="tokens"></div>`;
  P.nodes = {};
  P.sc.nodes.forEach((n) => {
    const el = document.createElement('div');
    const kind = ev(n.kind);
    el.className = 'node' + (kind === 'core' ? ' core' : '');
    const pos = nodePos(n);
    el.style.left = pos.x + '%'; el.style.top = pos.y + '%';
    const sub = n.sub ? S(ev(n.sub)) : '';
    el.innerHTML = `<div class="ic">${svg(kind)}</div><b>${S(ev(n.label))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${n.meter ? '<div class="meter"><i></i></div>' : ''}<div class="nbadge"></div>`;
    st.appendChild(el);
    P.nodes[n.id] = el;
  });
}

function renderSteps() {
  $('#steps').innerHTML = P.steps.map((s, i) => `<li data-i="${i}"><button type="button"><span class="sn">${i + 1}</span><span class="st">${S(s.t)}</span><span class="sd">${S(s.d)}</span></button></li>`).join('');
}

function renderResult() {
  const r = P.sc.result;
  const cells = typeof r.cells === 'function' ? r.cells(P.sel) : r.cells;
  const more = P.sc.more ? `<a class="button small" style="width:100%;margin-top:8px" href="${P.sc.more.href}">${T(P.sc.more.label)}</a>` : '';
  $('#result').innerHTML = `<h4>${U('res.title')}</h4><div class="cells">${cells.map(([k, v, tone]) => `<div class="cell ${fill(tone || '', P.vars).replace('ok', 'good')}"><small>${S(k)}</small><b>${S(v)}</b></div>`).join('')}</div>
    <p class="res-note">${S(r.note)}</p><a class="button primary" href="${P.sc.cta.href}" ${/^https?:/.test(P.sc.cta.href) ? 'target="_blank" rel="noopener"' : ''}>${T(P.sc.cta.label)} →</a>${more}`;
}

/* ---- persistent node state ---- */
function resetNodes() {
  Object.values(P.nodes).forEach((el) => {
    el.classList.remove('on', 'ok', 'stop', 'pulse');
    const b = el.querySelector('.nbadge'); b.className = 'nbadge'; b.textContent = '';
    const m = el.querySelector('.meter i'); if (m) { m.style.transition = 'none'; m.style.width = '0%'; void m.offsetWidth; m.style.transition = ''; }
  });
  const t = $('#tokens'); if (t) t.innerHTML = '';
}
function setBadge(id, text, tone) {
  const b = P.nodes[id]?.querySelector('.nbadge'); if (!b) return;
  b.className = 'nbadge'; void b.offsetWidth;
  b.textContent = text; b.className = 'nbadge show' + (tone ? ' ' + tone : '');
}
function setState(id, st) {
  const el = P.nodes[id]; if (!el) return;
  el.classList.remove('on', 'ok', 'stop');
  if (st) el.classList.add(st);
}
function setMeter(id, v, instant) {
  const m = P.nodes[id]?.querySelector('.meter i'); if (!m) return;
  if (instant) { m.style.transition = 'none'; m.style.width = v + '%'; void m.offsetWidth; m.style.transition = ''; } else m.style.width = v + '%';
}
function pulse(id) {
  const el = P.nodes[id]; if (!el) return;
  el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
}

function sleep(ms, id) {
  return new Promise((res, rej) => setTimeout(() => (id === P.run ? res() : rej(CANCEL)), ms));
}

function move(from, to, kind, label, id) {
  const c = curve(from, to);
  const layer = $('#tokens'); if (!layer) return Promise.resolve();
  const tk = document.createElement('div');
  tk.className = 'tok t-' + kind;
  tk.innerHTML = `<i>${TOKEN_GLYPH[kind] || ''}</i>${label ? `<span>${esc(label)}</span>` : ''}`;
  if (!label) tk.style.paddingRight = '4px';
  layer.appendChild(tk);
  const edge = $(`#stage .edge[data-k="${c.key}"]`); if (edge) edge.classList.add('on');
  const frames = [];
  for (let i = 0; i <= 16; i++) {
    let t = i / 16; if (c.rev) t = 1 - t;
    const x = (1 - t) * (1 - t) * c.p.x + 2 * (1 - t) * t * c.c.x + t * t * c.q.x;
    const y = (1 - t) * (1 - t) * c.p.y + 2 * (1 - t) * t * c.c.y + t * t * c.q.y;
    frames.push({ left: x + '%', top: y + '%', opacity: i === 0 ? 0 : i === 16 ? 0 : 1, transform: `translate(-50%,-50%) scale(${i === 0 || i === 16 ? 0.6 : 1})` });
  }
  const anim = tk.animate(frames, { duration: MOVE_MS, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
  return anim.finished.then(() => {
    tk.remove();
    if (edge) setTimeout(() => edge.classList.remove('on'), 250);
    if (id !== P.run) throw CANCEL;
    pulse(to);
  }, () => { throw CANCEL; });
}

async function runFx(f, animate, id) {
  const op = f[0];
  if (op === 'par') {
    if (animate) await Promise.all(f[1].map((g) => runFx(g, true, id)));
    return;
  }
  if (op === 'move') { if (animate) await move(f[1], f[2], S(f[3]), S(f[4] ?? ''), id); return; }
  if (op === 'wait') { if (animate) await sleep(f[1], id); return; }
  if (op === 'pulse') { if (animate) pulse(f[1]); return; }
  if (op === 'badge') { setBadge(f[1], S(f[2]), S(f[3] ?? '')); return; }
  if (op === 'state') { setState(f[1], S(f[2])); return; }
  if (op === 'meter') { setMeter(f[1], f[2], !animate); return; }
}

function updateUI() {
  const n = P.steps.length;
  $$('#steps li').forEach((li, j) => {
    li.classList.toggle('done', j < P.i || P.finished);
    li.classList.toggle('active', j === P.i && !P.finished);
  });
  const shown = Math.min(P.i, n - 1);
  $('#cnum').textContent = P.finished ? '✓' : `${U('ctrl.step')} ${shown + 1} ${U('ctrl.of')} ${n}`;
  $('#ctit').textContent = P.finished ? T(P.sc.title) : S(P.steps[shown].t);
  $('#prog').style.width = (P.finished ? 100 : ((shown + (P.stepDone ? 1 : 0.5)) / n) * 100) + '%';
  $('#result').classList.toggle('lit', P.finished);
  const play = $('#bPlay');
  if (P.finished) { play.innerHTML = $('#bReplay').innerHTML; play.setAttribute('aria-label', U('ctrl.replay')); }
  else if (P.playing) { play.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'; play.setAttribute('aria-label', U('ctrl.pause')); }
  else { play.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>'; play.setAttribute('aria-label', U('ctrl.play')); }
  $('#bPrev').disabled = P.i === 0 && !P.finished;
  $('#bNext').disabled = P.finished;
  $('#bReplay').hidden = P.finished;
}

async function goTo(i, animate = true) {
  const id = ++P.run;
  P.i = Math.max(0, Math.min(i, P.steps.length - 1));
  P.finished = false; P.stepDone = false;
  resetNodes();
  for (let j = 0; j < P.i; j++) P.steps[j].fx.forEach((f) => runFx(f, false, id));
  updateUI();
  try {
    const anim = animate && !REDUCED;
    for (const f of P.steps[P.i].fx) await runFx(f, anim, id);
    if (id !== P.run) return;
    P.stepDone = true;
    if (P.i === P.steps.length - 1) { await sleep(anim ? 500 : 0, id); finish(); return; }
    updateUI();
    if (P.playing) { await sleep(HOLD_MS, id); if (P.playing) goTo(P.i + 1); }
  } catch (e) { if (e !== CANCEL) throw e; }
}

function finish() {
  P.finished = true; P.playing = false; P.stepDone = true;
  updateUI();
}

function showFinal() {
  const id = ++P.run;
  resetNodes();
  P.steps.forEach((s) => s.fx.forEach((f) => runFx(f, false, id)));
  P.i = P.steps.length - 1;
  finish();
}

function restart(autoplay) {
  P.playing = autoplay;
  if (REDUCED && !autoplay) { showFinal(); return; }
  goTo(0, true);
}

function stepNext() {
  if (P.i >= P.steps.length - 1) showFinal(); else goTo(P.i + 1);
}

function togglePlay() {
  if (P.finished) { restart(true); return; }
  P.playing = !P.playing;
  updateUI();
  if (P.playing && P.stepDone) goTo(P.i + 1);
}

scnEl.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('#bPlay')) return togglePlay();
  if (t.closest('#bReplay')) return restart(true);
  if (t.closest('#bNext')) { P.playing = false; return stepNext(); }
  if (t.closest('#bPrev')) { P.playing = false; return goTo(P.finished ? P.steps.length - 1 : P.i - 1); }
  const li = t.closest('#steps li');
  if (li) { P.playing = false; return goTo(Number(li.dataset.i)); }
  const ob = t.closest('[data-opt]');
  if (ob) {
    P.sel[ob.dataset.opt] = ob.dataset.val;
    $$(`[data-opt="${ob.dataset.opt}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b === ob)));
    computeVars(); buildStage(); renderSteps(); renderResult();
    return restart(!REDUCED);
  }
  const cp = t.closest('[data-copy]');
  if (cp) {
    const done = () => { cp.textContent = U('copied'); setTimeout(() => { cp.textContent = U('copy'); }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(cp.dataset.copy).then(done, () => {});
    else { const r = document.createRange(); r.selectNodeContents(cp.previousElementSibling); getSelection().removeAllRanges(); getSelection().addRange(r); }
  }
});

document.addEventListener('keydown', (e) => {
  if (scnEl.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (e.key === 'ArrowRight') { P.playing = false; if (!P.finished) stepNext(); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { P.playing = false; goTo(P.finished ? P.steps.length - 1 : P.i - 1); e.preventDefault(); }
  else if (e.key === ' ' && tag !== 'button' && tag !== 'a') { togglePlay(); e.preventDefault(); }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && P.playing) { P.playing = false; if (!scnEl.hidden) updateUI(); }
});

MOBILE_MQ.addEventListener('change', () => {
  if (!hubEl.hidden) renderHub();
  if (!scnEl.hidden && P.sc) { buildStage(); if (P.finished) showFinal(); else goTo(P.i, false); }
});

/* ================= ROUTER & I18N ================= */
function applyStatic() {
  document.documentElement.lang = LANG;
  $$('[data-i18n]').forEach((el) => { el.innerHTML = U(el.dataset.i18n); });
  $$('.lang button').forEach((b) => b.classList.toggle('active', b.dataset.lang === LANG));
  $('#portalCta').href = PORTAL + 'header';
}

function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  const sc = SC.find((s) => s.id === id);
  P.run++; P.playing = false;
  if (sc) {
    hubEl.hidden = true; scnEl.hidden = false;
    clearInterval(sparkTimer);
    openScenario(sc);
  } else {
    scnEl.hidden = true; hubEl.hidden = false;
    document.title = U('meta.title');
    renderHub();
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

$$('.lang button').forEach((b) => b.addEventListener('click', () => {
  LANG = b.dataset.lang;
  try { localStorage.setItem('gf4u-lang', LANG); } catch (e) {}
  applyStatic();
  if (!scnEl.hidden && P.sc) {
    const sel = { ...P.sel }; const at = P.i; const fin = P.finished;
    P.run++; P.playing = false;
    renderScenario(); P.sel = sel; computeVars(); buildStage(); renderSteps(); renderResult();
    $$('[data-opt]').forEach((x) => x.setAttribute('aria-pressed', String(P.sel[x.dataset.opt] === x.dataset.val)));
    if (fin) showFinal(); else goTo(at, false);
  } else renderHub();
}));

window.addEventListener('hashchange', route);
applyStatic();
route();
