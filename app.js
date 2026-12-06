'use strict';

/* ==========================================================================
   LEVEL UP — dashboard interactions
   A small, dependency-free layer on top of the static interface.
   ========================================================================== */

const DAILY_GOAL = 5;
const RING_CIRCUMFERENCE = 2 * Math.PI * 58;
const STORAGE_KEY = 'levelup.habits.v1';
const HABIT_STATUSES = ['active', 'paused', 'archived'];
const HABIT_VIEWS = ['today', 'paused', 'archived'];

const categories = {
  wellness: { label: 'Wellness', icon: 'sun', tone: 'tone-sage' },
  focus: { label: 'Focus', icon: 'target', tone: 'tone-blue' },
  growth: { label: 'Growth', icon: 'book', tone: 'tone-sand' },
  health: { label: 'Health', icon: 'droplet', tone: 'tone-mint' },
  mindful: { label: 'Mindful', icon: 'leaf', tone: 'tone-peach' },
  sleep: { label: 'Sleep', icon: 'moon', tone: 'tone-lilac' }
};

const frequencies = {
  daily: { label: 'Every day', short: 'Daily' },
  weekdays: { label: 'Weekdays', short: 'Weekdays' },
  weekends: { label: 'Weekends', short: 'Weekends' }
};

const motivations = [
  {
    quote: 'The secret isn’t doing more. It’s repeating the small things that matter.',
    note: 'One more good choice today is one more vote for the person you’re becoming.'
  },
  {
    quote: 'You don’t have to be extreme. You just have to be consistent.',
    note: 'A little progress, repeated, becomes impossible to ignore.'
  },
  {
    quote: 'Future you is built by what you do in the next five minutes.',
    note: 'Close the app, sip the water, start the walk. Small wins are still wins.'
  }
];

const previousWeekValues = [83, 100, 67, 83, 50, 67];
const previousWeekAverage = 62;

const elements = {
  currentDate: document.querySelector('#current-date'),
  weekNumber: document.querySelector('#week-number'),
  greeting: document.querySelector('#greeting'),
  habitList: document.querySelector('#habit-list'),
  habitsTitle: document.querySelector('#habits-title'),
  habitCount: document.querySelector('#habit-count'),
  navHabitCount: document.querySelector('#nav-habit-count'),
  habitsNote: document.querySelector('#habits-note'),
  habitViews: document.querySelector('#habit-views'),
  progressHeading: document.querySelector('#daily-progress-title'),
  progressMessage: document.querySelector('#progress-message'),
  progressPercent: document.querySelector('#progress-percent'),
  completionRing: document.querySelector('#completion-ring'),
  ringFill: document.querySelector('#ring-fill'),
  goalCompleted: document.querySelector('#goal-completed'),
  goalTarget: document.querySelector('#goal-target'),
  goalFill: document.querySelector('#goal-fill'),
  goalTrack: document.querySelector('#goal-track'),
  weekChart: document.querySelector('#week-chart'),
  weekAverage: document.querySelector('#week-average'),
  bestDay: document.querySelector('#best-day'),
  weeklySummary: document.querySelector('#weekly-summary'),
  weeklyTrend: document.querySelector('#weekly-trend'),
  motivationBody: document.querySelector('.motivation-body'),
  motivationQuote: document.querySelector('#motivation-quote'),
  motivationNote: document.querySelector('#motivation-note'),
  motivationRefresh: document.querySelector('#refresh-motivation'),
  habitDialog: document.querySelector('#habit-dialog'),
  habitForm: document.querySelector('#habit-form'),
  habitDialogEyebrow: document.querySelector('#habit-dialog-eyebrow'),
  habitDialogTitle: document.querySelector('#habit-dialog-title'),
  habitDialogSubtitle: document.querySelector('#habit-dialog-subtitle'),
  habitSubmit: document.querySelector('#habit-submit'),
  habitSubmitLabel: document.querySelector('#habit-submit-label'),
  habitName: document.querySelector('#habit-name'),
  habitCategory: document.querySelector('#habit-category'),
  habitFrequency: document.querySelector('#habit-frequency'),
  habitTime: document.querySelector('#habit-time'),
  habitDescription: document.querySelector('#habit-description'),
  openHabitDialog: document.querySelector('#open-habit-dialog'),
  closeHabitDialog: document.querySelector('#close-habit-dialog'),
  cancelHabitDialog: document.querySelector('#cancel-habit-dialog'),
  habitMenu: document.querySelector('#habit-menu'),
  confirmDialog: document.querySelector('#confirm-dialog'),
  confirmMessage: document.querySelector('#confirm-message'),
  confirmDelete: document.querySelector('#confirm-delete'),
  cancelDelete: document.querySelector('#cancel-delete'),
  toastRegion: document.querySelector('#toast-region'),
  liveRegion: document.querySelector('#live-region')
};

