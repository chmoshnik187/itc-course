/* ============================================================
   Виртуальный терминал Linux (учебная песочница)
   ============================================================ */
(function () {
  'use strict';

  const esc = window.QuizUtil.esc;

  function file(content, opts) {
    opts = opts || {};
    return {
      type: 'file',
      mode: opts.mode || '644',
      owner: opts.owner || 'student',
      group: opts.group || 'student',
      content: content || '',
      size: opts.size != null ? opts.size : (content || '').length,
      mtime: opts.mtime || 'Nov 25 20:10'
    };
  }
  function dir(opts, children) {
    opts = opts || {};
    return {
      type: 'dir',
      mode: opts.mode || '755',
      owner: opts.owner || 'root',
      group: opts.group || 'root',
      children: children || {},
      mtime: opts.mtime || 'Nov 20 09:00'
    };
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function buildFS() {
    const readme =
      'Добро пожаловать в учебный терминал «Сети и Linux»!\n' +
      '\n' +
      'Ты — пользователь student на сервере itc-lab.\n' +
      'Здесь можно безопасно пробовать команды Linux:\n' +
      '  pwd, ls, cd, cat, touch, mkdir, chmod, chown,\n' +
      '  df, du, lsblk, ss, ping, systemctl и другие.\n' +
      '\n' +
      'Начни с help. Задания — под окном терминала.\n' +
      'Ничего реального не сломается: это песочница.\n';

    return dir({}, {
      bin: dir({}, {}),
      boot: dir({}, { 'vmlinuz': file('', { owner: 'root', size: 12000000 }) }),
      dev: dir({}, {
        null: file('', { owner: 'root', mode: '666' }),
        sda: file('', { owner: 'root', mode: '660', size: 0 }),
        urandom: file('', { owner: 'root', mode: '666' })
      }),
      etc: dir({}, {
        'os-release': file('NAME="ITC Lab Linux"\nVERSION="1.0 (training)"\nID=itclab\n', { owner: 'root' }),
        hostname: file('itc-lab\n', { owner: 'root' }),
        hosts: file('127.0.0.1   localhost\n127.0.1.1   itc-lab\n10.0.0.15   server-1c\n', { owner: 'root' }),
        fstab: file('# <file system> <mount point> <type> <options> <dump> <pass>\n/dev/sda1  /      ext4  defaults  0 1\n/dev/sdb1  /data  ext4  defaults  0 2\n', { owner: 'root' }),
        passwd: file('root:x:0:0:root:/root:/bin/bash\nstudent:x:1000:1000:Student:/home/student:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n', { owner: 'root' }),
        shadow: file('root:$6$hash:19000:0:99999:7:::\nstudent:$6$hash:19000:0:99999:7:::\n', { owner: 'root', group: 'shadow', mode: '640' }),
        group: file('root:x:0:\nstudent:x:1000:\nsudo:x:27:student\nadm:x:4:\n', { owner: 'root' }),
        ssh: dir({}, { sshd_config: file('Port 22\nPermitRootLogin no\nPasswordAuthentication yes\n', { owner: 'root' }) })
      }),
      home: dir({}, {
        student: dir({ mode: '755', owner: 'student', group: 'student' }, {
          'readme.txt': file(readme, { owner: 'student' }),
          '.bashrc': file('# ~/.bashrc\nexport PS1="\\u@\\h:\\w\\$ "\nalias ll="ls -lah"\n', { owner: 'student' }),
          '.ssh': dir({ mode: '700', owner: 'student', group: 'student' }, {
            authorized_keys: file('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI... student@itc\n', { owner: 'student', mode: '600' })
          }),
          docs: dir({ mode: '755', owner: 'student', group: 'student' }, {
            'plan.txt': file('1. Повторить сети\n2. Повторить Linux\n3. Пройти финальный тест\n', { owner: 'student' }),
            'notes.txt': file('Заметки: маска /26 = 64 адреса, 62 хоста.\n', { owner: 'student' })
          })
        })
      }),
      root: dir({ mode: '700', owner: 'root', group: 'root' }, {
        'secret.txt': file('Этот файл должен быть недоступен обычному пользователю.\n', { owner: 'root', mode: '600' })
      }),
      tmp: dir({ mode: '1777', owner: 'root', group: 'root' }, {}),
      usr: dir({}, { bin: dir({}, {}), lib: dir({}, {}), share: dir({}, {}) }),
      var: dir({}, {
        log: dir({}, {
          syslog: file('Nov 25 20:01:12 itc-lab systemd[1]: Started Regular background program processing daemon.\nNov 25 20:02:44 itc-lab sshd[812]: Accepted publickey for student from 192.168.1.10 port 51544 ssh2\nNov 25 20:03:01 itc-lab nginx[900]: 192.168.1.20 - - "GET / HTTP/1.1" 200 612\nNov 25 20:04:18 itc-lab kernel: [12345.678] eth0: link up, 1000 Mbps\n', { owner: 'root', size: 850 * 1024 * 1024 }),
          'auth.log': file('Nov 25 20:02:44 sshd[812]: Accepted publickey for student\nNov 25 20:05:10 sudo: student : TTY=pts/0 ; PWD=/home/student ; COMMAND=/bin/chown root notes.txt\n', { owner: 'root', size: 120 * 1024 * 1024 }),
          nginx: dir({}, {
            'error.log': file('2025/11/25 20:03:01 [error] 900#0: connect() failed (111: Connection refused) upstream 10.0.0.20:8080\n', { owner: 'root', size: 40 * 1024 * 1024 })
          })
        }),
        www: dir({}, { html: dir({}, { 'index.html': file('<h1>ITC training</h1>\n', { owner: 'www-data', group: 'www-data' }) }) }),
        lib: dir({}, {})
      }),
      srv: dir({}, {}),
      mnt: dir({}, {}),
      proc: dir({ mode: '555' }, {
        cpuinfo: file('processor : 0\nmodel name : Training CPU\n', { owner: 'root', mode: '444' }),
        meminfo: file('MemTotal: 8192000 kB\nMemFree: 3200000 kB\n', { owner: 'root', mode: '444' })
      })
    });
  }

  const HELP = [
    ['Навигация', 'pwd · ls -lah · cd /path · cd .. · cd ~'],
    ['Файлы', 'cat · less · head · tail · touch · mkdir -p · cp -r · mv · rm -r'],
    ['Права', 'chmod 640 file · chmod u+x file · chown user:group file · id'],
    ['Диски', 'df -h · du -sh /var/log · lsblk · mount · stat file'],
    ['Текст', 'grep -r "ошибка" /var/log · find / -name "*.log" · wc -l'],
    ['Система', 'ps aux · top · kill PID · systemctl status nginx · journalctl -u nginx'],
    ['Сеть', 'ip addr · ip route · ss -tulpn · ping 8.8.8.8 · nslookup ya.ru · curl -I'],
    ['Прочее', 'echo текст > file · sudo command · history · clear · help']
  ];

  const TASKS = [
    { id: 'pwd', text: 'Узнай, где ты находишься', hint: 'pwd', check: () => hist.some(c => /^pwd\b/.test(c)) },
    { id: 'ls', text: 'Посмотри содержимое со скрытыми файлами и правами', hint: 'ls -la', check: () => hist.some(c => /^ls\s+-[a-z]*l/.test(c)) },
    { id: 'cat', text: 'Прочитай readme.txt', hint: 'cat readme.txt', check: () => hist.some(c => /^cat\b.*readme\.txt/.test(c)) },
    { id: 'mkdir', text: 'Создай каталог projects', hint: 'mkdir projects', check: () => { const r = resolve('/home/student/projects'); return !r.err && r.node.type === 'dir'; } },
    { id: 'touch', text: 'Создай файл projects/notes.txt', hint: 'touch projects/notes.txt', check: () => { const r = resolve('/home/student/projects/notes.txt'); return !r.err && r.node.type === 'file'; } },
    { id: 'echo', text: 'Запиши текст в projects/notes.txt', hint: 'echo "первая заметка" > projects/notes.txt', check: () => { const r = resolve('/home/student/projects/notes.txt'); return !r.err && (r.node.content || '').trim().length > 0; } },
    { id: 'chmod', text: 'Выдай файлу projects/notes.txt права 640', hint: 'chmod 640 projects/notes.txt', check: () => { const r = resolve('/home/student/projects/notes.txt'); return !r.err && r.node.mode === '640'; } },
    { id: 'df', text: 'Посмотри свободное место на дисках', hint: 'df -h', check: () => hist.some(c => /^df\b/.test(c)) },
    { id: 'du', text: 'Узнай, сколько занимает /var/log', hint: 'du -sh /var/log', check: () => hist.some(c => /^du\b/.test(c)) },
    { id: 'ss', text: 'Посмотри, какие порты слушаются', hint: 'ss -tulpn', check: () => hist.some(c => /^ss\b/.test(c)) },
    { id: 'chown', text: 'Смени владельца notes.txt на root через sudo', hint: 'sudo chown root projects/notes.txt', check: () => { const r = resolve('/home/student/projects/notes.txt'); return !r.err && r.node.owner === 'root'; } },
    { id: 'find', text: 'Найди все .log в /var/log', hint: 'find /var/log -name "*.log"', check: () => hist.some(c => /^find\b/.test(c)) }
  ];

  let root = buildFS();
  let cwd = '/home/student';
  let history = [];
  let hist = history;
  let elevated = false;
  let mounted = false;
  let outEl, inputEl, pathEl, taskEl;

  /* ---------- пути и права ---------- */
  function normalize(p) {
    if (p == null || p === '') return cwd;
    p = String(p);
    if (p === '~') p = '/home/student';
    else if (p.indexOf('~/') === 0) p = '/home/student/' + p.slice(2);
    if (p[0] !== '/') p = (cwd === '/' ? '' : cwd) + '/' + p;
    const parts = p.split('/');
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!part || part === '.') continue;
      if (part === '..') out.pop();
      else out.push(part);
    }
    return '/' + out.join('/');
  }

  function resolve(p) {
    const norm = normalize(p);
    if (norm === '/') return { node: root, path: '/', name: '/', parent: null };
    const parts = norm.split('/').filter(Boolean);
    let node = root;
    let cur = '';
    for (let i = 0; i < parts.length; i++) {
      cur += '/' + parts[i];
      if (node.type !== 'dir') return { err: 'Not a directory', path: cur };
      if (i < parts.length - 1 && !can(node, 'x')) return { err: 'Permission denied', path: cur };
      if (!node.children || !node.children[parts[i]]) return { err: 'No such file or directory', path: cur };
      node = node.children[parts[i]];
    }
    return { node: node, path: norm, name: parts[parts.length - 1] };
  }

  function parentOf(p) {
    const norm = normalize(p);
    if (norm === '/') return { err: 'Cannot modify /' };
    const i = norm.lastIndexOf('/');
    const parentPath = i <= 0 ? '/' : norm.slice(0, i);
    const name = norm.slice(i + 1);
    const r = resolve(parentPath);
    if (r.err) return r;
    if (r.node.type !== 'dir') return { err: 'Not a directory' };
    return { node: r.node, path: parentPath, name: name, full: norm };
  }

  function modeDigits(node) { return node.mode.slice(-3).split('').map(Number); }
  function can(node, action) {
    if (elevated) return true;
    const bit = action === 'r' ? 4 : action === 'w' ? 2 : 1;
    const d = modeDigits(node);
    let digit;
    if (node.owner === 'student') digit = d[0];
    else if (node.group === 'student' || node.group === 'sudo') digit = d[1];
    else digit = d[2];
    return (digit & bit) !== 0;
  }

  function modeString(node) {
    const type = node.type === 'dir' ? 'd' : '-';
    const sym = (d) => ((d & 4) ? 'r' : '-') + ((d & 2) ? 'w' : '-') + ((d & 1) ? 'x' : '-');
    const d = modeDigits(node);
    let s = type + sym(d[0]) + sym(d[1]) + sym(d[2]);
    if (node.mode.length === 4) {
      const sp = node.mode[0];
      if (sp === '4') s = s.slice(0, 3) + (s[3] === 'x' ? 's' : 'S') + s.slice(4);
      if (sp === '2') s = s.slice(0, 6) + (s[6] === 'x' ? 's' : 'S') + s.slice(7);
      if (sp === '1') s = s.slice(0, 9) + (s[9] === 'x' ? 't' : 'T');
    }
    return s;
  }

  function human(n) {
    if (n >= 1024 * 1024 * 1024) return (n / (1024 * 1024 * 1024)).toFixed(1) + 'G';
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + 'M';
    if (n >= 1024) return Math.round(n / 1024) + 'K';
    return String(n);
  }
  function sizeOf(node) {
    if (node.type === 'dir') return 4096;
    return node.size != null ? node.size : (node.content || '').length;
  }
  function nodeDate(node) { return node.mtime || 'Nov 25 20:10'; }

  function promptPath() {
    if (cwd === '/home/student') return '~';
    if (cwd.indexOf('/home/student/') === 0) return '~' + cwd.slice('/home/student'.length);
    return cwd;
  }

  /* ---------- вывод ---------- */
  function scroll() { if (outEl) outEl.scrollTop = outEl.scrollHeight; }
  function line(text, cls) {
    const d = document.createElement('div');
    d.className = 'line ' + (cls || '');
    d.innerHTML = esc(text);
    outEl.appendChild(d);
    scroll();
  }
  function raw(html, cls) {
    const d = document.createElement('div');
    d.className = 'line ' + (cls || '');
    d.innerHTML = html;
    outEl.appendChild(d);
    scroll();
  }
  function promptEcho(cmd) {
    const d = document.createElement('div');
    d.className = 'line prompt-line';
    d.innerHTML = '<span class="p-user">student@itc-lab</span>:<span class="p-path">' + esc(promptPath()) + '</span>$ <span class="cmd">' + esc(cmd) + '</span>';
    outEl.appendChild(d);
    scroll();
  }
  function updatePrompt() {
    if (pathEl) pathEl.textContent = promptPath();
    const title = document.querySelector('.term-title');
    if (title) title.textContent = 'student@itc-lab: ' + promptPath();
  }

  /* ---------- парсинг ---------- */
  function tokenize(str) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(str))) out.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]);
    return out;
  }
  function parseFlags(args) {
    const flags = {};
    const rest = [];
    args.forEach(a => {
      if (a.length > 1 && a[0] === '-') {
        for (let i = 1; i < a.length; i++) flags[a[i]] = true;
      } else rest.push(a);
    });
    return { flags, rest };
  }

  /* ---------- команды ---------- */
  const COMMANDS = [
    'help', 'pwd', 'ls', 'cd', 'cat', 'less', 'head', 'tail', 'touch', 'mkdir', 'cp', 'mv', 'rm',
    'chmod', 'chown', 'chgrp', 'id', 'whoami', 'groups', 'df', 'du', 'lsblk', 'mount', 'stat',
    'file', 'find', 'grep', 'wc', 'ps', 'top', 'kill', 'systemctl', 'journalctl', 'ss', 'netstat',
    'ip', 'ping', 'traceroute', 'nslookup', 'dig', 'curl', 'ssh', 'echo', 'sudo', 'history',
    'clear', 'date', 'uname', 'man', 'free'
  ];

  function cmdLs(args) {
    const { flags, rest } = parseFlags(args);
    const target = rest[0] || '.';
    const r = resolve(target);
    if (r.err) return line('ls: ' + r.err + ': ' + target, 'err');

    if (r.node.type === 'file') {
      if (flags.l) return raw(formatLong(r.node, r.name));
      return raw('<span>' + esc(r.name) + '</span>');
    }
    if (!can(r.node, 'r')) return line('ls: cannot open directory ' + target + ': Permission denied', 'err');

    const names = Object.keys(r.node.children).filter(n => flags.a || n[0] !== '.').sort();
    if (flags.l) {
      const lines = [];
      if (flags.a) {
        lines.push(formatLong(r.node, '.', true));
        lines.push(formatLong(r.node, '..', true));
      }
      names.forEach(n => lines.push(formatLong(r.node.children[n], n)));
      return raw(lines.join('\n'));
    }
    if (flags.R) {
      const acc = [];
      (function walk(node, path) {
        acc.push('<span class="dir">' + esc(path) + ':</span>');
        const ns = Object.keys(node.children).filter(n => flags.a || n[0] !== '.').sort();
        acc.push(ns.map(n => node.children[n].type === 'dir'
          ? '<span class="dir">' + esc(n) + '</span>'
          : esc(n)).join('  '));
        acc.push('');
        ns.forEach(n => {
          const ch = node.children[n];
          if (ch.type === 'dir') walk(ch, path.replace(/\/$/, '') + '/' + n);
        });
      })(r.node, r.path);
      return raw(acc.join('\n'));
    }
    if (!names.length) return;
    raw(names.map(n => r.node.children[n].type === 'dir'
      ? '<span class="dir">' + esc(n) + '</span>'
      : esc(n)).join('  '));
  }

  function formatLong(node, name, dot) {
    const links = node.type === 'dir' ? 2 : 1;
    const size = dot ? 4096 : sizeOf(node);
    return modeString(node) + ' ' + links + ' ' + node.owner + ' ' + node.group + ' ' +
      String(size).padStart(6) + ' ' + nodeDate(node) + ' ' +
      (node.type === 'dir' ? '<span class="dir">' + esc(name) + '</span>' : esc(name));
  }

  function cmdCd(args) {
    const target = args[0] || '~';
    const r = resolve(target);
    if (r.err) return line('cd: ' + r.err + ': ' + target, 'err');
    if (r.node.type !== 'dir') return line('cd: not a directory: ' + target, 'err');
    if (!can(r.node, 'x')) return line('cd: Permission denied: ' + target, 'err');
    cwd = r.path;
    updatePrompt();
  }

  function cmdCat(args) {
    if (!args.length) return line('cat: не указан файл', 'err');
    args.forEach(name => {
      const r = resolve(name);
      if (r.err) return line('cat: ' + r.err + ': ' + name, 'err');
      if (r.node.type === 'dir') return line('cat: ' + name + ': Is a directory', 'err');
      if (!can(r.node, 'r')) return line('cat: ' + name + ': Permission denied', 'err');
      line(r.node.content);
    });
  }

  function cmdTouch(args) {
    if (!args.length) return line('touch: не указан файл', 'err');
    args.forEach(name => {
      const r = resolve(name);
      if (!r.err) { r.node.mtime = 'Nov 25 20:30'; return; }
      const p = parentOf(name);
      if (p.err) return line('touch: cannot touch ' + name + ': ' + p.err, 'err');
      if (!can(p.node, 'w') || !can(p.node, 'x')) return line('touch: cannot touch ' + name + ': Permission denied', 'err');
      p.node.children[p.name] = file('', { owner: 'student' });
    });
  }

  function cmdMkdir(args) {
    const { flags, rest } = parseFlags(args);
    if (!rest.length) return line('mkdir: не указан каталог', 'err');
    rest.forEach(name => {
      const norm = normalize(name);
      if (flags.p) {
        const parts = norm.split('/').filter(Boolean);
        let node = root;
        let cur = '';
        for (let i = 0; i < parts.length; i++) {
          cur += '/' + parts[i];
          if (!node.children[parts[i]]) {
            if (!can(node, 'w') || !can(node, 'x')) return line('mkdir: cannot create directory ' + cur + ': Permission denied', 'err');
            node.children[parts[i]] = dir({ mode: '755', owner: 'student', group: 'student' });
          }
          node = node.children[parts[i]];
          if (node.type !== 'dir') return line('mkdir: ' + cur + ': Not a directory', 'err');
        }
        return;
      }
      const r = resolve(name);
      if (!r.err) return line('mkdir: cannot create directory ' + name + ': File exists', 'err');
      const p = parentOf(name);
      if (p.err) return line('mkdir: cannot create directory ' + name + ': ' + p.err, 'err');
      if (!can(p.node, 'w') || !can(p.node, 'x')) return line('mkdir: cannot create directory ' + name + ': Permission denied', 'err');
      p.node.children[p.name] = dir({ mode: '755', owner: 'student', group: 'student' });
    });
  }

  function cmdRm(args) {
    const { flags, rest } = parseFlags(args);
    if (!rest.length) return line('rm: не указан файл', 'err');
    rest.forEach(name => {
      const norm = normalize(name);
      if (norm === '/' || norm === '/home' || norm === '/home/student') {
        return line('rm: refusing to remove ' + norm + ': это защищённый путь в песочнице', 'err');
      }
      const r = resolve(name);
      if (r.err) {
        if (!flags.f) line('rm: cannot remove ' + name + ': ' + r.err, 'err');
        return;
      }
      if (r.node.type === 'dir' && !flags.r) return line('rm: cannot remove ' + name + ': Is a directory', 'err');
      const p = parentOf(name);
      if (p.err) return line('rm: ' + p.err, 'err');
      if (!can(p.node, 'w') || !can(p.node, 'x')) return line('rm: cannot remove ' + name + ': Permission denied', 'err');
      delete p.node.children[p.name];
    });
  }

  function copyNode(src, dstParent, dstName) {
    if (!can(dstParent, 'w') || !can(dstParent, 'x')) return 'Permission denied';
    dstParent.children[dstName] = clone(src);
    dstParent.children[dstName].owner = 'student';
    dstParent.children[dstName].group = 'student';
    return null;
  }

  function cmdCp(args) {
    const { flags, rest } = parseFlags(args);
    if (rest.length < 2) return line('cp: нужно указать источник и назначение', 'err');
    const src = resolve(rest[0]);
    if (src.err) return line('cp: cannot stat ' + rest[0] + ': ' + src.err, 'err');
    if (src.node.type === 'dir' && !flags.r) return line('cp: -r not specified; omitting directory ' + rest[0], 'err');
    if (!can(src.node, 'r')) return line('cp: cannot open ' + rest[0] + ': Permission denied', 'err');
    const dst = resolve(rest[1]);
    let p, name;
    if (!dst.err && dst.node.type === 'dir') {
      p = { node: dst.node, path: dst.path };
      name = src.name;
    } else {
      p = parentOf(rest[1]);
      if (p.err) return line('cp: cannot create ' + rest[1] + ': ' + p.err, 'err');
      name = p.name;
    }
    const err = copyNode(src.node, p.node, name);
    if (err) return line('cp: cannot create ' + rest[1] + ': ' + err, 'err');
    line('скопировано: ' + rest[0] + ' → ' + rest[1], 'ok');
  }

  function cmdMv(args) {
    const { rest } = parseFlags(args);
    if (rest.length < 2) return line('mv: нужно указать источник и назначение', 'err');
    const src = resolve(rest[0]);
    if (src.err) return line('mv: cannot stat ' + rest[0] + ': ' + src.err, 'err');
    const dst = resolve(rest[1]);
    let p, name;
    if (!dst.err && dst.node.type === 'dir') {
      p = { node: dst.node, path: dst.path };
      name = src.name;
    } else {
      p = parentOf(rest[1]);
      if (p.err) return line('mv: cannot move ' + rest[1] + ': ' + p.err, 'err');
      name = p.name;
    }
    const sp = parentOf(rest[0]);
    if (!sp.err && (!can(sp.node, 'w') || !can(sp.node, 'x'))) return line('mv: cannot move ' + rest[0] + ': Permission denied', 'err');
    if (!can(p.node, 'w') || !can(p.node, 'x')) return line('mv: cannot move ' + rest[1] + ': Permission denied', 'err');
    p.node.children[name] = src.node;
    if (sp && !sp.err) delete sp.node.children[src.name];
    line('перемещено: ' + rest[0] + ' → ' + rest[1], 'ok');
  }

  function parseSymbolic(mode, node) {
    let digits = modeDigits(node);
    mode.split(',').forEach(part => {
      const m = /^([ugoa]*)([+\-=])([rwx]*)$/.exec(part.trim());
      if (!m) return;
      let who = m[1] || 'a';
      const op = m[2];
      const perms = m[3];
      let bit = 0;
      if (perms.indexOf('r') >= 0) bit += 4;
      if (perms.indexOf('w') >= 0) bit += 2;
      if (perms.indexOf('x') >= 0) bit += 1;
      const idxs = [];
      if (who.indexOf('u') >= 0 || who.indexOf('a') >= 0) idxs.push(0);
      if (who.indexOf('g') >= 0 || who.indexOf('a') >= 0) idxs.push(1);
      if (who.indexOf('o') >= 0 || who.indexOf('a') >= 0) idxs.push(2);
      idxs.forEach(i => {
        if (op === '+') digits[i] = digits[i] | bit;
        else if (op === '-') digits[i] = digits[i] & ~bit;
        else digits[i] = bit;
      });
    });
    return digits.join('');
  }

  function applyChmod(node, mode, recursive) {
    node.mode = mode;
    if (recursive && node.type === 'dir') {
      Object.keys(node.children).forEach(n => applyChmod(node.children[n], mode, true));
    }
  }

  function cmdChmod(args) {
    const { flags, rest } = parseFlags(args);
    if (rest.length < 2) return line('chmod: нужно указать режим и файл', 'err');
    const modeArg = rest[0];
    rest.slice(1).forEach(name => {
      const r = resolve(name);
      if (r.err) return line('chmod: cannot access ' + name + ': ' + r.err, 'err');
      if (!elevated && r.node.owner !== 'student') return line('chmod: changing permissions of ' + name + ': Operation not permitted', 'err');
      let mode;
      if (/^[0-7]{3,4}$/.test(modeArg)) mode = (modeArg.length === 4 && modeArg[0] === '0') ? modeArg.slice(1) : modeArg;
      else if (/^[ugoa]*[+\-=][rwx]*([,][ugoa]*[+\-=][rwx]*)*$/.test(modeArg)) mode = parseSymbolic(modeArg, r.node);
      else return line('chmod: invalid mode: ' + modeArg, 'err');
      applyChmod(r.node, mode, flags.R);
    });
  }

  function cmdChown(args) {
    const { flags, rest } = parseFlags(args);
    if (rest.length < 2) return line('chown: нужно указать владельца и файл', 'err');
    if (!elevated) return line('chown: changing ownership of ' + rest.slice(1).join(' ') + ': Operation not permitted', 'err');
    const spec = rest[0].split(':');
    const user = spec[0];
    const group = spec[1];
    rest.slice(1).forEach(name => {
      const r = resolve(name);
      if (r.err) return line('chown: cannot access ' + name + ': ' + r.err, 'err');
      const apply = (node) => {
        if (user) node.owner = user;
        if (group) node.group = group;
        if (node.type === 'dir' && flags.R) Object.keys(node.children).forEach(n => apply(node.children[n]));
      };
      apply(r.node);
    });
  }

  function cmdChgrp(args) {
    const { flags, rest } = parseFlags(args);
    if (rest.length < 2) return line('chgrp: нужно указать группу и файл', 'err');
    if (!elevated) return line('chgrp: changing group of ' + rest.slice(1).join(' ') + ': Operation not permitted', 'err');
    rest.slice(1).forEach(name => {
      const r = resolve(name);
      if (r.err) return line('chgrp: cannot access ' + name + ': ' + r.err, 'err');
      const apply = (node) => {
        node.group = rest[0];
        if (node.type === 'dir' && flags.R) Object.keys(node.children).forEach(n => apply(node.children[n]));
      };
      apply(r.node);
    });
  }

  function cmdEcho(lineStr) {
    const m = /^echo\s+([\s\S]*?)(?:\s*(>>|>)\s*(\S+))?\s*$/.exec(lineStr);
    if (!m) return;
    let text = m[1] || '';
    text = text.replace(/^"(.*)"$/s, '$1').replace(/^'(.*)'$/s, '$1');
    if (!m[2]) return line(text);
    const target = m[3];
    const p = parentOf(target);
    if (p.err) return line('bash: ' + target + ': ' + p.err, 'err');
    if (!can(p.node, 'w') || !can(p.node, 'x')) return line('bash: ' + target + ': Permission denied', 'err');
    const existing = p.node.children[p.name];
    if (m[2] === '>' && existing) {
      if (existing.type === 'dir') return line('bash: ' + target + ': Is a directory', 'err');
      if (!can(existing, 'w')) return line('bash: ' + target + ': Permission denied', 'err');
      existing.content = text + '\n';
      existing.size = existing.content.length;
    } else if (m[2] === '>>' && existing) {
      if (!can(existing, 'w')) return line('bash: ' + target + ': Permission denied', 'err');
      existing.content = (existing.content || '') + text + '\n';
      existing.size = existing.content.length;
    } else {
      p.node.children[p.name] = file(text + '\n', { owner: 'student' });
    }
  }

  function cmdDf(args) {
    const h = args.indexOf('-h') >= 0;
    line('Filesystem      Size  Used Avail Use% Mounted on');
    line('/dev/sda1        ' + (h ? '50G   46G  4.0G  92%' : '52428800 48234496 4194304 92%') + ' /');
    line('/dev/sdb1        ' + (h ? '500G  120G  380G  24%' : '524288000 125829120 398458880 24%') + ' /data');
    line('tmpfs            ' + (h ? '3.9G     0  3.9G   0%' : '4096000 0 4096000 0%') + ' /dev/shm');
    if (!h) line('', 'dim');
  }

  function duSize(node) {
    if (node.type !== 'dir') return sizeOf(node);
    let s = 4096;
    Object.keys(node.children).forEach(n => { s += duSize(node.children[n]); });
    return s;
  }

  function cmdDu(args) {
    const { flags, rest } = parseFlags(args);
    const target = rest[0] || '.';
    const r = resolve(target);
    if (r.err) return line('du: cannot access ' + target + ': ' + r.err, 'err');
    const total = duSize(r.node);
    if (flags.s || r.node.type !== 'dir') {
      line(human(total) + '\t' + target);
      return;
    }
    line(human(total) + '\t' + target);
    if (flags.a) {
      Object.keys(r.node.children).forEach(n => {
        line(human(duSize(r.node.children[n])) + '\t' + target.replace(/\/$/, '') + '/' + n);
      });
    }
  }

  function cmdFind(args) {
    const nameIdx = args.indexOf('-name');
    if (nameIdx < 0 || !args[nameIdx + 1]) return line('find: укажи -name "шаблон"', 'err');
    const pattern = args[nameIdx + 1];
    const start = args[0] && args[0][0] !== '-' ? args[0] : '.';
    const r = resolve(start);
    if (r.err) return line('find: ' + start + ': ' + r.err, 'err');
    const re = new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
    const acc = [];
    (function walk(node, path) {
      if (node.type === 'dir') {
        Object.keys(node.children).forEach(n => {
          const p = path.replace(/\/$/, '') + '/' + n;
          if (re.test(n)) acc.push(p);
          walk(node.children[n], p);
        });
      }
    })(r.node, r.path);
    if (!acc.length) line('(ничего не найдено)', 'dim');
    else acc.forEach(a => line(a));
  }

  function cmdGrep(args) {
    const { flags, rest } = parseFlags(args);
    if (!rest.length) return line('grep: нужен шаблон', 'err');
    const pat = rest[0];
    const targets = rest.slice(1);
    if (!targets.length) return line('grep: укажи файл или каталог', 'err');
    let re;
    try { re = new RegExp(pat, flags.i ? 'i' : ''); } catch (e) { return line('grep: invalid pattern', 'err'); }
    const search = (node, path) => {
      if (node.type === 'dir') {
        if (!flags.r) return;
        Object.keys(node.children).forEach(n => search(node.children[n], path.replace(/\/$/, '') + '/' + n));
        return;
      }
      if (!can(node, 'r')) return;
      const lines = (node.content || '').split('\n');
      lines.forEach((l, i) => {
        if (re.test(l)) line((flags.n ? (i + 1) + ':' : '') + l);
      });
    };
    targets.forEach(t => {
      const r = resolve(t);
      if (r.err) return line('grep: ' + t + ': ' + r.err, 'err');
      search(r.node, r.path);
    });
  }

  function cmdHeadTail(args, tail) {
    const { flags, rest } = parseFlags(args);
    let n = 10;
    if (flags.n && rest.length && /^\d+$/.test(rest[0])) { n = Number(rest.shift()); }
    else {
      const i = args.indexOf('-n');
      if (i >= 0) { n = Number(args[i + 1]) || 10; }
    }
    const name = rest[rest.length - 1];
    if (!name) return line((tail ? 'tail' : 'head') + ': не указан файл', 'err');
    const r = resolve(name);
    if (r.err) return line((tail ? 'tail' : 'head') + ': ' + name + ': ' + r.err, 'err');
    if (r.node.type === 'dir') return line('Is a directory', 'err');
    if (!can(r.node, 'r')) return line('Permission denied', 'err');
    const lines = (r.node.content || '').split('\n');
    if (tail) line(lines.slice(Math.max(0, lines.length - n)).join('\n'));
    else line(lines.slice(0, n).join('\n'));
  }

  function cmdWc(args) {
    const { flags, rest } = parseFlags(args);
    const name = rest[0];
    if (!name) return line('wc: не указан файл', 'err');
    const r = resolve(name);
    if (r.err) return line('wc: ' + name + ': ' + r.err, 'err');
    const c = (r.node.content || '');
    const lines = c ? c.split('\n').length - (c.endsWith('\n') ? 1 : 0) : 0;
    const words = c.trim() ? c.trim().split(/\s+/).length : 0;
    if (flags.l) return line(String(lines).padStart(4) + ' ' + name);
    line(String(lines).padStart(4) + ' ' + String(words).padStart(4) + ' ' + String(c.length).padStart(5) + ' ' + name);
  }

  function cmdSs() {
    line('Netid State  Local Address:Port   Peer Address:Port  Process');
    line('udp   UNCONN 127.0.0.53:53        0.0.0.0:*          systemd-resolve');
    line('tcp   LISTEN 0.0.0.0:22           0.0.0.0:*          sshd');
    line('tcp   LISTEN 0.0.0.0:80           0.0.0.0:*          nginx');
    line('tcp   LISTEN 0.0.0.0:443          0.0.0.0:*          nginx');
    line('tcp   LISTEN 127.0.0.1:631        0.0.0.0:*          cupsd');
    line('', 'dim');
    line('Подсказка: 22 — SSH, 80/443 — nginx, 53 — DNS. Порт 3306 не слушается — MySQL не запущен.', 'dim');
  }

  function cmdIp(args) {
    const sub = args[0] || 'addr';
    if (sub === 'route' || sub === 'r') {
      line('default via 192.168.1.1 dev eth0 proto static');
      line('192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.50');
      line('10.0.0.0/24 via 192.168.1.254 dev eth0');
    } else {
      line('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN');
      line('    inet 127.0.0.1/8 scope host lo');
      line('2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP');
      line('    link/ether 52:54:00:12:34:56 brd ff:ff:ff:ff:ff:ff');
      line('    inet 192.168.1.50/24 brd 192.168.1.255 scope global dynamic eth0');
    }
  }

  function cmdPing(args) {
    const rest = args.filter(a => a[0] !== '-');
    const host = rest[0];
    if (!host) return line('ping: укажи адрес', 'err');
    const ip = host === 'localhost' ? '127.0.0.1' : host === 'ya.ru' ? '77.88.55.88' : host === 'server-1c' ? '10.0.0.15' : host;
    line('PING ' + host + ' (' + ip + ') 56(84) bytes of data.');
    let total = 0;
    for (let i = 0; i < 4; i++) {
      const t = (Math.random() * 4 + 0.4).toFixed(1);
      total += Number(t);
      line('64 bytes from ' + ip + ': icmp_seq=' + i + ' ttl=' + (host === '8.8.8.8' ? 117 : 64) + ' time=' + t + ' ms');
    }
    line('');
    line('--- ' + host + ' ping statistics ---');
    line('4 packets transmitted, 4 received, 0% packet loss, time 3004ms');
    line('rtt min/avg/max/mdev = ' + (total / 4 - 0.4).toFixed(1) + '/' + (total / 4).toFixed(1) + '/' + (total / 4 + 0.7).toFixed(1) + '/0.3 ms');
  }

  function cmdTrace(args) {
    const host = args.filter(a => a[0] !== '-')[0];
    if (!host) return line('traceroute: укажи адрес', 'err');
    line('traceroute to ' + host + ' (77.88.55.88), 30 hops max, 60 byte packets');
    line(' 1  192.168.1.1 (192.168.1.1)  0.8 ms  0.7 ms  0.6 ms');
    line(' 2  10.10.0.1 (10.10.0.1)  3.2 ms  3.4 ms  3.1 ms');
    line(' 3  * * *');
    line(' 4  77.88.55.88 (' + host + ')  14.2 ms  14.0 ms  13.9 ms');
  }

  function cmdDns(args) {
    const host = args.filter(a => a[0] !== '-')[0] || 'ya.ru';
    line('Server:  192.168.1.1');
    line('Address: 192.168.1.1#53');
    line('');
    line('Non-authoritative answer:');
    line('Name:    ' + host);
    line('Address: ' + (host === 'ya.ru' ? '77.88.55.88' : '93.184.216.34'));
  }

  function cmdCurl(args) {
    const url = args.filter(a => a[0] !== '-')[0] || 'https://example.ru';
    line('HTTP/2 200');
    line('server: nginx/1.24.0');
    line('content-type: text/html; charset=utf-8');
    line('date: Tue, 25 Nov 2025 12:30:00 GMT');
    line('');
    line('(симуляция: сервер ' + url + ' отвечает 200 OK)', 'dim');
  }

  function cmdPs() {
    line('USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND');
    line('root         1  0.0  0.1 168000 12000 ?        Ss   Nov20   0:05 /sbin/init');
    line('root       812  0.0  0.2  15400  8000 ?        Ss   Nov20   0:12 sshd: /usr/sbin/sshd');
    line('www-data   900  0.4  1.1 540000 98000 ?        S    Nov20   1:20 nginx: worker process');
    line('student   2041  0.0  0.0  12000  4000 pts/0    R+   20:15   0:00 ps aux');
    line('mysql     1050  0.0  0.0      0     0 ?        Z    20:01   0:00 [mysqld] <defunct>', 'warn');
  }

  function cmdSystemctl(args) {
    const sub = args[0] || 'status';
    const svc = args[1] || 'nginx';
    const known = { nginx: 'активна (running)', sshd: 'активна (running)', mysql: 'не активна (dead)', srv1c: 'активна (running)' };
    if (sub === 'status') {
      const st = known[svc] || 'не найдена';
      line('● ' + svc + '.service — ' + svc);
      line('   Loaded: loaded (/lib/systemd/system/' + svc + '.service; enabled)');
      line('   Active: ' + st + ' since Tue 2025-11-25 20:01:12 +08; 29min ago');
      if (svc === 'nginx') {
        line('   Process: 900 ExecStart=/usr/sbin/nginx (code=exited, status=0/SUCCESS)');
        line('   Main PID: 900 (nginx)');
      }
      line('   Logs: journalctl -u ' + svc);
    } else if (['start', 'stop', 'restart', 'reload', 'enable', 'disable'].indexOf(sub) >= 0) {
      line('(симуляция) systemctl ' + sub + ' ' + svc + ' — выполнено', 'ok');
    } else {
      line('systemctl: неизвестная подкоманда ' + sub, 'err');
    }
  }

  function cmdJournal(args) {
    const u = args.indexOf('-u');
    const svc = u >= 0 ? args[u + 1] : 'nginx';
    line('-- Logs begin at Tue 2025-11-25 20:00:00 +08, end at 20:30 --');
    line('Nov 25 20:01:12 itc-lab systemd[1]: Started ' + svc + '.');
    line('Nov 25 20:03:01 itc-lab nginx[900]: 192.168.1.20 GET / 200');
    line('Nov 25 20:15:44 itc-lab nginx[900]: upstream timed out (110: Connection timed out) while reading response header', 'warn');
    line('Nov 25 20:16:02 itc-lab systemd[1]: ' + svc + ': main process exited, code=exited, status=1/FAILURE', 'err');
  }

  function cmdSudo(restLine) {
    if (!restLine.trim()) return line('usage: sudo <команда>', 'err');
    if (/^(-i|su|bash|sh)\b/.test(restLine.trim())) {
      return line('В песочнице root-шелл не нужен. Используй sudo <команда>, например: sudo chown root file', 'dim');
    }
    elevated = true;
    try {
      execute(restLine.trim(), true);
    } finally {
      elevated = false;
    }
  }

  function cmdHelp() {
    raw('<span class="ok">Доступные команды (учебная песочница):</span>');
    HELP.forEach(h => raw('<span class="dim">' + esc(h[0]) + ':</span> ' + esc(h[1])));
    line('');
    line('Подсказки: Tab дополняет команду, ↑/↓ — история. Задания под терминалом отмечаются сами.', 'dim');
  }

  function bad(cmd) {
    line(cmd + ': command not found. Введи help, чтобы увидеть список команд.', 'err');
  }

  /* ---------- исполнение ---------- */
  function execute(input, isSudo) {
    const trimmed = input.trim();
    if (!trimmed) return;
    const tokens = tokenize(trimmed);
    const cmd = tokens[0];
    const args = tokens.slice(1);

    switch (cmd) {
      case 'help': return cmdHelp();
      case 'pwd': return line(cwd);
      case 'ls': return cmdLs(args);
      case 'cd': return cmdCd(args);
      case 'cat': return cmdCat(args);
      case 'less': {
        const r = resolve(args[0] || '');
        if (r.err) return line('less: ' + r.err, 'err');
        if (!can(r.node, 'r')) return line('less: Permission denied', 'err');
        return line((r.node.content || '').slice(0, 3000));
      }
      case 'head': return cmdHeadTail(args, false);
      case 'tail': return cmdHeadTail(args, true);
      case 'touch': return cmdTouch(args);
      case 'mkdir': return cmdMkdir(args);
      case 'rm': return cmdRm(args);
      case 'cp': return cmdCp(args);
      case 'mv': return cmdMv(args);
      case 'chmod': return cmdChmod(args);
      case 'chown': return cmdChown(args);
      case 'chgrp': return cmdChgrp(args);
      case 'id': return line('uid=1000(student) gid=1000(student) groups=1000(student),27(sudo)');
      case 'whoami': return line('student');
      case 'groups': return line('student sudo');
      case 'df': return cmdDf(args);
      case 'du': return cmdDu(args);
      case 'lsblk': return line('NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINT\nsda      8:0    0   50G  0 disk\n└─sda1   8:1    0   50G  0 part /\nsdb      8:16   0  500G  0 disk\n└─sdb1   8:17   0  500G  0 part /data');
      case 'mount': return line('/dev/sda1 on / type ext4 (rw,relatime)\n/dev/sdb1 on /data type ext4 (rw,relatime)\ntmpfs on /dev/shm type tmpfs (rw,nosuid,nodev)');
      case 'stat': {
        const r = resolve(args[0] || '');
        if (r.err) return line('stat: ' + r.err, 'err');
        return line('  File: ' + r.path + '\n  Size: ' + sizeOf(r.node) + '       Blocks: 8          IO Block: 4096   ' + r.node.type + '\nAccess: (' + r.node.mode + '/' + modeString(r.node) + ')  Uid: (' + (r.node.owner === 'root' ? 0 : 1000) + ')   Gid: (' + (r.node.group === 'root' ? 0 : 1000) + ')');
      }
      case 'file': {
        const r = resolve(args[0] || '');
        if (r.err) return line('file: ' + r.err, 'err');
        return line(r.path + ': ' + (r.node.type === 'dir' ? 'directory' : 'ASCII text'));
      }
      case 'find': return cmdFind(args);
      case 'grep': return cmdGrep(args);
      case 'wc': return cmdWc(args);
      case 'ps': return cmdPs();
      case 'top': return line('top - 20:30:01 up 5 days, 1 user, load average: 0.08, 0.12, 0.09\nTasks: 120 total, 1 running, 119 sleeping\n%Cpu(s): 1.2 us, 0.4 sy, 98.4 id\nMiB Mem : 8000 total, 3200 free, 2100 used\n\n  PID USER  %CPU %MEM COMMAND\n  900 www-data 0.4 1.1 nginx\n    1 root    0.0 0.1 systemd');
      case 'kill': {
        const pid = args[0];
        if (!pid) return line('kill: нужен PID', 'err');
        if (pid === '1') return line('kill: (1) - Operation not permitted (это init, его нельзя убивать)', 'err');
        return line('(симуляция) процесс ' + pid + ' завершён сигналом SIGTERM', 'ok');
      }
      case 'systemctl': return cmdSystemctl(args);
      case 'journalctl': return cmdJournal(args);
      case 'ss': return cmdSs();
      case 'netstat': return cmdSs();
      case 'ip': return cmdIp(args);
      case 'ping': return cmdPing(args);
      case 'traceroute': return cmdTrace(args);
      case 'nslookup': case 'dig': return cmdDns(args);
      case 'curl': return cmdCurl(args);
      case 'ssh': {
        const target = args.filter(a => a[0] !== '-')[0] || 'student@server';
        return line('(симуляция) Connecting to ' + target + '...\nThe authenticity of host can not be established.\nECDSA key fingerprint is SHA256:...\nConnected. Добро пожаловать на учебный сервер!', 'ok');
      }
      case 'echo': return cmdEcho(trimmed);
      case 'sudo': return cmdSudo(input.replace(/^sudo\s+/, ''));
      case 'history': return history.forEach((h, i) => line(String(i + 1).padStart(4) + '  ' + h));
      case 'clear': outEl.innerHTML = ''; return;
      case 'date': return line(new Date().toString());
      case 'uname': return line(args.indexOf('-a') >= 0 ? 'Linux itc-lab 6.8.0-itc #1 SMP x86_64 GNU/Linux' : 'Linux');
      case 'free': return line('               total        used        free      shared  buff/cache   available\nMem:            8000        2100        3200          20        2700        5600\nSwap:           2048           0        2048');
      case 'man': {
        const map = {
          ls: 'ls — list directory contents. Ключи: -l подробно, -a скрытые, -h размеры, -R рекурсивно.',
          chmod: 'chmod — change file mode bits. Примеры: chmod 640 file, chmod u+x script.sh.',
          chown: 'chown — change file owner and group. Пример: sudo chown user:group file.',
          df: 'df — report file system disk space usage. Пример: df -h.',
          du: 'du — estimate file space usage. Пример: du -sh /var/log.',
          ss: 'ss — another utility to investigate sockets. Пример: ss -tulpn.',
          ssh: 'ssh — OpenSSH remote login client. Пример: ssh user@host.',
          grep: 'grep — print lines matching a pattern. Пример: grep -r "ошибка" /var/log.'
        };
        if (!args[0]) return line('Что вы хотите посмотреть? Пример: man ls', 'err');
        return line(map[args[0]] || 'Нет справки по ' + args[0] + ' в песочнице.');
      }
      default: return bad(cmd);
    }
  }

  /* ---------- задания ---------- */
  function renderTasks() {
    if (!taskEl) return;
    const doneList = (window.App.state.terminalTasks || []);
    taskEl.innerHTML = '<div class="card" style="margin-top:16px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">' +
        '<h3 style="font-size:15px">Задания <span class="muted" style="font-weight:400">(' + doneList.length + ' / ' + TASKS.length + ')</span></h3>' +
        '<span class="badge green">+40 XP за задание</span>' +
      '</div>' +
      '<div class="tasks">' +
        TASKS.map(t => '<div class="task ' + (doneList.includes(t.id) ? 'done' : '') + '">' +
          '<div class="t-check">✓</div>' +
          '<div class="t-txt">' + esc(t.text) +
            '<span class="t-hint">Подсказка: <code>' + esc(t.hint) + '</code></span>' +
          '</div>' +
        '</div>').join('') +
      '</div>' +
    '</div>';
  }

  function checkTasks() {
    const doneList = window.App.state.terminalTasks || [];
    let changed = false;
    TASKS.forEach(t => {
      if (!doneList.includes(t.id) && t.check()) {
        doneList.push(t.id);
        window.App.state.terminalTasks = doneList;
        window.App.addXp(40);
        window.App.logActivity('terminal', 'Терминал: ' + t.text, { task: t.id });
        window.App.toast('Задание выполнено: ' + t.text + ' (+40 XP)');
        changed = true;
      }
    });
    if (changed) {
      renderTasks();
    }
  }

  /* ---------- init ---------- */
  function welcome() {
    raw('<span class="ok">ITC Lab · учебная Linux-песочница</span>');
    line('Пользователь: student · хост: itc-lab · система: ITC Lab Linux 1.0');
    line('Это безопасная имитация сервера. Все команды выполняются только здесь.');
    line('');
    line('Введи help — список команд. Задания — под терминалом.', 'dim');
    line('');
  }

  function resetFS() {
    root = buildFS();
    cwd = '/home/student';
    history = [];
    hist = history;
    elevated = false;
    if (outEl) outEl.innerHTML = '';
    updatePrompt();
    welcome();
    line('Среда сброшена. Файлы и история очищены, выполненные задания сохранены.', 'warn');
    line('');
  }

  function init(host) {
    if (!host) return;
    host.innerHTML =
      '<div class="term-wrap">' +
        '<div class="term">' +
          '<div class="term-bar">' +
            '<span class="dots"><i></i><i></i><i></i></span>' +
            '<span class="term-title">student@itc-lab: ~</span>' +
            '<button class="term-reset" type="button" id="termReset">сбросить</button>' +
          '</div>' +
          '<div class="term-out" id="termOut"></div>' +
          '<div class="term-in-row">' +
            '<span class="ps1">student@itc-lab:<span class="path" id="termPath">~</span>$</span>' +
            '<input class="term-input" id="termInput" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Ввод команды">' +
          '</div>' +
        '</div>' +
        '<div class="term-hint">' +
          '<span><code>help</code> — команды</span>' +
          '<span><code>Tab</code> — автодополнение</span>' +
          '<span><code>↑</code>/<code>↓</code> — история</span>' +
          '<span><code>clear</code> — очистить</span>' +
        '</div>' +
        '<div id="termTasks"></div>' +
      '</div>';

    outEl = host.querySelector('#termOut');
    inputEl = host.querySelector('#termInput');
    pathEl = host.querySelector('#termPath');
    taskEl = host.querySelector('#termTasks');

    welcome();
    updatePrompt();
    renderTasks();
    inputEl.focus();
    host.querySelector('.term').addEventListener('click', e => {
      if (e.target.tagName !== 'BUTTON') inputEl.focus();
    });

    let hIndex = history.length;

    inputEl.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const val = inputEl.value;
        if (!val.trim()) return;
        inputEl.value = '';
        promptEcho(val);
        history.push(val);
        hIndex = history.length;
        try {
          execute(val);
        } catch (err) {
          line('Ошибка песочницы: ' + err.message, 'err');
        }
        checkTasks();
        updatePrompt();
        scroll();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (hIndex > 0) {
          hIndex--;
          inputEl.value = history[hIndex] || '';
          setTimeout(() => inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length), 0);
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (hIndex < history.length - 1) {
          hIndex++;
          inputEl.value = history[hIndex] || '';
        } else {
          hIndex = history.length;
          inputEl.value = '';
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const val = inputEl.value;
        if (!val.includes(' ')) {
          const matches = COMMANDS.filter(c => c.indexOf(val) === 0);
          if (matches.length === 1) inputEl.value = matches[0] + ' ';
          else if (matches.length > 1) line(matches.join('  '), 'dim');
        }
      } else if (e.key === 'l' && e.ctrlKey) {
        e.preventDefault();
        outEl.innerHTML = '';
      }
    });

    host.querySelector('#termReset').addEventListener('click', () => {
      if (!confirm('Сбросить файлы и историю песочницы? Выполненные задания останутся.')) return;
      resetFS();
      renderTasks();
      inputEl.focus();
    });
  }

  window.Terminal = { init: init, taskCount: TASKS.length };
})();
