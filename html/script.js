// FILE: html/script.js
/* =====================================================================
   BAASHA STUDIO - pause menu (v2)
   Vanilla ES2017, Chromium 103 safe. Game data only ever touches
   textContent, and there is no clipboard API usage.
   ===================================================================== */

var MAP_BOUNDS = { left: -3931, right: 5598, top: 8174, bottom: -5166 };

(function () {
  'use strict';

  /* ------------------------------------------------------------------
     Environment
     ------------------------------------------------------------------ */
  var RESOURCE = typeof GetParentResourceName === 'function' ? String(GetParentResourceName()) : '';
  var DEMO = RESOURCE === '';

  var params = (function () {
    var out = {};
    var search = String(window.location.search || '').replace(/^\?/, '');
    if (!search) {
      return out;
    }
    search.split('&').forEach(function (chunk) {
      if (!chunk) {
        return;
      }
      var parts = chunk.split('=');
      out[decodeURIComponent(parts[0])] = decodeURIComponent(parts.slice(1).join('=') || '');
    });
    return out;
  })();

  function nui(name, data) {
    if (!RESOURCE) {
      return Promise.resolve(null);
    }
    try {
      return fetch('https://' + RESOURCE + '/' + name, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data || {})
      })
        .then(function (response) {
          return response.json();
        })
        .catch(function () {
          return null;
        });
    } catch (err) {
      return Promise.resolve(null);
    }
  }

  /* ------------------------------------------------------------------
     Small helpers
     ------------------------------------------------------------------ */
  function $id(id) {
    return document.getElementById(id);
  }

  function isNum(value) {
    if (typeof value === 'number') {
      return isFinite(value);
    }
    if (typeof value === 'string' && value.replace(/\s/g, '') !== '') {
      return isFinite(Number(value));
    }
    return false;
  }

  function numOrNull(value) {
    return isNum(value) ? Number(value) : null;
  }

  function group(value) {
    var negative = value < 0;
    var digits = String(Math.abs(Math.trunc(value)));
    var out = '';
    var count = 0;
    for (var i = digits.length - 1; i >= 0; i--) {
      out = digits.charAt(i) + out;
      count++;
      if (count % 3 === 0 && i > 0) {
        out = ',' + out;
      }
    }
    return (negative ? '-' : '') + out;
  }

  function fmtNum(value) {
    return isNum(value) ? group(Number(value)) : '--';
  }

  function fmtMoney(value) {
    return isNum(value) ? '$' + group(Number(value)) : '--';
  }

  function pad2(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) {
      return '--';
    }
    n = Math.floor(n);
    return (n < 10 ? '0' : '') + String(n);
  }

  function fmtClock(hour, minute) {
    if (!isNum(hour) || !isNum(minute)) {
      return '--:--';
    }
    return pad2(hour) + ':' + pad2(minute);
  }

  function text(value) {
    if (value === null || value === undefined) {
      return '--';
    }
    var str = String(value).trim();
    return str === '' ? '--' : str;
  }

  function setText(node, value) {
    if (node) {
      node.textContent = value;
    }
  }

  function initials(name) {
    if (name === null || name === undefined) {
      return '--';
    }
    var clean = String(name).replace(/[^A-Za-z0-9' -]/g, ' ').trim();
    if (clean === '' || clean === '--') {
      return '--';
    }
    var parts = clean.split(/\s+/);
    var out = parts[0].charAt(0);
    if (parts.length > 1) {
      out += parts[parts.length - 1].charAt(0);
    }
    return out.toUpperCase();
  }

  function clearChildren(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function clampPct(value) {
    if (!isFinite(value)) {
      return 50;
    }
    return Math.max(3, Math.min(97, value));
  }

  function make(tag, className, content) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (content !== undefined && content !== null) {
      node.textContent = content;
    }
    return node;
  }

  /* ------------------------------------------------------------------
     State + element cache
     ------------------------------------------------------------------ */
  var state = {
    open: false,
    tab: 'overview',
    focus: 0,
    data: null,
    rules: null,
    rulesLoading: false,
    discordLoaded: false,
    discord: '',
    clockTimer: null,
    copyTimer: null,
    server: { players: '--', police: '--', ems: '--' }
  };

  var el = {};
  var navList = [];

  function cacheElements() {
    el.app = $id('app');
    el.body = document.body;

    el.nav = $id('nav');
    el.headline = $id('headline');
    el.subline = $id('subline');
    el.onlineCount = $id('online-count');
    el.brandLogo = $id('brand-logo');

    el.portrait = $id('portrait');
    el.portraitImg = $id('portrait-img');
    el.portraitInitials = $id('portrait-initials');
    el.playerMark = $id('player-mark');
    el.charMark = $id('char-mark');
    el.playerName = $id('player-name');
    el.playerCitizen = $id('player-citizen');
    el.playerJob = $id('player-job');
    el.playerGrade = $id('player-grade');
    el.playerDuty = $id('player-duty');
    el.playerDutyLabel = $id('player-duty-label');
    el.cash = $id('cash');
    el.bank = $id('bank');
    el.playtime = $id('playtime');

    el.cashNode = el.cash;
    el.bankNode = el.bank;

    el.newsTeaser = $id('news-teaser');
    el.stPolice = $id('st-police');
    el.stEms = $id('st-ems');
    el.stId = $id('st-id');
    el.stGametime = $id('st-gametime');
    el.stRealtime = $id('st-realtime');

    el.mapOverview = $id('map-overview');
    el.mapPhoto = $id('map-photo');
    el.pinOverview = $id('pin-overview');
    el.locOverview = $id('location-overview');
    el.openMap = $id('open-map');

    el.mapFull = $id('map-full');
    el.mapPhotoFull = $id('map-photo-full');
    el.pinFull = $id('pin-full');
    el.locFull = $id('location-full');
    el.openFullMap = $id('open-full-map');

    el.charPortrait = $id('char-portrait');
    el.charPortraitImg = $id('char-portrait-img');
    el.charInitials = $id('char-initials');
    el.charName = $id('char-name');
    el.charCitizen = $id('char-citizen');
    el.charPhone = $id('char-phone');
    el.charServerid = $id('char-serverid');
    el.charJob = $id('char-job');
    el.charGrade = $id('char-grade');
    el.charDuty = $id('char-duty');
    el.charDutyLabel = $id('char-duty-label');
    el.charGang = $id('char-gang');
    el.charGangRow = $id('char-gang-row');

    el.keybindsList = $id('keybinds-list');
    el.rulesList = $id('rules-list');
    el.discordLink = $id('discord-link');
    el.discordCopy = $id('discord-copy');
    el.discordCopyLabel = $id('discord-copy-label');
    el.newsList = $id('news-list');

    el.resumeBtn = $id('resume-btn');
    el.footerSettings = $id('footer-settings');
    el.disconnectBtn = $id('disconnect-btn');
    el.popup = $id('popup-disconnect');
    el.disconnectYes = $id('disconnect-yes');
    el.disconnectCancel = $id('disconnect-cancel');
    el.copyBuffer = $id('copy-buffer');

    el.updatesCard = $id('updates-card');
    el.communityCard = $id('community-card');

    navList = Array.prototype.slice.call(document.querySelectorAll('.nav-item[data-tab]'));
  }

  /* ------------------------------------------------------------------
     Data normalising
     ------------------------------------------------------------------ */
  function normalizeData(raw) {
    var d = raw && typeof raw === 'object' ? raw : {};

    var headline = typeof d.headline === 'string' && d.headline.trim() !== '' ? d.headline.trim() : null;
    var subline = typeof d.subline === 'string' && d.subline.trim() !== '' ? d.subline.trim() : null;
    var mugshot = typeof d.mugshot === 'string' && d.mugshot.trim() !== '' && d.mugshot !== '--' ? d.mugshot.trim() : '';

    return {
      name: text(d.name),
      citizenid: text(d.citizenid),
      phone: text(d.phone),
      serverId: text(d.serverId),
      jobLabel: text(d.jobLabel),
      jobGrade: text(d.jobGrade),
      jobOnDuty: typeof d.jobOnDuty === 'boolean' ? d.jobOnDuty : null,
      gangLabel: typeof d.gangLabel === 'string' ? d.gangLabel.trim() : '',
      showGang: d.showGang === true,
      cash: numOrNull(d.cash),
      bank: numOrNull(d.bank),
      playtime: text(d.playtime),
      location: text(d.location),
      x: numOrNull(d.x),
      y: numOrNull(d.y),
      mugshot: mugshot,
      headline: headline,
      subline: subline,
      news: Array.isArray(d.news) ? d.news : [],
      keybinds: Array.isArray(d.keybinds) ? d.keybinds : [],
      gameHour: d.gameHour,
      gameMinute: d.gameMinute,
      server: d.server && typeof d.server === 'object' ? d.server : null
    };
  }

  /* ------------------------------------------------------------------
     Rendering: header + player
     ------------------------------------------------------------------ */
  function renderHeadline(data) {
    setText(el.headline, data.headline || 'Take a breather.');
    setText(el.subline, data.subline || 'Your story continues when you return.');
  }

  function renderDuty(onDuty) {
    var nodes = [el.playerDuty, el.charDuty];

    nodes.forEach(function (node) {
      if (!node) {
        return;
      }
      node.classList.remove('is-on', 'is-off');
      if (onDuty === true) {
        node.classList.add('is-on');
      } else if (onDuty === false) {
        node.classList.add('is-off');
      }
    });

    var label = '--';
    if (onDuty === true) {
      label = 'On duty';
    } else if (onDuty === false) {
      label = 'Off duty';
    }

    setText(el.playerDutyLabel, label);
    setText(el.charDutyLabel, label);
  }

  function cancelCount(node) {
    if (node && node.__raf) {
      cancelAnimationFrame(node.__raf);
      node.__raf = null;
    }
  }

  function renderMoney(data) {
    cancelCount(el.cash);
    cancelCount(el.bank);

    if (data.cash === null) {
      setText(el.cash, '--');
    } else if (state.open) {
      countUp(el.cash, data.cash);
    } else {
      setText(el.cash, fmtMoney(data.cash));
    }

    if (data.bank === null) {
      setText(el.bank, '--');
    } else if (state.open) {
      countUp(el.bank, data.bank);
    } else {
      setText(el.bank, fmtMoney(data.bank));
    }

    setText(el.playtime, data.playtime);
  }

  function countUp(node, target) {
    if (!node) {
      return;
    }
    if (node.__raf) {
      cancelAnimationFrame(node.__raf);
      node.__raf = null;
    }

    var start = null;
    var duration = 460;

    function frame(stamp) {
      if (start === null) {
        start = stamp;
      }
      var t = Math.min(1, (stamp - start) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      node.textContent = '$' + group(Math.round(target * eased));
      if (t < 1) {
        node.__raf = requestAnimationFrame(frame);
      } else {
        node.__raf = null;
        node.textContent = fmtMoney(target);
      }
    }

    node.__raf = requestAnimationFrame(frame);
  }

  function stopCounting() {
    [el.cash, el.bank].forEach(cancelCount);
  }

  function renderPortraits(data) {
    var init = initials(data.name);
    setText(el.portraitInitials, init);
    setText(el.charInitials, init);
    var hideMark = init === '--';
    setText(el.playerMark, hideMark ? '' : init);
    setText(el.charMark, hideMark ? '' : init);

    var pairs = [
      { wrap: el.portrait, img: el.portraitImg },
      { wrap: el.charPortrait, img: el.charPortraitImg }
    ];

    pairs.forEach(function (pair) {
      if (!pair.wrap || !pair.img) {
        return;
      }
      if (!data.mugshot) {
        pair.wrap.classList.add('is-fallback');
        pair.img.removeAttribute('src');
        return;
      }
      pair.wrap.classList.remove('is-fallback');
      if (pair.img.getAttribute('src') !== data.mugshot) {
        pair.img.setAttribute('src', data.mugshot);
      }
    });
  }

  function renderPlayer(data) {
    setText(el.playerName, data.name);
    setText(el.charName, data.name);

    setText(el.playerCitizen, data.citizenid);
    setText(el.charCitizen, data.citizenid);

    setText(el.playerJob, data.jobLabel);
    setText(el.charJob, data.jobLabel);

    setText(el.playerGrade, data.jobGrade);
    setText(el.charGrade, data.jobGrade);

    setText(el.charPhone, data.phone);
    setText(el.charServerid, data.serverId);
    setText(el.stId, data.serverId);

    var gang = data.gangLabel;
    var showGang = data.showGang === true && gang !== '' && gang !== '--' && gang.toLowerCase() !== 'none';
    el.charGangRow.style.display = showGang ? '' : 'none';
    setText(el.charGang, showGang ? gang : '--');

    renderDuty(data.jobOnDuty);
    renderPortraits(data);
    renderMoney(data);
  }

  /* ------------------------------------------------------------------
     Rendering: map
     ------------------------------------------------------------------ */
  function renderMap(data) {
    setText(el.locOverview, data.location);
    setText(el.locFull, data.location);

    var hasPin = data.x !== null && data.y !== null;
    var px = 50;
    var py = 50;

    if (hasPin) {
      px = clampPct(((data.x - MAP_BOUNDS.left) / (MAP_BOUNDS.right - MAP_BOUNDS.left)) * 100);
      py = clampPct(((MAP_BOUNDS.top - data.y) / (MAP_BOUNDS.top - MAP_BOUNDS.bottom)) * 100);
    }

    [el.pinOverview, el.pinFull].forEach(function (pin) {
      if (!pin) {
        return;
      }
      if (hasPin) {
        pin.classList.remove('is-hidden');
        pin.style.left = px + '%';
        pin.style.top = py + '%';
      } else {
        pin.classList.add('is-hidden');
        pin.style.left = '50%';
        pin.style.top = '50%';
      }
    });

    [el.mapOverview, el.mapFull].forEach(function (canvas) {
      if (!canvas) {
        return;
      }
      var pattern = canvas.querySelector('.map-pattern');
      var photo = canvas.querySelector('.map-photo');
      var pxText = hasPin ? px + '% ' + py + '%' : 'center';

      if (pattern) {
        pattern.style.backgroundPosition = pxText;
      }
      if (photo) {
        photo.style.objectPosition = pxText;
      }
    });
  }

  /* ------------------------------------------------------------------
     Rendering: server numbers
     ------------------------------------------------------------------ */
  function applyServer(server) {
    if (!server || typeof server !== 'object') {
      return;
    }

    var players = fmtNum(server.players);
    var maxPlayers = fmtNum(server.maxPlayers);
    var playersText = '--';

    if (players !== '--' && maxPlayers !== '--') {
      playersText = players + ' / ' + maxPlayers;
    } else if (players !== '--') {
      playersText = players;
    }

    var police = fmtNum(server.police);
    var ems = fmtNum(server.ems);

    state.server = { players: playersText, police: police, ems: ems };

    setText(el.onlineCount, playersText);
    setText(el.stPolice, police);
    setText(el.stEms, ems);
  }

  /* ------------------------------------------------------------------
     Rendering: lists
     ------------------------------------------------------------------ */
  function renderNews(data) {
    var teaser = '--';

    if (data.news.length) {
      var first = data.news[0];
      if (first && typeof first === 'object') {
        teaser = text(first.title);
      } else if (first !== undefined) {
        teaser = text(first);
      }
    }

    setText(el.newsTeaser, teaser);

    var list = el.newsList;
    clearChildren(list);

    if (!data.news.length) {
      list.appendChild(make('div', 'news-empty', 'No city news right now.'));
      return;
    }

    data.news.forEach(function (item) {
      var news = item && typeof item === 'object' ? item : { text: item };
      var wrap = make('article', 'news-item');
      wrap.appendChild(make('div', 'news-title', text(news.title)));
      wrap.appendChild(make('div', 'news-text', text(news.text)));
      list.appendChild(wrap);
    });
  }

  function renderKeybinds(data) {
    var list = el.keybindsList;
    clearChildren(list);

    if (!data.keybinds.length) {
      list.appendChild(make('div', 'news-empty', 'No keybinds published.'));
      return;
    }

    data.keybinds.forEach(function (item) {
      var bind = item && typeof item === 'object' ? item : { label: item };
      var row = make('div', 'keybind');
      row.appendChild(make('span', 'keycap', text(bind.key)));
      row.appendChild(make('span', 'keybind-label', text(bind.label)));
      list.appendChild(row);
    });
  }

  /* ------------------------------------------------------------------
     Rules accordion
     ------------------------------------------------------------------ */
  function closeRule(rule) {
    rule.classList.remove('is-open');
    var head = rule.querySelector('.rule-head');
    if (head) {
      head.setAttribute('aria-expanded', 'false');
    }
  }

  function openRule(rule) {
    rule.classList.add('is-open');
    var head = rule.querySelector('.rule-head');
    if (head) {
      head.setAttribute('aria-expanded', 'true');
    }
  }

  function renderRules(items) {
    var list = el.rulesList;
    clearChildren(list);

    if (!items || !items.length) {
      list.appendChild(make('div', 'rules-empty', 'No rules have been published yet.'));
      return;
    }

    var nodes = [];

    items.forEach(function (item, index) {
      var rule = item && typeof item === 'object' ? item : { text: item };
      var wrap = make('div', 'rule');

      var head = make('button', 'rule-head');
      head.type = 'button';
      head.setAttribute('aria-expanded', 'false');

      head.appendChild(make('span', 'rule-num', ('0' + (index + 1)).slice(-2)));
      head.appendChild(make('span', 'rule-title', text(rule.title)));

      var chevron = make('i', 'fas fa-chevron-down rule-chevron');
      head.appendChild(chevron);

      var body = make('div', 'rule-body');
      var paragraph = make('p', 'rule-text', text(rule.text));
      body.appendChild(paragraph);

      head.addEventListener('click', function () {
        var isOpen = wrap.classList.contains('is-open');
        var openNodes = list.querySelectorAll('.rule.is-open');
        for (var i = 0; i < openNodes.length; i++) {
          closeRule(openNodes[i]);
        }
        if (!isOpen) {
          openRule(wrap);
        }
      });

      wrap.appendChild(head);
      wrap.appendChild(body);
      list.appendChild(wrap);
      nodes.push(wrap);
    });

    if (nodes.length) {
      openRule(nodes[0]);
    }
  }

  function loadRules() {
    if (state.rules || state.rulesLoading) {
      return;
    }

    if (DEMO) {
      state.rules = DEMO_RULES;
      renderRules(state.rules);
      return;
    }

    state.rulesLoading = true;
    nui('rules').then(function (answer) {
      state.rulesLoading = false;
      if (Array.isArray(answer) && answer.length) {
        state.rules = answer;
      } else {
        state.rules = [];
      }
      renderRules(state.rules);
    });
  }

  /* ------------------------------------------------------------------
     Discord
     ------------------------------------------------------------------ */
  function setDiscord(value) {
    if (typeof value === 'string' && value.trim() !== '') {
      state.discord = value.trim();
    }
    setText(el.discordLink, state.discord);
  }

  function loadDiscord() {
    setDiscord(state.discord);
    if (DEMO || state.discordLoaded) {
      return;
    }
    state.discordLoaded = true;
    nui('discord').then(function (answer) {
      if (typeof answer === 'string' && answer.trim() !== '') {
        setDiscord(answer);
      }
    });
  }

  function copyDiscord() {
    var buffer = el.copyBuffer;
    if (!buffer) {
      return;
    }

    buffer.value = state.discord;
    buffer.focus();
    buffer.select();

    try {
      document.execCommand('copy');
    } catch (err) {
      /* CEF may refuse without a user gesture; the label still confirms */
    }

    buffer.blur();
    if (typeof window.getSelection === 'function') {
      var selection = window.getSelection();
      if (selection && typeof selection.removeAllRanges === 'function') {
        selection.removeAllRanges();
      }
    }

    el.discordCopy.classList.add('is-copied');
    setText(el.discordCopyLabel, 'Copied!');

    if (state.copyTimer) {
      clearTimeout(state.copyTimer);
    }
    state.copyTimer = setTimeout(function () {
      state.copyTimer = null;
      el.discordCopy.classList.remove('is-copied');
      setText(el.discordCopyLabel, 'Copy invite');
    }, 2000);
  }

  /* ------------------------------------------------------------------
     Tabs
     ------------------------------------------------------------------ */
  function findTabIndex(name) {
    for (var i = 0; i < navList.length; i++) {
      if (navList[i].getAttribute('data-tab') === name) {
        return i;
      }
    }
    return -1;
  }

  function setTab(name, withoutFocus) {
    var index = findTabIndex(name);
    if (index === -1) {
      return;
    }

    state.tab = name;
    if (!withoutFocus) {
      state.focus = index;
    }

    var panels = document.querySelectorAll('.tab[data-panel]');
    for (var p = 0; p < panels.length; p++) {
      panels[p].classList.toggle('is-active', panels[p].getAttribute('data-panel') === name);
    }

    for (var i = 0; i < navList.length; i++) {
      var item = navList[i];
      item.classList.toggle('is-active', i === index);
      item.classList.toggle('is-focus', i === state.focus);
      if (i === index) {
        item.setAttribute('aria-current', 'page');
      } else {
        item.removeAttribute('aria-current');
      }
    }

    if (name === 'rules') {
      loadRules();
    } else if (name === 'community') {
      loadDiscord();
    }
  }

  function updateFocusVisual() {
    for (var i = 0; i < navList.length; i++) {
      navList[i].classList.toggle('is-focus', i === state.focus);
    }
  }

  function moveFocus(delta) {
    if (!navList.length) {
      return;
    }
    state.focus = (state.focus + delta + navList.length) % navList.length;
    updateFocusVisual();
  }

  function activateFocus() {
    var item = navList[state.focus];
    if (item) {
      setTab(item.getAttribute('data-tab'));
    }
  }

  /* ------------------------------------------------------------------
     Popup
     ------------------------------------------------------------------ */
  function setPopup(open) {
    el.popup.classList.toggle('is-open', open === true);
  }

  function closePopup() {
    setPopup(false);
  }

  function popupOpen() {
    return el.popup.classList.contains('is-open');
  }

  /* ------------------------------------------------------------------
     Menu lifecycle
     ------------------------------------------------------------------ */
  function openMenu(rawData) {
    state.data = normalizeData(rawData);
    if (rawData && typeof rawData.serverName === 'string' && rawData.serverName) {
      document.querySelectorAll('[data-bb-server-name]').forEach(function (node) { node.textContent = rawData.serverName; });
    }
    state.open = true;

    renderHeadline(state.data);
    renderPlayer(state.data);
    renderMap(state.data);
    renderNews(state.data);
    renderKeybinds(state.data);
    setDiscord(state.discord);

    if (state.data.server) {
      applyServer(state.data.server);
    }

    setText(el.stGametime, fmtClock(state.data.gameHour, state.data.gameMinute));

    state.rules = null;
    state.rulesLoading = false;
    clearChildren(el.rulesList);

    setTab('overview');

    el.app.classList.add('is-open');
    startClock();
  }

  function hideMenu() {
    state.open = false;
    stopClock();
    stopCounting();
    closePopup();
    el.app.classList.remove('is-open');
  }

  function requestResume() {
    if (!state.open) {
      return;
    }
    nui('resume');
    hideMenu();
  }

  function closeWithCallback(name) {
    if (!state.open) {
      return;
    }
    nui(name);
    hideMenu();
  }

  function confirmDisconnect() {
    closePopup();
    if (!state.open) {
      return;
    }
    nui('disconnect');
    hideMenu();
  }

  /* ------------------------------------------------------------------
     Clock
     ------------------------------------------------------------------ */
  function tickClock() {
    var now = new Date();
    setText(el.stRealtime, pad2(now.getHours()) + ':' + pad2(now.getMinutes()));
  }

  function startClock() {
    stopClock();
    tickClock();
    state.clockTimer = setInterval(tickClock, 30000);
  }

  function stopClock() {
    if (state.clockTimer) {
      clearInterval(state.clockTimer);
      state.clockTimer = null;
    }
  }

  /* ------------------------------------------------------------------
     Events
     ------------------------------------------------------------------ */
  function bindEvents() {
    navList.forEach(function (item) {
      item.addEventListener('click', function () {
        setTab(item.getAttribute('data-tab'));
      });
    });

    el.disconnectBtn.addEventListener('click', function () {
      setPopup(true);
    });

    el.resumeBtn.addEventListener('click', requestResume);
    el.footerSettings.addEventListener('click', function () {
      setTab('settings');
    });

    el.updatesCard.addEventListener('click', function () {
      setTab('community');
    });
    el.communityCard.addEventListener('click', function () {
      setTab('community');
    });

    el.openMap.addEventListener('click', function () {
      closeWithCallback('map');
    });
    el.openFullMap.addEventListener('click', function () {
      closeWithCallback('map');
    });

    document.querySelectorAll('[data-call]').forEach(function (node) {
      node.addEventListener('click', function () {
        closeWithCallback(node.getAttribute('data-call'));
      });
    });

    el.disconnectCancel.addEventListener('click', closePopup);
    el.disconnectYes.addEventListener('click', confirmDisconnect);

    document.querySelectorAll('[data-close]').forEach(function (node) {
      node.addEventListener('click', closePopup);
    });

    el.popup.addEventListener('click', function (event) {
      if (event.target === el.popup) {
        closePopup();
      }
    });

    el.discordCopy.addEventListener('click', copyDiscord);

    el.copyBuffer.addEventListener('mousedown', function (event) {
      event.preventDefault();
    });

    [el.mapPhoto, el.mapPhotoFull].forEach(function (img) {
      img.addEventListener('error', function () {
        img.classList.add('is-missing');
      });
    });

    [el.portraitImg, el.charPortraitImg].forEach(function (img) {
      img.addEventListener('error', function () {
        var wrap = img === el.portraitImg ? el.portrait : el.charPortrait;
        wrap.classList.add('is-fallback');
        img.removeAttribute('src');
      });
    });

    el.brandLogo.addEventListener('error', function () {
      el.brandLogo.style.display = 'none';
    });

    document.addEventListener('keydown', function (event) {
      if (!state.open) {
        return;
      }

      var key = event.key;

      if (key === 'Escape' || key === 'Esc') {
        event.preventDefault();
        if (popupOpen()) {
          closePopup();
        } else {
          requestResume();
        }
        return;
      }

      if (popupOpen()) {
        return;
      }

      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        moveFocus(key === 'ArrowDown' ? 1 : -1);
        return;
      }

      if (key === 'Enter') {
        event.preventDefault();
        activateFocus();
      }
    });

    window.addEventListener('message', function (event) {
      var msg = event.data;

      if (typeof msg === 'string') {
        try {
          msg = JSON.parse(msg);
        } catch (err) {
          return;
        }
      }

      if (!msg || typeof msg !== 'object') {
        return;
      }

      if (msg.action === 'open') {
        openMenu(msg.data || {});
      } else if (msg.action === 'serverInfo') {
        applyServer(msg.server);
      } else if (msg.action === 'demoTab' && typeof msg.tab === 'string') {
        setTab(msg.tab);
      } else if (msg.action === 'close') {
        hideMenu();
      }
    });
  }

  /* ------------------------------------------------------------------
     Demo content + demo theme
     ------------------------------------------------------------------ */
  var DEMO_RULES = [
    {
      title: 'Respect Everyone',
      text: 'Treat every citizen with respect. No harassment, racism, threats or toxicity in voice or text chat. Staff decisions are final.'
    },
    {
      title: 'Stay In Character',
      text: 'You are your character at all times. No metagaming, powergaming, fail roleplay or breaking immersion to talk about real life.'
    },
    {
      title: 'Value Your Life',
      text: 'Fear for your character life. No RDM, VDM, combat logging or drive-bys without a valid roleplay reason.'
    },
    {
      title: 'Criminal Roleplay',
      text: 'Robberies need at least 2 police officers online. No random crime sprees in safe zones, hospitals or police stations.'
    },
    {
      title: 'Report, Do Not Retaliate',
      text: 'Record rule breaks and report them to staff in the Discord. Never take revenge with in-game actions.'
    }
  ];

  var DEMO_NEWS = [
    {
      title: 'New businesses open',
      text: 'Three new storefronts opened on Vinewood Boulevard this week. The job board is live at City Hall.'
    },
    {
      title: 'Police recruitment',
      text: 'The LSPD is hiring. Speak to a recruiter at Mission Row and bring a clean record.'
    },
    {
      title: 'Weekend car meet',
      text: 'Sunday 8 PM at the pier. Bring something loud and leave the drama at home.'
    }
  ];

  var DEMO_KEYBINDS = [
    { key: 'F1', label: 'Pause menu' },
    { key: 'TAB', label: 'Inventory' },
    { key: 'M', label: 'Phone' },
    { key: 'B', label: 'Point at player' },
    { key: 'G', label: 'Vehicle menu' },
    { key: 'H', label: 'Vehicle hood' },
    { key: 'L', label: 'Lock vehicle' },
    { key: 'F6', label: 'Job menu' }
  ];

  var DEMO_DATA = {
    name: 'John Doe',
    citizenid: 'BB 1042',
    phone: '555-0142',
    serverId: 12,
    jobLabel: 'Police Officer',
    jobGrade: 'Sergeant',
    jobOnDuty: true,
    gangLabel: 'none',
    showGang: false,
    cash: 12450,
    bank: 248900,
    playtime: '128 HRS',
    location: 'Vinewood Hills',
    x: 300,
    y: 900,
    mugshot: '',
    gameHour: 21,
    gameMinute: 34,
    server: { players: 23, maxPlayers: 48, police: 3, ems: 2 },
    news: DEMO_NEWS,
    keybinds: DEMO_KEYBINDS
  };

  var DEMO_THEMES = {
    blue: '#3b82f6',
    red: '#ef4444',
    green: '#22c55e',
    purple: '#a855f7',
    pink: '#ec4899'
  };

  function hexToRgb(hex) {
    var clean = String(hex).replace('#', '');
    if (clean.length === 3) {
      clean = clean.charAt(0) + clean.charAt(0) + clean.charAt(1) + clean.charAt(1) + clean.charAt(2) + clean.charAt(2);
    }
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  function mix(rgb, other, amount) {
    return [
      Math.round(rgb[0] + (other[0] - rgb[0]) * amount),
      Math.round(rgb[1] + (other[1] - rgb[1]) * amount),
      Math.round(rgb[2] + (other[2] - rgb[2]) * amount)
    ];
  }

  function rgbCss(rgb) {
    return 'rgb(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ')';
  }

  function applyDemoTheme(name) {
    if (!name || !DEMO_THEMES[name]) {
      return;
    }

    var root = document.documentElement.style;
    var rgb = hexToRgb(DEMO_THEMES[name]);
    var light = mix(rgb, [255, 255, 255], 0.24);
    var dark = mix(rgb, [0, 0, 0], 0.22);

    root.setProperty('--bb-accent', rgbCss(rgb));
    root.setProperty('--bb-accent-rgb', rgb[0] + ', ' + rgb[1] + ', ' + rgb[2]);
    root.setProperty('--bb-accent-light', rgbCss(light));
    root.setProperty('--bb-accent-light-rgb', light[0] + ', ' + light[1] + ', ' + light[2]);
    root.setProperty('--bb-accent-dark', rgbCss(dark));
    root.setProperty('--bb-accent-dark-rgb', dark[0] + ', ' + dark[1] + ', ' + dark[2]);
    root.setProperty('--bb-gradient', 'linear-gradient(90deg, ' + rgbCss(light) + ', ' + rgbCss(rgb) + ', ' + rgbCss(dark) + ')');
  }

  /* ------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------ */
  function boot() {
    cacheElements();
    bindEvents();

    window.BBPM = {
      open: openMenu,
      close: hideMenu,
      tab: setTab
    };

    if (DEMO) {
      document.body.classList.add('is-demo');
      applyDemoTheme(params.theme);

      if (params.empty === '1' || params.empty === 'true') {
        openMenu({});
      } else {
        openMenu(DEMO_DATA);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