let habits = [];
let currentView = 'today';
let editingHabitId = null;
let pendingDeleteId = null;
let activeMenuButton = null;
let motivationIndex = 0;
let toastTimer;
let toastRemoveTimer;

const icon = (name, className = '') =>
  `<svg class="icon ${className}" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;

const escapeHTML = (value) =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return entities[character];
  });

function formatDate(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).formatToParts(date);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.weekday}, ${values.day} ${values.month}`;
}

function getLocalISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayKey() {
  return getLocalISODate(new Date());
}

function getISOWeek(date) {
  const workingDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = workingDate.getUTCDay() || 7;
  workingDate.setUTCDate(workingDate.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(workingDate.getUTCFullYear(), 0, 1));
  return Math.ceil(((workingDate - yearStart) / 86400000 + 1) / 7);
}

function formatTime(value) {
  if (!value) return 'Anytime';
  if (!/^\d{1,2}:\d{2}$/.test(value)) return value;

  const [hours, minutes] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

function defaultHabits() {
  const today = getTodayKey();
  const todayOrNothing = (completed) => (completed ? { [today]: true } : {});

  return [
    {
      id: 'morning-movement',
      title: 'Morning movement',
      detail: '20 min stretch & run',
      category: 'wellness',
      icon: 'activity',
      time: '07:00',
      streak: 14,
      status: 'active',
      frequency: 'daily',
      createdAt: Date.now(),
      history: todayOrNothing(true)
    },
    {
      id: 'deep-work',
      title: 'Deep work sprint',
      detail: '90 minutes, phone away',
      category: 'focus',
      icon: 'target',
      time: '09:30',
      streak: 9,
      status: 'active',
      frequency: 'daily',
      createdAt: Date.now(),
      history: todayOrNothing(true)
    },
    {
      id: 'read-20-pages',
      title: 'Read 20 pages',
      detail: 'Atomic Habits',
      category: 'growth',
      icon: 'book',
      time: '13:00',
      streak: 21,
      status: 'active',
      frequency: 'daily',
      createdAt: Date.now(),
      history: todayOrNothing(true)
    },
    {
      id: 'drink-water',
      title: 'Drink 2L water',
      detail: 'Eight glasses, sip by sip',
      category: 'health',
      icon: 'droplet',
      time: '',
      streak: 6,
      status: 'active',
      frequency: 'daily',
      createdAt: Date.now(),
      history: todayOrNothing(true)
    },
    {
      id: 'evening-walk',
      title: 'Evening walk',
      detail: '30 min, headphones off',
      category: 'mindful',
      icon: 'sun',
      time: '18:30',
      streak: 11,
      status: 'active',
      frequency: 'daily',
      createdAt: Date.now(),
      history: todayOrNothing(false)
    },
    {
      id: 'lights-out',
      title: 'Lights out by 11',
      detail: 'Screens off, wind down',
      category: 'sleep',
      icon: 'moon',
      time: '22:30',
      streak: 4,
      status: 'active',
      frequency: 'daily',
      createdAt: Date.now(),
      history: todayOrNothing(false)
    }
  ];
}

function sanitizeHabit(habit) {
  if (!habit || typeof habit !== 'object') return null;

  const title = typeof habit.title === 'string' ? habit.title.trim() : '';
  if (!title) return null;

  const category = categories[habit.category] ? habit.category : 'wellness';
  const status = HABIT_STATUSES.includes(habit.status) ? habit.status : 'active';
  const frequency = frequencies[habit.frequency] ? habit.frequency : 'daily';
  const history = {};

  if (habit.history && typeof habit.history === 'object') {
    Object.keys(habit.history).forEach((date) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && habit.history[date]) {
        history[date] = true;
      }
    });
  }

  const streakValue = Number(habit.streak);

  return {
    id: typeof habit.id === 'string' && habit.id ? habit.id : `habit-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    title: title.slice(0, 60),
    detail: typeof habit.detail === 'string' ? habit.detail.slice(0, 80) : '',
    category,
    icon: typeof habit.icon === 'string' && habit.icon ? habit.icon : categories[category].icon,
    time: typeof habit.time === 'string' ? habit.time : '',
    streak: Number.isFinite(streakValue) ? Math.max(0, Math.floor(streakValue)) : 0,
    status,
    frequency,
    createdAt: Number.isFinite(habit.createdAt) ? habit.createdAt : Date.now(),
    history
  };
}

function loadHabits() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultHabits();

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultHabits();

    const sanitized = parsed.map(sanitizeHabit).filter(Boolean);
    if (parsed.length > 0 && sanitized.length === 0) return defaultHabits();

    return sanitized;
  } catch (error) {
    return defaultHabits();
  }
}

function saveHabits() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  } catch (error) {
    showToast('Your browser could not save changes this time.');
  }
}

function isScheduledOn(habit, date) {
  const day = date.getDay();
  if (habit.frequency === 'weekdays') return day >= 1 && day <= 5;
  if (habit.frequency === 'weekends') return day === 0 || day === 6;
  return true;
}

function isScheduledToday(habit) {
  if (getLocalISODate(new Date(habit.createdAt)) === getTodayKey()) return true;
  return isScheduledOn(habit, new Date());
}

function isCompletedToday(habit) {
  return Boolean(habit.history && habit.history[getTodayKey()]);
}

function getTodayHabits() {
  return habits.filter((habit) => habit.status === 'active' && isScheduledToday(habit));
}

function getViewHabits() {
  if (currentView === 'paused') return habits.filter((habit) => habit.status === 'paused');
  if (currentView === 'archived') return habits.filter((habit) => habit.status === 'archived');
  return getTodayHabits();
}

function setupDateAndGreeting() {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  elements.currentDate.textContent = formatDate(now);
  elements.currentDate.dateTime = getLocalISODate(now);
  elements.weekNumber.textContent = `Week ${getISOWeek(now)}`;
  elements.greeting.textContent = greeting;
}

function renderHabitRow(habit, index) {
  const category = categories[habit.category] || categories.wellness;
  const isTodayView = currentView === 'today';
  const completed = isTodayView && isCompletedToday(habit);
  const statusClass = habit.status !== 'active' ? ` is-${habit.status}` : '';

  const streakMarkup =
    habit.streak > 0
      ? `<span class="habit-streak">
          ${icon('flame')}
          <span class="sr-only">${habit.streak} day streak</span>
          <span aria-hidden="true">${habit.streak}</span>
        </span>`
      : '<span class="habit-new">New</span>';

  const checkMarkup = isTodayView
    ? `<label class="habit-check">
        <input type="checkbox" data-habit-toggle ${completed ? 'checked' : ''} aria-label="${escapeHTML(habit.title)}">
        <span class="habit-check-ui" aria-hidden="true">${icon('check')}</span>
      </label>`
    : `<span class="habit-status-mark is-${habit.status}" aria-hidden="true">
        ${icon(habit.status === 'paused' ? 'pause' : 'archive')}
      </span>`;

  const tailMarkup = isTodayView
    ? `<span class="habit-time">
        ${icon('clock')}
        <span>${escapeHTML(formatTime(habit.time))}</span>
      </span>
      ${streakMarkup}`
    : `<span class="habit-state is-${habit.status}">${habit.status === 'paused' ? 'Paused' : 'Archived'}</span>`;

  const detailParts = [`<span class="habit-category">${escapeHTML(category.label)}</span>`];
  if (habit.detail) {
    detailParts.push(
      `<span class="detail-divider" aria-hidden="true">·</span><span>${escapeHTML(habit.detail)}</span>`
    );
  }

  return `
    <li class="habit-row${completed ? ' is-complete' : ''}${statusClass}" data-habit-id="${escapeHTML(habit.id)}" style="--row-delay: ${Math.min(index * 32, 220)}ms">
      ${checkMarkup}
      <span class="habit-icon ${category.tone}" aria-hidden="true">
        ${icon(habit.icon || category.icon)}
      </span>
      <div class="habit-info">
        <h3 class="habit-title">${escapeHTML(habit.title)}</h3>
        <p class="habit-detail">${detailParts.join('')}</p>
      </div>
      <div class="habit-tail">
        ${tailMarkup}
        <button class="habit-manage" type="button" data-manage="${escapeHTML(habit.id)}" aria-haspopup="menu" aria-expanded="false" aria-label="Manage ${escapeHTML(habit.title)}">
          ${icon('more')}
        </button>
      </div>
    </li>
  `;
}

function getEmptyState() {
  const copy = {
    today: {
      iconName: 'habits',
      title: 'Nothing scheduled today',
      text: 'Add a habit, or resume a paused one, to get started.'
    },
    paused: {
      iconName: 'pause',
      title: 'No paused habits',
      text: 'Paused habits take a break without losing their history.'
    },
    archived: {
      iconName: 'archive',
      title: 'No archived habits',
      text: 'Habits you archive will be kept here with their history intact.'
    }
  }[currentView];

  return `
    <li class="habit-empty">
      <span class="habit-empty-icon" aria-hidden="true">${icon(copy.iconName)}</span>
      <div>
        <strong>${copy.title}</strong>
        <p>${copy.text}</p>
      </div>
    </li>
  `;
}

function renderHabits() {
  const visibleHabits = getViewHabits();
  const labels = {
    today: "Today's habit checklist",
    paused: 'Paused habits',
    archived: 'Archived habits'
  };

  elements.habitList.setAttribute('aria-label', labels[currentView]);

  if (!visibleHabits.length) {
    elements.habitList.innerHTML = getEmptyState();
    return;
  }

  elements.habitList.innerHTML = visibleHabits.map(renderHabitRow).join('');
}

function updateViewTabs() {
  const counts = {
    today: getTodayHabits().length,
    paused: habits.filter((habit) => habit.status === 'paused').length,
    archived: habits.filter((habit) => habit.status === 'archived').length
  };

  elements.habitViews.querySelectorAll('[data-view]').forEach((button) => {
    const view = button.dataset.view;
    const isActive = view === currentView;

    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-selected', String(isActive));

    const count = button.querySelector('[data-view-count]');
    if (count) count.textContent = counts[view] ?? 0;
  });

  const titles = {
    today: "Today's habits",
    paused: 'Paused habits',
    archived: 'Archived habits'
  };

  elements.habitsTitle.textContent = titles[currentView];

  if (currentView === 'today') {
    const completed = getTodayHabits().filter((habit) => isCompletedToday(habit)).length;
    elements.habitCount.textContent = `${completed} of ${counts.today} done`;
    elements.habitsNote.textContent = getHabitsNote(completed, counts.today);
  } else {
    elements.habitCount.textContent = `${counts[currentView]} ${currentView}`;
    elements.habitsNote.textContent =
      currentView === 'paused'
        ? 'Paused habits rest without losing their history. Resume one whenever you’re ready.'
        : 'Archived habits are kept here with their history. Restore one to bring it back.';
  }
}

function getProgressMessage(completed, total) {
  if (total === 0) {
    return {
      heading: 'A fresh page.',
      message: 'No habits scheduled today. Add one whenever you’re ready.'
    };
  }

  if (completed === total) {
    return {
      heading: 'A perfect day.',
      message: `${total} of ${total} habits complete. You showed up for every part of your day.`
    };
  }

  if (completed >= DAILY_GOAL) {
    return {
      heading: 'Daily goal reached.',
      message: `${completed} of ${total} habits complete. Everything else is a bonus.`
    };
  }

  const remaining = Math.max(DAILY_GOAL - completed, 0);

  if (completed === 0) {
    return {
      heading: 'A fresh start.',
      message: `0 of ${total} habits complete. Begin with the smallest one.`
    };
  }

  return {
    heading: 'You’re building momentum.',
    message: `${completed} of ${total} habits complete. ${remaining === 1 ? 'One more win' : `${remaining} more wins`} to hit your daily goal.`
  };
}

function getHabitsNote(completed, total) {
  if (total === 0) {
    return 'No habits are scheduled today. Add one or resume a paused habit.';
  }

  if (completed === total) {
    return 'Every habit checked. Take a moment to feel proud of that.';
  }

  if (completed === 0) {
    return 'No rush. Start with the easiest win on the list.';
  }

  const remaining = total - completed;

  if (remaining === 1) {
    const remainingHabit = getTodayHabits().find((habit) => !isCompletedToday(habit));
    return `${remainingHabit ? remainingHabit.title : 'One habit'} is the last one. Finish strong.`;
  }

  return `${remaining} small wins left. You’re doing better than you think.`;
}

function renderWeeklyProgress(todayPercentage) {
  const today = new Date();
  const values = [...previousWeekValues, todayPercentage];
  const average = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  const trend = average - previousWeekAverage;

  const weekData = values.map((value, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const isToday = index === values.length - 1;

    return {
      date,
      value,
      isToday,
      shortLabel: new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(date),
      fullLabel: new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
      }).format(date)
    };
  });

  elements.weekChart.innerHTML = weekData
    .map(
      ({ value, isToday, shortLabel, fullLabel }) => `
        <li class="week-day${isToday ? ' is-today' : ''}">
          <span class="sr-only">${fullLabel}${isToday ? ', today' : ''}: ${value} percent complete</span>
          <span class="bar-value" aria-hidden="true">${value}%</span>
          <div class="bar-track" aria-hidden="true">
            <span class="bar-fill" style="--value: ${value}%"></span>
          </div>
          <span class="bar-day" aria-hidden="true">
            ${isToday ? 'Today' : shortLabel}
          </span>
        </li>
      `
    )
    .join('');

  elements.weekChart.setAttribute(
    'aria-label',
    `Habit completion over the last seven days, averaging ${average} percent`
  );

  elements.weekAverage.textContent = `${average}%`;

  const bestIndex = values.reduce(
    (best, value, index) => (value >= values[best] ? index : best),
    0
  );
  elements.bestDay.textContent = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(
    weekData[bestIndex].date
  );

  const trendCopy =
    trend === 0
      ? 'matching last week'
      : `${trend > 0 ? 'up' : 'down'} ${Math.abs(trend)}% from last week`;
  elements.weeklySummary.textContent = `A ${average}% weekly average — ${trendCopy}.`;

  const trendPill = elements.weeklyTrend.querySelector('span');
  trendPill.textContent = `${trend >= 0 ? '+' : ''}${trend}%`;
  elements.weeklyTrend.setAttribute(
    'aria-label',
    `${trend >= 0 ? 'Up' : 'Down'} ${Math.abs(trend)} percent versus last week`
  );

  elements.weekChart.querySelectorAll('.bar-fill').forEach((bar) => {
    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animation = '';
  });
}

function updateDashboard() {
  const todayHabits = getTodayHabits();
  const completed = todayHabits.filter((habit) => isCompletedToday(habit)).length;
  const total = todayHabits.length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const goalProgress = Math.min(100, Math.round((completed / DAILY_GOAL) * 100));
  const copy = getProgressMessage(completed, total);

  elements.progressPercent.textContent = percent;
  elements.completionRing.setAttribute('aria-valuenow', percent);
  elements.ringFill.style.strokeDashoffset = `${RING_CIRCUMFERENCE * (1 - percent / 100)}`;

  elements.progressHeading.textContent = copy.heading;
  elements.progressMessage.textContent = copy.message;

  elements.navHabitCount.textContent = total;

  elements.goalCompleted.textContent = Math.min(completed, DAILY_GOAL);
  elements.goalTarget.textContent = DAILY_GOAL;
  elements.goalFill.style.width = `${goalProgress}%`;
  elements.goalTrack.setAttribute('aria-valuenow', goalProgress);

  renderWeeklyProgress(percent);
  updateViewTabs();
}

function refreshHabitUI() {
  renderHabits();
  updateDashboard();
}

function announce(message) {
  elements.liveRegion.textContent = '';
  window.setTimeout(() => {
    elements.liveRegion.textContent = message;
  }, 40);
}

function handleHabitToggle(event) {
  const checkbox = event.target.closest('[data-habit-toggle]');
  if (!checkbox) return;

  const row = checkbox.closest('.habit-row');
  const habit = habits.find((item) => item.id === row?.dataset.habitId);
  if (!habit) return;

  const todayHabits = getTodayHabits();
  const wasPerfect = todayHabits.length > 0 && todayHabits.every(isCompletedToday);
  const today = getTodayKey();

  if (checkbox.checked) {
    habit.history[today] = true;
  } else {
    delete habit.history[today];
  }

  row.classList.toggle('is-complete', checkbox.checked);
  saveHabits();
  updateDashboard();

  const completed = getTodayHabits().filter((item) => isCompletedToday(item)).length;
  announce(
    `${habit.title} marked as ${checkbox.checked ? 'complete' : 'not complete'}. ${completed} of ${getTodayHabits().length} habits done.`
  );

  const isPerfectNow = todayHabits.length > 0 && getTodayHabits().every(isCompletedToday);
  if (isPerfectNow && !wasPerfect) {
    window.setTimeout(burstConfetti, 180);
    showToast('Perfect day completed. You levelled up.');
  }
}

function renderMotivation(index, animate = false) {
  const apply = () => {
    elements.motivationQuote.textContent = `“${motivations[index].quote}”`;
    elements.motivationNote.textContent = motivations[index].note;
    elements.motivationBody.classList.remove('is-changing');
  };

  if (!animate) {
    apply();
    return;
  }

  elements.motivationBody.classList.add('is-changing');
  window.setTimeout(apply, 180);
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  window.clearTimeout(toastRemoveTimer);

  elements.toastRegion.innerHTML = '';
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  elements.toastRegion.append(toast);

  toastTimer = window.setTimeout(() => {
    toast.classList.add('is-leaving');
    toastRemoveTimer = window.setTimeout(() => toast.remove(), 240);
  }, 3200);
}

function syncModalState() {
  const anyOpen = elements.habitDialog.open || elements.confirmDialog.open;
  document.body.classList.toggle('modal-open', anyOpen);
}

function openDialog(dialog) {
  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
  syncModalState();
}

function closeDialog(dialog) {
  if (typeof dialog.close === 'function') {
    dialog.close();
  } else {
    dialog.removeAttribute('open');
    syncModalState();
  }
}

function openHabitDialog(mode = 'add', habitId = null) {
  editingHabitId = mode === 'edit' ? habitId : null;
  elements.habitForm.reset();
  elements.habitName.classList.remove('is-invalid');
  elements.habitName.setCustomValidity('');

  const habit = editingHabitId ? habits.find((item) => item.id === editingHabitId) : null;

  if (habit) {
    elements.habitDialogEyebrow.textContent = 'Edit ritual';
    elements.habitDialogTitle.textContent = 'Edit habit';
    elements.habitDialogSubtitle.textContent = 'Refine the details while keeping your history intact.';
    elements.habitSubmitLabel.textContent = 'Save changes';
    elements.habitSubmit.querySelector('use').setAttribute('href', '#icon-check');
    elements.habitName.value = habit.title;
    elements.habitCategory.value = categories[habit.category] ? habit.category : 'wellness';
    elements.habitFrequency.value = frequencies[habit.frequency] ? habit.frequency : 'daily';
    elements.habitTime.value = /^\d{1,2}:\d{2}$/.test(habit.time) ? habit.time.padStart(5, '0') : '';
    elements.habitDescription.value = habit.detail || '';
  } else {
    editingHabitId = null;
    elements.habitDialogEyebrow.textContent = 'New ritual';
    elements.habitDialogTitle.textContent = 'Add a habit';
    elements.habitDialogSubtitle.textContent = 'Give your future self one more thing to thank you for.';
    elements.habitSubmitLabel.textContent = 'Add to my day';
    elements.habitSubmit.querySelector('use').setAttribute('href', '#icon-plus');
    elements.habitCategory.value = 'wellness';
    elements.habitFrequency.value = 'daily';
  }

  openDialog(elements.habitDialog);
  window.requestAnimationFrame(() => elements.habitName.focus());
}

function closeHabitDialog() {
  closeDialog(elements.habitDialog);
}

function handleHabitSubmit(event) {
  event.preventDefault();

  const title = elements.habitName.value.trim();
  if (!title) {
    elements.habitName.classList.add('is-invalid');
    elements.habitName.setCustomValidity('Please enter a habit name.');
    elements.habitName.focus();
    announce('Please enter a habit name before saving.');
    return;
  }

  const category = categories[elements.habitCategory.value] ? elements.habitCategory.value : 'wellness';
  const frequency = frequencies[elements.habitFrequency.value] ? elements.habitFrequency.value : 'daily';
  const detail = elements.habitDescription.value.trim();
  const time = elements.habitTime.value;

  if (editingHabitId) {
    const habit = habits.find((item) => item.id === editingHabitId);
    if (!habit) {
      closeHabitDialog();
      return;
    }

    habit.title = title;
    habit.detail = detail;
    habit.category = category;
    habit.icon = categories[category].icon;
    habit.frequency = frequency;
    habit.time = time;

    saveHabits();
    closeHabitDialog();
    refreshHabitUI();
    showToast(`${title} updated.`);
    announce(`${title} was updated.`);
    return;
  }

  habits.push({
    id: `habit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    detail,
    category,
    icon: categories[category].icon,
    time,
    streak: 0,
    status: 'active',
    frequency,
    createdAt: Date.now(),
    history: {}
  });

  currentView = 'today';
  saveHabits();
  closeHabitDialog();
  refreshHabitUI();
  showToast(`${title} added to your day.`);
  announce(`${title} was added to your habit list.`);
}

