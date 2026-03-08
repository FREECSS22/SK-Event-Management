document.addEventListener('DOMContentLoaded', () => {
    const KEYS = {
        users: 'sk_users',
        currentUser: 'sk_current_user',
        adminUser: 'sk_admin_user',
        offcanvasOpen: 'sk_admin_offcanvas_open',
        registeredEvents: 'sk_registered_events',
        registrationDetails: 'sk_event_registration_details',
        demoEvents: 'sk_demo_events',
        lockCount: 'sk_login_fail_count',
        lockUntil: 'sk_login_lock_until'
    };

    const DEFAULT_ADMIN = { email: 'admin@skevent.local', password: 'Admin@123' };

    const byId = (id) => document.getElementById(id);
    const overlay = byId('overlay');
    const helpModal = byId('helpModal');
    const signOutModal = byId('signOutModal');
    const addUserModal = byId('addUserModal');
    const editUserModal = byId('editUserModal');
    const deleteUserModal = byId('deleteUserModal');
    const offcanvasEl = byId('offcanvasNavbar');

    const tableBody = byId('userTableBody');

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

    const saveUsers = (users) => localStorage.setItem(KEYS.users, JSON.stringify(users));
    const getUsers = () => parseJson(KEYS.users, []);
    const seedUsersIfEmpty = () => {
        const users = getUsers();
        if (users.length > 0) return;
        saveUsers([
            {
                id: 'USR-1001',
                username: 'Juan Dela Cruz',
                email: 'juan.delacruz@example.com',
                address: 'Purok 1, Tunasan, Muntinlupa City',
                role: 'Staff',
                status: 'Active',
                createdAt: '2026-03-01T09:00:00.000Z'
            },
            {
                id: 'USR-1002',
                username: 'Maria Santos',
                email: 'maria.santos@example.com',
                address: 'Purok 3, Tunasan, Muntinlupa City',
                role: 'Staff',
                status: 'Active',
                createdAt: '2026-03-02T10:30:00.000Z'
            },
            {
                id: 'USR-1003',
                username: 'Carlo Reyes',
                email: 'carlo.reyes@example.com',
                address: 'Southville 3, Tunasan, Muntinlupa City',
                role: 'Staff',
                status: 'Inactive',
                createdAt: '2026-03-03T12:15:00.000Z'
            },
            {
                id: 'USR-1004',
                username: 'Admin Account',
                email: 'admin@skevent.local',
                address: 'Barangay Hall, Tunasan, Muntinlupa City',
                role: 'Staff',
                status: 'Active',
                createdAt: '2026-02-28T08:00:00.000Z'
            }
        ]);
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
    seedUsersIfEmpty();

    const showModal = (modalEl) => {
        if (!modalEl || !overlay) return;
        modalEl.style.display = 'block';
        overlay.style.display = 'block';
    };

    const closeAllModals = () => {
        [helpModal, signOutModal, addUserModal, editUserModal, deleteUserModal].forEach((m) => {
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

    const renderUsers = () => {
        const users = getUsers();
        if (!tableBody) return;

        if (users.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No users found.</td></tr>';
            return;
        }

        tableBody.innerHTML = users.map((user) => {
            const statusClass = String(user.status).toLowerCase() === 'active' ? 'active' : 'inactive';
            return `
                <tr>
                    <td>${escapeHtml(user.id || '')}</td>
                    <td>${escapeHtml(user.username || '')}</td>
                    <td>${escapeHtml(user.email || '')}</td>
                    <td>${escapeHtml(user.address || '')}</td>
                    <td><span class="badge-role badge-status ${statusClass}">${escapeHtml(user.status || '')}</span></td>
                    <td class="action-btns">
                        <button class="btn btn-sm btn-warning edit-btn" data-id="${escapeHtml(user.id || '')}"><i class="bi bi-pencil"></i></button>
                        <button class="btn btn-sm btn-danger delete-btn" data-id="${escapeHtml(user.id || '')}"><i class="bi bi-trash"></i></button>
                    </td>
                </tr>
            `;
        }).join('');

        tableBody.querySelectorAll('.edit-btn').forEach((btn) => {
            btn.addEventListener('click', () => openEditUser(btn.getAttribute('data-id')));
        });

        tableBody.querySelectorAll('.delete-btn').forEach((btn) => {
            btn.addEventListener('click', () => openDeleteUser(btn.getAttribute('data-id')));
        });
    };

    const validatePasswordPair = (pass, confirm) => pass.length >= 8 && pass === confirm;

    const togglePassword = (inputId, button) => {
        const input = byId(inputId);
        if (!input) return;
        const icon = button.querySelector('i');
        const isText = input.type === 'text';
        input.type = isText ? 'password' : 'text';
        if (icon) {
            icon.classList.toggle('bi-eye-fill', isText);
            icon.classList.toggle('bi-eye-slash-fill', !isText);
        }
    };

    document.querySelectorAll('.password-toggle').forEach((btn) => {
        btn.addEventListener('click', () => togglePassword(btn.getAttribute('data-target'), btn));
    });

    const openEditUser = (id) => {
        const user = getUsers().find((u) => String(u.id) === String(id));
        if (!user) return;
        byId('editUserId').value = user.id;
        byId('editName').value = user.username || '';
        byId('editEmail').value = user.email || '';
        byId('editAddress').value = user.address || '';
        byId('editStatus').value = user.status || 'Active';
        showModal(editUserModal);
    };

    const openDeleteUser = (id) => {
        byId('deleteUserId').value = id;
        showModal(deleteUserModal);
    };

    byId('addUserBtn')?.addEventListener('click', () => showModal(addUserModal));
    byId('closeAddUserModal')?.addEventListener('click', closeAllModals);
    byId('closeEditUserModal')?.addEventListener('click', closeAllModals);
    byId('closeDeleteUserModal')?.addEventListener('click', closeAllModals);

    byId('helpBtn')?.addEventListener('click', (e) => { e.preventDefault(); showModal(helpModal); });
    byId('closeHelpModal')?.addEventListener('click', closeAllModals);

    byId('signOutBtn')?.addEventListener('click', (e) => { e.preventDefault(); showModal(signOutModal); });
    byId('closeSignOutModal')?.addEventListener('click', closeAllModals);
    byId('confirmSignOut')?.addEventListener('click', () => {
        localStorage.removeItem(KEYS.currentUser);
        window.location.href = '../auth.html';
    });

    byId('confirmDeleteUser')?.addEventListener('click', () => {
        const id = byId('deleteUserId').value;
        const users = getUsers().filter((u) => String(u.id) !== String(id));
        saveUsers(users);
        closeAllModals();
        renderUsers();
    });

    byId('addUserForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = byId('addName').value.trim();
        const email = byId('addEmail').value.trim().toLowerCase();
        const address = byId('addAddress').value.trim();
        const status = byId('addStatus').value;
        const password = byId('addPassword').value;
        const confirm = byId('addConfirmPassword').value;

        if (!validatePasswordPair(password, confirm)) {
            alert('Password must be at least 8 characters and match the confirm password.');
            return;
        }

        const users = getUsers();
        if (users.some((u) => String(u.email).toLowerCase() === email)) {
            alert('Email already exists.');
            return;
        }

        users.push({
            id: 'USR-' + Date.now(),
            username,
            email,
            address,
            role: 'Staff',
            status,
            createdAt: new Date().toISOString()
        });
        saveUsers(users);
        byId('addUserForm').reset();
        closeAllModals();
        renderUsers();
    });

    byId('editUserForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = byId('editUserId').value;
        const users = getUsers();
        const idx = users.findIndex((u) => String(u.id) === String(id));
        if (idx < 0) return;

        const email = byId('editEmail').value.trim().toLowerCase();
        if (users.some((u, i) => i !== idx && String(u.email).toLowerCase() === email)) {
            alert('Email already exists.');
            return;
        }

        users[idx] = {
            ...users[idx],
            username: byId('editName').value.trim(),
            email,
            address: byId('editAddress').value.trim(),
            role: 'Staff',
            status: byId('editStatus').value
        };

        saveUsers(users);
        closeAllModals();
        renderUsers();
    });

    byId('resetDemoBtn')?.addEventListener('click', (e) => {
        e.preventDefault();
        const confirmed = window.confirm('Reset all demo data? This will clear users, registrations, and activity.');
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

    if (overlay) overlay.addEventListener('click', closeAllModals);

    if (offcanvasEl && typeof bootstrap !== 'undefined') {
        const instance = bootstrap.Offcanvas.getOrCreateInstance(offcanvasEl);
        offcanvasEl.addEventListener('shown.bs.offcanvas', () => localStorage.setItem(KEYS.offcanvasOpen, '1'));
        offcanvasEl.addEventListener('hidden.bs.offcanvas', () => localStorage.setItem(KEYS.offcanvasOpen, '0'));
        if (localStorage.getItem(KEYS.offcanvasOpen) === '1') instance.show();
    }

    renderUsers();
});
