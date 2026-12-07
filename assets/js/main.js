/* ==========================================================================
   BODY RESET STUDIO — main.js
   ・ヘッダーの背景切り替え ・スマホメニュー ・スマホ固定ボタン
   ・スクロールでのフェードイン ・予約フォーム（見た目のみ）
   ========================================================================== */
(function () {
  'use strict';
  document.documentElement.classList.remove('no-js');

  var header = document.querySelector('.site-header');
  var fixedCta = document.querySelector('.fixed-cta');
  var reserve = document.getElementById('reserve');
  var menuBtn = document.querySelector('.menu-btn');
  var mobileNav = document.getElementById('mobileNav');
  var menuOpen = false;

  /* --- ヘッダー背景・スマホ固定ボタン --- */
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle('is-scrolled', y > 20 || menuOpen);
    if (fixedCta && reserve) {
      var nearForm = reserve.getBoundingClientRect().top < window.innerHeight;
      fixedCta.classList.toggle('is-shown', y > 500 && !nearForm);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* --- スマホメニュー --- */
  function setMenu(open) {
    // 閉じる前にメニュー内にフォーカスがあったか（閉じると中のリンクは操作できなくなるため）
    var focusWasInside = !open && mobileNav.contains(document.activeElement);
    menuOpen = open;
    mobileNav.classList.toggle('is-open', open);
    if (header) header.classList.toggle('is-menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    document.body.style.overflow = open ? 'hidden' : '';
    onScroll();
    if (focusWasInside) menuBtn.focus(); // フォーカスをハンバーガーボタンへ戻す
  }
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () { setMenu(!menuOpen); });
    mobileNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) setMenu(false); });
  }

  /* --- スクロールでフェードイン --- */
  var targets = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('is-visible'); });
  }

  /* --- 予約フォーム（送信処理なし。本番では action を設定して通常送信に） --- */
  var form = document.getElementById('reserveForm');
  var controlSelector = 'input, select, textarea';

  // 入力エラーの理由（欄の下に文章で表示し、読み上げソフトにも aria-describedby で伝える）
  function errorMessage(el) {
    var v = el.validity;
    if (el.type === 'checkbox') return 'ご予約には、プライバシーポリシーへの同意が必要です。';
    if (v.valueMissing) {
      return { name: 'お名前を入力してください。', email: 'メールアドレスを入力してください。', tel: '電話番号を入力してください。' }[el.name] || 'この項目を入力してください。';
    }
    if (v.typeMismatch && el.type === 'email') return 'メールアドレスの形式で入力してください（例：hanako@example.com）。';
    return el.validationMessage;
  }
  function setError(el, show) {
    var msg = el.id && document.getElementById(el.id + '-error');
    if (show) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
    if (msg) {
      msg.textContent = show ? errorMessage(el) : '';
      msg.hidden = !show;
    }
  }
  if (form) {
    // エラー表示中の欄は、入力に合わせて表示を更新する（正しくなれば消える）
    ['input', 'change'].forEach(function (type) {
      form.addEventListener(type, function (e) {
        var el = e.target;
        if (el.matches && el.matches(controlSelector) && el.getAttribute('aria-invalid') === 'true') {
          setError(el, !el.validity.valid);
        }
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        // 未入力・入力ミスの項目に印を付ける（読み上げソフトにも「無効」と伝わり、CSSで赤枠になる）
        var firstInvalid = null;
        form.querySelectorAll(controlSelector).forEach(function (el) {
          setError(el, !el.validity.valid);
          if (!el.validity.valid && !firstInvalid) firstInvalid = el;
        });
        // 最初の未入力・入力ミスの項目まで移動してフォーカスする（エラー理由は欄の下に表示済み）
        if (firstInvalid) {
          var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          firstInvalid.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          firstInvalid.focus({ preventScroll: true });
        }
        return;
      }
      // 成果計測：アクセス解析（GTM / GA4）に「体験予約」イベントを送る
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'trial_reservation', form_id: 'reserveForm' });
      var thanks = document.getElementById('formThanks');
      if (!thanks) return; // 完了メッセージがないページでは、フォームを消さずに終える
      form.hidden = true;
      thanks.hidden = false;
      thanks.focus(); // 読み上げソフト・キーボード利用者に完了メッセージを伝える
    });
    var date = document.getElementById('date');
    // 今日より前の日付を選べないようにする（toISOString は世界標準時のため使わず、端末の現地時刻で作る）
    if (date) {
      var now = new Date();
      var pad = function (n) { return String(n).padStart(2, '0'); };
      date.min = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    }
  }

  /* --- 直近の空き枠（サンプル）：選ぶと希望日・時間帯に入力される --- */
  // 本番では予約システムの空き状況を取得して表示する。ここでは「今日から何日後の何時」を固定のパターンで作る
  var slotBox = document.querySelector('.slots');
  var dateInput = document.getElementById('date');
  var timeSelect = document.getElementById('time');
  if (slotBox && dateInput && timeSelect) {
    var SAMPLE = [[1, '10:30'], [1, '19:00'], [2, '13:00'], [3, '18:30'], [4, '11:00'], [5, '15:30']];
    var WEEK = ['日', '月', '火', '水', '木', '金', '土'];
    var two = function (n) { return String(n).padStart(2, '0'); };
    var list = slotBox.querySelector('.slots__list');
    var timeRange = function (hhmm) { // 時刻を、時間帯の選択肢に合わせる
      var h = parseInt(hhmm, 10);
      return h < 13 ? '10:00〜13:00' : h < 17 ? '13:00〜17:00' : '17:00〜20:00';
    };
    SAMPLE.forEach(function (s) {
      var d = new Date();
      d.setDate(d.getDate() + s[0]);
      var iso = d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slot';
      btn.setAttribute('aria-pressed', 'false');
      btn.dataset.date = iso;
      btn.dataset.range = timeRange(s[1]);
      btn.innerHTML = '<span>' + (d.getMonth() + 1) + '/' + d.getDate() + '（' + WEEK[d.getDay()] + '）</span><span class="slot__time">' + s[1] + '〜</span>';
      list.appendChild(btn);
    });
    list.addEventListener('click', function (e) {
      var btn = e.target.closest('.slot');
      if (!btn) return;
      list.querySelectorAll('.slot').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      dateInput.value = btn.dataset.date;
      timeSelect.value = btn.dataset.range;
    });
    // 自分で日付・時間帯を変えたら、空き枠の選択は外す
    [dateInput, timeSelect].forEach(function (el) {
      el.addEventListener('change', function () {
        list.querySelectorAll('.slot').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      });
    });
    slotBox.hidden = false; // JS が動かない環境では、空き枠は出さずに通常の入力欄だけを見せる
  }

  /* --- LINE予約（ポートフォリオ用のダミー）：本番ではボタンを LINE のURLへのリンクに置き換える --- */
  var lineBtn = document.querySelector('.js-line-demo');
  var lineNote = document.getElementById('lineNote');
  if (lineBtn && lineNote) {
    lineBtn.addEventListener('click', function () {
      lineNote.textContent = 'このサイトはポートフォリオ用のため、LINE予約は準備中です。';
      lineNote.classList.add('is-demo');
    });
  }

  /* --- コピーライトの年 --- */
  var thisYear = String(new Date().getFullYear());
  document.querySelectorAll('.js-year').forEach(function (el) { el.textContent = thisYear; });
})();
