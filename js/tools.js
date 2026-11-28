/* ============================================================
   Инструменты: подсети, порты, карточки, права
   ============================================================ */
(function () {
  'use strict';

  const esc = window.QuizUtil.esc;
  const fmt = window.QuizUtil.fmt;
  const shuffle = window.QuizUtil.shuffle;

  /* ---------- ports ---------- */
  const PORTS = [
    { port: '21', s: 'FTP', note: 'передача файлов, без шифрования' },
    { port: '22', s: 'SSH', note: 'безопасный удалённый доступ к Linux' },
    { port: '23', s: 'Telnet', note: 'удалённый доступ открытым текстом, устарел' },
    { port: '25', s: 'SMTP', note: 'отправка почты' },
    { port: '53', s: 'DNS', note: 'имена → IP, UDP и TCP' },
    { port: '67', s: 'DHCP', note: 'сервер выдаёт адреса' },
    { port: '69', s: 'TFTP', note: 'простая передача файлов, прошивки' },
    { port: '80', s: 'HTTP', note: 'сайты без шифрования' },
    { port: '110', s: 'POP3', note: 'получение почты' },
    { port: '123', s: 'NTP', note: 'синхронизация времени' },
    { port: '143', s: 'IMAP', note: 'почта с синхронизацией' },
    { port: '161', s: 'SNMP', note: 'мониторинг оборудования' },
    { port: '389', s: 'LDAP', note: 'каталог, Active Directory' },
    { port: '443', s: 'HTTPS', note: 'сайты с TLS' },
    { port: '445', s: 'SMB', note: 'сетевые папки Windows' },
    { port: '514', s: 'Syslog', note: 'передача логов' },
    { port: '636', s: 'LDAPS', note: 'LDAP с шифрованием' },
    { port: '993', s: 'IMAPS', note: 'IMAP с TLS' },
    { port: '995', s: 'POP3S', note: 'POP3 с TLS' },
    { port: '1433', s: 'MS SQL', note: 'база данных Microsoft' },
    { port: '1521', s: 'Oracle DB', note: 'база данных Oracle' },
    { port: '3306', s: 'MySQL', note: 'база данных MySQL/MariaDB' },
    { port: '3389', s: 'RDP', note: 'удалённый рабочий стол Windows' },
    { port: '5432', s: 'PostgreSQL', note: 'база данных PostgreSQL' },
    { port: '5900', s: 'VNC', note: 'удалённый экран' },
    { port: '8080', s: 'HTTP-proxy', note: 'прокси, Tomcat, тестовый стенд' },
    { port: '8443', s: 'HTTPS-alt', note: 'альтернативный HTTPS' }
  ];

  const PACKET_STEPS = [
    {
      icon: '01', name: 'Приложение',
      title: 'Ты открываешь сайт',
      text: 'Браузер понимает: «Нужна главная страница». Он ещё не знает, где сервер, и пока просто готовит запрос.'
    },
    {
      icon: '02', name: 'DNS',
      title: 'Имя превращается в IP',
      text: 'DNS — телефонная книга интернета. По имени `ya.ru` он находит IP-адрес сервера. Теперь понятно, куда идти.'
    },
    {
      icon: '03', name: 'TCP',
      title: 'Устанавливается соединение',
      text: 'TCP договаривается с сервером о соединении и выбирает порт 443. Это как позвонить и сказать: «Алло, я к вам по делу».'
    },
    {
      icon: '04', name: 'IP',
      title: 'Появляется пакет',
      text: 'Данные заворачиваются в пакет. На нём пишут IP отправителя и получателя. Роутер смотрит адрес и решает, куда передать пакет.'
    },
    {
      icon: '05', name: 'Wi-Fi / кабель',
      title: 'Пакет уходит из дома',
      text: 'В локальной сети пакет едет по Wi-Fi или кабелю до роутера, потом к провайдеру. Здесь работают MAC-адреса и физика.'
    },
    {
      icon: '06', name: 'Сервер',
      title: 'Сервер отвечает',
      text: 'Сервер получает запрос и отправляет страницу обратно. Путь повторяется в обратную сторону, и браузер рисует сайт.'
    }
  ];

  function packetWidgetHTML() {
    return '<div class="widget" data-widget="packet">' +
      '<div class="widget-head">Путь пакета — нажми «Дальше»</div>' +
      '<div class="widget-body">' +
        '<div class="packet-track">' +
          PACKET_STEPS.map((s, i) =>
            '<button class="packet-node' + (i === 0 ? ' active' : '') + '" type="button" data-step="' + i + '">' +
              '<span class="pn-ico">' + s.icon + '</span><span class="pn-name">' + esc(s.name) + '</span>' +
            '</button>'
          ).join('') +
        '</div>' +
        '<div class="packet-progress" aria-hidden="true">' +
          PACKET_STEPS.map((_, i) => '<i class="' + (i === 0 ? 'active' : '') + '"></i>').join('') +
        '</div>' +
        '<div class="packet-panel">' +
          '<div class="packet-label">Шаг 1 из ' + PACKET_STEPS.length + '</div>' +
          '<div class="packet-title">' + esc(PACKET_STEPS[0].title) + '</div>' +
          '<p class="packet-text">' + esc(PACKET_STEPS[0].text) + '</p>' +
        '</div>' +
        '<div class="packet-controls">' +
          '<button class="btn btn-sm" type="button" data-packet-prev disabled>← Назад</button>' +
          '<button class="btn btn-primary btn-sm" type="button" data-packet-next>Дальше →</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initPacketWidget(w) {
    if (w.dataset.mounted) return;
    w.dataset.mounted = '1';
    const nodes = Array.from(w.querySelectorAll('.packet-node'));
    const dots = Array.from(w.querySelectorAll('.packet-progress i'));
    const label = w.querySelector('.packet-label');
    const title = w.querySelector('.packet-title');
    const text = w.querySelector('.packet-text');
    const prev = w.querySelector('[data-packet-prev]');
    const next = w.querySelector('[data-packet-next]');
    let step = 0;

    function render() {
      const s = PACKET_STEPS[step];
      label.textContent = 'Шаг ' + (step + 1) + ' из ' + PACKET_STEPS.length;
      title.textContent = s.title;
      text.textContent = s.text;
      nodes.forEach((n, i) => {
        n.classList.toggle('active', i === step);
        n.classList.toggle('done', i < step);
      });
      dots.forEach((d, i) => {
        d.className = i === step ? 'active' : (i < step ? 'done' : '');
      });
      prev.disabled = step === 0;
      next.textContent = step === PACKET_STEPS.length - 1 ? 'Сначала ↺' : 'Дальше →';
    }

    nodes.forEach(n => n.addEventListener('click', () => {
      step = Number(n.dataset.step) || 0;
      render();
    }));
    prev.addEventListener('click', () => { if (step > 0) { step--; render(); } });
    next.addEventListener('click', () => {
      step = step === PACKET_STEPS.length - 1 ? 0 : step + 1;
      render();
    });
    render();
  }

  function portTableHTML() {
    return '<div class="table-wrap"><table class="mini-table"><thead><tr><th>Порт</th><th>Служба</th><th>Заметка</th></tr></thead><tbody>' +
      PORTS.map(p => '<tr><td><code>' + p.port + '</code></td><td>' + esc(p.s) + '</td><td>' + esc(p.note) + '</td></tr>').join('') +
    '</tbody></table></div>';
  }

  function portsPage() {
    return '<div class="fade-in">' +
      '<div class="tool-hero">' +
        '<div><div class="eyebrow">Тренажёр</div><h1 class="page-title">Порты и службы</h1>' +
        '<p class="page-sub">10 вопросов за раунд. Сначала думай, потом отвечай — ошибки тоже запоминаются, если разобрать их сразу.</p></div>' +
        '<div class="tool-ico">ПТ</div>' +
      '</div>' +
      '<div class="card pt-card">' +
        '<div class="pt-top">' +
          '<div class="pt-streak">Серия: <b id="ptStreak">0</b> · Счёт: <b id="ptScore">0</b></div>' +
          '<div class="pill-row" id="ptModes">' +
            '<button class="btn btn-sm" type="button" data-mode="mixed">Микс</button>' +
            '<button class="btn btn-sm" type="button" data-mode="s2p">Служба → порт</button>' +
            '<button class="btn btn-sm" type="button" data-mode="p2s">Порт → служба</button>' +
          '</div>' +
        '</div>' +
        '<div class="pt-progress"><i id="ptBar" style="width:0%"></i></div>' +
        '<div class="pt-question">' +
          '<div class="pq-label" id="ptLabel">Загрузка…</div>' +
          '<div class="pq-main" id="ptMain">—</div>' +
        '</div>' +
        '<div class="pt-options" id="ptOptions"></div>' +
        '<div class="pt-feedback" id="ptFeedback"></div>' +
        '<div class="center"><button class="btn btn-primary" type="button" id="ptNext" disabled>Далее →</button></div>' +
      '</div>' +
      '<details class="step" style="margin-top:18px"><summary><span class="num">#</span><span>Таблица портов — подсмотреть</span><span class="plus">+</span></summary>' +
        '<div class="step-body" style="padding-left:16px">' + portTableHTML() + '</div></details>' +
    '</div>';
  }

  function initPorts(view) {
    const el = {
      label: view.querySelector('#ptLabel'),
      main: view.querySelector('#ptMain'),
      options: view.querySelector('#ptOptions'),
      feedback: view.querySelector('#ptFeedback'),
      next: view.querySelector('#ptNext'),
      bar: view.querySelector('#ptBar'),
      streak: view.querySelector('#ptStreak'),
      score: view.querySelector('#ptScore'),
      modes: view.querySelector('#ptModes')
    };
    if (!el.main) return;

    const TOTAL = 10;
    let mode = 'mixed';
    let qi = 0;
    let score = 0;
    let streak = 0;
    let current = null;
    let answered = false;
    let finished = false;

    function rand(n) { return Math.floor(Math.random() * n); }

    function makeQuestion() {
      const m = mode === 'mixed' ? (Math.random() < 0.5 ? 's2p' : 'p2s') : mode;
      const p = PORTS[rand(PORTS.length)];
      let correct, options, label, main, mono;
      if (m === 's2p') {
        correct = p.port;
        const set = new Set([p.port]);
        while (set.size < 4) set.add(PORTS[rand(PORTS.length)].port);
        options = shuffle(Array.from(set));
        label = 'Какой порт у службы?';
        main = p.s;
        mono = false;
      } else {
        correct = p.s;
        const set = new Set([p.s]);
        while (set.size < 4) set.add(PORTS[rand(PORTS.length)].s);
        options = shuffle(Array.from(set));
        label = 'Какая служба работает на порту?';
        main = p.port;
        mono = true;
      }
      current = { correct, options, p };
      el.label.textContent = label;
      el.main.textContent = main;
      el.main.className = 'pq-main' + (mono ? ' mono' : '');
      el.options.innerHTML = options.map(o =>
        '<button class="pt-opt" type="button" data-v="' + esc(o) + '">' + esc(o) + '</button>'
      ).join('');
      el.options.querySelectorAll('.pt-opt').forEach(btn => {
        btn.addEventListener('click', () => choose(btn.dataset.v, btn));
      });
      el.feedback.innerHTML = '';
      el.next.disabled = true;
      el.next.textContent = qi === TOTAL - 1 ? 'Результат' : 'Далее →';
      el.bar.style.width = Math.round((qi / TOTAL) * 100) + '%';
      answered = false;
      finished = false;
    }

    function choose(value, btn) {
      if (answered) return;
      answered = true;
      const ok = value === current.correct;
      el.options.querySelectorAll('.pt-opt').forEach(b => {
        b.disabled = true;
        if (b.dataset.v === current.correct) b.classList.add('correct');
        else if (b === btn) b.classList.add('wrong');
      });
      if (ok) {
        score++;
        streak++;
        el.feedback.innerHTML = '<span class="ok-text" style="font-size:14px">✓ Верно! </span><span class="muted small">' + esc(current.p.note) + '</span>';
      } else {
        streak = 0;
        el.feedback.innerHTML = '<span class="err-text" style="font-size:14px">✗ Правильно: ' + esc(current.correct) + '</span><span class="muted small"> · ' + esc(current.p.note) + '</span>';
      }
      el.streak.textContent = streak;
      el.score.textContent = score;
      el.next.disabled = false;
      el.bar.style.width = Math.round(((qi + 1) / TOTAL) * 100) + '%';
    }

    function next() {
      if (finished) {
        qi = 0; score = 0; streak = 0;
        el.streak.textContent = '0';
        el.score.textContent = '0';
        makeQuestion();
        return;
      }
      qi++;
      if (qi >= TOTAL) {
        finished = true;
        const best = Math.max(window.App.state.portsBest || 0, score);
        window.App.state.portsBest = best;
        window.App.logActivity('ports', 'Тренажёр портов: ' + score + ' / ' + TOTAL, { score: score });
        el.label.textContent = 'Раунд завершён';
        el.main.textContent = score + ' / ' + TOTAL;
        el.main.className = 'pq-main';
        el.options.innerHTML = '';
        el.feedback.innerHTML = score >= 9
          ? '<span class="ok-text">Отлично! Порты начинают запоминаться.</span>'
          : score >= 7
            ? '<span class="ok-text">Хорошо. Ещё один раунд — и будет уверенно.</span>'
            : '<span class="warn-text">Пока слабовато. Загляни в таблицу и повтори раунд.</span>';
        el.next.textContent = 'Новый раунд ↻';
        el.next.disabled = false;
        el.bar.style.width = '100%';
        return;
      }
      makeQuestion();
    }

    el.next.addEventListener('click', next);

    el.modes.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.mode;
        el.modes.querySelectorAll('button').forEach(b => b.classList.remove('btn-primary'));
        btn.classList.add('btn-primary');
        qi = 0; score = 0; streak = 0;
        el.streak.textContent = '0';
        el.score.textContent = '0';
        makeQuestion();
      });
    });
    el.modes.querySelector('[data-mode="mixed"]').classList.add('btn-primary');
    makeQuestion();
  }

  /* ---------- subnet ---------- */
  function parseIP(s) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s || '').trim());
    if (!m) return null;
    const p = m.slice(1).map(Number);
    if (p.some(x => x > 255)) return null;
    return p;
  }
  function ipToInt(p) {
    return (((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3]) >>> 0;
  }
  function intToIp(n) {
    n = n >>> 0;
    return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  }
  function maskFor(prefix) {
    return prefix === 0 ? 0 : ((0xFFFFFFFF << (32 - prefix)) >>> 0);
  }
  function subnetInfo(ipStr, prefix) {
    const p = parseIP(ipStr);
    if (!p) return null;
    const ip = ipToInt(p);
    const mask = maskFor(prefix);
    const network = (ip & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const total = Math.pow(2, 32 - prefix);
    const hosts = prefix === 32 ? 1 : prefix === 31 ? 2 : total - 2;
    const first = prefix >= 31 ? network : network + 1;
    const last = prefix >= 31 ? broadcast : broadcast - 1;
    let type = 'публичный';
    const o1 = p[0], o2 = p[1];
    if (o1 === 10) type = 'частный';
    else if (o1 === 172 && o2 >= 16 && o2 <= 31) type = 'частный';
    else if (o1 === 192 && o2 === 168) type = 'частный';
    else if (o1 === 127) type = 'loopback';
    else if (o1 === 169 && o2 === 254) type = 'link-local';
    else if (o1 >= 224 && o1 <= 239) type = 'multicast';
    else if (o1 >= 240) type = 'зарезервирован';
    let cls = 'A';
    if (o1 >= 128) cls = 'B';
    if (o1 >= 192) cls = 'C';
    if (o1 >= 224) cls = 'D';
    if (o1 >= 240) cls = 'E';
    return { ip, mask, network, broadcast, total, hosts, first, last, type, cls, prefix };
  }

  function subnetWidgetHTML() {
    let opts = '';
    for (let p = 8; p <= 32; p++) opts += '<option value="' + p + '"' + (p === 26 ? ' selected' : '') + '>/' + p + '</option>';
    return '<div class="widget" data-widget="subnet">' +
      '<div class="widget-head">Калькулятор подсети</div>' +
      '<div class="widget-body">' +
        '<div class="w-row">' +
          '<div class="field"><label>IP-адрес</label><input class="input sn-ip" value="192.168.1.130" spellcheck="false" inputmode="numeric"></div>' +
          '<div class="field"><label>Префикс</label><select class="input sn-prefix">' + opts + '</select></div>' +
          '<button class="btn btn-primary btn-sm sn-calc" type="button">Рассчитать</button>' +
        '</div>' +
        '<div class="sn-out" style="margin-top:14px"></div>' +
      '</div>' +
    '</div>';
  }

  function initSubnetWidget(w) {
    if (w.dataset.mounted) return;
    w.dataset.mounted = '1';
    const ip = w.querySelector('.sn-ip');
    const prefix = w.querySelector('.sn-prefix');
    const out = w.querySelector('.sn-out');
    const btn = w.querySelector('.sn-calc');

    function calc() {
      const info = subnetInfo(ip.value, Number(prefix.value));
      if (!info) {
        out.innerHTML = '<div class="err-text">Некорректный IP-адрес. Нужно четыре числа 0–255, например 192.168.1.10.</div>';
        return;
      }
      const bits = [];
      const ipBin = info.ip.toString(2).padStart(32, '0');
      for (let i = 0; i < 32; i++) {
        const cls = i < info.prefix ? 'net' : 'host';
        const sep = (i + 1) % 8 === 0 && i !== 31 ? ' sep' : '';
        bits.push('<i class="' + cls + sep + '" title="' + (i + 1) + '">' + ipBin[i] + '</i>');
      }
      out.innerHTML =
        '<div class="w-result">' +
          '<div class="w-cell"><span>Маска</span><b>' + intToIp(info.mask) + '</b></div>' +
          '<div class="w-cell"><span>Адрес сети</span><b>' + intToIp(info.network) + '</b></div>' +
          '<div class="w-cell hl"><span>Broadcast</span><b>' + intToIp(info.broadcast) + '</b></div>' +
          '<div class="w-cell"><span>Первый хост</span><b>' + intToIp(info.first) + '</b></div>' +
          '<div class="w-cell"><span>Последний хост</span><b>' + intToIp(info.last) + '</b></div>' +
          '<div class="w-cell"><span>Всего адресов</span><b>' + info.total + '</b></div>' +
          '<div class="w-cell hl"><span>Хостов</span><b>' + info.hosts + '</b></div>' +
          '<div class="w-cell"><span>Тип</span><b style="font-size:12px">' + info.type + '</b></div>' +
        '</div>' +
        '<div class="bits">' + bits.join('') + '</div>' +
        '<div class="legend">' +
          '<span><i style="background:rgba(56,189,248,.5)"></i>биты сети (' + info.prefix + ')</span>' +
          '<span><i style="background:rgba(52,211,153,.45)"></i>биты хоста (' + (32 - info.prefix) + ')</span>' +
          '<span>класс ' + info.cls + '</span>' +
        '</div>' +
        (info.prefix >= 31 ? '<div class="warn-text">Для /31 и /32 обычная формула «минус два» не применяется: это special-случаи.</div>' : '');
    }

    btn.addEventListener('click', calc);
    ip.addEventListener('keydown', e => { if (e.key === 'Enter') calc(); });
    prefix.addEventListener('change', calc);
    calc();
  }

  function subnetPage() {
    return '<div class="fade-in">' +
      '<div class="tool-hero">' +
        '<div><div class="eyebrow">Тренажёр</div><h1 class="page-title">Подсети и маски</h1>' +
        '<p class="page-sub">Считай адрес сети, broadcast и число хостов. Калькулятор помогает проверить себя, но сначала попробуй вручную.</p></div>' +
        '<div class="tool-ico">ПС</div>' +
      '</div>' +
      subnetWidgetHTML() +
      '<div class="card" id="snTrainer" style="margin-top:18px">' +
        '<div class="eyebrow">Задачи</div>' +
        '<div class="q-text" id="snTaskText" style="margin-bottom:12px">Загрузка…</div>' +
        '<div class="w-row">' +
          '<input class="input" id="snAnswer" placeholder="Твой ответ" style="min-width:200px" spellcheck="false">' +
          '<button class="btn btn-primary btn-sm" type="button" id="snCheck">Проверить</button>' +
          '<button class="btn btn-sm" type="button" id="snSolution">Решение</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" id="snNew">Новая задача</button>' +
        '</div>' +
        '<div id="snFeedback" style="margin-top:12px"></div>' +
        '<div class="small muted" id="snScore" style="margin-top:10px"></div>' +
      '</div>' +
      '<div class="footer-note"><span>Формула: хостов = 2^(32−prefix) − 2.</span><span>Шаг подсети = 256 − значение маски в последнем октете.</span></div>' +
    '</div>';
  }

  function initSubnetTrainer(view) {
    const taskEl = view.querySelector('#snTaskText');
    const answer = view.querySelector('#snAnswer');
    const feedback = view.querySelector('#snFeedback');
    const scoreEl = view.querySelector('#snScore');
    if (!taskEl) return;

    let task = null;
    let correct = 0, total = 0;

    function rand(n) { return Math.floor(Math.random() * n); }
    function randIp() {
      const ranges = [
        () => [10, 1 + rand(254), rand(254), 1 + rand(254)],
        () => [172, 16 + rand(16), rand(254), 1 + rand(254)],
        () => [192, 168, rand(254), 1 + rand(254)]
      ];
      return ranges[rand(ranges.length)]().join('.');
    }
    function randPrefix() { return 24 + rand(7); }

    function newTask() {
      const types = ['network', 'broadcast', 'hosts', 'mask', 'same'];
      const type = types[rand(types.length)];
      const ip = randIp();
      const prefix = randPrefix();

      if (type === 'same') {
        const ip2 = randIp();
        const base = subnetInfo(ip, prefix);
        const base2 = subnetInfo(ip2, prefix);
        const same = base.network === base2.network;
        task = { type, ip, ip2, prefix, same, base, base2 };
        taskEl.innerHTML = 'IP <code>' + ip + '/' + prefix + '</code> и <code>' + ip2 + '/' + prefix + '</code> — в одной подсети? <span class="muted">(да / нет)</span>';
        answer.placeholder = 'да или нет';
      } else if (type === 'hosts') {
        task = { type, ip, prefix };
        taskEl.innerHTML = 'Сколько <b>хостов</b> можно назначить в подсети <code>/' + prefix + '</code>?';
        answer.placeholder = 'число';
      } else if (type === 'mask') {
        const pfx = 24 + rand(7);
        const mask = intToIp(maskFor(pfx));
        task = { type, maskStr: mask, prefix: pfx };
        taskEl.innerHTML = 'Какой префикс соответствует маске <code>' + mask + '</code>? <span class="muted">(например /26)</span>';
        answer.placeholder = '/26';
      } else {
        const base = subnetInfo(ip, prefix);
        task = { type, ip, prefix, base };
        taskEl.innerHTML = type === 'network'
          ? 'Какой <b>адрес сети</b> у <code>' + ip + '/' + prefix + '</code>?'
          : 'Какой <b>broadcast</b> у <code>' + ip + '/' + prefix + '</code>?';
        answer.placeholder = 'x.x.x.x';
      }
      answer.value = '';
      feedback.innerHTML = '';
      answer.focus();
    }

    function solution() {
      if (!task) return '';
      if (task.type === 'hosts') {
        const totalAddr = Math.pow(2, 32 - task.prefix);
        return 'Всего адресов 2^' + (32 - task.prefix) + ' = ' + totalAddr + '. Минус адрес сети и broadcast → <b>' + (totalAddr - 2) + '</b> хостов.';
      }
      if (task.type === 'mask') {
        const octet = maskFor(task.prefix) >>> 24;
        return 'Последний октет маски ' + (maskFor(task.prefix) & 255) + '. Считаем единичные биты: получаем /' + task.prefix + '.';
      }
      if (task.type === 'same') {
        return 'Сеть первого: <b>' + intToIp(task.base.network) + '/' + task.prefix + '</b>, второго: <b>' + intToIp(task.base2.network) + '/' + task.prefix + '</b>. ' +
          (task.same ? 'Они совпадают — да, одна подсеть.' : 'Они разные — нет, это разные подсети.');
      }
      const maskOctet = maskFor(task.prefix) & 255;
      const step = 256 - maskOctet;
      const block = Math.floor((task.base.ip & 255) / step) * step;
      const net = intToIp((task.base.network) >>> 0);
      const bc = intToIp(task.base.broadcast);
      return 'Маска /' + task.prefix + ' → шаг ' + step + '. Адрес ' + task.ip + ' попадает в блок, начинающийся с ' + block +
        '. Адрес сети: <b>' + net + '</b>, broadcast: <b>' + bc + '</b>.';
    }

    function check() {
      if (!task) return;
      const val = answer.value.trim().toLowerCase().replace(/\s+/g, '');
      let ok = false;
      let expected = '';
      if (task.type === 'hosts') {
        expected = String(Math.pow(2, 32 - task.prefix) - 2);
        ok = val === expected;
      } else if (task.type === 'mask') {
        expected = '/' + task.prefix;
        ok = val === String(task.prefix) || val === '/' + task.prefix;
      } else if (task.type === 'same') {
        expected = task.same ? 'да' : 'нет';
        ok = ['да', 'yes', '1', 'true'].includes(val) === task.same && ['да', 'нет', 'yes', 'no', '1', '0', 'true', 'false'].includes(val);
      } else if (task.type === 'network') {
        expected = intToIp(task.base.network);
        const p = parseIP(val);
        ok = !!p && ipToInt(p) === task.base.network;
      } else if (task.type === 'broadcast') {
        expected = intToIp(task.base.broadcast);
        const p = parseIP(val);
        ok = !!p && ipToInt(p) === task.base.broadcast;
      }

      total++;
      if (ok) correct++;
      const st = window.App.state;
      st.subnetAttempts = (st.subnetAttempts || 0) + 1;
      if (ok) st.subnetSolved = (st.subnetSolved || 0) + 1;
      window.App.logActivity('subnet', 'Подсети: ' + (ok ? 'верно' : 'ошибка'), { ok: ok, type: task.type });
      scoreEl.textContent = 'Решено: ' + correct + ' из ' + total;
      feedback.innerHTML = (ok
        ? '<div class="explain ok"><b>Верно.</b> ' + solution() + '</div>'
        : '<div class="explain bad"><b>Неверно.</b> Правильный ответ: <b>' + esc(expected) + '</b>.<br>' + solution() + '</div>');
    }

    view.querySelector('#snCheck').addEventListener('click', check);
    view.querySelector('#snSolution').addEventListener('click', () => {
      if (task) feedback.innerHTML = '<div class="explain"><b>Решение.</b> ' + solution() + '</div>';
    });
    view.querySelector('#snNew').addEventListener('click', newTask);
    answer.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
    newTask();
  }

  /* ---------- permissions ---------- */
  function permWidgetHTML() {
    const who = [['u', 'Владелец'], ['g', 'Группа'], ['o', 'Остальные']];
    return '<div class="widget" data-widget="permissions">' +
      '<div class="widget-head">Симулятор прав доступа</div>' +
      '<div class="widget-body">' +
        '<div class="w-row" style="margin-bottom:14px">' +
          '<div class="field"><label>Объект</label><select class="input perm-type"><option value="file">Файл</option><option value="dir">Каталог</option></select></div>' +
          '<div class="pill-row" style="align-items:end">' +
            '<button class="btn btn-sm" type="button" data-preset="644">644</button>' +
            '<button class="btn btn-sm" type="button" data-preset="600">600</button>' +
            '<button class="btn btn-sm" type="button" data-preset="755">755</button>' +
            '<button class="btn btn-sm" type="button" data-preset="700">700</button>' +
          '</div>' +
        '</div>' +
        '<div class="perm-grid">' +
          who.map(([k, label]) =>
            '<div class="perm-col"><h4>' + label + ' (' + k + ')</h4>' +
              ['r', 'w', 'x'].map(p =>
                '<div class="perm-row"><span class="who">' + ({ r: 'читать', w: 'писать', x: 'выполнять' }[p]) + '</span>' +
                  '<button class="tog" type="button" data-who="' + k + '" data-perm="' + p + '">' + p.toUpperCase() + '</button></div>'
              ).join('') +
            '</div>'
          ).join('') +
        '</div>' +
        '<div class="perm-out"><div>Режим: <b class="perm-oct">644</b> <code class="perm-sym">-rw-r--r--</code></div><code class="perm-cmd">chmod 644 file</code></div>' +
        '<div class="small muted perm-explain" style="margin-top:8px"></div>' +
      '</div>' +
    '</div>';
  }

  function initPermWidget(w) {
    if (w.dataset.mounted) return;
    w.dataset.mounted = '1';
    const state = {
      u: { r: true, w: true, x: false },
      g: { r: true, w: false, x: false },
      o: { r: true, w: false, x: false }
    };
    const type = w.querySelector('.perm-type');
    const togs = Array.from(w.querySelectorAll('.tog'));
    const octEl = w.querySelector('.perm-oct');
    const symEl = w.querySelector('.perm-sym');
    const cmdEl = w.querySelector('.perm-cmd');
    const explain = w.querySelector('.perm-explain');

    function render() {
      togs.forEach(b => {
        const on = state[b.dataset.who][b.dataset.perm];
        b.classList.toggle('on', on);
      });
      const digit = who => (state[who].r ? 4 : 0) + (state[who].w ? 2 : 0) + (state[who].x ? 1 : 0);
      const octal = '' + digit('u') + digit('g') + digit('o');
      const sym = (who) => (state[who].r ? 'r' : '-') + (state[who].w ? 'w' : '-') + (state[who].x ? 'x' : '-');
      const typeChar = type.value === 'dir' ? 'd' : '-';
      octEl.textContent = octal;
      symEl.textContent = typeChar + sym('u') + sym('g') + sym('o');
      cmdEl.textContent = 'chmod ' + octal + ' ' + (type.value === 'dir' ? 'dir' : 'file');

      const names = { u: 'Владелец', g: 'Группа', o: 'Остальные' };
      const dirHint = type.value === 'dir'
        ? { r: 'видит список файлов', w: 'создаёт и удаляет файлы', x: 'может зайти в каталог' }
        : { r: 'читает содержимое', w: 'изменяет содержимое', x: 'может запускать' };
      explain.innerHTML = ['u', 'g', 'o'].map(k => {
        const has = ['r', 'w', 'x'].filter(p => state[k][p]);
        return '<b>' + names[k] + ':</b> ' + (has.length ? has.map(p => dirHint[p]).join(', ') : 'ничего не может');
      }).join('<br>');
    }

    togs.forEach(b => b.addEventListener('click', () => {
      state[b.dataset.who][b.dataset.perm] = !state[b.dataset.who][b.dataset.perm];
      render();
    }));

    w.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.preset;
        ['u', 'g', 'o'].forEach((who, i) => {
          const d = Number(mode[i]);
          state[who] = {
            r: d >= 4,
            w: d === 2 || d === 3 || d === 6 || d === 7,
            x: d === 1 || d === 3 || d === 5 || d === 7
          };
        });
        render();
      });
    });

    type.addEventListener('change', render);
    render();
  }

  /* ---------- widget dispatcher ---------- */
  function widgetHTML(name) {
    if (name === 'subnet') return subnetWidgetHTML();
    if (name === 'permissions') return permWidgetHTML();
    if (name === 'packet') return packetWidgetHTML();
    if (name === 'ports-link') {
      return '<div class="card" style="display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-color:rgba(56,189,248,.25)">' +
        '<div style="display:flex;gap:12px;align-items:center">' +
          '<div class="mc-ico">ПТ</div>' +
          '<div><h3 style="font-size:14.5px">Потренировать порты</h3><div class="small muted">10 вопросов, два режима, разбор ошибок</div></div>' +
        '</div>' +
        '<a class="btn btn-primary btn-sm" href="#/ports">Открыть тренажёр →</a>' +
      '</div>';
    }
    return '';
  }

  function mountWidgets(root) {
    if (!root) return;
    root.querySelectorAll('[data-widget="subnet"]').forEach(initSubnetWidget);
    root.querySelectorAll('[data-widget="permissions"]').forEach(initPermWidget);
    root.querySelectorAll('[data-widget="packet"]').forEach(initPacketWidget);
  }

  /* ---------- cards ---------- */
  function cardsPage() {
    const tags = ['Все'].concat(Array.from(new Set(CARDS.map(c => c.tag))));
    const known = (window.App.state.cardsKnown || []).length;
    return '<div class="fade-in">' +
      '<div class="tool-hero">' +
        '<div><div class="eyebrow">Память</div><h1 class="page-title">Карточки</h1>' +
        '<p class="page-sub">Вспомни ответ, переверни карточку и честно отметь: знаю или нет. Неизвестные карточки будут возвращаться в следующих сессиях.</p></div>' +
        '<div class="tool-ico">КР</div>' +
      '</div>' +
      '<div class="pill-row" id="fcTags" style="margin-bottom:16px">' +
        tags.map(t => '<button class="btn btn-sm' + (t === 'Все' ? ' btn-primary' : '') + '" type="button" data-tag="' + esc(t) + '">' + esc(t) + '</button>').join('') +
      '</div>' +
      '<div class="fc-stage">' +
        '<div class="fc-counter" id="fcCounter"></div>' +
        '<div class="flashcard" id="fcCard">' +
          '<div class="fc-inner">' +
            '<div class="fc-face"><span class="fc-tag" id="fcTag">вопрос</span><div class="fc-q" id="fcQ"></div><span class="fc-hint">нажми, чтобы перевернуть</span></div>' +
            '<div class="fc-face back"><span class="fc-tag">ответ</span><div class="fc-a" id="fcA"></div><span class="fc-hint">нажми, чтобы вернуться</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="fc-actions">' +
          '<button class="btn btn-sm" type="button" id="fcUnknown">Не знаю</button>' +
          '<button class="btn btn-sm" type="button" id="fcFlip">Перевернуть</button>' +
          '<button class="btn btn-green btn-sm" type="button" id="fcKnown">Знаю ✓</button>' +
        '</div>' +
        '<div class="fc-stats"><span>Знаю: <b id="fcKnownCount">' + known + '</b> / ' + CARDS.length + '</span><span>В сессии: <b id="fcLeft">0</b></span></div>' +
        '<div class="center" style="margin-top:14px"><button class="btn btn-ghost btn-sm" type="button" id="fcReset">Сбросить отметки</button></div>' +
      '</div>' +
    '</div>';
  }

  function initCards(view) {
    const card = view.querySelector('#fcCard');
    if (!card) return;
    let tag = 'Все';
    let deck = [];
    let pos = 0;
    let knownThisSession = 0;
    let flipped = false;
    let reviewAll = false;

    const qEl = view.querySelector('#fcQ');
    const aEl = view.querySelector('#fcA');
    const tagEl = view.querySelector('#fcTag');
    const counter = view.querySelector('#fcCounter');
    const leftEl = view.querySelector('#fcLeft');
    const knownEl = view.querySelector('#fcKnownCount');

    function knownSet() { return new Set(window.App.state.cardsKnown || []); }

    function buildDeck() {
      const known = knownSet();
      let idx = CARDS.map((c, i) => i).filter(i => tag === 'Все' || CARDS[i].tag === tag);
      if (!reviewAll) idx = idx.filter(i => !known.has(i));
      if (!idx.length) {
        deck = [];
        qEl.textContent = 'Все карточки этой темы уже отмечены как известные';
        aEl.textContent = 'Можно повторить их ещё раз — память любит повторение.';
        tagEl.textContent = tag;
        counter.textContent = 'Всё знакомо';
        leftEl.textContent = '0';
        card.classList.remove('flipped');
        flipped = false;
        return false;
      }
      deck = shuffle(idx);
      pos = 0;
      knownThisSession = 0;
      flipped = false;
      card.classList.remove('flipped');
      renderCard();
      return true;
    }

    function renderCard() {
      if (!deck.length) return;
      const c = CARDS[deck[pos]];
      qEl.textContent = c.q;
      aEl.textContent = c.a;
      tagEl.textContent = c.tag;
      counter.textContent = 'Карточка ' + (pos + 1) + ' из ' + deck.length + (reviewAll ? ' · повторение' : '');
      leftEl.textContent = deck.length - pos;
      knownEl.textContent = knownSet().size;
    }

    function nextCard(known) {
      const idx = deck[pos];
      const knownArr = window.App.state.cardsKnown || [];
      if (known) {
        if (!knownArr.includes(idx)) {
          knownArr.push(idx);
          window.App.state.cardsKnown = knownArr;
          const text = CARDS[idx].q.length > 64 ? CARDS[idx].q.slice(0, 64) + '…' : CARDS[idx].q;
          window.App.logActivity('cards', 'Карточка: ' + text, { card: idx });
        }
        knownThisSession++;
      }
      pos++;
      flipped = false;
      card.classList.remove('flipped');
      if (pos >= deck.length) {
        finish();
        return;
      }
      setTimeout(renderCard, 120);
    }

    function finish() {
      const total = deck.length;
      counter.textContent = 'Сессия завершена';
      qEl.textContent = knownThisSession + ' из ' + total + ' — знаю';
      aEl.textContent = knownThisSession === total
        ? 'Отлично! Все карточки сессии отмечены. Возвращайся завтра для повторения.'
        : 'Неизвестные останутся в колоде. Повтори их через день — так работает интервальное повторение.';
      tagEl.textContent = 'Результат';
      leftEl.textContent = '0';
      knownEl.textContent = knownSet().size;
      deck = [];
      card.classList.remove('flipped');
    }

    card.addEventListener('click', () => {
      if (!deck.length) return;
      flipped = !flipped;
      card.classList.toggle('flipped', flipped);
    });

    view.querySelector('#fcFlip').addEventListener('click', () => {
      if (!deck.length) return;
      flipped = !flipped;
      card.classList.toggle('flipped', flipped);
    });
    view.querySelector('#fcUnknown').addEventListener('click', () => {
      if (deck.length) nextCard(false);
      else { reviewAll = true; buildDeck(); }
    });
    view.querySelector('#fcKnown').addEventListener('click', () => {
      if (deck.length) nextCard(true);
      else { reviewAll = true; buildDeck(); }
    });
    view.querySelector('#fcReset').addEventListener('click', () => {
      if (!confirm('Сбросить отметки «знаю» у всех карточек?')) return;
      window.App.state.cardsKnown = [];
      window.App.save();
      reviewAll = false;
      knownEl.textContent = '0';
      buildDeck();
      window.App.toast('Отметки карточек сброшены');
    });

    view.querySelectorAll('#fcTags button').forEach(btn => {
      btn.addEventListener('click', () => {
        tag = btn.dataset.tag;
        reviewAll = false;
        view.querySelectorAll('#fcTags button').forEach(b => b.classList.remove('btn-primary'));
        btn.classList.add('btn-primary');
        buildDeck();
      });
    });

    buildDeck();
  }

  /* ---------- terminal ---------- */
  function terminalPage() {
    return '<div class="fade-in">' +
      '<div class="tool-hero">' +
        '<div><div class="eyebrow">Песочница</div><h1 class="page-title">Виртуальный терминал</h1>' +
        '<p class="page-sub">Безопасная Linux-песочница: файлы, права, диски, порты. Всё понарошку, но команды настоящие. Выполняй задания ниже — они отмечаются автоматически.</p></div>' +
        '<div class="tool-ico">&gt;_</div>' +
      '</div>' +
      '<div id="terminalHost"></div>' +
    '</div>';
  }

  function initPage(name, view) {
    if (name === 'ports') initPorts(view);
    else if (name === 'subnet') { mountWidgets(view); initSubnetTrainer(view); }
    else if (name === 'cards') initCards(view);
    else if (name === 'terminal' && window.Terminal) window.Terminal.init(view.querySelector('#terminalHost'));
  }

  window.Tools = {
    widgetHTML: widgetHTML,
    mountWidgets: mountWidgets,
    portsPage: portsPage,
    subnetPage: subnetPage,
    cardsPage: cardsPage,
    terminalPage: terminalPage,
    initPage: initPage,
    PORTS: PORTS,
    subnetInfo: subnetInfo,
    parseIP: parseIP,
    ipToInt: ipToInt,
    intToIp: intToIp
  };
})();