function getMenuActions(habit) {
  if (habit.status === 'archived') {
    return [
      { action: 'restore', label: 'Restore habit', iconName: 'refresh' },
      { action: 'delete', label: 'Delete habit', iconName: 'trash', danger: true }
    ];
  }

  const actions = [{ action: 'edit', label: 'Edit habit', iconName: 'edit' }];

  if (habit.status === 'paused') {
    actions.push({ action: 'resume', label: 'Resume habit', iconName: 'play' });
  } else {
    actions.push({ action: 'pause', label: 'Pause habit', iconName: 'pause' });
  }

  actions.push({ action: 'archive', label: 'Archive habit', iconName: 'archive' });
  actions.push({ action: 'delete', label: 'Delete habit', iconName: 'trash', danger: true });

  return actions;
}

function closeHabitMenu() {
  if (activeMenuButton) {
    activeMenuButton.setAttribute('aria-expanded', 'false');
    activeMenuButton = null;
  }

  elements.habitMenu.hidden = true;
  elements.habitMenu.innerHTML = '';
  delete elements.habitMenu.dataset.habitId;
}

function openHabitMenu(button) {
  const habit = habits.find((item) => item.id === button.dataset.manage);
  if (!habit) return;

  if (activeMenuButton === button && !elements.habitMenu.hidden) {
    closeHabitMenu();
    return;
  }

  closeHabitMenu();

  elements.habitMenu.innerHTML = getMenuActions(habit)
    .map(
      ({ action, label, iconName, danger }) => `
        <button class="habit-menu-item${danger ? ' habit-menu-item--danger' : ''}" type="button" role="menuitem" data-action="${action}">
          ${icon(iconName)}
          <span>${escapeHTML(label)}</span>
        </button>
      `
    )
    .join('');

  elements.habitMenu.dataset.habitId = habit.id;
  elements.habitMenu.hidden = false;

  const rect = button.getBoundingClientRect();
  const menuRect = elements.habitMenu.getBoundingClientRect();
  const margin = 8;

  let left = rect.right - menuRect.width;
  left = Math.max(margin, Math.min(left, window.innerWidth - menuRect.width - margin));

  let top = rect.bottom + margin;
  if (top + menuRect.height > window.innerHeight - margin) {
    top = Math.max(margin, rect.top - menuRect.height - margin);
  }

  elements.habitMenu.style.left = `${left}px`;
  elements.habitMenu.style.top = `${top}px`;

  activeMenuButton = button;
  button.setAttribute('aria-expanded', 'true');
}

