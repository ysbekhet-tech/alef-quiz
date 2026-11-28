/* بنك الأسئلة — سؤال، صح/خطأ، عرض الإجابة، ثم زر انتقال يدوي */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const DATA = window.QUIZ_DATA || { subjects: [] };
  const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

  const state = { subject: null, list: [], index: 0, answers: {}, label: '' };

  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const chapterQuestions = chapter => chapter.questions || [];
  const subjectQuestions = subject => subject.chapters.flatMap(chapterQuestions);

  function renderSubjects() {
    $('#subjectGrid').innerHTML = DATA.subjects.map(subject => `
      <button class="subject-card ${subject.id}" type="button" data-id="${subject.id}">
        <span class="icon">${{ dev: '🧠', incl: '🤝', law: '⚖️' }[subject.id] || '📚'}</span>
        <strong>${subject.title}</strong>
        <small>${subject.desc}</small>
        <span class="count">${ar(subjectQuestions(subject).length)} سؤال</span>
      </button>`).join('');
    $$('.subject-card').forEach(btn => btn.addEventListener('click', () => {
      state.subject = DATA.subjects.find(s => s.id === btn.dataset.id);
      renderChapters();
    }));
  }

  function renderChapters() {
    const s = state.subject;
    $('#chaptersTitle').textContent = s.title;
    $('#chaptersDesc').textContent = 'اختار فصل، أو اعمل كل الأسئلة في مرة واحدة.';
    const all = subjectQuestions(s);
    $('#chapterGrid').innerHTML = `
      <button class="chapter-card all" type="button" data-all="1">
        <h3>كل الفصول</h3>
        <span class="chapter-count">${ar(all.length)} سؤال</span>
        <div class="chapter-foot"><span class="chapter-count">مراجعة شاملة</span><span class="primary-btn" style="pointer-events:none">ابدأ ←</span></div>
      </button>` +
      s.chapters.map(ch => {
        const qs = chapterQuestions(ch);
        return `<button class="chapter-card" type="button" data-chapter="${ch.id}">
          <h3>${ch.title}</h3>
          <span class="chapter-count">${ar(qs.length)} سؤال</span>
          <div class="chapter-foot"><span class="chapter-count">ابدأ من السؤال ${ar(qs[0].n)}</span><span class="primary-btn" style="pointer-events:none">ابدأ ←</span></div>
        </button>`;
      }).join('');

    $('[data-all]').addEventListener('click', () => begin(all, `كل الأسئلة — ${s.title}`));
    $$('[data-chapter]').forEach(btn => btn.addEventListener('click', () => {
      const ch = s.chapters.find(c => c.id === btn.dataset.chapter);
      begin(chapterQuestions(ch), ch.title);
    }));
    show('chapters');
  }

  function begin(list, label) {
    state.list = list;
    state.label = label;
    state.index = 0;
    state.answers = {};
    show('quiz');
    renderQuestion();
  }

  function updateScore() {
    const correct = state.list.filter((q, i) => state.answers[i] === q.answer).length;
    $('#score').textContent = ar(correct);
  }

  function showFeedback(q, chosen) {
    const ok = chosen === q.answer;
    const box = $('#feedback');
    box.hidden = false;
    box.className = `feedback ${ok ? 'ok' : 'no'}`;
    box.innerHTML = `
      <div class="feedback-head">${ok ? '✅ إجابة صحيحة!' : '❌ إجابة غير صحيحة'}</div>
      <div class="correct-line">الإجابة الصحيحة: <b>${q.answer ? 'صح' : 'خطأ'}</b></div>
      ${!ok && q.explain ? `<p class="explain">${q.explain}</p>` : ''}
      ${q.note ? `<p class="note">${q.note}</p>` : ''}`;
  }

  function renderQuestion() {
    const { list, index } = state;
    const q = list[index];
    $('#quizLabel').textContent = state.label;
    $('#progress').textContent = `${ar(index + 1)} من ${ar(list.length)}`;
    $('#progressFill').style.width = `${((index + 1) / list.length) * 100}%`;
    $('#qNumber').textContent = `السؤال ${ar(q.n)}`;
    $('#questionText').textContent = q.text;

    const answered = state.answers[index] !== undefined;
    $('#btnTrue').disabled = answered;
    $('#btnFalse').disabled = answered;
    $('#btnTrue').classList.toggle('picked', answered && state.answers[index] === true);
    $('#btnFalse').classList.toggle('picked', answered && state.answers[index] === false);
    $('#nextBtn').disabled = !answered;
    $('#nextBtn').textContent = index === list.length - 1 ? 'عرض النتيجة →' : 'السؤال التالي →';
    $('#prevBtn').disabled = index === 0;

    $('#feedback').hidden = true;
    if (answered) showFeedback(q, state.answers[index]);
    updateScore();
  }

  function choose(value) {
    const index = state.index;
    if (state.answers[index] !== undefined) return;
    state.answers[index] = value;
    $('#btnTrue').disabled = true;
    $('#btnFalse').disabled = true;
    $('#btnTrue').classList.toggle('picked', value === true);
    $('#btnFalse').classList.toggle('picked', value === false);
    $('#nextBtn').disabled = false;
    showFeedback(state.list[index], value);
    updateScore();
  }

  function next() {
    if (state.answers[state.index] === undefined) return;
    if (state.index < state.list.length - 1) {
      state.index++;
      renderQuestion();
    } else showResult();
  }

  function prev() {
    if (state.index === 0) return;
    state.index--;
    renderQuestion();
  }

  function showResult() {
    const wrong = [];
    let correct = 0;
    state.list.forEach((q, i) => {
      if (state.answers[i] === q.answer) correct++;
      else wrong.push({ q, i });
    });
    const total = state.list.length;
    $('#resultTitle').textContent = correct === total ? 'ممتاز! كل الإجابات صحيحة 🎉' : 'خلصت المراجعة';
    $('#resultScore').textContent = `${ar(correct)} من ${ar(total)}`;
    const answeredCount = Object.keys(state.answers).length;
    $('#resultDetails').textContent = `النسبة ${ar(Math.round((correct / total) * 100))}٪ — ${answeredCount === total ? 'أجبت على كل الأسئلة' : 'أجبت على ' + ar(answeredCount) + ' سؤال'}`;
    $('#wrongList').innerHTML = wrong.length ? `
      <h3>الأسئلة اللي احتاجت مراجعة (${ar(wrong.length)})</h3>
      <ul>${wrong.map(({ q, i }) => `
        <li><span>${ar(q.n)} — ${q.text}</span><button type="button" data-i="${i}">راجع</button></li>`).join('')}</ul>` : '';
    $('#reviewBtn').hidden = wrong.length === 0;
    $$('#wrongList button').forEach(btn => btn.addEventListener('click', () => {
      const i = Number(btn.dataset.i);
      state.index = i;
      show('quiz');
      renderQuestion();
    }));
    show('result');
  }

  /* أحداث */
  $('#btnTrue').addEventListener('click', () => choose(true));
  $('#btnFalse').addEventListener('click', () => choose(false));
  $('#nextBtn').addEventListener('click', next);
  $('#prevBtn').addEventListener('click', prev);
  $('#quizBack').addEventListener('click', () => { if (state.subject) renderChapters(); else show('home'); });
  $('#chaptersBack').addEventListener('click', () => show('home'));
  $('#resultHomeBtn').addEventListener('click', () => show('home'));
  $('#retryBtn').addEventListener('click', () => begin(state.list, state.label));
  $('#reviewBtn').addEventListener('click', () => {
    const wrong = state.list.filter((q, i) => state.answers[i] !== q.answer);
    begin(wrong, 'مراجعة الأخطاء');
  });

  document.addEventListener('keydown', e => {
    if (!$('#quiz').classList.contains('active')) return;
    if (state.answers[state.index] === undefined) {
      if (e.key === '1' || e.key === 'ص') choose(true);
      if (e.key === '2' || e.key === 'خ') choose(false);
    } else if (e.key === 'Enter' || e.key === 'ArrowLeft') {
      e.preventDefault();
      next();
    }
  });

  renderSubjects();
})();
