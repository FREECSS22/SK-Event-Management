function togglePassword(inputId, button) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const icon = button.querySelector('i');
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';

    if (icon) {
        icon.classList.toggle('bi-eye-fill', showing);
        icon.classList.toggle('bi-eye-slash-fill', !showing);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const ADMIN_KEY = 'sk_admin_user';
    const LOCKOUT_KEY = 'sk_login_lock_until';
    const FAIL_COUNT_KEY = 'sk_login_fail_count';

    const authMessage = document.getElementById('authGlobalMessage');
    const loginForm = document.getElementById('loginForm');
    const loginEmail = document.getElementById('loginEmail');
    const loginPassword = document.getElementById('loginPassword');

    const setFieldError = (input, message) => {
        if (!input) return;
        const error = document.getElementById(input.id + 'Error');
        input.classList.toggle('is-invalid', Boolean(message));
        if (error) error.textContent = message || '';
    };

    const clearFieldError = (input) => setFieldError(input, '');

    const getAdmin = () => {
        try {
            const raw = localStorage.getItem(ADMIN_KEY);
            const parsed = raw ? JSON.parse(raw) : null;
            if (parsed && typeof parsed.email === 'string' && typeof parsed.password === 'string') {
                return parsed;
            }
            return { email: 'admin@skevent.local', password: 'Admin@123' };
        } catch (error) {
            return { email: 'admin@skevent.local', password: 'Admin@123' };
        }
    };

    const showAuthMessage = (type, message) => {
        if (!authMessage) return;
        authMessage.className = 'alert alert-' + type;
        authMessage.textContent = message;
    };

    const enforceLockoutUx = () => {
        if (!loginForm) return;
        const lockUntil = Number(localStorage.getItem(LOCKOUT_KEY) || '0');
        if (!lockUntil || Date.now() > lockUntil) {
            Array.from(loginForm.elements).forEach((el) => {
                if (el instanceof HTMLElement) el.removeAttribute('disabled');
            });
            return;
        }
        const minutes = Math.ceil((lockUntil - Date.now()) / 60000);
        showAuthMessage('danger', 'Too many failed logins. Try again in ' + minutes + ' minute(s).');
        Array.from(loginForm.elements).forEach((el) => {
            if (el instanceof HTMLElement) el.setAttribute('disabled', 'disabled');
        });
    };

    const passwordToggles = document.querySelectorAll('.password-toggle');
    passwordToggles.forEach((button) => {
        const inputId = button.getAttribute('data-target');
        if (!inputId) return;
        button.addEventListener('click', () => togglePassword(inputId, button));
    });

    if (loginEmail) loginEmail.addEventListener('input', () => clearFieldError(loginEmail));
    if (loginPassword) loginPassword.addEventListener('input', () => clearFieldError(loginPassword));

    if (loginForm) {
        loginForm.addEventListener('submit', (event) => {
            event.preventDefault();
            let valid = true;
            if (!loginEmail.value.trim()) {
                setFieldError(loginEmail, 'Email is required.');
                valid = false;
            }
            if (loginPassword.value.length < 8) {
                setFieldError(loginPassword, 'Password must be at least 8 characters.');
                valid = false;
            }
            if (!valid) return;

            const lockUntil = Number(localStorage.getItem(LOCKOUT_KEY) || '0');
            if (lockUntil > Date.now()) {
                enforceLockoutUx();
                return;
            }

            const admin = getAdmin();
            const email = loginEmail.value.trim().toLowerCase();
            const password = loginPassword.value;
            const matched = admin.email.toLowerCase() === email && admin.password === password;

            if (!matched) {
                const nextFail = Number(localStorage.getItem(FAIL_COUNT_KEY) || '0') + 1;
                localStorage.setItem(FAIL_COUNT_KEY, String(nextFail));
                if (nextFail >= 5) {
                    localStorage.setItem(LOCKOUT_KEY, String(Date.now() + 15 * 60 * 1000));
                }
                showAuthMessage('danger', 'Login failed. Please check your email and password.');
                enforceLockoutUx();
                return;
            }

            localStorage.removeItem(FAIL_COUNT_KEY);
            localStorage.removeItem(LOCKOUT_KEY);
            localStorage.setItem('sk_current_user', JSON.stringify({
                username: 'Admin',
                email: admin.email,
                loggedInAt: new Date().toISOString()
            }));
            showAuthMessage('success', 'Login successful. Redirecting...');
            setTimeout(() => {
                window.location.href = 'admin/overview.html';
            }, 800);
        });
    }

    enforceLockoutUx();
});
