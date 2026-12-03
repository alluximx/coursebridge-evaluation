'use strict';

const key = 'alluxi-coursebridge-27-04-v1';
const initial = () => ({
  lessons: [
    { id: 'patterns', title: 'Find the pattern', group: 'primary', due: '2027-08-20', instruction: 'Circle, square, circle, square. Type the name of the next shape.' },
    { id: 'compare', title: 'Compare two patterns', group: 'upper', due: '2027-08-20', instruction: 'Describe one way that the patterns 2, 4, 6 and 3, 6, 9 are alike and one way they differ.' },
    { id: 'observations', title: 'Explain an observation', group: 'middle', due: '2027-08-23', instruction: 'Record an observation outdoors. Provide one detail that supports your explanation.' },
    { id: 'water', title: 'Water use field notes', group: 'secondary', due: '2027-08-21', instruction: 'Observe water use away from the screen. Submit a short observation and explain one way to conserve water.' }
  ],
  attempts: [],
  roster: [],
});
const workspace = document.querySelector('#workspace');
const main = document.querySelector('#main');
const status = document.querySelector('#status');
let role = 'teacher';
let state = initial();
try { state = JSON.parse(localStorage.getItem(key)) ?? state; } catch { /* Use the initial state. */ }
for (const lesson of initial().lessons) {
  const existing = state.lessons.find(item => item.id === lesson.id);
  if (!existing) state.lessons.push(lesson);
  else if (lesson.id === 'patterns') existing.instruction = lesson.instruction;
}

const escapeMarkup = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));
const gradeBands = {
  primary: 'Grades K–2',
  upper: 'Grades 3–5',
  middle: 'Grades 6–8',
  secondary: 'Grades 9–12',
};
const formatDate = date => new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium', timeZone: 'UTC',
}).format(new Date(date + 'T12:00:00Z'));
const latest = lesson => state.attempts.filter(attempt => attempt.lesson === lesson.id).at(-1);
const lessonStatus = lesson => {
  const attempt = latest(lesson);
  if (!attempt) return 'Ready to start';
  if (attempt.feedback) return 'Feedback available';
  return 'Submitted for review';
};

function save(message) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    message += ' Browser storage is unavailable. Changes last until reload.';
  }
  render();
  main.focus();
  status.textContent = message;
}

function studentView() {
  const primary = role === 'primary';
  const lessons = state.lessons.filter(lesson => lesson.group === role);
  lessons.sort((first, second) => first.due.localeCompare(second.due));
  const cards = lessons.map(lesson => {
    const previous = state.attempts.filter(attempt => attempt.lesson === lesson.id);
    const released = previous.filter(attempt => attempt.feedback).at(-1);
    return `<article class="card"><h3>${escapeMarkup(lesson.title)}</h3>
      <p>${escapeMarkup(lesson.instruction)}</p>
      <p>Due ${formatDate(lesson.due)} · ${lessonStatus(lesson)}</p>
      ${released ? `<p><strong>Last released feedback</strong> ${escapeMarkup(released.feedback)} · Score ${released.score}/10</p>` : ''}
      <form data-action="submit" data-id="${lesson.id}">
        <label for="work-${lesson.id}">Your work</label>
        <textarea id="work-${lesson.id}" name="answer" required maxlength="600"></textarea>
        <button class="primary-action" type="submit">${previous.length ? 'Send another attempt' : 'Send to teacher'}</button>
      </form>
      ${previous.length ? `<details><summary>Previous attempts (${previous.length})</summary><ol>${previous.map(item => `<li>${escapeMarkup(item.answer)}</li>`).join('')}</ol></details>` : ''}
      </article>`;
  }).join('');
  const heading = { primary: 'My learning today', upper: 'My assignment checklist', middle: 'My classwork', secondary: 'My course planner' };
  return `<h1>${heading[role]}</h1>
    <p>${primary ? 'Choose a task. Read the instructions and send your work to your teacher.' : 'Review your work by due date, check feedback, and revise your submissions.'}</p>
    <section class="${primary ? 'primary-view' : ''}"><h2>${primary ? 'Choose a task' : 'Upcoming and submitted work'}</h2><div class="tiles">${cards}</div></section>`;
}

