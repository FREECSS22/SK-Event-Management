const CONTACT_CONFIG = {
            phoneDisplay: '+63 917 000 0000',
            phoneHref: '+639170000000',
            hoursWeekday: 'Mon - Fri: 7am - 5pm',
            hoursWeekend: 'Sat - Sun: 7am - 12pm'
        };

        (function showDemoNotice() {
            const key = 'sk_demo_notice_seen';
            if (localStorage.getItem(key) === '1') return;
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'info',
                    title: 'Demo Notice',
                    html: 'This system is for demo purposes only to showcase the UI and functionality.<br><br><strong>Admin Credentials:</strong><br>Email: admin@skevent.local<br>Password: Admin@123',
                    confirmButtonColor: '#bd9752'
                }).then(() => {
                    localStorage.setItem(key, '1');
                });
            }
        })();

        (function initContactContent() {
            const phoneText = document.getElementById('contact-phone-text');
            const phoneLink = document.getElementById('contact-phone-link');
            const weekdayHours = document.getElementById('opening-hours-weekday');
            const weekendHours = document.getElementById('opening-hours-weekend');
            if (phoneText) phoneText.textContent = CONTACT_CONFIG.phoneDisplay;
            if (phoneLink) phoneLink.href = 'tel:' + CONTACT_CONFIG.phoneHref;
            if (weekdayHours) weekdayHours.textContent = CONTACT_CONFIG.hoursWeekday;
            if (weekendHours) weekendHours.textContent = CONTACT_CONFIG.hoursWeekend;
        })();

        (function initNavActiveState() {
            const links = Array.from(document.querySelectorAll('.navbar-nav .nav-link'));
            const path = window.location.pathname.split('/').pop().toLowerCase();
            const sectionLinks = links.filter((link) => link.getAttribute('href') && link.getAttribute('href').startsWith('#'));
            const pageLinks = links.filter((link) => link.getAttribute('href') && !link.getAttribute('href').startsWith('#'));

            pageLinks.forEach((link) => {
                const href = link.getAttribute('href').toLowerCase();
                if (href.endsWith(path) || (path === '' && href === 'index.html')) {
                    links.forEach((item) => item.classList.remove('active'));
                    link.classList.add('active');
                }
            });

            const onScroll = () => {
                const current = sectionLinks
                    .map((link) => document.querySelector(link.getAttribute('href')))
                    .filter(Boolean)
                    .find((section) => {
                        const rect = section.getBoundingClientRect();
                        return rect.top <= 140 && rect.bottom >= 140;
                    });

                if (!current) return;

                links.forEach((link) => link.classList.remove('active'));
                const activeLink = sectionLinks.find((link) => link.getAttribute('href') === '#' + current.id);
                if (activeLink) activeLink.classList.add('active');
            };

            onScroll();
            window.addEventListener('scroll', onScroll, { passive: true });
        })();

        (function initContactValidation() {
            const form = document.getElementById('contact-form');
            const status = document.getElementById('contact-form-status');
            if (!form || !status) return;

            const params = new URLSearchParams(window.location.search);
            const state = params.get('contact');
            if (state === 'success' || state === 'error') {
                status.classList.remove('d-none');
                status.classList.add(state === 'success' ? 'alert-success' : 'alert-danger');
                status.textContent = state === 'success'
                    ? 'Your message was sent successfully.'
                    : 'Message could not be sent. Please try again later.';
                params.delete('contact');
                const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
                window.history.replaceState({}, document.title, cleanUrl);
            }

            form.addEventListener('submit', (event) => {
                const honeypot = form.querySelector('input[name="company_name"]');
                const name = form.querySelector('#fullname');
                const subject = form.querySelector('#subject');
                const message = form.querySelector('#message');

                const hasSpam = honeypot && honeypot.value.trim() !== '';
                const invalid = hasSpam
                    || name.value.trim().length < 2
                    || subject.value.trim().length < 4
                    || message.value.trim().length < 10;

                if (invalid || !form.checkValidity()) {
                    event.preventDefault();
                    status.classList.remove('d-none', 'alert-success');
                    status.classList.add('alert-danger');
                    status.textContent = hasSpam
                        ? 'Submission blocked.'
                        : 'Please complete all required fields with valid details.';
                }
            });
        })();
