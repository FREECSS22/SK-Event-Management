document.addEventListener('DOMContentLoaded', () => {
    const KEYS = {
        events: 'sk_demo_events',
        users: 'sk_users',
        currentUser: 'sk_current_user',
        adminUser: 'sk_admin_user',
        offcanvasOpen: 'sk_admin_offcanvas_open',
        registeredEvents: 'sk_registered_events',
        registrationDetails: 'sk_event_registration_details',
        lockCount: 'sk_login_fail_count',
        lockUntil: 'sk_login_lock_until'
    };

    const DEFAULT_ADMIN = { email: 'admin@skevent.local', password: 'Admin@123' };
    const DEFAULT_EVENTS = [
        { id: 1, title: 'Katipunan ng Kabataan Assembly 2026', description: 'Official youth assembly for project updates and consultations.', date: '2026-03-30', location: 'Tunasan Barangay Hall, Muntinlupa City', image: 'image/General Assembly.jpg', status: 'Previous' },
        { id: 2, title: 'SK Tunasan Community Clean-Up Drive', description: 'Barangay-wide clean-up activity focused on waste segregation and environmental awareness.', date: '2026-04-13', location: 'Tunasan River Side and Nearby Streets', image: 'image/Clean Up.jfif', status: 'Previous' },
        { id: 3, title: 'Linggo ng Kabataan Sportsfest Opening', description: 'Opening ceremony and first set of games for basketball and volleyball.', date: '2026-08-10', location: 'Tunasan Covered Court', image: 'image/Departmental Sports Day Poster Design.jfif', status: 'Upcoming' },
        { id: 4, title: 'Youth Leadership and First Aid Training', description: 'Combined workshop on leadership fundamentals and emergency response basics.', date: '2026-09-07', location: 'Tunasan Multi-Purpose Hall', image: 'image/First Aid Certification.jfif', status: 'Upcoming' }
    ];

    const byId = (id) => document.getElementById(id);
    const overlay = byId('overlay');
    const helpModal = byId('helpModal');
    const signOutModal = byId('signOutModal');
    const addEventModal = byId('addEventModal');
    const editEventModal = byId('editEventModal');
    const deleteEventModal = byId('deleteEventModal');
    const offcanvasEl = byId('offcanvasNavbar');
    const tableBody = byId('eventTableBody');

    const parseJson = (key, fallback) => {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return Array.isArray(fallback) ? (Array.isArray(parsed) ? parsed : fallback) : parsed;
        } catch (error) {
            return fallback;
        }
    };

    const saveEvents = (events) => localStorage.setItem(KEYS.events, JSON.stringify(events));
    const getEvents = () => parseJson(KEYS.events, []);
    const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
    const normalizeImagePath = (value) => {
        const raw = String(value || '').trim();
        if (!raw) return '../image/landing.jpg';
        if (/^(https?:)?\/\//i.test(raw) || raw.startsWith('data:')) return raw;
        if (raw.startsWith('../')) return raw;
        if (raw.startsWith('/')) return `..${raw}`;
        return `../${raw.replace(/^\.?\//, '')}`;
    };
    const readImageFile = (file) => new Promise((resolve, reject) => {
        if (!file) {
            resolve('');
            return;
        }
        if (!file.type || !file.type.startsWith('image/')) {
            reject(new Error('Please upload a valid image file.'));
            return;
        }
        if (file.size > MAX_IMAGE_BYTES) {
            reject(new Error('Image file is too large. Please upload up to 2MB only.'));
            return;
        }

        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Unable to read image file. Please try another image.'));
        reader.readAsDataURL(file);
    });
    const setPreviewImage = (imgEl, srcValue) => {
        if (!imgEl) return;
        const src = srcValue ? normalizeImagePath(srcValue) : '../image/landing.jpg';
        imgEl.src = src;
    };

    const seedEventsIfEmpty = () => {
        const events = getEvents();
        if (events.length > 0) return;
        saveEvents(DEFAULT_EVENTS);
    };

    const routeGuard = () => {
        const current = parseJson(KEYS.currentUser, null);
        const admin = parseJson(KEYS.adminUser, DEFAULT_ADMIN);
        if (!current || !current.email || String(current.email).toLowerCase() !== String(admin.email).toLowerCase()) {
            localStorage.removeItem(KEYS.currentUser);
            window.location.href = '../auth.html';
            return false;
        }
        return true;
    };

    if (!routeGuard()) return;
    seedEventsIfEmpty();

    const showModal = (modalEl) => {
        if (!modalEl || !overlay) return;
        modalEl.style.display = 'block';
        overlay.style.display = 'block';
    };

    const closeAllModals = () => {
        [helpModal, signOutModal, addEventModal, editEventModal, deleteEventModal].forEach((m) => {
            if (m) m.style.display = 'none';
        });
        if (overlay) overlay.style.display = 'none';
    };

    const escapeHtml = (v) => String(v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const normalizeStatus = (dateText, currentStatus) => {
        const date = new Date(`${dateText}T00:00:00`);
        if (Number.isNaN(date.getTime())) return currentStatus || 'Upcoming';
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return date < today ? 'Previous' : 'Upcoming';
    };

    const renderEvents = () => {
        const events = [...getEvents()].sort((a, b) => {
            const da = Date.parse(`${a.date || ''}T00:00:00`);
            const db = Date.parse(`${b.date || ''}T00:00:00`);
            if (Number.isNaN(da) && Number.isNaN(db)) return Number(a.id || 0) - Number(b.id || 0);
            if (Number.isNaN(da)) return 1;
            if (Number.isNaN(db)) return -1;
            return da - db;
        });
        if (!tableBody) return;

        if (events.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">No events found.</td></tr>';
            return;
        }

        tableBody.innerHTML = events.map((event) => {
            const status = normalizeStatus(event.date, event.status);
            const statusClass = status.toLowerCase();
            return `
                <tr>
                    <td>${escapeHtml(event.id || '')}</td>
                    <td>${escapeHtml(event.title || '')}</td>
                    <td>${escapeHtml(event.description || '')}</td>
                    <td>${escapeHtml(event.date || '')}</td>
                    <td>${escapeHtml(event.location || '')}</td>
                    <td><img src="${escapeHtml(normalizeImagePath(event.image))}" alt="Event" class="event-thumb" onerror="this.src='../image/landing.jpg';"></td>
                    <td><span class="status-pill ${statusClass}">${escapeHtml(status)}</span></td>
                    <td class="action-btns">
                        <button class="btn btn-sm btn-warning edit-btn" data-id="${escapeHtml(event.id)}"><i class="bi bi-pencil"></i></button>
                        <button class="btn btn-sm btn-danger delete-btn" data-id="${escapeHtml(event.id)}"><i class="bi bi-trash"></i></button>
                    </td>
                </tr>
            `;
        }).join('');

        tableBody.querySelectorAll('.edit-btn').forEach((btn) => {
            btn.addEventListener('click', () => openEditEvent(btn.getAttribute('data-id')));
        });

        tableBody.querySelectorAll('.delete-btn').forEach((btn) => {
            btn.addEventListener('click', () => openDeleteEvent(btn.getAttribute('data-id')));
        });
    };

    const openEditEvent = (id) => {
        const event = getEvents().find((e) => String(e.id) === String(id));
        if (!event) return;
        byId('editEventId').value = event.id;
        byId('editTitle').value = event.title || '';
        byId('editDescription').value = event.description || '';
        byId('editDate').value = event.date || '';
        byId('editLocation').value = event.location || '';
        byId('editImageFile').value = '';
        const preview = byId('editImagePreview');
        if (preview) preview.src = normalizeImagePath(event.image || 'image/landing.jpg');
        byId('editStatus').value = normalizeStatus(event.date, event.status);
        showModal(editEventModal);
    };

    const openDeleteEvent = (id) => {
        byId('deleteEventId').value = id;
        showModal(deleteEventModal);
    };

    byId('addEventBtn')?.addEventListener('click', () => {
        byId('addEventForm')?.reset();
        setPreviewImage(byId('addImagePreview'), '../image/landing.jpg');
        showModal(addEventModal);
    });
    byId('closeAddEventModal')?.addEventListener('click', closeAllModals);
    byId('closeEditEventModal')?.addEventListener('click', closeAllModals);
    byId('closeDeleteEventModal')?.addEventListener('click', closeAllModals);

    byId('addImageFile')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        const preview = byId('addImagePreview');
        if (!file) {
            setPreviewImage(preview, '../image/landing.jpg');
            return;
        }
        try {
            const imageData = await readImageFile(file);
            setPreviewImage(preview, imageData);
        } catch (error) {
            alert(error.message);
            e.target.value = '';
            setPreviewImage(preview, '../image/landing.jpg');
        }
    });

    byId('editImageFile')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        const preview = byId('editImagePreview');
        if (!file) {
            const id = byId('editEventId').value;
            const current = getEvents().find((evt) => String(evt.id) === String(id));
            setPreviewImage(preview, current?.image || '../image/landing.jpg');
            return;
        }
        try {
            const imageData = await readImageFile(file);
            setPreviewImage(preview, imageData);
        } catch (error) {
            alert(error.message);
            e.target.value = '';
            const id = byId('editEventId').value;
            const current = getEvents().find((evt) => String(evt.id) === String(id));
            setPreviewImage(preview, current?.image || '../image/landing.jpg');
        }
    });

    byId('helpBtn')?.addEventListener('click', (e) => { e.preventDefault(); showModal(helpModal); });
    byId('closeHelpModal')?.addEventListener('click', closeAllModals);

    byId('signOutBtn')?.addEventListener('click', (e) => { e.preventDefault(); showModal(signOutModal); });
    byId('closeSignOutModal')?.addEventListener('click', closeAllModals);
    byId('confirmSignOut')?.addEventListener('click', () => {
        localStorage.removeItem(KEYS.currentUser);
        window.location.href = '../auth.html';
    });

    byId('confirmDeleteEvent')?.addEventListener('click', () => {
        const id = byId('deleteEventId').value;
        const events = getEvents().filter((e) => String(e.id) !== String(id));
        saveEvents(events);
        closeAllModals();
        renderEvents();
    });

    byId('addEventForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = byId('addTitle').value.trim();
        const description = byId('addDescription').value.trim();
        const date = byId('addDate').value;
        const location = byId('addLocation').value.trim();
        const imageFile = byId('addImageFile').files?.[0];

        if (!title || !description || !date || !location || !imageFile) {
            alert('Please complete all required fields.');
            return;
        }

        let imageData = '';
        try {
            imageData = await readImageFile(imageFile);
        } catch (error) {
            alert(error.message);
            return;
        }

        const events = getEvents();
        const nextId = events.reduce((max, evt) => Math.max(max, Number(evt.id) || 0), 0) + 1;
        events.push({
            id: nextId,
            title,
            description,
            date,
            location,
            image: imageData,
            status: normalizeStatus(date, byId('addStatus').value)
        });
        saveEvents(events);
        byId('addEventForm').reset();
        setPreviewImage(byId('addImagePreview'), '../image/landing.jpg');
        closeAllModals();
        renderEvents();
    });

    byId('editEventForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = byId('editEventId').value;
        const events = getEvents();
        const idx = events.findIndex((evt) => String(evt.id) === String(id));
        if (idx < 0) return;

        const title = byId('editTitle').value.trim();
        const description = byId('editDescription').value.trim();
        const date = byId('editDate').value;
        const location = byId('editLocation').value.trim();
        const imageFile = byId('editImageFile').files?.[0];

        if (!title || !description || !date || !location) {
            alert('Please complete all required fields.');
            return;
        }

        let nextImage = events[idx].image || 'image/landing.jpg';
        if (imageFile) {
            try {
                nextImage = await readImageFile(imageFile);
            } catch (error) {
                alert(error.message);
                return;
            }
        }

        events[idx] = {
            ...events[idx],
            title,
            description,
            date,
            location,
            image: nextImage,
            status: normalizeStatus(date, byId('editStatus').value)
        };
        saveEvents(events);
        closeAllModals();
        renderEvents();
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

    if (overlay) overlay.addEventListener('click', closeAllModals);

    if (offcanvasEl && typeof bootstrap !== 'undefined') {
        const instance = bootstrap.Offcanvas.getOrCreateInstance(offcanvasEl);
        offcanvasEl.addEventListener('shown.bs.offcanvas', () => localStorage.setItem(KEYS.offcanvasOpen, '1'));
        offcanvasEl.addEventListener('hidden.bs.offcanvas', () => localStorage.setItem(KEYS.offcanvasOpen, '0'));
        if (localStorage.getItem(KEYS.offcanvasOpen) === '1') instance.show();
    }

    renderEvents();
});