function teacherView() {
  const groupOptions = Object.entries(gradeBands).map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
  const reviews = state.attempts.map((attempt, i) => {
    const lesson = state.lessons.find(item => item.id === attempt.lesson);
    return `<article class="card"><h3>${escapeMarkup(lesson.title)} · attempt ${i + 1}</h3>
      <p>${escapeMarkup(attempt.answer)}</p>
      <form data-action="feedback" data-id="${i}">
        <label for="feedback-${i}">Feedback for student</label>
        <textarea id="feedback-${i}" name="feedback" maxlength="500" required>${escapeMarkup(attempt.feedback ?? '')}</textarea>
        <label for="score-${i}">Score out of 10</label>
        <input id="score-${i}" name="score" type="number" min="0" max="10" value="${attempt.score ?? ''}" required>
        <button type="submit" class="primary-action">Return feedback</button>
      </form></article>`;
  }).join('');
  return `<h1>Teacher studio</h1>
    <section><h2>Publish a differentiated task</h2>
      <form data-action="publish">
        <label for="title">Task title</label><input id="title" name="title" required maxlength="80">
        <label for="group">Learner group</label><select id="group" name="group">${groupOptions}</select>
        <label for="due">Due date</label><input id="due" name="due" type="date" required value="2027-08-23">
        <label for="instruction">Directions</label><textarea id="instruction" name="instruction" required maxlength="500"></textarea>
        <button class="primary-action" type="submit">Publish task</button>
      </form>
    </section>
    <section><h2>Work and feedback</h2>${reviews || '<p>No submissions yet. Switch to a learner role to submit work.</p>'}</section>`;
}

function guardianView() {
  const cards = state.lessons.filter(lesson => lesson.group === 'primary').map(lesson => {
    const attempt = state.attempts.filter(item => item.lesson === lesson.id && item.feedback).at(-1);
    return `<article class="card"><h3>${escapeMarkup(lesson.title)}</h3>
      <dl><dt>Due</dt><dd>${formatDate(lesson.due)}</dd><dt>Progress</dt><dd>${lessonStatus(lesson)}</dd>
      ${attempt?.feedback ? `<dt>Teacher feedback</dt><dd>${escapeMarkup(attempt.feedback)}</dd><dt>Score</dt><dd>${attempt.score}/10</dd>` : ''}</dl></article>`;
  }).join('');
  return `<h1>Family overview</h1><p>Fictional linked learner · Grades K–2</p>
    <section><h2>Assignments and progress</h2><div class="tiles">${cards}</div></section>`;
}

