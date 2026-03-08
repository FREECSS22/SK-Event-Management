document.addEventListener('DOMContentLoaded', () => {
    const EVENTS_KEY = 'sk_demo_events';
    const REGISTERED_KEY = 'sk_registered_events';
    const REGISTRATION_DETAILS_KEY = 'sk_event_registration_details';

    const defaultEvents = [
        {
            id: 1,
            title: 'Katipunan ng Kabataan Assembly 2026',
            description: 'Official youth assembly for project updates, proposals, and open forum with SK Tunasan officers.',
            date: 'March 30, 2026',
            location: 'Tunasan Barangay Hall, Muntinlupa City',
            image: 'image/General Assembly.jpg'
        },
        {
            id: 2,
            title: 'SK Tunasan Community Clean-Up Drive',
            description: 'Barangay-wide clean-up activity focused on waste segregation and environmental awareness among youth volunteers.',
            date: 'April 13, 2026',
            location: 'Tunasan River Side and Nearby Streets',
            image: 'image/Clean Up.jfif'
        },
        {
            id: 3,
            title: 'Linggo ng Kabataan Sportsfest Opening',
            description: 'Opening ceremony and first set of games for basketball, volleyball, and youth team activities.',
            date: 'August 10, 2026',
            location: 'Tunasan Covered Court',
            image: 'image/Departmental Sports Day Poster Design.jfif'
        },
        {
            id: 4,
            title: 'Youth Leadership and First Aid Training',
            description: 'Combined skills workshop on leadership fundamentals, emergency response basics, and team coordination.',
            date: 'September 7, 2026',
            location: 'Tunasan Multi-Purpose Hall',
            image: 'image/First Aid Certification.jfif'
        }
    ];

    const list = document.getElementById('eventList');
    const emptyState = document.getElementById('eventEmptyState');
    const template = document.getElementById('eventTemplate');
    const modalElement = document.getElementById('eventRegistrationModal');
    const modalForm = document.getElementById('eventRegistrationForm');
    const modalEventId = document.getElementById('modalEventId');
    const modalEventImage = document.getElementById('modalEventImage');
    const modalEventTitle = document.getElementById('modalEventTitle');
    const participantName = document.getElementById('participantName');
    const participantEmail = document.getElementById('participantEmail');
    const participantPhone = document.getElementById('participantPhone');
    const participantAddress = document.getElementById('participantAddress');

    if (!list || !template || !emptyState) return;

    const modal = modalElement ? new bootstrap.Modal(modalElement) : null;
    let selectedEvent = null;

    const parseJson = (key, fallback) => {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : fallback;
        } catch (error) {
            return fallback;
        }
    };

    const normalizeImagePath = (value) => {
        const raw = String(value || '').trim();
        if (!raw) return 'image/landing.jpg';
        if (/^(https?:)?\/\//i.test(raw) || raw.startsWith('data:')) return raw;
        if (raw.startsWith('../')) return raw.replace(/^\.\.\//, '');
        if (raw.startsWith('/')) return raw.replace(/^\/+/, '');
        return raw.replace(/^\.?\//, '');
    };

    const parseEventDate = (value) => {
        if (!value) return null;
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00`);
        const parsed = Date.parse(value);
        return Number.isNaN(parsed) ? null : new Date(parsed);
    };

    const formatEventDate = (value) => {
        const date = parseEventDate(value);
        if (!date) return value || '-';
        return date.toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });
    };

    const getEvents = () => {
        const stored = parseJson(EVENTS_KEY, []);
        const source = stored.length > 0 ? stored : defaultEvents;

        return source.map((event, index) => ({
            id: Number(event.id) || index + 1,
            title: event.title || 'Untitled Event',
            description: event.description || '',
            date: event.date || '',
            location: event.location || '-',
            image: normalizeImagePath(event.image),
            sortDate: parseEventDate(event.date)
        })).sort((a, b) => {
            const da = a.sortDate ? a.sortDate.getTime() : Number.MAX_SAFE_INTEGER;
            const db = b.sortDate ? b.sortDate.getTime() : Number.MAX_SAFE_INTEGER;
            return da - db;
        });
    };

    const getRegistered = () => {
        try {
            const raw = localStorage.getItem(REGISTERED_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            return [];
        }
    };

    const saveRegistered = (registered) => {
        localStorage.setItem(REGISTERED_KEY, JSON.stringify(registered));
    };

    const getRegistrationDetails = () => {
        try {
            const raw = localStorage.getItem(REGISTRATION_DETAILS_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            return [];
        }
    };

    const saveRegistrationDetails = (data) => {
        localStorage.setItem(REGISTRATION_DETAILS_KEY, JSON.stringify(data));
    };

    const openRegistrationModal = (event) => {
        selectedEvent = event;
        if (!modal || !modalForm) return;
        modalForm.reset();
        modalEventId.value = String(event.id);
        modalEventTitle.textContent = event.title || 'Event';
        modalEventImage.src = event.image || 'image/landing.jpg';
        modalEventImage.alt = event.title || 'Event image';
        modal.show();
    };

    const render = () => {
        const events = getEvents();
        const registered = getRegistered();

        list.innerHTML = '';
        if (events.length === 0) {
            emptyState.classList.remove('d-none');
            return;
        }
        emptyState.classList.add('d-none');

        events.forEach((event, index) => {
            const node = template.content.cloneNode(true);
            const row = node.querySelector('.event-row');
            const imageCol = node.querySelector('.event-image-col');
            const contentCol = node.querySelector('.event-content-col');
            const image = node.querySelector('.event-image');
            const title = node.querySelector('.event-title');
            const description = node.querySelector('.event-description');
            const date = node.querySelector('.event-date');
            const location = node.querySelector('.event-location');
            const button = node.querySelector('.event-register-btn');

            if (index % 2 === 0) {
                imageCol.classList.add('order-1', 'order-md-2');
                contentCol.classList.add('order-2', 'order-md-1');
            } else {
                imageCol.classList.add('order-1', 'order-md-1');
                contentCol.classList.add('order-2', 'order-md-2');
            }

            image.src = event.image || 'image/landing.jpg';
            image.alt = event.title || 'Event image';
            image.loading = 'lazy';
            image.onerror = () => { image.src = 'image/landing.jpg'; };
            title.textContent = event.title || 'Untitled Event';
            description.textContent = event.description || '';
            date.textContent = formatEventDate(event.date);
            location.textContent = event.location || '-';

            const isRegistered = registered.includes(event.id);
            button.textContent = isRegistered ? 'Registered' : 'Register';
            button.classList.toggle('btn-success', isRegistered);
            button.classList.toggle('btn-secondary', !isRegistered);
            button.disabled = isRegistered;

            button.addEventListener('click', () => {
                const current = getRegistered();
                if (!current.includes(event.id)) {
                    openRegistrationModal(event);
                }
            });

            list.appendChild(node);

            if (index < events.length - 1) {
                const hr = document.createElement('hr');
                hr.className = 'featurette-divider';
                list.appendChild(hr);
            }
        });
    };

    if (modalForm) {
        modalForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!selectedEvent) return;

            const formValid = modalForm.checkValidity()
                && participantName.value.trim().length >= 2
                && participantPhone.value.trim().length >= 7
                && participantAddress.value.trim().length >= 5;

            if (!formValid) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Incomplete Form',
                    text: 'Please fill up all required fields before submitting.'
                });
                return;
            }

            const registered = getRegistered();
            if (!registered.includes(selectedEvent.id)) {
                registered.push(selectedEvent.id);
                saveRegistered(registered);
            }

            const details = getRegistrationDetails();
            details.push({
                eventId: selectedEvent.id,
                eventTitle: selectedEvent.title,
                fullName: participantName.value.trim(),
                email: participantEmail.value.trim(),
                phone: participantPhone.value.trim(),
                address: participantAddress.value.trim(),
                submittedAt: new Date().toISOString()
            });
            saveRegistrationDetails(details);

            modal.hide();
            render();

            Swal.fire({
                icon: 'success',
                title: 'Registered!',
                text: `You are now registered for "${selectedEvent.title}".`,
                confirmButtonColor: '#bd9752'
            });
        });
    }

    window.addEventListener('storage', (event) => {
        if (event.key === EVENTS_KEY || event.key === REGISTERED_KEY || event.key === REGISTRATION_DETAILS_KEY) {
            render();
        }
    });

    render();
});
