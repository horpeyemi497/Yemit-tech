document.addEventListener('DOMContentLoaded', () => {
    // ============================================
    // Year Update
    // ============================================
    const yearEl = document.getElementById('year');
    if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
    }

    // ============================================
    // Supabase Client
    // ============================================
    const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    // ============================================
    // Theme Toggle (Light/Dark Mode)
    // ============================================
    const themeToggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('theme');

    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
        });
    }

    // ============================================
    // Active Navigation (Scroll Spy)
    // ============================================
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section[id]');

    function updateActiveNav() {
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 100;
            if (window.scrollY >= sectionTop) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            const linkHref = link.getAttribute('href');
            const isActive = linkHref === '#' + current;
            link.classList.toggle('active', isActive);
        });
    }

    window.addEventListener('scroll', updateActiveNav);
    updateActiveNav();

    // ============================================
    // Navbar Scroll Effect
    // ============================================
    const navbar = document.getElementById('navbar');
    if (navbar) {
        window.addEventListener('scroll', () => {
            navbar.classList.toggle('scrolled', window.scrollY > 50);
        });
    }

    // ============================================
    // Back to Top Button
    // ============================================
    const backToTop = document.getElementById('back-to-top');
    if (backToTop) {
        window.addEventListener('scroll', () => {
            backToTop.classList.toggle('show', window.scrollY > 400);
        });
    }

    // ============================================
    // Typing Animation
    // ============================================
    const typingText = document.getElementById('typing-text');
    if (typingText) {
        const phrases = [
            'Full-Stack Developer',
            'Web Designer',
            'Problem Solver',
            'UI/UX Enthusiast'
        ];
        let phraseIndex = 0;
        let charIndex = 0;
        let isDeleting = false;

        function typeText() {
            const currentPhrase = phrases[phraseIndex];
            const textContent = isDeleting
                ? currentPhrase.substring(0, charIndex - 1)
                : currentPhrase.substring(0, charIndex + 1);

            typingText.textContent = textContent;

            if (!isDeleting && charIndex < currentPhrase.length) {
                setTimeout(typeText, 80);
                charIndex++;
            } else if (isDeleting && charIndex > 0) {
                setTimeout(typeText, 40);
                charIndex--;
            } else if (!isDeleting && charIndex === currentPhrase.length) {
                isDeleting = true;
                setTimeout(typeText, 2000);
            } else {
                isDeleting = false;
                phraseIndex = (phraseIndex + 1) % phrases.length;
                setTimeout(typeText, 300);
            }
        }

        typeText();
    }

    // ============================================
    // Mobile Navigation
    // ============================================
    const menuToggle = document.getElementById('menu-toggle');
    const navMenu = document.getElementById('nav-menu');
    const hamburger = document.getElementById('hamburger');

    // Function to open the menu
    function openMenu() {
        if (menuToggle) menuToggle.checked = true;
        if (navMenu) navMenu.classList.add('active');
        if (hamburger) hamburger.classList.add('active');
    }

    // Function to close the menu
    function closeMenu() {
        if (menuToggle) menuToggle.checked = false;
        if (navMenu) navMenu.classList.remove('active');
        if (hamburger) hamburger.classList.remove('active');
    }

    // Toggle menu when hamburger is clicked
    if (hamburger) {
        hamburger.addEventListener('click', () => {
            if (menuToggle) {
                if (menuToggle.checked) {
                    closeMenu();
                } else {
                    openMenu();
                }
            }
        });
    }

    // Close menu when clicking on a navigation link
    if (navMenu) {
        navMenu.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                closeMenu();
            });
        });
    }

    // Close menu when clicking outside the nav menu
    document.addEventListener('click', (e) => {
        if (navMenu && hamburger) {
            const isClickInsideNav = navMenu.contains(e.target) || hamburger.contains(e.target);
            if (!isClickInsideNav && navMenu.classList.contains('active')) {
                closeMenu();
            }
        }
    });

    // Close menu when pressing Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu && navMenu.classList.contains('active')) {
            closeMenu();
        }
    });

    // ============================================
    // Supabase Data Loading
    // ============================================

    function capitalize(str) {
        return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
    }

    // Load site settings into hero, contact, social links
    async function loadSettings() {
        if (!supabase) return;
        const { data, error } = await supabase.from('site_settings').select('setting_key, setting_value');

        if (error) {
            console.warn('Could not load settings:', error.message);
            return;
        }
        if (!data) return;
        const settings = {};
        data.forEach(s => { settings[s.setting_key] = s.setting_value; });

        const heroTitle = document.querySelector('.hero-title');
        const heroDesc = document.querySelector('.hero-description');
        if (heroTitle && settings.hero_title) heroTitle.textContent = settings.hero_title;
        if (heroDesc && settings.hero_description) heroDesc.textContent = settings.hero_description;

        const emailLink = document.querySelector('.contact-item a[href^="mailto:"]');
        if (emailLink && settings.site_email) {
            emailLink.textContent = settings.site_email;
            emailLink.href = 'mailto:' + settings.site_email;
        }
        const phoneLink = document.querySelector('.contact-item a[href^="https://wa.me"]');
        if (phoneLink && settings.site_phone) {
            phoneLink.textContent = settings.site_phone;
        }
        const locationEl = document.querySelector('.contact-item .contact-text span');
        if (locationEl && settings.site_location) locationEl.textContent = settings.site_location;

        // WhatsApp links
        const waBtns = document.querySelectorAll('a[href^="https://wa.me"]');
        const waNumber = (settings.whatsapp_number || '2349067470700').replace(/\D/g, '');
        const waMsg = encodeURIComponent(settings.whatsapp_message || 'Hello Yemitt Tech, I am interested in your services.');
        const waUrl = 'https://wa.me/' + waNumber + '?text=' + waMsg;
        waBtns.forEach(btn => { if (btn.classList.contains('btn-whatsapp')) btn.href = waUrl; });
    }

    // Load social links into hero / contact / footer
    async function loadSocialLinks() {
        if (!supabase) return;
        const { data, error } = await supabase.from('social_links')
            .select('platform, url, icon')
            .eq('is_active', true)
            .order('display_order');

        if (error) {
            console.warn('Could not load social links:', error.message);
            return;
        }
        if (!data || data.length === 0) return;

        const platforms = { github: 'GitHub', linkedin: 'LinkedIn', twitter: 'Twitter', dribbble: 'Dribbble' };
        data.forEach(link => {
            const label = platforms[link.platform] || capitalize(link.platform);
            const icon = (link.icon || link.platform).split('fa-').pop();
            const anchor = document.querySelector('.hero-social a[aria-label="' + icon + '"]') ||
                document.querySelector('.hero-social a[aria-label="' + label + '"]');
            document.querySelectorAll('.hero-social .social-link, .contact-social .social-link, .footer-social .social-link')
                .forEach(a => {
                    if (a.getAttribute('aria-label') === icon || a.getAttribute('aria-label') === label) {
                        a.href = link.url;
                    }
                });
        });
    }

    // Load skills into the skills grid
    async function loadSkills() {
        if (!supabase) return;
        const { data, error } = await supabase.from('skills')
            .select('name, icon, proficiency')
            .eq('is_active', true)
            .order('display_order');

        if (error) {
            console.warn('Could not load skills:', error.message);
            return;
        }
        if (!data || data.length === 0) return;

        const grid = document.querySelector('.skills-grid');
        if (!grid) return;
        grid.innerHTML = '';
        data.forEach(skill => {
            const item = document.createElement('div');
            item.className = 'skill-item';
            item.innerHTML = `
                <div class="skill-info">
                    <i class="${skill.icon || 'fas fa-code'}"></i>
                    <span class="skill-name">${skill.name}</span>
                    <span class="skill-level">${skill.proficiency}%</span>
                </div>
                <div class="skill-bar">
                    <div class="skill-progress" style="width: ${skill.proficiency}%;"></div>
                </div>`;
            grid.appendChild(item);
        });
    }

    // Load services into the services grid
    async function loadServices() {
        if (!supabase) return;
        const { data, error } = await supabase.from('services')
            .select('title, description, icon')
            .eq('is_active', true)
            .order('display_order');

        if (error) {
            console.warn('Could not load services:', error.message);
            return;
        }
        if (!data || data.length === 0) return;

        const grid = document.querySelector('.services-grid');
        if (!grid) return;
        grid.innerHTML = '';
        data.forEach(service => {
            const card = document.createElement('div');
            card.className = 'service-card';
            card.innerHTML = `
                <div class="service-icon">
                    <i class="${service.icon || 'fas fa-code'}"></i>
                </div>
                <h3 class="service-title">${service.title}</h3>
                <p class="service-description">${service.description || ''}</p>`;
            grid.appendChild(card);
        });
    }

    // Load projects into the projects grid
    async function loadProjects() {
        if (!supabase) return;
        const { data, error } = await supabase.from('projects')
            .select('title, description, image_url, demo_url, github_url, tags')
            .eq('is_active', true)
            .order('display_order');

        if (error) {
            console.warn('Could not load projects:', error.message);
            return;
        }
        if (!data || data.length === 0) return;

        const grid = document.querySelector('.projects-grid');
        if (!grid) return;
        grid.innerHTML = '';
        data.forEach(project => {
            const tags = (project.tags || []).map(t => `<span class="project-tag">${t}</span>`).join('');
            const card = document.createElement('div');
            card.className = 'project-card';
            card.innerHTML = `
                <div class="project-image">
                    <img src="${project.image_url || ''}" alt="${project.title}"
                        onerror="this.parentElement.classList.add('placeholder')">
                    <div class="project-placeholder">
                        <i class="fas fa-code"></i>
                    </div>
                </div>
                <div class="project-content">
                    <h3 class="project-title">${project.title}</h3>
                    <p class="project-description">${project.description || ''}</p>
                    <div class="project-tags">${tags}</div>
                    <div class="project-links">
                        ${project.github_url ? `<a href="${project.github_url}" target="_blank" rel="noopener" class="project-link"><i class="fab fa-github"></i> Code</a>` : ''}
                        ${project.demo_url ? `<a href="${project.demo_url}" target="_blank" rel="noopener" class="project-link"><i class="fas fa-external-link-alt"></i> Live Demo</a>` : ''}
                    </div>
                </div>`;
            grid.appendChild(card);
        });
    }

    // Load approved reviews into the reviews grid
    async function loadReviews() {
        if (!supabase) return;
        const { data, error } = await supabase.from('reviews')
            .select('client_name, client_role, rating, review_text')
            .eq('is_approved', true)
            .order('created_at', { ascending: false });

        if (error) {
            console.warn('Could not load reviews:', error.message);
            return;
        }
        if (!data || data.length === 0) return;

        const grid = document.querySelector('.reviews-grid');
        if (!grid) return;
        grid.innerHTML = '';
        data.forEach(review => {
            let stars = '';
            const r = review.rating || 0;
            const full = Math.floor(r);
            const half = (r % 1) >= 0.5;
            for (let i = 1; i <= 5; i++) {
                if (i <= full) stars += '<i class="fas fa-star"></i>';
                else if (half && i === full + 1) stars += '<i class="fas fa-star-half-alt"></i>';
                else stars += '<i class="far fa-star"></i>';
            }
            const card = document.createElement('div');
            card.className = 'review-card';
            card.innerHTML = `
                <div class="review-stars">${stars}</div>
                <p class="review-text">&quot;${review.review_text || ''}&quot;</p>
                <div class="review-author">
                    <div class="author-avatar"><i class="fas fa-user"></i></div>
                    <div class="author-info">
                        <h4 class="author-name">${review.client_name}</h4>
                        <span class="author-role">${review.client_role || ''}</span>
                    </div>
                </div>`;
            grid.appendChild(card);
        });
    }

    // Kick off all data loading
    loadSkills();
    loadServices();
    loadProjects();
    loadReviews();
    loadSettings();
    loadSocialLinks();

    // ============================================
    // Contact Form
    // ============================================
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const nameInput = contactForm.querySelector('#contact-name');
            const emailInput = contactForm.querySelector('#contact-email');
            const messageInput = contactForm.querySelector('#contact-message');

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const isEmailValid = emailRegex.test(emailInput.value.trim());

            let isValid = true;

            // Validate name
            if (!nameInput.value.trim()) {
                nameInput.style.borderColor = '#ef4444';
                isValid = false;
            } else {
                nameInput.style.borderColor = '';
            }

            // Validate email
            if (!isEmailValid) {
                emailInput.style.borderColor = '#ef4444';
                isValid = false;
            } else {
                emailInput.style.borderColor = '';
            }

            // Validate message
            if (!messageInput.value.trim()) {
                messageInput.style.borderColor = '#ef4444';
                isValid = false;
            } else {
                messageInput.style.borderColor = '';
            }

            if (isValid) {
                const submitBtn = contactForm.querySelector('button[type="submit"]');
                const originalContent = submitBtn.innerHTML;

                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
                submitBtn.disabled = true;

                let insertError = null;
                try {
                    const { error } = await supabase.from('contact_messages').insert([{
                        name: nameInput.value.trim(),
                        email: emailInput.value.trim(),
                        subject: contactForm.querySelector('#contact-subject').value.trim() || null,
                        message: messageInput.value.trim()
                    }]);
                    insertError = error;
                } catch (err) {
                    insertError = err;
                }

                if (insertError) {
                    console.error('Could not save message:', insertError.message);
                    submitBtn.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Failed - Try Again';
                    submitBtn.disabled = false;
                } else {
                    submitBtn.innerHTML = '<i class="fas fa-check"></i> Message Sent!';
                    setTimeout(() => {
                        contactForm.reset();
                        submitBtn.innerHTML = originalContent;
                        submitBtn.disabled = false;
                    }, 3000);
                }
            }
        });
    }

    // ============================================
    // Review Form
    // ============================================
    const reviewForm = document.getElementById('review-form');
    if (reviewForm) {
        reviewForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const nameInput = reviewForm.querySelector('#review-name');
            const emailInput = reviewForm.querySelector('#review-email');
            const ratingInput = reviewForm.querySelector('#review-rating');
            const messageInput = reviewForm.querySelector('#review-message');

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const isEmailValid = emailRegex.test(emailInput.value.trim());

            let isValid = true;

            // Validate name
            if (!nameInput.value.trim()) {
                nameInput.style.borderColor = '#ef4444';
                isValid = false;
            } else {
                nameInput.style.borderColor = '';
            }

            // Validate email
            if (!isEmailValid) {
                emailInput.style.borderColor = '#ef4444';
                isValid = false;
            } else {
                emailInput.style.borderColor = '';
            }

            // Validate rating
            if (!ratingInput.value) {
                ratingInput.style.borderColor = '#ef4444';
                isValid = false;
            } else {
                ratingInput.style.borderColor = '';
            }

            // Validate message
            if (!messageInput.value.trim()) {
                messageInput.style.borderColor = '#ef4444';
                isValid = false;
            } else {
                messageInput.style.borderColor = '';
            }

            if (isValid) {
                const submitBtn = reviewForm.querySelector('button[type="submit"]');
                const originalContent = submitBtn.innerHTML;

                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
                submitBtn.disabled = true;

                let insertError = null;
                try {
                    const { error } = await supabase.from('reviews').insert([{
                        client_name: nameInput.value.trim(),
                        client_email: emailInput.value.trim(),
                        rating: parseInt(ratingInput.value, 10),
                        review_text: messageInput.value.trim(),
                        is_approved: false
                    }]);
                    insertError = error;
                } catch (err) {
                    insertError = err;
                }

                if (insertError) {
                    console.error('Could not save review:', insertError.message);
                    submitBtn.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Failed - Try Again';
                    submitBtn.disabled = false;
                } else {
                    submitBtn.innerHTML = '<i class="fas fa-check"></i> Review Submitted!';
                    setTimeout(() => {
                        reviewForm.reset();
                        submitBtn.innerHTML = originalContent;
                        submitBtn.disabled = false;
                    }, 3000);
                }
            }
        });
    }
});