function commitHabitChange(toastMessage, announcement) {
  saveHabits();
  refreshHabitUI();
  showToast(toastMessage);
  announce(announcement);
}

function openDeleteDialog(habit) {
  pendingDeleteId = habit.id;
  elements.confirmMessage.textContent = `“${habit.title}” and its completion history will be permanently removed. This can’t be undone in this prototype.`;
  openDialog(elements.confirmDialog);
  window.requestAnimationFrame(() => elements.confirmDelete.focus());
}

function cancelDelete() {
  pendingDeleteId = null;
  closeDialog(elements.confirmDialog);
}

function confirmDeleteHabit() {
  const habit = habits.find((item) => item.id === pendingDeleteId);
  pendingDeleteId = null;

  if (!habit) {
    closeDialog(elements.confirmDialog);
    return;
  }

  const title = habit.title;
  habits = habits.filter((item) => item.id !== habit.id);

  saveHabits();
  closeDialog(elements.confirmDialog);
  refreshHabitUI();
  showToast(`${title} deleted permanently.`);
  announce(`${title} was deleted.`);
}

function handleHabitAction(id, action) {
  const habit = habits.find((item) => item.id === id);
  if (!habit) return;

  if (action === 'edit') {
    openHabitDialog('edit', id);
    return;
  }

  if (action === 'delete') {
    openDeleteDialog(habit);
    return;
  }

  if (action === 'pause') {
    habit.status = 'paused';
    commitHabitChange(`${habit.title} paused.`, `${habit.title} was paused.`);
    return;
  }

  if (action === 'resume') {
    habit.status = 'active';
    currentView = 'today';
    commitHabitChange(`${habit.title} is active again.`, `${habit.title} was resumed.`);
    return;
  }

  if (action === 'archive') {
    habit.status = 'archived';
    commitHabitChange(`${habit.title} moved to your archive.`, `${habit.title} was archived.`);
    return;
  }

  if (action === 'restore') {
    habit.status = 'active';
    currentView = 'today';
    commitHabitChange(`${habit.title} restored to your day.`, `${habit.title} was restored.`);
  }
}

function burstConfetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ring = document.querySelector('.progress-orbit');
  if (!ring) return;

  const rect = ring.getBoundingClientRect();
  const colors = ['#b9e769', '#102b24', '#d6ed9f', '#f1d68f', '#9bc8b2'];

  for (let index = 0; index < 18; index += 1) {
    const piece = document.createElement('span');
    const angle = (Math.PI * 2 * index) / 18 + Math.random() * 0.35;
    const distance = 58 + Math.random() * 74;

    piece.className = 'confetti-piece';
    piece.setAttribute('aria-hidden', 'true');
    piece.style.left = `${rect.left + rect.width / 2}px`;
    piece.style.top = `${rect.top + rect.height / 2}px`;
    piece.style.background = colors[index % colors.length];
    piece.style.setProperty('--x', `${Math.cos(angle) * distance}px`);
    piece.style.setProperty('--y', `${Math.sin(angle) * distance - 30}px`);
    piece.style.setProperty('--r', `${Math.random() * 420 - 210}deg`);
    piece.style.animationDelay = `${Math.random() * 70}ms`;
    document.body.append(piece);
    window.setTimeout(() => piece.remove(), 1400);
  }
}

function handleBackdropClick(event, dialog) {
  if (event.target === dialog) closeDialog(dialog);
}

