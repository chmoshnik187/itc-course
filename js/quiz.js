/* ============================================================
   Движок тестов
   ============================================================ */
(function () {
  'use strict';

  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function stripEmoji(s) {
    return String(s == null ? '' : s).replace(/\p{Extended_Pictographic}\uFE0F?/gu, '');
  }
  function fmt(s) {
    let out = esc(stripEmoji(s));
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    out = out.replace(/\n/g, '<br>');
    return out;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  class Quiz {
    constructor(host, questions, opts) {
      this.host = host;
      this.questions = questions || [];
      this.opts = Object.assign({
        title: 'Проверь себя',
        subtitle: '',
        instant: true,
        pass: 80,
        icon: '🎯',
        retry: true,
        onRetry: null,
        onFinish: null
      }, opts || {});
      this.i = 0;
      this.answers = [];
      this.selected = null;
      this.locked = false;
      this.finished = false;
      this.renderShell();
      if (!this.questions.length) {
        this.body.innerHTML = '<div class="empty">Нет вопросов</div>';
        return;
      }
      this.renderQuestion();
    }

    renderShell() {
      this.host.innerHTML =
        '<div class="quiz">' +
          '<div class="quiz-head">' +
            '<span class="qh-ico">' + this.opts.icon + '</span>' +
            '<h3>' + esc(this.opts.title) + '</h3>' +
            '<span class="qh-sub">' + (this.opts.subtitle || (this.questions.length + ' вопросов · порог ' + this.opts.pass + '%')) + '</span>' +
          '</div>' +
          '<div class="quiz-body"></div>' +
        '</div>';
      this.body = this.host.querySelector('.quiz-body');
    }

    renderQuestion() {
      const q = this.questions[this.i];
      const n = this.questions.length;
      const dots = this.questions.map((_, idx) => {
        let cls = '';
        const ans = this.answers[idx];
        if (ans) cls = ans.selected === ans.correct ? 'ok' : (ans.selected === -1 ? 'no' : 'no');
        if (idx === this.i) cls = 'cur';
        return '<i class="' + cls + '"></i>';
      }).join('');

      this.body.innerHTML =
        '<div class="q-top">' +
          '<span class="q-count">Вопрос ' + (this.i + 1) + ' из ' + n + '</span>' +
          '<span class="q-score">Правильно: <b>' + this.correctCount() + '</b></span>' +
        '</div>' +
        '<div class="q-text">' + fmt(q.q) + '</div>' +
        '<div class="options">' + q.a.map((a, idx) =>
          '<button class="opt" type="button" data-i="' + idx + '">' +
            '<span class="letter">' + (LETTERS[idx] || idx + 1) + '</span>' +
            '<span>' + fmt(a) + '</span>' +
          '</button>').join('') +
        '</div>' +
        '<div class="explain-slot"></div>' +
        '<div class="quiz-foot">' +
          '<div class="dots">' + dots + '</div>' +
          '<button class="btn btn-primary btn-sm" type="button" data-next disabled>' +
            (this.i === n - 1 ? 'Результат' : 'Далее') +
          '</button>' +
        '</div>';

      this.nextBtn = this.body.querySelector('[data-next]');
      this.explainSlot = this.body.querySelector('.explain-slot');
      this.body.querySelectorAll('.opt').forEach(btn => {
        btn.addEventListener('click', () => this.choose(Number(btn.dataset.i)));
      });
      this.nextBtn.addEventListener('click', () => this.next());
      this.selected = null;
      this.locked = false;
    }

    correctCount() {
      return this.answers.filter(a => a.selected === a.correct).length;
    }

    choose(idx) {
      if (this.locked || this.finished) return;
      const q = this.questions[this.i];
      this.selected = idx;
      const opts = this.body.querySelectorAll('.opt');

      if (this.opts.instant) {
        this.locked = true;
        const ok = idx === q.c;
        this.answers.push({ selected: idx, correct: q.c, q: q });
        opts.forEach((btn, n) => {
          btn.disabled = true;
          if (n === q.c) btn.classList.add('correct');
          else if (n === idx) btn.classList.add('wrong');
          else btn.classList.add('dim');
        });
        this.explainSlot.innerHTML =
          '<div class="explain ' + (ok ? 'ok' : 'bad') + '">' +
            '<b>' + (ok ? 'Верно. ' : 'Неверно. ') + '</b>' + fmt(q.e) +
            (ok ? '' : '<br><span class="muted">Правильный ответ: <b>' + esc(q.a[q.c]) + '</b></span>') +
          '</div>';
        this.nextBtn.disabled = false;
        this.nextBtn.focus();
        this.refreshDots();
      } else {
        opts.forEach((btn, n) => btn.classList.toggle('selected', n === idx));
        this.nextBtn.disabled = false;
      }
    }

    refreshDots() {
      const dots = this.body.querySelectorAll('.dots i');
      this.answers.forEach((a, idx) => {
        if (!dots[idx]) return;
        dots[idx].className = idx === this.i ? 'cur' : (a.selected === a.correct ? 'ok' : 'no');
      });
    }

    next() {
      if (this.finished) return;
      if (this.nextBtn && this.nextBtn.disabled) return;
      const q = this.questions[this.i];

      if (!this.opts.instant) {
        if (this.selected === null) return;
        this.answers.push({ selected: this.selected, correct: q.c, q: q });
        this.selected = null;
      }

      this.i++;
      if (this.i >= this.questions.length) {
        this.finish();
      } else {
        this.renderQuestion();
      }
    }

    finish() {
      if (this.finished) return;
      // Таймаут экзамена: текущий вопрос мог быть не подтверждён
      if (!this.opts.instant && this.selected !== null && this.i < this.questions.length && this.answers.length === this.i) {
        const q = this.questions[this.i];
        this.answers.push({ selected: this.selected, correct: q.c, q: q });
      }
      this.finished = true;
      const total = this.questions.length;
      const score = this.answers.filter(a => a.selected === a.correct).length;
      this.renderResult(score, total);
      if (typeof this.opts.onFinish === 'function') {
        this.opts.onFinish(score, total, this.answers);
      }
    }

    renderResult(score, total) {
      const pct = Math.round((score / total) * 100);
      const passed = pct >= this.opts.pass;
      let msg;
      if (pct >= 90) msg = 'Отлично! Тема усвоена уверенно.';
      else if (pct >= 80) msg = 'Хорошо, порог пройден. Закрепи ошибки.';
      else if (pct >= 60) msg = 'Неплохо, но слабые места лучше повторить.';
      else msg = 'Стоит вернуться к теории и пройти ещё раз.';

      const wrong = this.answers.filter(a => a.selected !== a.correct);
      const review = wrong.length ? (
        '<div class="review">' +
          '<div class="small muted" style="margin-bottom:2px">Разбор ошибок</div>' +
          wrong.map((a, n) => {
            const your = a.selected === -1 || a.selected == null ? 'нет ответа' : a.q.a[a.selected];
            return '<div class="review-item">' +
              '<b>' + (n + 1) + '. ' + esc(a.q.q) + '</b>' +
              'Твой ответ: ' + esc(your) + '<br>' +
              'Правильно: <b style="color:#6ee7b7">' + esc(a.q.a[a.q.c]) + '</b><br>' +
              '<span>' + esc(a.q.e) + '</span>' +
            '</div>';
          }).join('') +
        '</div>'
      ) : '<div class="review"><div class="review-item" style="background:rgba(52,211,153,.06);border-color:rgba(52,211,153,.2);color:#bbf7d0">Все ответы верные — отличная работа!</div></div>';

      this.body.innerHTML =
        '<div class="quiz-result">' +
          '<div class="qr-score">' + pct + '%</div>' +
          '<div class="qr-label">' + score + ' из ' + total + ' правильных · порог ' + this.opts.pass + '%</div>' +
          '<div class="qr-msg" style="color:' + (passed ? 'var(--green)' : 'var(--amber)') + '">' +
            (passed ? '✓ ' : '△ ') + msg +
          '</div>' +
          '<div class="qr-actions">' +
            (this.opts.retry ? '<button class="btn btn-primary btn-sm" type="button" data-retry>Пройти ещё раз</button>' : '') +
          '</div>' +
          review +
        '</div>';

      const retry = this.body.querySelector('[data-retry]');
      if (retry) retry.addEventListener('click', () => {
        if (typeof this.opts.onRetry === 'function') {
          this.opts.onRetry();
          return;
        }
        this.host.innerHTML = '';
        new Quiz(this.host, this.questions, this.opts);
      });
    }
  }

  window.Quiz = Quiz;
  window.QuizUtil = { esc: esc, fmt: fmt, shuffle: shuffle };
})();
