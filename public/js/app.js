/* GoldCraft — Stylized Cartoon Minecraft Gold Shop App Logic */
(() => {
  const USERNAME_RE = /^[A-Za-z0-9_]{3,16}$/;
  const STORAGE_USER_KEY = 'goldcraft_mc_username';

  const state = {
    config: {
      shopName: 'GoldCraft',
      serverDisplayIp: 'play.goldcraft.net',
      testMode: true,
      deliveryMode: 'simulate',
      rconConfigured: false,
      bridgeConfigured: false,
      commandPreview: 'give {player} minecraft:gold_ingot {amount}',
      packages: []
    },
    filter: 'all',
    username: localStorage.getItem(STORAGE_USER_KEY) || '',
    selectedPack: null,
    orders: [],
    claiming: false
  };

  const el = {
    brandIconSlot: document.getElementById('brandIconSlot'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    shopNameLabel: document.getElementById('shopNameLabel'),
    serverIpLabel: document.getElementById('serverIpLabel'),
    copyIpBtn: document.getElementById('copyIpBtn'),
    navStatusDot: document.getElementById('navStatusDot'),
    navShopBtn: document.getElementById('navShopBtn'),
    serverStatusBtn: document.getElementById('serverStatusBtn'),
    soundToggleBtn: document.getElementById('soundToggleBtn'),
    soundIconOn: document.getElementById('soundIconOn'),
    soundIconOff: document.getElementById('soundIconOff'),
    floatingSparkles: document.getElementById('floatingSparkles'),

    heroView: document.getElementById('heroView'),
    shopView: document.getElementById('shopView'),
    openShopBtn: document.getElementById('openShopBtn'),
    backHomeBtn: document.getElementById('backHomeBtn'),
    heroModeText: document.getElementById('heroModeText'),
    heroPackCount: document.getElementById('heroPackCount'),

    deliveryModePill: document.getElementById('deliveryModePill'),
    testBannerDesc: document.getElementById('testBannerDesc'),
    bannerStatusBtn: document.getElementById('bannerStatusBtn'),
    playerBarForm: document.getElementById('playerBarForm'),
    shopUsernameInput: document.getElementById('shopUsernameInput'),
    barAvatarFrame: document.getElementById('barAvatarFrame'),
    barValidBadge: document.getElementById('barValidBadge'),
    packagesGrid: document.getElementById('packagesGrid'),
    recentFeed: document.getElementById('recentFeed'),
    feedCountLabel: document.getElementById('feedCountLabel'),

    claimModalBackdrop: document.getElementById('claimModalBackdrop'),
    claimModalClose: document.getElementById('claimModalClose'),
    claimStepForm: document.getElementById('claimStepForm'),
    claimStepSending: document.getElementById('claimStepSending'),
    claimStepSuccess: document.getElementById('claimStepSuccess'),
    claimModalArt: document.getElementById('claimModalArt'),
    claimModalBadge: document.getElementById('claimModalBadge'),
    claimModalTitle: document.getElementById('claimModalTitle'),
    claimGoldTotal: document.getElementById('claimGoldTotal'),
    claimBonusChip: document.getElementById('claimBonusChip'),
    claimOldPrice: document.getElementById('claimOldPrice'),
    claimForm: document.getElementById('claimForm'),
    modalUsernameInput: document.getElementById('modalUsernameInput'),
    modalAvatarFrame: document.getElementById('modalAvatarFrame'),
    modalFieldHint: document.getElementById('modalFieldHint'),
    modalCommandPreview: document.getElementById('modalCommandPreview'),
    claimError: document.getElementById('claimError'),
    submitClaimBtn: document.getElementById('submitClaimBtn'),
    sendingStageText: document.getElementById('sendingStageText'),
    sendingProgressFill: document.getElementById('sendingProgressFill'),
    successArt: document.getElementById('successArt'),
    successStatusTag: document.getElementById('successStatusTag'),
    successTitle: document.getElementById('successTitle'),
    successMessage: document.getElementById('successMessage'),
    receiptOrderId: document.getElementById('receiptOrderId'),
    receiptPlayer: document.getElementById('receiptPlayer'),
    receiptReply: document.getElementById('receiptReply'),
    receiptCommand: document.getElementById('receiptCommand'),
    successAnotherBtn: document.getElementById('successAnotherBtn'),
    successCloseBtn: document.getElementById('successCloseBtn'),

    statusModalBackdrop: document.getElementById('statusModalBackdrop'),
    statusModalClose: document.getElementById('statusModalClose'),
    statusCloseBtn: document.getElementById('statusCloseBtn'),
    statusModeVal: document.getElementById('statusModeVal'),
    statusTestVal: document.getElementById('statusTestVal'),
    statusHostVal: document.getElementById('statusHostVal'),
    statusBridgeVal: document.getElementById('statusBridgeVal'),
    statusCommandVal: document.getElementById('statusCommandVal'),
    pingServerBtn: document.getElementById('pingServerBtn'),
    pingResultBox: document.getElementById('pingResultBox'),

    toastStack: document.getElementById('toastStack')
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCommand(template, player, pkg) {
    const safePlayer = USERNAME_RE.test(player) ? player : 'Steve';
    const firstCmd = String(template || 'give {player} minecraft:gold_ingot {amount}').split(';')[0].trim();
    return firstCmd
      .replaceAll('{player}', safePlayer)
      .replaceAll('{amount}', String(pkg ? pkg.totalGold : 500))
      .replaceAll('{baseAmount}', String(pkg ? pkg.baseGold : 500))
      .replaceAll('{bonus}', String(pkg ? pkg.bonusGold : 0))
      .replaceAll('{packId}', pkg ? pkg.id : 'pack')
      .replaceAll('{packName}', pkg ? pkg.name : 'Gold Pack')
      .replaceAll('{orderId}', 'GLD-TEST');
  }

  function timeAgo(iso) {
    const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (sec < 10) return 'just now';
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    return `${Math.floor(hr / 24)}d ago`;
  }

  function showToast(message, type = 'ok') {
    const node = document.createElement('div');
    node.className = `toast is-${type}`;
    const icon = type === 'ok' ? '✅' : type === 'warn' ? '✨' : '⚠️';
    node.textContent = `${icon} ${message}`;
    el.toastStack.appendChild(node);
    setTimeout(() => {
      node.classList.add('is-out');
      setTimeout(() => node.remove(), 260);
    }, 2900);
  }

  /* Live Minecraft avatar loader with dual CDN fallback + crisp inline SVG Steve */
  function renderAvatarInto(container, rawUsername, size = 64) {
    const name = String(rawUsername || '').trim();
    if (!USERNAME_RE.test(name)) {
      container.innerHTML = window.GoldArt.steveFallback;
      return;
    }

    const encoded = encodeURIComponent(name);
    const img = document.createElement('img');
    img.alt = `${name} Minecraft avatar`;
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.dataset.attempt = '1';
    img.src = `https://mc-heads.net/avatar/${encoded}/${size}`;

    img.onerror = () => {
      if (img.dataset.attempt === '1') {
        img.dataset.attempt = '2';
        img.src = `https://minotar.net/helm/${encoded}/${size}.png`;
      } else {
        container.innerHTML = window.GoldArt.steveFallback;
      }
    };

    container.innerHTML = '';
    container.appendChild(img);
    container.classList.remove('avatar-bounce');
    void container.offsetWidth;
    container.classList.add('avatar-bounce');
  }

  function initBackgroundSparkles() {
    const count = 18;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'bg-sparkle';
      const size = 6 + Math.random() * 9;
      s.style.width = `${size}px`;
      s.style.height = `${size}px`;
      s.style.left = `${Math.random() * 100}%`;
      s.style.animationDuration = `${11 + Math.random() * 16}s`;
      s.style.animationDelay = `${-Math.random() * 18}s`;
      frag.appendChild(s);
    }
    el.floatingSparkles.appendChild(frag);
  }

  function updateSoundIcons() {
    const on = window.GoldAudio.isEnabled();
    el.soundIconOn.hidden = !on;
    el.soundIconOff.hidden = on;
    el.soundToggleBtn.setAttribute('aria-pressed', String(on));
  }

  function applyConfigUI() {
    const { shopName, serverDisplayIp, testMode, deliveryMode, packages } = state.config;
    document.title = `${shopName} — Minecraft Gold Shop`;
    el.shopNameLabel.textContent = shopName;
    el.serverIpLabel.textContent = serverDisplayIp;
    el.heroPackCount.textContent = `${packages.length} Packs`;

    el.navStatusDot.classList.remove('is-live', 'is-queue');
    el.deliveryModePill.classList.remove('is-live', 'is-queue');

    if (deliveryMode === 'rcon') {
      el.navStatusDot.classList.add('is-live');
      el.deliveryModePill.classList.add('is-live');
      el.deliveryModePill.textContent = 'LIVE RCON';
      el.testBannerDesc.textContent = 'Connected to your live Minecraft server via RCON — claim any pack to send gold instantly!';
    } else if (deliveryMode === 'queue') {
      el.navStatusDot.classList.add('is-queue');
      el.deliveryModePill.classList.add('is-queue');
      el.deliveryModePill.textContent = 'QUEUE BRIDGE';
      el.testBannerDesc.textContent = 'Queue Bridge active — claims are queued for your Minecraft plugin or Skript to deliver!';
    } else {
      el.deliveryModePill.textContent = 'TEST DRY-RUN';
      el.testBannerDesc.textContent = 'Pick any gold pack, type your Minecraft name, and preview the delivery! Connect RCON on Railway when ready.';
    }

    el.heroModeText.textContent = testMode
      ? 'FREE TEST MODE • NO PAYMENT NEEDED'
      : 'LIVE MINECRAFT GOLD STORE';

    el.statusCommandVal.textContent = state.config.commandPreview;
  }

  /* View switching: Hero <-> Shop */
  function switchView(target) {
    const toShop = target === 'shop';
    el.heroView.hidden = toShop;
    el.shopView.hidden = !toShop;

    const activeEl = toShop ? el.shopView : el.heroView;
    activeEl.classList.remove('view-enter');
    void activeEl.offsetWidth;
    activeEl.classList.add('view-enter');

    if (toShop) {
      window.GoldAudio.openShop();
      renderPackages();
      renderFeed();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (!state.username) {
        setTimeout(() => el.shopUsernameInput.focus({ preventScroll: true }), 420);
      }
    } else {
      window.GoldAudio.pop();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function setSavedUsername(rawName, notify = false) {
    const cleaned = String(rawName || '').trim();
    state.username = cleaned;
    if (USERNAME_RE.test(cleaned)) {
      localStorage.setItem(STORAGE_USER_KEY, cleaned);
      el.barValidBadge.textContent = '✓';
      el.barValidBadge.style.color = '#16A34A';
      if (notify) showToast(`Locked Minecraft account: ${cleaned}`, 'ok');
    } else {
      if (!cleaned) localStorage.removeItem(STORAGE_USER_KEY);
      el.barValidBadge.textContent = cleaned ? '!' : '';
      el.barValidBadge.style.color = '#E11D48';
      if (notify && cleaned) showToast('Username must be 3–16 letters, numbers, or _', 'err');
    }
    renderAvatarInto(el.barAvatarFrame, cleaned, 64);
  }

  /* Render Gold Package Cards */
  function renderPackages() {
    const list = state.config.packages.filter((pkg) =>
      state.filter === 'all' ? true : pkg.category === state.filter
    );

    if (list.length === 0) {
      el.packagesGrid.innerHTML = `<div class="feed-empty" style="grid-column:1/-1;">No packages found in this category.</div>`;
      return;
    }

    const frag = document.createDocumentFragment();

    list.forEach((pkg, index) => {
      const card = document.createElement('article');
      card.className = `pack-card${pkg.featured ? ' is-featured' : ''}`;
      card.style.animationDelay = `${index * 65}ms`;

      const perksHtml = (pkg.perks || [])
        .map((perk) => `<li><span class="perk-check" aria-hidden="true">✓</span><span>${escapeHtml(perk)}</span></li>`)
        .join('');

      const bonusHtml = pkg.bonusGold > 0
        ? `<span class="pack-bonus">+${pkg.bonusGold.toLocaleString()} BONUS</span>`
        : '';

      card.innerHTML = `
        <span class="pack-ribbon badge-${escapeHtml(pkg.badgeColor || 'gold')}">${escapeHtml(pkg.badge || 'GOLD')}</span>
        <div class="pack-art-stage">
          <div class="pack-art-wrap" style="animation-delay:${(index * 0.45).toFixed(2)}s">${window.GoldArt.getPackSvg(pkg.art)}</div>
        </div>
        <div class="pack-body">
          <h3 class="pack-name">${escapeHtml(pkg.name)}</h3>
          <p class="pack-subtitle">${escapeHtml(pkg.subtitle)}</p>
          <div class="pack-gold-row">
            <span class="pack-gold-value">${pkg.totalGold.toLocaleString()}</span>
            <span class="pack-gold-unit">GOLD</span>
            ${bonusHtml}
          </div>
          <ul class="pack-perks">${perksHtml}</ul>
          <div class="pack-footer">
            <div class="pack-price-line">
              <span class="old-price">${escapeHtml(pkg.displayPrice)}</span>
              <span class="free-pill">FREE TEST</span>
            </div>
            <button type="button" class="btn btn-emerald btn-md btn-block btn-shimmer" data-claim-id="${escapeHtml(pkg.id)}">
              <span>CLAIM GOLD</span>
              <span aria-hidden="true">🪙</span>
            </button>
          </div>
        </div>
      `;

      card.querySelector('[data-claim-id]').addEventListener('click', () => openClaimModal(pkg));
      frag.appendChild(card);
    });

    el.packagesGrid.innerHTML = '';
    el.packagesGrid.appendChild(frag);
  }

  /* Render Recent Drops Feed */
  function renderFeed() {
    const count = state.orders.length;
    el.feedCountLabel.textContent = `${count} claim${count === 1 ? '' : 's'} shown`;

    if (count === 0) {
      el.recentFeed.innerHTML = `<div class="feed-empty">No gold dropped yet — claim a free test pack above to light up the feed! ✨</div>`;
      return;
    }

    el.recentFeed.innerHTML = '';
    const frag = document.createDocumentFragment();

    state.orders.slice(0, 12).forEach((order) => {
      const item = document.createElement('div');
      item.className = 'feed-item';

      const avatarDiv = document.createElement('div');
      avatarDiv.className = 'avatar-frame';
      renderAvatarInto(avatarDiv, order.username, 48);

      const info = document.createElement('div');
      info.className = 'feed-info';
      info.innerHTML = `<strong>${escapeHtml(order.username)}</strong> <span>claimed ${escapeHtml(order.packageName)}</span>`;

      const gold = document.createElement('span');
      gold.className = 'feed-gold';
      gold.textContent = `+${Number(order.totalGold || 0).toLocaleString()}g`;

      const badge = document.createElement('span');
      badge.className = `feed-status ${escapeHtml(order.status || 'simulated')}`;
      badge.textContent = order.status === 'delivered' ? 'DELIVERED' : order.status === 'queued' ? 'QUEUED' : 'TEST SIM';

      const time = document.createElement('span');
      time.className = 'feed-time';
      time.textContent = timeAgo(order.createdAt);

      item.append(avatarDiv, info, gold, badge, time);
      frag.appendChild(item);
    });

    el.recentFeed.appendChild(frag);
  }

  /* Claim Modal Flow */
  function setClaimStep(step) {
    el.claimStepForm.hidden = step !== 'form';
    el.claimStepSending.hidden = step !== 'sending';
    el.claimStepSuccess.hidden = step !== 'success';
  }

  function updateModalPreview() {
    const name = el.modalUsernameInput.value.trim();
    el.modalCommandPreview.textContent = formatCommand(state.config.commandPreview, name, state.selectedPack);
    if (!name) {
      el.modalFieldHint.textContent = 'Enter your exact Minecraft username (3–16 letters, numbers, or _).';
      el.modalFieldHint.style.color = '';
    } else if (USERNAME_RE.test(name)) {
      el.modalFieldHint.textContent = `Ready to send gold to ${name}!`;
      el.modalFieldHint.style.color = '#15803D';
    } else {
      el.modalFieldHint.textContent = 'Only 3–16 letters, numbers, and underscores (_) allowed.';
      el.modalFieldHint.style.color = '#BE123C';
    }
  }

  function openClaimModal(pkg) {
    window.GoldAudio.coin();
    state.selectedPack = pkg;
    el.claimError.hidden = true;
    el.claimModalArt.innerHTML = window.GoldArt.getPackSvg(pkg.art);
    el.claimModalBadge.textContent = pkg.badge || 'GOLD PACK';
    el.claimModalTitle.textContent = pkg.name;
    el.claimGoldTotal.textContent = pkg.totalGold.toLocaleString();
    el.claimBonusChip.hidden = pkg.bonusGold <= 0;
    el.claimBonusChip.textContent = `+${pkg.bonusGold.toLocaleString()} BONUS`;
    el.claimOldPrice.textContent = pkg.displayPrice;

    el.modalUsernameInput.value = state.username;
    renderAvatarInto(el.modalAvatarFrame, state.username, 64);
    updateModalPreview();

    setClaimStep('form');
    el.claimModalBackdrop.hidden = false;
    el.claimModalBackdrop.setAttribute('aria-hidden', 'false');
    setTimeout(() => el.modalUsernameInput.focus(), 120);
  }

  function closeClaimModal() {
    if (state.claiming) return;
    el.claimModalBackdrop.hidden = true;
    el.claimModalBackdrop.setAttribute('aria-hidden', 'true');
  }

  let avatarDebounce = null;
  let modalAvatarDebounce = null;

  async function handleClaimSubmit(e) {
    e.preventDefault();
    if (state.claiming || !state.selectedPack) return;

    const username = el.modalUsernameInput.value.trim();
    el.claimError.hidden = true;

    if (!USERNAME_RE.test(username)) {
      window.GoldAudio.error();
      el.claimError.textContent = 'Please enter a valid Minecraft username (3–16 letters, numbers, or _).';
      el.claimError.hidden = false;
      el.modalUsernameInput.focus();
      return;
    }

    state.claiming = true;
    el.submitClaimBtn.disabled = true;
    setSavedUsername(username, false);
    el.shopUsernameInput.value = username;

    setClaimStep('sending');
    el.sendingProgressFill.style.width = '24%';
    el.sendingStageText.textContent = `Checking account "${username}"...`;
    window.GoldAudio.pop();

    const t1 = setTimeout(() => {
      el.sendingProgressFill.style.width = '58%';
      el.sendingStageText.textContent = 'Contacting Minecraft server...';
    }, 340);

    const t2 = setTimeout(() => {
      el.sendingProgressFill.style.width = '84%';
      el.sendingStageText.textContent = `Packing ${state.selectedPack.totalGold.toLocaleString()} golden ingots...`;
    }, 760);

    try {
      const [res] = await Promise.all([
        fetch('/api/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username,
            packageId: state.selectedPack.id
          })
        }),
        new Promise((r) => setTimeout(r, 950))
      ]);

      const data = await res.json().catch(() => ({ ok: false, error: 'Invalid server response.' }));
      clearTimeout(t1);
      clearTimeout(t2);

      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not deliver gold right now.');
      }

      el.sendingProgressFill.style.width = '100%';
      const order = data.order;
      state.orders.unshift(order);
      if (state.orders.length > 25) state.orders.length = 25;
      renderFeed();

      el.successArt.innerHTML = window.GoldArt.getPackSvg(state.selectedPack.art);
      el.successStatusTag.textContent = order.status === 'delivered' ? 'DELIVERED LIVE!' : order.status === 'queued' ? 'QUEUED FOR SERVER!' : 'TEST CLAIM SUCCESS!';
      el.successTitle.textContent = `+${Number(order.totalGold).toLocaleString()} GOLD!`;
      el.successMessage.textContent = data.message;
      el.receiptOrderId.textContent = `#${order.id}`;
      el.receiptPlayer.textContent = order.username;
      el.receiptReply.textContent = order.serverReply || 'OK';
      el.receiptCommand.textContent = (order.commands || []).join(' ; ');

      setClaimStep('success');
      window.GoldAudio.fanfare();
      window.GoldConfetti.burst(130);
    } catch (err) {
      clearTimeout(t1);
      clearTimeout(t2);
      setClaimStep('form');
      el.claimError.textContent = err.message || 'Something went wrong. Please try again.';
      el.claimError.hidden = false;
      window.GoldAudio.error();
    } finally {
      state.claiming = false;
      el.submitClaimBtn.disabled = false;
    }
  }

  /* Server Status Modal */
  async function openStatusModal() {
    window.GoldAudio.pop();
    el.pingResultBox.hidden = true;
    el.statusModalBackdrop.hidden = false;
    el.statusModalBackdrop.setAttribute('aria-hidden', 'false');

    try {
      const res = await fetch('/api/status');
      const data = await res.json();
      el.statusModeVal.textContent = String(data.deliveryMode || 'simulate').toUpperCase();
      el.statusTestVal.textContent = data.testMode ? 'ON (Free Claims)' : 'OFF';
      el.statusHostVal.textContent = data.rconHost || 'Not configured';
      el.statusBridgeVal.textContent = data.bridgeConfigured ? 'Configured' : 'Optional (off)';
      el.statusCommandVal.textContent = data.commandTemplate || state.config.commandPreview;
    } catch {
      showToast('Could not fetch server status.', 'err');
    }
  }

  function closeStatusModal() {
    el.statusModalBackdrop.hidden = true;
    el.statusModalBackdrop.setAttribute('aria-hidden', 'true');
  }

  async function pingServer() {
    el.pingServerBtn.disabled = true;
    el.pingServerBtn.textContent = 'Pinging...';
    el.pingResultBox.hidden = true;
    try {
      const res = await fetch('/api/status?ping=1');
      const data = await res.json();
      const ping = data.ping || {};
      el.pingResultBox.hidden = false;
      el.pingResultBox.className = `ping-result ${ping.ok ? 'is-ok' : 'is-err'}`;
      el.pingResultBox.textContent = ping.ok
        ? `✅ ${ping.message}${ping.latencyMs ? ` (${ping.latencyMs}ms)` : ''}`
        : `⚠️ ${ping.message || 'Connection failed.'}`;
      if (ping.ok) window.GoldAudio.coin();
      else window.GoldAudio.error();
    } catch {
      el.pingResultBox.hidden = false;
      el.pingResultBox.className = 'ping-result is-err';
      el.pingResultBox.textContent = '⚠️ Network error while testing server connection.';
      window.GoldAudio.error();
    } finally {
      el.pingServerBtn.disabled = false;
      el.pingServerBtn.textContent = 'Test Connection';
    }
  }

  /* Load initial data */
  async function bootstrap() {
    el.brandIconSlot.innerHTML = window.GoldArt.brandIcon;
    initBackgroundSparkles();
    updateSoundIcons();
    el.shopUsernameInput.value = state.username;
    renderAvatarInto(el.barAvatarFrame, state.username, 64);
    renderAvatarInto(el.modalAvatarFrame, state.username, 64);
    setSavedUsername(state.username, false);

    try {
      const [cfgRes, ordRes] = await Promise.all([
        fetch('/api/config'),
        fetch('/api/orders')
      ]);
      if (cfgRes.ok) {
        state.config = await cfgRes.json();
        applyConfigUI();
      }
      if (ordRes.ok) {
        const ordData = await ordRes.json();
        state.orders = Array.isArray(ordData.orders) ? ordData.orders : [];
      }
    } catch {
      showToast('Could not connect to shop backend API.', 'err');
    }

    renderPackages();
    renderFeed();
  }

  /* Wire events */
  el.openShopBtn.addEventListener('click', () => switchView('shop'));
  el.navShopBtn.addEventListener('click', () => switchView('shop'));
  el.backHomeBtn.addEventListener('click', () => switchView('home'));
  el.brandHomeBtn.addEventListener('click', () => switchView('home'));

  el.soundToggleBtn.addEventListener('click', () => {
    const on = window.GoldAudio.toggle();
    updateSoundIcons();
    showToast(on ? 'Sound FX enabled' : 'Sound FX muted', 'warn');
  });

  el.copyIpBtn.addEventListener('click', async () => {
    const ip = state.config.serverDisplayIp;
    try {
      await navigator.clipboard.writeText(ip);
      window.GoldAudio.coin();
      showToast(`Copied server IP: ${ip}`, 'ok');
    } catch {
      showToast(`Server IP: ${ip}`, 'warn');
    }
  });

  el.serverStatusBtn.addEventListener('click', openStatusModal);
  el.bannerStatusBtn.addEventListener('click', openStatusModal);
  el.statusModalClose.addEventListener('click', closeStatusModal);
  el.statusCloseBtn.addEventListener('click', closeStatusModal);
  el.pingServerBtn.addEventListener('click', pingServer);

  el.statusModalBackdrop.addEventListener('click', (e) => {
    if (e.target === el.statusModalBackdrop) closeStatusModal();
  });

  el.claimModalClose.addEventListener('click', closeClaimModal);
  el.successCloseBtn.addEventListener('click', closeClaimModal);
  el.successAnotherBtn.addEventListener('click', () => {
    window.GoldAudio.pop();
    setClaimStep('form');
  });
  el.claimModalBackdrop.addEventListener('click', (e) => {
    if (e.target === el.claimModalBackdrop) closeClaimModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!el.claimModalBackdrop.hidden) closeClaimModal();
      if (!el.statusModalBackdrop.hidden) closeStatusModal();
    }
  });

  el.playerBarForm.addEventListener('submit', (e) => {
    e.preventDefault();
    window.GoldAudio.pop();
    setSavedUsername(el.shopUsernameInput.value, true);
  });

  el.shopUsernameInput.addEventListener('input', () => {
    clearTimeout(avatarDebounce);
    avatarDebounce = setTimeout(() => setSavedUsername(el.shopUsernameInput.value, false), 280);
  });

  el.modalUsernameInput.addEventListener('input', () => {
    updateModalPreview();
    clearTimeout(modalAvatarDebounce);
    modalAvatarDebounce = setTimeout(() => {
      renderAvatarInto(el.modalAvatarFrame, el.modalUsernameInput.value, 64);
    }, 260);
  });

  el.claimForm.addEventListener('submit', handleClaimSubmit);

  document.querySelectorAll('.cat-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.GoldAudio.pop();
      document.querySelectorAll('.cat-pill').forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      state.filter = btn.dataset.filter || 'all';
      renderPackages();
    });
  });

  // Keep feed timestamps fresh
  setInterval(() => {
    if (!el.shopView.hidden && state.orders.length > 0) {
      renderFeed();
    }
  }, 30000);

  bootstrap();
})();
