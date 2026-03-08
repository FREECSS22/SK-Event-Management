document.addEventListener('DOMContentLoaded', () => {
    const KEYS = {
        users: 'sk_users',
        currentUser: 'sk_current_user',
        adminUser: 'sk_admin_user',
        registeredEvents: 'sk_registered_events',
        registrationDetails: 'sk_event_registration_details',
        demoEvents: 'sk_demo_events',
        offcanvasOpen: 'sk_admin_offcanvas_open',
        lockCount: 'sk_login_fail_count',
        lockUntil: 'sk_login_lock_until'
    };

    const DEFAULT_ADMIN = { email: 'admin@skevent.local', password: 'Admin@123' };
    const DEFAULT_EVENTS = [
        { id: 1, title: 'Katipunan ng Kabataan Assembly 2026', date: '2026-03-30' },
        { id: 2, title: 'SK Tunasan Community Clean-Up Drive', date: '2026-04-13' },
        { id: 3, title: 'Linggo ng Kabataan Sportsfest Opening', date: '2026-08-10' },
        { id: 4, title: 'Youth Leadership and First Aid Training', date: '2026-09-07' }
    ];

    const metricRefs = {
        activeYouth: { count: 'activeYouthCount', trend: 'activeYouthTrend', state: 'activeYouthState' },
        activeAdmins: { count: 'activeAdminsCount', trend: 'activeAdminsTrend', state: 'activeAdminsState' },
        upcomingEvents: { count: 'upcomingEventsCount', trend: 'upcomingEventsTrend', state: 'upcomingEventsState' },
        previousEvents: { count: 'previousEventsCount', trend: 'previousEventsTrend', state: 'previousEventsState' },
        inactiveYouth: { count: 'inactiveYouthCount', trend: 'inactiveYouthTrend', state: 'inactiveYouthState' },
        registeredEvents: { count: 'registeredEventsCount', trend: 'registeredEventsTrend', state: 'registeredEventsState' }
    };

    const overlay = document.getElementById('overlay');
    const helpModal = document.getElementById('helpModal');
    const signOutModal = document.getElementById('signOutModal');
    const helpBtn = document.getElementById('helpBtn');
    const signOutBtn = document.getElementById('signOutBtn');
    const closeHelpModal = document.getElementById('closeHelpModal');
    const closeSignOutModal = document.getElementById('closeSignOutModal');
    const confirmSignOut = document.getElementById('confirmSignOut');
    const resetDemoBtn = document.getElementById('resetDemoBtn');
    const lastUpdated = document.getElementById('lastUpdated');
    const activityFeed = document.getElementById('activityFeed');
    const offcanvasEl = document.getElementById('offcanvasNavbar');

    let registrationChart = null;
    let eventChart = null;

    const parseJson = (key, fallback) => {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            if (Array.isArray(fallback)) return Array.isArray(parsed) ? parsed : fallback;
            if (fallback && typeof fallback === 'object') return (parsed && typeof parsed === 'object') ? parsed : fallback;
            return parsed;
        } catch (error) {
            return fallback;
        }
    };

    const getDate = (value) => {
        if (!value) return null;
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return new Date(value + 'T00:00:00');
        }
        const parsed = Date.parse(value);
        return Number.isNaN(parsed) ? null : new Date(parsed);
    };

    const formatDateTime = (date) => date.toLocaleString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });

    const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    const lastMonths = (count) => {
        const months = [];
        const now = new Date();
        for (let i = count - 1; i >= 0; i -= 1) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({
                key: monthKey(d),
                label: d.toLocaleString('en-PH', { month: 'short', year: '2-digit' })
            });
        }
        return months;
    };

    const setMetric = (name, count, trendInfo, stateText) => {
        const ref = metricRefs[name];
        if (!ref) return;
        const countEl = document.getElementById(ref.count);
        const trendEl = document.getElementById(ref.trend);
        const stateEl = document.getElementById(ref.state);

        if (countEl) countEl.textContent = String(count);
        if (trendEl) {
            trendEl.classList.remove('up', 'down', 'neutral');
            trendEl.classList.add(trendInfo.className);
            trendEl.textContent = trendInfo.label;
        }
        if (stateEl) stateEl.textContent = stateText;
    };

    const computeTrend = (current, previous) => {
        const diff = current - previous;
        if (diff > 0) return { className: 'up', label: `+${diff} vs last 7 days` };
        if (diff < 0) return { className: 'down', label: `${diff} vs last 7 days` };
        return { className: 'neutral', label: 'No change vs last 7 days' };
    };

    const countByWindow = (items, dateAccessor) => {
        const now = new Date();
        const startCurrent = new Date(now);
        startCurrent.setDate(now.getDate() - 7);
        const startPrevious = new Date(now);
        startPrevious.setDate(now.getDate() - 14);

        let current = 0;
        let previous = 0;

        items.forEach((item) => {
            const date = dateAccessor(item);
            if (!date) return;
            if (date >= startCurrent) current += 1;
            else if (date >= startPrevious && date < startCurrent) previous += 1;
        });

        return { current, previous };
    };

    const routeGuard = () => {
        const currentUser = parseJson(KEYS.currentUser, null);
        const adminUser = parseJson(KEYS.adminUser, DEFAULT_ADMIN);

        if (!currentUser || !currentUser.email) {
            window.location.href = '../auth.html';
            return false;
        }

        const isAdmin = String(currentUser.email).toLowerCase() === String(adminUser.email).toLowerCase();
        if (!isAdmin) {
            localStorage.removeItem(KEYS.currentUser);
            window.location.href = '../auth.html';
            return false;
        }

        return true;
    };

    const showModal = (modalEl) => {
        if (!overlay || !modalEl) return;
        overlay.style.display = 'block';
        modalEl.style.display = 'block';
    };

    const closeAllModals = () => {
        if (overlay) overlay.style.display = 'none';
        [helpModal, signOutModal].forEach((modalEl) => {
            if (modalEl) modalEl.style.display = 'none';
        });
    };

    const initOffcanvasPersistence = () => {
        if (!offcanvasEl || typeof bootstrap === 'undefined') return;
        const instance = bootstrap.Offcanvas.getOrCreateInstance(offcanvasEl);

        offcanvasEl.addEventListener('shown.bs.offcanvas', () => {
            localStorage.setItem(KEYS.offcanvasOpen, '1');
        });

        offcanvasEl.addEventListener('hidden.bs.offcanvas', () => {
            localStorage.setItem(KEYS.offcanvasOpen, '0');
        });

        if (localStorage.getItem(KEYS.offcanvasOpen) === '1') {
            instance.show();
        }
    };

    const buildCharts = (events, registrations) => {
        if (typeof Chart === 'undefined') return;
        const regCanvas = document.getElementById('registrationChart');
        const eventCanvas = document.getElementById('eventChart');
        if (!regCanvas || !eventCanvas) return;

        const months = lastMonths(6);
        const regBuckets = Object.fromEntries(months.map((m) => [m.key, 0]));
        const eventBuckets = Object.fromEntries(months.map((m) => [m.key, 0]));

        registrations.forEach((r) => {
            const d = getDate(r.submittedAt);
            if (!d) return;
            const key = monthKey(d);
            if (key in regBuckets) regBuckets[key] += 1;
        });

        events.forEach((e) => {
            const d = getDate(e.date);
            if (!d) return;
            const key = monthKey(d);
            if (key in eventBuckets) eventBuckets[key] += 1;
        });

        if (registrationChart) registrationChart.destroy();
        if (eventChart) eventChart.destroy();

        registrationChart = new Chart(regCanvas, {
            type: 'line',
            data: {
                labels: months.map((m) => m.label),
                datasets: [{
                    label: 'Registrations',
                    data: months.map((m) => regBuckets[m.key]),
                    borderColor: '#a78344',
                    backgroundColor: 'rgba(167, 131, 68, 0.2)',
                    tension: 0.3,
                    fill: true
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });

        eventChart = new Chart(eventCanvas, {
            type: 'bar',
            data: {
                labels: months.map((m) => m.label),
                datasets: [{
                    label: 'Events',
                    data: months.map((m) => eventBuckets[m.key]),
                    backgroundColor: 'rgba(189, 151, 82, 0.8)'
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    };

    const renderActivityFeed = (registrations) => {
        if (!activityFeed) return;
        activityFeed.innerHTML = '';

        const sorted = [...registrations].sort((a, b) => {
            const da = getDate(a.submittedAt)?.getTime() || 0;
            const db = getDate(b.submittedAt)?.getTime() || 0;
            return db - da;
        }).slice(0, 5);

        if (sorted.length === 0) {
            activityFeed.innerHTML = '<li class="list-group-item text-muted">No recent activity yet.</li>';
            return;
        }

        sorted.forEach((entry) => {
            const li = document.createElement('li');
            li.className = 'list-group-item';
            const when = getDate(entry.submittedAt);
            const dateText = when ? formatDateTime(when) : 'Unknown date';
            li.textContent = `${entry.fullName || 'Participant'} registered for ${entry.eventTitle || 'an event'} on ${dateText}.`;
            activityFeed.appendChild(li);
        });
    };

    const updateDashboard = () => {
        const users = parseJson(KEYS.users, []);
        const registeredEvents = parseJson(KEYS.registeredEvents, []);
        const registrations = parseJson(KEYS.registrationDetails, []);
        const storedEvents = parseJson(KEYS.demoEvents, []);
        const events = storedEvents.length > 0 ? storedEvents : DEFAULT_EVENTS;

        const youthUsers = users.filter((u) => u && typeof u === 'object');
        const inactiveUsers = youthUsers.filter((u) => !u.username || !u.email);

        const userWindow = countByWindow(youthUsers, (u) => getDate(u.createdAt));
        const inactiveWindow = countByWindow(inactiveUsers, (u) => getDate(u.createdAt));
        const regWindow = countByWindow(registrations, (r) => getDate(r.submittedAt));

        const now = new Date();
        const eventDateItems = events
            .map((e) => ({ ...e, parsedDate: getDate(e.date) }))
            .filter((e) => e.parsedDate);

        const upcoming = eventDateItems.filter((e) => e.parsedDate >= now);
        const previous = eventDateItems.filter((e) => e.parsedDate < now);

        const upcomingWindow = countByWindow(upcoming, (e) => e.parsedDate);
        const previousWindow = countByWindow(previous, (e) => e.parsedDate);

        setMetric('activeYouth', youthUsers.length, computeTrend(userWindow.current, userWindow.previous), youthUsers.length ? 'Data synced' : 'No records yet');
        setMetric('activeAdmins', 1, { className: 'neutral', label: 'No change vs last 7 days' }, 'Data synced');
        setMetric('upcomingEvents', upcoming.length, computeTrend(upcomingWindow.current, upcomingWindow.previous), upcoming.length ? 'Schedule available' : 'No upcoming events');
        setMetric('previousEvents', previous.length, computeTrend(previousWindow.current, previousWindow.previous), previous.length ? 'History available' : 'No event history yet');
        setMetric('inactiveYouth', inactiveUsers.length, computeTrend(inactiveWindow.current, inactiveWindow.previous), inactiveUsers.length ? 'Needs profile cleanup' : 'All user profiles complete');
        setMetric('registeredEvents', registeredEvents.length, computeTrend(regWindow.current, regWindow.previous), registeredEvents.length ? 'Registration activity detected' : 'No registrations yet');

        if (lastUpdated) {
            lastUpdated.textContent = `Last updated: ${formatDateTime(new Date())}`;
        }

        buildCharts(events, registrations);
        renderActivityFeed(registrations);
    };

    if (!routeGuard()) return;

    if (helpBtn) {
        helpBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showModal(helpModal);
        });
    }
    if (signOutBtn) {
        signOutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showModal(signOutModal);
        });
    }
    if (closeHelpModal) closeHelpModal.addEventListener('click', closeAllModals);
    if (closeSignOutModal) closeSignOutModal.addEventListener('click', closeAllModals);
    if (overlay) overlay.addEventListener('click', closeAllModals);

    if (confirmSignOut) {
        confirmSignOut.addEventListener('click', () => {
            localStorage.removeItem(KEYS.currentUser);
            window.location.href = '../auth.html';
        });
    }

    if (resetDemoBtn) {
        resetDemoBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const confirmed = window.confirm('Reset all demo data? This will clear users, registrations, and dashboard activity.');
            if (!confirmed) return;
            [
                KEYS.users,
                KEYS.registeredEvents,
                KEYS.registrationDetails,
                KEYS.currentUser,
                KEYS.demoEvents,
                KEYS.lockCount,
                KEYS.lockUntil
            ].forEach((key) => localStorage.removeItem(key));
            window.location.href = '../auth.html';
        });
    }

    initOffcanvasPersistence();
    updateDashboard();
});