function adminView() {
  const records = state.roster.length ? `<ul>${state.roster.map(record => `<li>${escapeMarkup(record.sourcedId)} · ${escapeMarkup(record.title)}</li>`).join('')}</ul>` : '<p>No roster fixture staged.</p>';
  const graded = state.attempts.filter(attempt => attempt.feedback).length;
  const reports = Object.entries(gradeBands).map(([group, label]) => {
    const lessons = state.lessons.filter(lesson => lesson.group === group);
    const submitted = lessons.map(latest).filter(Boolean);
    const scored = submitted.filter(attempt => attempt.feedback);
    const mean = scored.length
      ? (scored.reduce((total, attempt) => total + attempt.score, 0) / scored.length).toFixed(1) + ' / 10'
      : 'No grades';
    return `<tr><th scope="row">${label}</th><td>${lessons.length}</td><td>${submitted.length}</td><td>${scored.length}</td><td>${mean}</td></tr>`;
  }).join('');
  return `<h1>District administrator</h1>
    <section><h2>Roster staging</h2><p>Validate a fictional OneRoster class fixture. Staging is local. There is no connection to a District tenant.</p>
      <form data-action="roster"><label for="fixture">Synthetic class records (JSON)</label>
        <textarea id="fixture" name="fixture" maxlength="2500" required>[{"sourcedId":"demo-001","title":"Grade 2 Science"},{"sourcedId":"demo-002","title":"Grade 10 Environmental Science"}]</textarea>
        <button class="primary-action" type="submit">Validate and stage</button></form>
      <h3>Staged classes</h3>${records}</section>
    <section><h2>Grade review</h2><p>${graded} graded ${graded === 1 ? 'attempt' : 'attempts'} available for review.</p>
      <button type="button" id="grade-preview">Show synthetic grade payload</button>
      <output id="grade-result" aria-live="polite"></output>
    </section>
    <section><h2>Learning activity by grade band</h2>
      <p>Counts cover the latest attempt per fictional assignment. Mean score excludes ungraded work.</p>
      <table><caption>Fictional assignment activity</caption>
        <thead><tr><th scope="col">Grade band</th><th scope="col">Assigned</th><th scope="col">Submitted</th><th scope="col">Graded</th><th scope="col">Mean</th></tr></thead>
        <tbody>${reports}</tbody></table>
    </section>`;
}

function render() {
  document.querySelectorAll('[data-role]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.role === role));
  });
  const views = { teacher: teacherView, guardian: guardianView, admin: adminView };
  const view = views[role] ?? studentView;
  workspace.innerHTML = view();
}

document.querySelector('nav').addEventListener('click', event => {
  if (!event.target.matches('[data-role]')) return;
  role = event.target.dataset.role;
  render();
  status.textContent = '';
  main.focus();
});

workspace.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const fields = Object.fromEntries(new FormData(form));
  const id = form.dataset.id;
  for (const value of Object.values(fields)) {
    if (typeof value === 'string' && !value.trim()) {
      status.textContent = 'Enter text before continuing.';
      return;
    }
  }
  switch (form.dataset.action) {
    case 'publish':
      state.lessons.push({ id: crypto.randomUUID(), ...fields });
      save('Task published to the selected learner group.');
      break;
    case 'submit':
      state.attempts.push({ lesson: id, answer: fields.answer.trim(), submitted: new Date().toISOString() });
      save('Work sent. Your earlier attempts are saved.');
      break;
    case 'feedback':
      state.attempts[Number(id)].feedback = fields.feedback.trim();
      state.attempts[Number(id)].score = Number(fields.score);
      save('Feedback and score returned to the learner.');
      break;
    case 'roster': {
      let records;
      try { records = JSON.parse(fields.fixture); } catch { records = null; }
      if (!Array.isArray(records) || !records.length || records.some(record => (
        !record || typeof record.sourcedId !== 'string' || !/^demo-[a-z0-9-]{1,24}$/i.test(record.sourcedId)
        || typeof record.title !== 'string' || !record.title.trim() || record.title.length > 80
      )) || new Set(records.map(record => record.sourcedId)).size !== records.length) {
        status.textContent = 'Provide a valid class list with unique demo IDs and titles. Previously staged records were kept.';
        return;
      }
      state.roster = records.map(({ sourcedId, title }) => ({ sourcedId, title }));
      save(`${state.roster.length} synthetic classes staged for review.`);
      break;
    }
  }
});
workspace.addEventListener('click', event => {
  if (event.target.id !== 'grade-preview') return;
  const payload = state.lessons.flatMap(lesson => {
    const attempt = latest(lesson);
    return attempt?.feedback ? [{ assignmentTitle: lesson.title, score: attempt.score, max: 10 }] : [];
  });
  document.querySelector('#grade-result').textContent = payload.length
    ? JSON.stringify(payload, null, 2) : 'No latest graded attempt to preview.';
});
document.querySelector('#reset').addEventListener('click', () => {
  state = initial();
  role = 'teacher';
  save('Demo data reset.');
});
render();
