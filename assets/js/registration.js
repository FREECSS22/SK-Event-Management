document.addEventListener('DOMContentLoaded', () => {
    const KEYS = {
        users: 'sk_users',
        currentUser: 'sk_current_user',
        adminUser: 'sk_admin_user',
        events: 'sk_demo_events',
        registrationDetails: 'sk_event_registration_details',
        registeredEvents: 'sk_registered_events',
        offcanvasOpen: 'sk_admin_offcanvas_open',
        lockCount: 'sk_login_fail_count',
        lockUntil: 'sk_login_lock_until'
    };

    const DEFAULT_ADMIN = { email: 'admin@skevent.local', password: 'Admin@123' };

    const byId = (id) => document.getElementById(id);
    const tableBody = byId('registrationTableBody');
    const eventFilter = byId('printEventId');
    const printBtn = byId('printBtn');
    const offcanvasEl = byId('offcanvasNavbar');
    const overlay = byId('overlay');
    const helpModal = byId('helpModal');
    const signOutModal = byId('signOutModal');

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

    const escapeHtml = (value) => String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const formatDateTime = (value) => {
        if (!value) return '-';
        const parsed = Date.parse(value);
        if (Number.isNaN(parsed)) return String(value);
        return new Date(parsed).toLocaleString('en-PH', {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const routeGuard = () => {
        const currentUser = parseJson(KEYS.currentUser, null);
        const adminUser = parseJson(KEYS.adminUser, DEFAULT_ADMIN);
        const isAdmin = currentUser && currentUser.email
            && String(currentUser.email).toLowerCase() === String(adminUser.email).toLowerCase();
        if (!isAdmin) {
            localStorage.removeItem(KEYS.currentUser);
            window.location.href = '../auth.html';
            return false;
        }
        return true;
    };

    const getEventsMap = () => {
        const map = {};
        parseJson(KEYS.events, []).forEach((event) => {
            if (event && event.id != null) map[String(event.id)] = event.title || `Event #${event.id}`;
        });
        return map;
    };

    const getRegistrations = () => {
        const list = parseJson(KEYS.registrationDetails, []);
        return list.filter((entry) => entry && typeof entry === 'object');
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

    const buildFilterOptions = (registrations) => {
        if (!eventFilter) return;
        const eventsMap = getEventsMap();
        const seen = new Set();

        eventFilter.innerHTML = '<option value="all">All events</option>';
        registrations.forEach((entry) => {
            const key = String(entry.eventId || '');
            const label = entry.eventTitle || eventsMap[key];
            if (!label) return;
            const optionKey = key || label;
            if (seen.has(optionKey)) return;
            seen.add(optionKey);

            const option = document.createElement('option');
            option.value = key || label;
            option.textContent = label;
            eventFilter.appendChild(option);
        });
    };

    const getFilteredRegistrations = () => {
        const selected = eventFilter ? eventFilter.value : 'all';
        const eventsMap = getEventsMap();

        return getRegistrations()
            .map((entry, index) => {
                const eventId = String(entry.eventId || '');
                return {
                    id: entry.id || index + 1,
                    eventId,
                    eventName: entry.eventTitle || eventsMap[eventId] || 'Unknown Event',
                    fullName: entry.fullName || '-',
                    email: entry.email || '-',
                    phone: entry.phone || '-',
                    address: entry.address || '-',
                    submittedAt: entry.submittedAt || ''
                };
            })
            .filter((entry) => {
                if (selected === 'all') return true;
                if (entry.eventId) return entry.eventId === selected;
                return entry.eventName === selected;
            })
            .sort((a, b) => {
                const da = Date.parse(a.submittedAt);
                const db = Date.parse(b.submittedAt);
                const ta = Number.isNaN(da) ? 0 : da;
                const tb = Number.isNaN(db) ? 0 : db;
                return tb - ta;
            });
    };

    const renderTable = () => {
        if (!tableBody) return;
        const records = getFilteredRegistrations();
        if (records.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No registrations found.</td></tr>';
            return;
        }

        tableBody.innerHTML = records.map((entry) => `
            <tr>
                <td>${escapeHtml(entry.id)}</td>
                <td>${escapeHtml(entry.eventName)}</td>
                <td>${escapeHtml(entry.fullName)}</td>
                <td>${escapeHtml(entry.email)}</td>
                <td>${escapeHtml(entry.phone)}</td>
                <td>${escapeHtml(entry.address)}</td>
                <td>${escapeHtml(formatDateTime(entry.submittedAt))}</td>
            </tr>
        `).join('');
    };

    const printRecords = () => {
        const records = getFilteredRegistrations();
        if (records.length === 0) {
            window.alert('No registration records to print.');
            return;
        }

        const selectedLabel = eventFilter?.selectedOptions?.[0]?.textContent || 'All events';
        const printWindow = window.open('', '_blank', 'width=1100,height=750');
        if (!printWindow) {
            window.alert('Please allow pop-ups to print registration records.');
            return;
        }

        const rows = records.map((entry) => `
            <tr>
                <td>${escapeHtml(entry.id)}</td>
                <td>${escapeHtml(entry.eventName)}</td>
                <td>${escapeHtml(entry.fullName)}</td>
                <td>${escapeHtml(entry.email)}</td>
                <td>${escapeHtml(entry.phone)}</td>
                <td>${escapeHtml(entry.address)}</td>
                <td>${escapeHtml(formatDateTime(entry.submittedAt))}</td>
            </tr>
        `).join('');

        printWindow.document.write(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <title>Registration Report</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 24px; color: #222; }
                    h1 { margin: 0 0 6px; font-size: 22px; }
                    p { margin: 0 0 14px; color: #555; }
                    table { width: 100%; border-collapse: collapse; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
                    th { background: #f5f5f5; }
                </style>
            </head>
            <body>
                <h1>SK Event Registration Report</h1>
                <p>Filter: ${escapeHtml(selectedLabel)}</p>
                <p>Printed: ${escapeHtml(formatDateTime(new Date().toISOString()))}</p>
                <table>
                    <thead>
                        <tr>
                            <th>Registration ID</th>
                            <th>Event Name</th>
                            <th>User Name</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Address</th>
                            <th>Registration Date</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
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

    if (!routeGuard()) return;

    const registrations = getRegistrations();
    buildFilterOptions(registrations);
    renderTable();
    initOffcanvasPersistence();

    eventFilter?.addEventListener('change', renderTable);
    printBtn?.addEventListener('click', printRecords);
    overlay?.addEventListener('click', closeAllModals);

    byId('helpBtn')?.addEventListener('click', (e) => {
        e.preventDefault();
        showModal(helpModal);
    });
    byId('closeHelpModal')?.addEventListener('click', closeAllModals);

    byId('signOutBtn')?.addEventListener('click', (e) => {
        e.preventDefault();
        showModal(signOutModal);
    });
    byId('closeSignOutModal')?.addEventListener('click', closeAllModals);
    byId('confirmSignOut')?.addEventListener('click', () => {
        localStorage.removeItem(KEYS.currentUser);
        window.location.href = '../auth.html';
    });

    byId('resetDemoBtn')?.addEventListener('click', (e) => {
        e.preventDefault();
        const confirmed = window.confirm('Reset all demo data? This will clear users, events, registrations, and activity.');
        if (!confirmed) return;
        [
            KEYS.users,
            KEYS.events,
            KEYS.registeredEvents,
            KEYS.registrationDetails,
            KEYS.currentUser,
            KEYS.lockCount,
            KEYS.lockUntil
        ].forEach((key) => localStorage.removeItem(key));
        window.location.href = '../auth.html';
    });

    window.addEventListener('storage', (event) => {
        if (event.key === KEYS.registrationDetails || event.key === KEYS.events) {
            buildFilterOptions(getRegistrations());
            renderTable();
        }
    });
});