function bindEvents() {
  elements.habitList.addEventListener('change', handleHabitToggle);

  elements.habitList.addEventListener('click', (event) => {
    const manageButton = event.target.closest('[data-manage]');
    if (!manageButton) return;
    openHabitMenu(manageButton);
  });

  elements.habitViews.addEventListener('click', (event) => {
    const button = event.target.closest('[data-view]');
    if (!button) return;

    const view = button.dataset.view;
    if (!HABIT_VIEWS.includes(view) || view === currentView) return;

    currentView = view;
    updateViewTabs();
    renderHabits();
  });

  elements.habitMenu.addEventListener('click', (event) => {
    const item = event.target.closest('[data-action]');
    if (!item) return;

    const habitId = elements.habitMenu.dataset.habitId;
    const action = item.dataset.action;
    closeHabitMenu();
    handleHabitAction(habitId, action);
  });

  document.addEventListener('click', (event) => {
    if (elements.habitMenu.hidden) return;
    if (event.target.closest('#habit-menu') || event.target.closest('[data-manage]')) return;
    closeHabitMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !elements.habitMenu.hidden) {
      closeHabitMenu();
    }
  });

  window.addEventListener(
    'scroll',
    () => {
      if (!elements.habitMenu.hidden) closeHabitMenu();
    },
    true
  );

  window.addEventListener('resize', () => {
    if (!elements.habitMenu.hidden) closeHabitMenu();
  });

  elements.motivationRefresh.addEventListener('click', () => {
    motivationIndex = (motivationIndex + 1) % motivations.length;
    renderMotivation(motivationIndex, true);
  });

  elements.openHabitDialog.addEventListener('click', () => openHabitDialog('add'));
  elements.closeHabitDialog.addEventListener('click', closeHabitDialog);
  elements.cancelHabitDialog.addEventListener('click', closeHabitDialog);
  elements.habitForm.addEventListener('submit', handleHabitSubmit);

  elements.habitName.addEventListener('input', () => {
    elements.habitName.classList.remove('is-invalid');
    elements.habitName.setCustomValidity('');
  });

  elements.habitDialog.addEventListener('close', syncModalState);
  elements.confirmDialog.addEventListener('close', syncModalState);
  elements.habitDialog.addEventListener('click', (event) => handleBackdropClick(event, elements.habitDialog));
  elements.confirmDialog.addEventListener('click', (event) => handleBackdropClick(event, elements.confirmDialog));

  elements.cancelDelete.addEventListener('click', cancelDelete);
  elements.confirmDelete.addEventListener('click', confirmDeleteHabit);

  document.querySelectorAll('.js-notifications').forEach((button) => {
    button.addEventListener('click', () => {
      showToast('You’re all caught up. Nothing needs your attention.');
    });
  });

  document.querySelectorAll('.js-streak').forEach((button) => {
    button.addEventListener('click', () => {
      showToast('12 days strong. Your future self is taking notes.');
    });
  });

  document.querySelectorAll('[data-nav]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const destination = link.dataset.nav;

      if (destination === 'Challenges') {
        event.preventDefault();
        showToast('Your Digital sunset challenge is on track — 4 of 7 days complete.');
      }

      if (destination === 'Profile') {
        event.preventDefault();
        showToast('Maya Chen · Level 4 · 1,240 XP. Profile settings are coming soon.');
      }
    });
  });
}

function init() {
  habits = loadHabits();
  setupDateAndGreeting();
  renderHabits();
  renderMotivation(motivationIndex);
  updateDashboard();
  bindEvents();
}

init();
