/* ============================================================
   YEMITT TECH ADMIN DASHBOARD - MAIN SCRIPT
   ============================================================
   - Connects to the existing Supabase project (supabase-config.js)
   - Secure authentication via Supabase Auth (email + password)
   - Dashboard is protected: unauthenticated visitors see login
   - Manages: Projects, Skills, Reviews, Messages, Settings
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
    'use strict';

    // ==========================================================
    // SUPABASE CLIENT
    // ==========================================================
    if (!window.supabase) {
        console.error('Supabase JS SDK not loaded. Check network/CDN.');
        return;
    }
    if (typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_KEY === 'undefined') {
        console.error('Supabase config not loaded. Check ../supabase-config.js path.');
        return;
    }

    const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storage: window.localStorage
        }
    });

    // ==========================================================
    // DOM HELPERS
    // ==========================================================
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => Array.from(document.querySelectorAll(sel));

    // ==========================================================
    // ELEMENT REFERENCES
    // ==========================================================
    const loginPage = $('#login-page');
    const dashboardEl = $('#dashboard');
    const loginForm = $('#login-form');
    const loginEmail = $('#login-email');
    const loginPassword = $('#login-password');
    const loginError = $('#login-error');
    const loginBtn = $('#login-btn');
    const logoutBtn = $('#logout-btn');
    const sidebarEl = $('#sidebar');
    const sidebarOverlay = $('#sidebar-overlay');
    const sidebarToggle = $('#sidebar-toggle');
    const mobileMenuToggle = $('#mobile-menu-toggle');
    const userNameEl = $('#user-name');
    const modalEl = $('#modal');
    const modalTitle = $('#modal-title');
    const modalBody = $('#modal-body');
    const modalFooter = $('#modal-footer');
    const modalClose = $('#modal-close');
    const toastContainer = $('#toast-container');
    const reviewsBadge = $('#reviews-badge');
    const messagesBadge = $('#messages-badge');
    const overviewSubtitle = $('#overview-subtitle');
    const statProjects = $('#stat-projects');
    const statSkills = $('#stat-skills');
    const statMessages = $('#stat-messages');
    const statReviews = $('#stat-reviews');
    const recentMessages = $('#recent-messages');
    const recentReviews = $('#recent-reviews');

    // ==========================================================
    // STATE
    // ==========================================================
    let currentUser = null;
    let reviewsFilter = 'pending';
    let messagesFilter = 'unread';

    // ==========================================================
    // UTILITY FUNCTIONS
    // ==========================================================

    // Escape untrusted text before injecting into HTML (XSS protection)
    function escapeHtml(value) {
        const div = document.createElement('div');
        div.textContent = value == null ? '' : String(value);
        return div.innerHTML;
    }

    // Short date formatting
    function formatDate(value) {
        if (!value) return 'â€”';
        const date = new Date(value);
        if (isNaN(date.getTime())) return 'â€”';
        return date.toLocaleDateString(undefined, {
            year: 'numeric', month: 'short', day: 'numeric'
        }) + ' ' + date.toLocaleTimeString(undefined, {
            hour: '2-digit', minute: '2-digit'
        });
    }


    // Star rating HTML (supports half stars)
    function starRating(rating) {
        const r = Math.max(0, Math.min(5, Number(rating) || 0));
        const full = Math.floor(r);
        const half = (r - full) >= 0.5;
        let stars = '';
        for (let i = 1; i <= 5; i++) {
            if (i <= full) stars += '<i class="fas fa-star"></i>';
            else if (half && i === full + 1) stars += '<i class="fas fa-star-half-alt"></i>';
            else stars += '<i class="far fa-star"></i>';
        }
        return '<span class="star-rating">' + stars + '</span>';
    }

    // Initials avatar for message senders
    function initials(name) {
        if (!name) return '?';
        return name.trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join('');
    }

    // ==========================================================
    // TOAST NOTIFICATIONS
    // ==========================================================
    function showToast(message, type) {
        type = type || 'info';
        if (!toastContainer) return;
        const toast = document.createElement('div');
        toast.className = 'toast ' + type;
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };
        toast.innerHTML = '<i class="fas ' + (icons[type] || icons.info) + '"></i>';
        toast.appendChild(document.createTextNode(' ' + message));
        toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    // ==========================================================
    // MODAL SYSTEM
    // ==========================================================
    function openModal(title, bodyHTML, footerHTML) {
        modalTitle.textContent = title;
        modalBody.innerHTML = bodyHTML || '';
        modalFooter.innerHTML = footerHTML || '';
        modalEl.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modalEl.classList.remove('active');
        document.body.style.overflow = '';
    }

    // Show a small inline loading state on a button
    function setButtonLoading(btn, isLoading, loadingText) {
        if (!btn) return;
        if (isLoading) {
            btn.dataset.originalHtml = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner"></span>' + (loadingText ? ' ' + loadingText : '');
        } else {
            btn.disabled = false;
            if (btn.dataset.originalHtml) btn.innerHTML = btn.dataset.originalHtml;
        }
    }

    // ==========================================================
    // AUTH: SECURE LOGIN / LOGOUT / SESSION GUARD
    // ==========================================================

    function showLogin() {
        loginPage.classList.remove('hidden');
        dashboardEl.classList.add('hidden');
    }

    function showDashboard() {
        loginPage.classList.add('hidden');
        dashboardEl.classList.remove('hidden');
    }

    async function checkSession() {
        try {
            const { data: { session }, error } = await supabase.auth.getSession();
            if (error) throw error;
            if (session) {
                currentUser = session.user;
                showDashboard();
                await loadAllData();
            } else {
                showLogin();
            }
        } catch (err) {
            console.error('Session check failed:', err.message);
            showLogin();
        }
    }


    async function handleLogin(e) {
        e.preventDefault();
        const email = loginEmail.value.trim();
        const password = loginPassword.value;

        if (!email || !password) {
            loginError.textContent = 'Please enter both email and password.';
            return;
        }

        loginError.textContent = '';
        loginBtn.classList.add('loading');
        loginBtn.disabled = true;

        try {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;
            currentUser = data.user;
            showDashboard();
            await loadAllData();
            showToast('Welcome back, signed in successfully!', 'success');
        } catch (err) {
            let msg = 'Unable to sign in. Please check your credentials.';
            if (err && err.message) {
                msg = err.message;
                if (/Invalid login credentials/i.test(msg)) {
                    msg = 'Invalid email or password. Please try again.';
                } else if (/Email not confirmed/i.test(msg)) {
                    msg = 'Email not confirmed. Please confirm your email first.';
                }
            }
            loginError.textContent = msg;
            showToast(msg, 'error');
        } finally {
            loginBtn.classList.remove('loading');
            loginBtn.disabled = false;
        }
    }

    async function handleLogout() {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
        } catch (err) {
            console.warn('Logout error:', err.message);
        }
        currentUser = null;
        showLogin();
        loginForm && loginForm.reset();
        showToast('Signed out successfully.', 'info');
    }

    // ==========================================================
    // ACCOUNT: FETCH ADMIN PROFILE (optional, non-blocking)
    // ==========================================================
    async function loadAdminProfile() {
        if (!currentUser) {
            if (userNameEl) userNameEl.textContent = '';
            return;
        }
        // Show email immediately, then try to enrich with profile
        if (userNameEl) userNameEl.textContent = currentUser.email || 'Admin';
        if (overviewSubtitle) {
            overviewSubtitle.textContent = 'Welcome back, ' + (currentUser.email || 'Admin') + '!';
        }
        const { data, error } = await supabase
            .from('admin_users')
            .select('full_name, role, avatar_url')
            .eq('email', currentUser.email)
            .maybeSingle();
        if (!error && data) {
            if (data.full_name && userNameEl) userNameEl.textContent = data.full_name;
            if (overviewSubtitle) {
                overviewSubtitle.textContent = 'Welcome back, ' + (data.full_name || currentUser.email) + '!';
            }
        }
    }

    // ==========================================================
    // NAVIGATION
    // ==========================================================
    function switchPage(page) {
        // Toggle active nav link
        $$('.nav-link[data-page]').forEach(link => {
            link.classList.toggle('active', link.getAttribute('data-page') === page);
        });
        // Toggle active page section
        $$('.page').forEach(sec => {
            sec.classList.toggle('active', sec.id === 'page-' + page);
        });
        // Update mobile header title
        const activeLink = document.querySelector('.nav-link[data-page="' + page + '"]');
        const mobileTitle = document.querySelector('.mobile-header .page-title');
        if (activeLink && mobileTitle) {
            const label = activeLink.querySelector('span');
            if (label) mobileTitle.textContent = label.textContent;
        }
        // Load page-specific data
        if (page === 'overview') loadOverview();
        else if (page === 'projects') loadProjects();
        else if (page === 'skills') loadSkills();
        else if (page === 'reviews') loadReviews();
        else if (page === 'messages') loadMessages();
        else if (page === 'settings') loadSettings();

        // Close mobile sidebar after navigation
        closeMobileSidebar();
    }

    // ==========================================================
    // SIDEBAR (desktop collapse + mobile drawer)
    // ==========================================================
    function toggleSidebarCollapse() {
        const collapsed = dashboardEl.classList.toggle('collapsed-sidebar');
        sidebarEl.classList.toggle('collapsed', collapsed);
    }

    function openMobileSidebar() {
        sidebarEl.classList.add('mobile-open');
        sidebarOverlay && sidebarOverlay.classList.add('active');
    }

    function closeMobileSidebar() {
        sidebarEl.classList.remove('mobile-open');
        sidebarOverlay && sidebarOverlay.classList.remove('active');
    }

    function toggleMobileSidebar() {
        if (sidebarEl.classList.contains('mobile-open')) closeMobileSidebar();
        else openMobileSidebar();
    }


    // ==========================================================
    // DATA LOADERS
    // ==========================================================

    // Master loader: refresh everything and badges
    async function loadAllData() {
        await loadAdminProfile();
        const results = await Promise.allSettled([
            loadOverview(),
            loadProjects(),
            loadSkills(),
            loadReviews(),
            loadMessages(),
            loadSettings()
        ]);
        const failed = results.filter(r => r.status === 'rejected');
        if (failed.length) {
            console.warn(failed.length + ' dashboard data loader(s) failed.');
        }
    }

    // Overview: stat cards + recent lists
    async function loadOverview() {
        try {
            // Try the dedicated dashboard_stats view first
            let stats = null;
            const view = await supabase.from('dashboard_stats').select('*').limit(1).maybeSingle();
            if (!view.error && view.data) stats = view.data;

            if (!stats) {
                // Fallback: compute counts from individual tables
                const [proj, skills, unread, pend] = await Promise.all([
                    supabase.from('projects').select('id', { count: 'exact', head: true }),
                    supabase.from('skills').select('id', { count: 'exact', head: true }).eq('is_active', true),
                    supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('is_read', false),
                    supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('is_approved', false)
                ]);
                stats = {
                    total_projects: proj.count || 0,
                    total_skills: skills.count || 0,
                    unread_messages: unread.count || 0,
                    pending_reviews: pend.count || 0
                };
            }

            statProjects.textContent = stats.total_projects || 0;
            statSkills.textContent = stats.total_skills || 0;
            statMessages.textContent = stats.unread_messages || 0;
            statReviews.textContent = stats.pending_reviews || 0;

            // Load recent messages (latest 5)
            const msgRes = await supabase
                .from('contact_messages')
                .select('id, name, email, subject, message, is_read, created_at')
                .order('created_at', { ascending: false })
                .limit(5);
            renderRecentMessages(msgRes.data || []);

            // Load recent pending reviews (latest 5)
            const revRes = await supabase
                .from('reviews')
                .select('id, client_name, rating, review_text, is_approved, created_at')
                .eq('is_approved', false)
                .order('created_at', { ascending: false })
                .limit(5);
            renderRecentReviews(revRes.data || []);
        } catch (err) {
            console.error('loadOverview error:', err.message);
        }
    }

    function renderRecentMessages(messages) {
        if (!recentMessages) return;
        if (!messages.length) {
            recentMessages.innerHTML = '<div class="recent-empty">No messages yet.</div>';
            return;
        }
        recentMessages.innerHTML = messages.map(m => {
            const unread = m.is_read ? '' : ' <span class="message-unread-dot"></span>';
            return '<div class="recent-item">' +
                '<div class="item-icon"><i class="fas fa-envelope"></i></div>' +
                '<div class="item-content">' +
                    '<div class="item-title">' + escapeHtml(m.name) + ' ' + unread + '</div>' +
                    '<div class="item-subtitle">' + escapeHtml(m.subject || 'No subject') + ' Â· ' +
                        escapeHtml(formatDate(m.created_at)) + '</div>' +
                '</div>' +
                '<div class="item-actions">' +
                    '<button class="btn-icon" data-view-message="' + m.id + '" title="View message"><i class="fas fa-eye"></i></button>' +
                '</div>' +
            '</div>';
        }).join('');
    }

    function renderRecentReviews(reviews) {
        if (!recentReviews) return;
        if (!reviews.length) {
            recentReviews.innerHTML = '<div class="recent-empty">No pending reviews.</div>';
            return;
        }
        recentReviews.innerHTML = reviews.map(r => {
            return '<div class="recent-item">' +
                '<div class="item-icon"><i class="fas fa-star"></i></div>' +
                '<div class="item-content">' +
                    '<div class="item-title">' + escapeHtml(r.client_name) + '</div>' +
                    '<div class="item-subtitle">' + starRating(r.rating) + ' Â· ' +
                        escapeHtml(formatDate(r.created_at)) + '</div>' +
                '</div>' +
                '<div class="item-actions">' +
                    '<button class="btn-icon" data-approve-review="' + r.id + '" title="Approve"><i class="fas fa-check"></i></button>' +
                    '<button class="btn-icon" data-reject-review="' + r.id + '" title="Reject"><i class="fas fa-times"></i></button>' +
                '</div>' +
            '</div>';
        }).join('');
    }


    // ==========================================================
    // PROJECTS
    // ==========================================================

    // Load and render projects table
    async function loadProjects() {
        const tbody = $('#projects-tbody');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state"><span class="spinner"></span> Loading projects...</td></tr>';
        try {
            const { data, error } = await supabase
                .from('projects')
                .select('*')
                .order('display_order', { ascending: true });
            if (error) throw error;

            if (!data || !data.length) {
                tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">' +
                    '<i class="fas fa-folder-open"></i><h3>No projects yet</h3>' +
                    '<p>Click "Add Project" to create your first project.</p></div></td></tr>';
                return;
            }

            tbody.innerHTML = data.map(p => {
                const tags = (p.tags || []).slice(0, 3).map(t =>
                    '<span class="table-tag">' + escapeHtml(t) + '</span>').join('');
                const status = p.is_active
                    ? '<span class="status-badge status-active"><i class="fas fa-check-circle"></i> Active</span>'
                    : '<span class="status-badge status-inactive"><i class="fas fa-minus-circle"></i> Hidden</span>';
                const featured = p.is_featured
                    ? ' <i class="fas fa-star" title="Featured" style="color:#f59e0b"></i>' : '';
                const image = p.image_url
                    ? '<img class="table-image" src="' + escapeHtml(p.image_url) + '" alt="" onerror="this.style.visibility=\'hidden\'">'
                    : '<div class="table-image" style="display:flex;align-items:center;justify-content:center"><i class="fas fa-image"></i></div>';
                return '<tr>' +
                    '<td>' + image + '</td>' +
                    '<td><strong>' + escapeHtml(p.title) + '</strong>' + featured + '</td>' +
                    '<td><div class="table-tags">' + tags + '</div></td>' +
                    '<td>' + status + '</td>' +
                    '<td>' + escapeHtml(p.display_order || 0) + '</td>' +
                    '<td><div class="table-actions">' +
                        '<button class="btn-icon" data-edit-project="' + p.id + '" title="Edit"><i class="fas fa-edit"></i></button>' +
                        '<button class="btn-icon" data-toggle-project="' + p.id + '" title="' + (p.is_active ? 'Hide' : 'Show') + '"><i class="fas fa-' + (p.is_active ? 'eye-slash' : 'eye') + '"></i></button>' +
                        '<button class="btn-icon" data-delete-project="' + p.id + '" title="Delete" style="color:#ef4444"><i class="fas fa-trash-alt"></i></button>' +
                    '</div></td>' +
                '</tr>';
            }).join('');
        } catch (err) {
            console.error('loadProjects error:', err.message);
            tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Could not load projects: ' +
                escapeHtml(err.message) + '</td></tr>';
        }
    }


    // Open Add/Edit project modal
    function openProjectModal(project) {
        const isEdit = !!project;
        const p = project || {};
        const tagsValue = Array.isArray(p.tags) ? (p.tags || []).join(', ') : (p.tags || '');

        const body =
            '<form id="project-form" class="settings-form">' +
                '<div class="form-group">' +
                    '<label for="pf-title">Title *</label>' +
                    '<input type="text" id="pf-title" required value="' + escapeHtml(p.title || '') + '" placeholder="Project title">' +
                '</div>' +
                '<div class="form-group">' +
                    '<label for="pf-description">Description</label>' +
                    '<textarea id="pf-description" rows="3" placeholder="Short project description">' + escapeHtml(p.description || '') + '</textarea>' +
                '</div>' +
                '<div class="form-group">' +
                    '<label for="pf-image_url">Image URL</label>' +
                    '<input type="text" id="pf-image_url" value="' + escapeHtml(p.image_url || '') + '" placeholder="https://.../image.png">' +
                '</div>' +
                '<div class="form-row">' +
                    '<div class="form-group">' +
                        '<label for="pf-demo_url">Demo URL</label>' +
                        '<input type="text" id="pf-demo_url" value="' + escapeHtml(p.demo_url || '') + '" placeholder="https://...">' +
                    '</div>' +
                    '<div class="form-group">' +
                        '<label for="pf-github_url">GitHub URL</label>' +
                        '<input type="text" id="pf-github_url" value="' + escapeHtml(p.github_url || '') + '" placeholder="https://...">' +
                    '</div>' +
                '</div>' +
                '<div class="form-group">' +
                    '<label for="pf-tags">Tags (comma separated)</label>' +
                    '<input type="text" id="pf-tags" value="' + escapeHtml(tagsValue) + '" placeholder="React, Node.js, MongoDB">' +
                '</div>' +
                '<div class="form-group" style="display:flex;align-items:flex-end;gap:20px;margin-bottom:16px">' +
                    '<label style="display:flex;align-items:center;gap:8px;cursor:pointer">' +
                        '<input type="checkbox" id="pf-is_active" ' + (p.is_active === false ? '' : 'checked') + '> Active' +
                    '</label>' +
                    '<label style="display:flex;align-items:center;gap:8px;cursor:pointer">' +
                        '<input type="checkbox" id="pf-is_featured" ' + (p.is_featured ? 'checked' : '') + '> Featured' +
                    '</label>' +
                '</div>' +
            '</form>';

        const footer =
            '<button class="btn btn-secondary" data-close-modal>Cancel</button>' +
            '<button class="btn btn-primary" id="project-save-btn"><i class="fas fa-save"></i> ' +
                (isEdit ? 'Update Project' : 'Create Project') + '</button>';

        openModal(isEdit ? 'Edit Project' : 'Add Project', body, footer);

        $('#project-save-btn').addEventListener('click', () => saveProject(isEdit ? p : null));
    }


    // Save project (insert or update)
    async function saveProject(project) {
        const titleInput = $('#pf-title');
        if (!titleInput) return;
        if (!titleInput.value.trim()) { showToast('Project title is required.', 'warning'); return; }

        const saveBtn = $('#project-save-btn');
        setButtonLoading(saveBtn, true, 'Saving...');

        const tagsRaw = $('#pf-tags').value.split(',').map(t => t.trim()).filter(Boolean);
        const payload = {
            title: titleInput.value.trim(),
            description: $('#pf-description').value.trim() || null,
            image_url: $('#pf-image_url').value.trim() || null,
            demo_url: $('#pf-demo_url').value.trim() || null,
            github_url: $('#pf-github_url').value.trim() || null,
            tags: tagsRaw,
            display_order: parseInt($('#pf-display_order').value, 10) || 0,
            is_active: $('#pf-is_active').checked,
            is_featured: $('#pf-is_featured').checked
        };

        try {
            let error = null;
            if (project) {
                ({ error } = await supabase.from('projects').update(payload).eq('id', project.id));
            } else {
                ({ error } = await supabase.from('projects').insert([payload]));
            }
            if (error) throw error;
            closeModal();
            showToast(project ? 'Project updated successfully!' : 'Project created successfully!', 'success');
            await Promise.all([loadProjects(), loadOverview()]);
        } catch (err) {
            console.error('saveProject error:', err.message);
            showToast('Could not save project: ' + err.message, 'error');
        } finally {
            setButtonLoading(saveBtn, false);
        }
    }

    // Toggle project active state (show / hide on site)
    async function toggleProject(id) {
        try {
            const { data, error } = await supabase
                .from('projects').select('is_active').eq('id', id).maybeSingle();
            if (error) throw error;
            const newState = !(data && data.is_active);
            const { error: updErr } = await supabase
                .from('projects').update({ is_active: newState }).eq('id', id);
            if (updErr) throw updErr;
            showToast(newState ? 'Project is now visible on the site.' : 'Project is now hidden.', 'success');
            await Promise.all([loadProjects(), loadOverview()]);
        } catch (err) {
            showToast('Could not update project: ' + err.message, 'error');
        }
    }

    // Delete project (with confirmation)
    function confirmDeleteProject(id) {
        const body = '<div class="delete-text">' +
            '<p><i class="fas fa-exclamation-triangle"></i> Are you sure you want to delete this project?</p>' +
            '<p style="margin-top:8px;font-size:13px">This action cannot be undone.</p></div>';
        const footer =
            '<button class="btn btn-secondary" data-close-modal>Cancel</button>' +
            '<button class="btn btn-danger" id="delete-confirm-btn"><i class="fas fa-trash-alt"></i> Delete</button>';
        openModal('Delete Project', body, footer);
        $('#delete-confirm-btn').addEventListener('click', async () => {
            try {
                const { error } = await supabase.from('projects').delete().eq('id', id);
                if (error) throw error;
                closeModal();
                showToast('Project deleted.', 'success');
                await Promise.all([loadProjects(), loadOverview()]);
            } catch (err) {
                showToast('Could not delete project: ' + err.message, 'error');
            }
        });
    }


    // ==========================================================
    // SKILLS
    // ==========================================================

    // Load and render skills table
    async function loadSkills() {
        const tbody = $('#skills-tbody');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state"><span class="spinner"></span> Loading skills...</td></tr>';
        try {
            const { data, error } = await supabase
                .from('skills')
                .select('*')
                .order('display_order', { ascending: true });
            if (error) throw error;

            if (!data || !data.length) {
                tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">' +
                    '<i class="fas fa-code"></i><h3>No skills yet</h3>' +
                    '<p>Click "Add Skill" to create your first skill.</p></div></td></tr>';
                return;
            }

            tbody.innerHTML = data.map(s => {
                const status = s.is_active
                    ? '<span class="status-badge status-active"><i class="fas fa-check-circle"></i> Active</span>'
                    : '<span class="status-badge status-inactive"><i class="fas fa-minus-circle"></i> Hidden</span>';
                const icon = s.icon
                    ? '<i class="' + escapeHtml(s.icon) + '" style="font-size:22px;color:#a78bfa"></i>'
                    : '<i class="fas fa-code" style="font-size:22px;color:#a78bfa"></i>';
                const prof = Math.max(0, Math.min(100, Number(s.proficiency) || 0));
                return '<tr>' +
                    '<td>' + icon + '</td>' +
                    '<td><strong>' + escapeHtml(s.name) + '</strong>' +
                        (s.category ? '<div style="font-size:12px;color:#94a3b8">' + escapeHtml(s.category) + '</div>' : '') +
                    '</td>' +
                    '<td>' + escapeHtml(s.category || 'general') + '</td>' +
                    '<td><div style="min-width:120px">' +
                        '<div style="height:8px;background:#334155;border-radius:4px;overflow:hidden;margin-bottom:4px">' +
                        '<div style="width:' + prof + '%;height:100%;background:#7c3aed;border-radius:4px"></div>' +
                        '</div><span style="font-size:12px;color:#94a3b8">' + prof + '%</span></div></td>' +
                    '<td>' + status + '</td>' +
                    '<td><div class="table-actions">' +
                        '<button class="btn-icon" data-edit-skill="' + s.id + '" title="Edit"><i class="fas fa-edit"></i></button>' +
                        '<button class="btn-icon" data-toggle-skill="' + s.id + '" title="' + (s.is_active ? 'Hide' : 'Show') + '"><i class="fas fa-' + (s.is_active ? 'eye-slash' : 'eye') + '"></i></button>' +
                        '<button class="btn-icon" data-delete-skill="' + s.id + '" title="Delete" style="color:#ef4444"><i class="fas fa-trash-alt"></i></button>' +
                    '</div></td>' +
                '</tr>';
            }).join('');
        } catch (err) {
            console.error('loadSkills error:', err.message);
            tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Could not load skills: ' +
                escapeHtml(err.message) + '</td></tr>';
        }
    }


    // Open Add/Edit skill modal
    function openSkillModal(skill) {
        const isEdit = !!skill;
        const s = skill || {};

        const body =
            '<form id="skill-form" class="settings-form">' +
                '<div class="form-group">' +
                    '<label for="sf-name">Name *</label>' +
                    '<input type="text" id="sf-name" required value="' + escapeHtml(s.name || '') + '" placeholder="e.g. JavaScript">' +
                '</div>' +
                '<div class="form-group">' +
                    '<label for="sf-icon">Icon (Font Awesome class)</label>' +
                    '<input type="text" id="sf-icon" value="' + escapeHtml(s.icon || '') + '" placeholder="e.g. fab fa-js">' +
                    '<p style="font-size:12px;color:#94a3b8;margin-top:4px">Use Font Awesome 6 classes, e.g. <code>fab fa-html5</code>.</p>' +
                '</div>' +
                '<div class="form-row">' +
                    '<div class="form-group">' +
                        '<label for="sf-proficiency">Proficiency (0-100)</label>' +
                        '<input type="number" id="sf-proficiency" min="0" max="100" value="' + escapeHtml(s.proficiency || 50) + '">' +
                    '</div>' +
                    '<div class="form-group">' +
                        '<label for="sf-category">Category</label>' +
                        '<input type="text" id="sf-category" value="' + escapeHtml(s.category || '') + '" placeholder="e.g. frontend">' +
                    '</div>' +
                    '<div class="form-group">' +
                        '<label for="sf-display_order">Display Order</label>' +
                        '<input type="number" id="sf-display_order" min="0" value="' + escapeHtml(s.display_order || 0) + '">' +
                    '</div>' +
                '</div>' +
                '<div class="form-group">' +
                    '<label style="display:flex;align-items:center;gap:8px;cursor:pointer">' +
                        '<input type="checkbox" id="sf-is_active" ' + (s.is_active === false ? '' : 'checked') + '> Active' +
                    '</label>' +
                '</div>' +
            '</form>';

        const footer =
            '<button class="btn btn-secondary" data-close-modal>Cancel</button>' +
            '<button class="btn btn-primary" id="skill-save-btn"><i class="fas fa-save"></i> ' +
                (isEdit ? 'Update Skill' : 'Create Skill') + '</button>';

        openModal(isEdit ? 'Edit Skill' : 'Add Skill', body, footer);

        $('#skill-save-btn').addEventListener('click', () => saveSkill(isEdit ? s : null));
    }


    // Save skill (insert or update)
    async function saveSkill(skill) {
        const nameInput = $('#sf-name');
        if (!nameInput) return;
        if (!nameInput.value.trim()) { showToast('Skill name is required.', 'warning'); return; }

        const saveBtn = $('#skill-save-btn');
        setButtonLoading(saveBtn, true, 'Saving...');

        const payload = {
            name: nameInput.value.trim(),
            icon: $('#sf-icon').value.trim() || null,
            proficiency: Math.max(0, Math.min(100, parseInt($('#sf-proficiency').value, 10) || 0)),
            category: $('#sf-category').value.trim() || 'general',
            display_order: parseInt($('#sf-display_order').value, 10) || 0,
            is_active: $('#sf-is_active').checked
        };

        try {
            let error = null;
            if (skill) {
                ({ error } = await supabase.from('skills').update(payload).eq('id', skill.id));
            } else {
                ({ error } = await supabase.from('skills').insert([payload]));
            }
            if (error) throw error;
            closeModal();
            showToast(skill ? 'Skill updated successfully!' : 'Skill created successfully!', 'success');
            await Promise.all([loadSkills(), loadOverview()]);
        } catch (err) {
            console.error('saveSkill error:', err.message);
            showToast('Could not save skill: ' + err.message, 'error');
        } finally {
            setButtonLoading(saveBtn, false);
        }
    }

    // Toggle skill active state
    async function toggleSkill(id) {
        try {
            const { data, error } = await supabase
                .from('skills').select('is_active').eq('id', id).maybeSingle();
            if (error) throw error;
            const newState = !(data && data.is_active);
            const { error: updErr } = await supabase
                .from('skills').update({ is_active: newState }).eq('id', id);
            if (updErr) throw updErr;
            showToast(newState ? 'Skill is now visible on the site.' : 'Skill is now hidden.', 'success');
            await Promise.all([loadSkills(), loadOverview()]);
        } catch (err) {
            showToast('Could not update skill: ' + err.message, 'error');
        }
    }

    // Delete skill (with confirmation)
    function confirmDeleteSkill(id) {
        const body = '<div class="delete-text">' +
            '<p><i class="fas fa-exclamation-triangle"></i> Are you sure you want to delete this skill?</p>' +
            '<p style="margin-top:8px;font-size:13px">This action cannot be undone.</p></div>';
        const footer =
            '<button class="btn btn-secondary" data-close-modal>Cancel</button>' +
            '<button class="btn btn-danger" id="delete-confirm-btn"><i class="fas fa-trash-alt"></i> Delete</button>';
        openModal('Delete Skill', body, footer);
        $('#delete-confirm-btn').addEventListener('click', async () => {
            try {
                const { error } = await supabase.from('skills').delete().eq('id', id);
                if (error) throw error;
                closeModal();
                showToast('Skill deleted.', 'success');
                await Promise.all([loadSkills(), loadOverview()]);
            } catch (err) {
                showToast('Could not delete skill: ' + err.message, 'error');
            }
        });
    }


    // ==========================================================
    // REVIEWS
    // ==========================================================

    // Load and render reviews table (respects current filter)
    async function loadReviews() {
        const tbody = $('#reviews-tbody');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state"><span class="spinner"></span> Loading reviews...</td></tr>';

        try {
            let query = supabase.from('reviews').select('*');
            if (reviewsFilter === 'pending') query = query.eq('is_approved', false);
            else if (reviewsFilter === 'approved') query = query.eq('is_approved', true);
            const { data, error } = await query.order('created_at', { ascending: false });
            if (error) throw error;

            // Update badge + pending count regardless of filter
            updateReviewBadges(data || []);

            if (!data || !data.length) {
                tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">' +
                    '<i class="fas fa-star"></i><h3>No reviews here</h3>' +
                    '<p>No reviews match the current filter.</p></div></td></tr>';
                return;
            }

            tbody.innerHTML = data.map(r => {
                const status = r.is_approved
                    ? '<span class="status-badge status-approved"><i class="fas fa-check-circle"></i> Approved</span>'
                    : '<span class="status-badge status-pending"><i class="fas fa-clock"></i> Pending</span>';
                return '<tr>' +
                    '<td><strong>' + escapeHtml(r.client_name) + '</strong>' +
                        (r.client_role ? '<div style="font-size:12px;color:#94a3b8">' + escapeHtml(r.client_role) + '</div>' : '') +
                    '</td>' +
                    '<td>' + starRating(r.rating) + '</td>' +
                    '<td><div class="text-ellipsis" title="' + escapeHtml(r.review_text || '') + '">' +
                        escapeHtml(r.review_text || '') + '</div></td>' +
                    '<td>' + status + '</td>' +
                    '<td>' + escapeHtml(formatDate(r.created_at)) + '</td>' +
                    '<td><div class="table-actions">' +
                        '<button class="btn-icon" data-view-review="' + r.id + '" title="View"><i class="fas fa-eye"></i></button>' +
                        (r.is_approved
                            ? '<button class="btn-icon" data-reject-review="' + r.id + '" title="Unapprove" style="color:#f59e0b"><i class="fas fa-times"></i></button>'
                            : '<button class="btn-icon" data-approve-review="' + r.id + '" title="Approve" style="color:#10b981"><i class="fas fa-check"></i></button>') +
                        '<button class="btn-icon" data-feature-review="' + r.id + '" title="' + (r.is_featured ? 'Unfeature' : 'Feature') + '"><i class="fas fa-star' + (r.is_featured ? '' : '-o') + '" style="color:' + (r.is_featured ? '#f59e0b' : '#94a3b8') + '"></i></button>' +
                        '<button class="btn-icon" data-delete-review="' + r.id + '" title="Delete" style="color:#ef4444"><i class="fas fa-trash-alt"></i></button>' +
                    '</div></td>' +
                '</tr>';
            }).join('');
        } catch (err) {
            console.error('loadReviews error:', err.message);
            tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Could not load reviews: ' +
                escapeHtml(err.message) + '</td></tr>';
        }
    }

    // Update pending review badge + filter count
    async function updateReviewBadges() {
        const { count, error } = await supabase
            .from('reviews').select('id', { count: 'exact', head: true })
            .eq('is_approved', false);
        const pending = error ? 0 : (count || 0);
        if (reviewsBadge) reviewsBadge.textContent = pending;
        const filterPending = $('#filter-pending');
        if (filterPending) filterPending.textContent = pending;
    }


    // Approve / unapprove a review
    async function setReviewApproved(id, approved) {
        try {
            const { error } = await supabase
                .from('reviews').update({ is_approved: approved }).eq('id', id);
            if (error) throw error;
            showToast(approved ? 'Review approved and published on the site.' : 'Review unapproved.', 'success');
            await Promise.all([loadReviews(), loadOverview(), updateReviewBadges()]);
        } catch (err) {
            showToast('Could not update review: ' + err.message, 'error');
        }
    }

    // Toggle featured flag
    async function toggleReviewFeatured(id) {
        try {
            const { data, error } = await supabase
                .from('reviews').select('is_featured').eq('id', id).maybeSingle();
            if (error) throw error;
            const newState = !(data && data.is_featured);
            const { error: updErr } = await supabase
                .from('reviews').update({ is_featured: newState }).eq('id', id);
            if (updErr) throw updErr;
            showToast(newState ? 'Review marked as featured.' : 'Review unfeatured.', 'success');
            await loadReviews();
        } catch (err) {
            showToast('Could not update review: ' + err.message, 'error');
        }
    }

    // Delete review (with confirmation)
    function confirmDeleteReview(id) {
        const body = '<div class="delete-text">' +
            '<p><i class="fas fa-exclamation-triangle"></i> Are you sure you want to delete this review?</p>' +
            '<p style="margin-top:8px;font-size:13px">This action cannot be undone.</p></div>';
        const footer =
            '<button class="btn btn-secondary" data-close-modal>Cancel</button>' +
            '<button class="btn btn-danger" id="delete-confirm-btn"><i class="fas fa-trash-alt"></i> Delete</button>';
        openModal('Delete Review', body, footer);
        $('#delete-confirm-btn').addEventListener('click', async () => {
            try {
                const { error } = await supabase.from('reviews').delete().eq('id', id);
                if (error) throw error;
                closeModal();
                showToast('Review deleted.', 'success');
                await Promise.all([loadReviews(), loadOverview(), updateReviewBadges()]);
            } catch (err) {
                showToast('Could not delete review: ' + err.message, 'error');
            }
        });
    }

    // View review details in a modal
    function viewReview(id) {
        const render = async () => {
            const { data, error } = await supabase
                .from('reviews').select('*').eq('id', id).maybeSingle();
            if (error || !data) {
                showToast('Could not load review: ' + (error ? error.message : 'Not found'), 'error');
                return;
            }
            const body =
                '<div class="form-group">' +
                    '<label>Client</label><div style="font-size:15px;color:#fff">' + escapeHtml(data.client_name) + '</div>' +
                    (data.client_email ? '<div style="font-size:13px;color:#94a3b8">' + escapeHtml(data.client_email) + '</div>' : '') +
                    (data.client_role ? '<div style="font-size:13px;color:#94a3b8">' + escapeHtml(data.client_role) + '</div>' : '') +
                '</div>' +
                '<div class="form-group"><label>Rating</label><div>' + starRating(data.rating) + '</div></div>' +
                '<div class="form-group"><label>Review</label><div style="color:#e2e8f0;line-height:1.6">"' +
                    escapeHtml(data.review_text || '') + '"</div></div>' +
                '<div class="form-group"><label>Submitted</label><div>' + escapeHtml(formatDate(data.created_at)) + '</div></div>';
            const footer =
                '<button class="btn btn-secondary" data-close-modal>Close</button>' +
                (data.is_approved
                    ? '<button class="btn btn-secondary" id="rv-reject">Unapprove</button>'
                    : '<button class="btn btn-success" id="rv-approve">Approve</button>') +
                '<button class="btn btn-danger" id="rv-delete">Delete</button>';
            openModal('Review Details', body, footer);
            const approveBtn = $('#rv-approve');
            const rejectBtn = $('#rv-reject');
            const delBtn = $('#rv-delete');
            if (approveBtn) approveBtn.addEventListener('click', async () => { closeModal(); await setReviewApproved(id, true); });
            if (rejectBtn) rejectBtn.addEventListener('click', async () => { closeModal(); await setReviewApproved(id, false); });
            if (delBtn) delBtn.addEventListener('click', () => { closeModal(); confirmDeleteReview(id); });
        };
        render();
    }


    // ==========================================================
    // MESSAGES
    // ==========================================================

    // Load and render contact messages (respects current filter)
    async function loadMessages() {
        const list = $('#messages-list');
        if (!list) return;
        list.innerHTML = '<div class="recent-item"><span class="spinner"></span> Loading messages...</div>';

        try {
            let query = supabase.from('contact_messages').select('*');
            if (messagesFilter === 'unread') query = query.eq('is_read', false);
            else if (messagesFilter === 'read') query = query.eq('is_read', true);
            const { data, error } = await query.order('created_at', { ascending: false });
            if (error) throw error;

            // Update unread badge + filter count
            updateMessageBadges();

            if (!data || !data.length) {
                list.innerHTML = '<div class="empty-state">' +
                    '<i class="fas fa-envelope-open"></i><h3>No messages here</h3>' +
                    '<p>No messages match the current filter.</p></div>';
                return;
            }

            list.innerHTML = data.map(m => {
                const unreadCls = m.is_read ? '' : 'unread';
                return '<div class="message-card ' + unreadCls + '">' +
                    '<div class="message-header">' +
                        '<div class="message-sender">' +
                            '<div class="message-avatar">' + escapeHtml(initials(m.name)) + '</div>' +
                            '<div>' +
                                '<div class="message-name">' + escapeHtml(m.name) +
                                    (m.is_read ? '' : ' <span class="message-unread-dot"></span>') + '</div>' +
                                '<div class="message-subject">' + escapeHtml(m.email || '') +
                                    (m.phone ? ' Â· ' + escapeHtml(m.phone) : '') + '</div>' +
                            '</div>' +
                        '</div>' +
                        '<div class="message-time">' + escapeHtml(formatDate(m.created_at)) + '</div>' +
                    '</div>' +
                    (m.subject ? '<div class="message-subject" style="font-weight:600">' + escapeHtml(m.subject) + '</div>' : '') +
                    '<div class="message-body">' + escapeHtml(m.message || '') + '</div>' +
                    '<div class="message-footer">' +
                        '<button class="btn btn-secondary btn-sm" data-read-message="' + m.id + '">' +
                            (m.is_read ? '<i class="fas fa-envelope"></i> Mark Unread' : '<i class="fas fa-envelope-open"></i> Mark Read') + '</button>' +
                        '<a class="btn btn-primary btn-sm" href="mailto:' + escapeHtml(m.email || '') +
                            '?subject=' + encodeURIComponent('Re: ' + (m.subject || 'Your message')) +
                            '" target="_blank"><i class="fas fa-reply"></i> Reply</a>' +
                        '<button class="btn btn-danger btn-sm" data-delete-message="' + m.id + '"><i class="fas fa-trash-alt"></i> Delete</button>' +
                    '</div>' +
                '</div>';
            }).join('');
        } catch (err) {
            console.error('loadMessages error:', err.message);
            list.innerHTML = '<div class="empty-state">Could not load messages: ' + escapeHtml(err.message) + '</div>';
        }
    }


    // Update unread badge + filter count
    async function updateMessageBadges() {
        const { count, error } = await supabase
            .from('contact_messages').select('id', { count: 'exact', head: true })
            .eq('is_read', false);
        const unread = error ? 0 : (count || 0);
        if (messagesBadge) messagesBadge.textContent = unread;
        const filterUnread = $('#filter-unread');
        if (filterUnread) filterUnread.textContent = unread;
    }

    // Toggle read / unread
    async function toggleMessageRead(id, makeRead) {
        try {
            const { data, error } = await supabase
                .from('contact_messages').select('is_read').eq('id', id).maybeSingle();
            if (error) throw error;
            const newState = typeof makeRead === 'boolean' ? makeRead : !(data && data.is_read);
            const { error: updErr } = await supabase
                .from('contact_messages').update({ is_read: newState }).eq('id', id);
            if (updErr) throw updErr;
            showToast(newState ? 'Message marked as read.' : 'Message marked as unread.', 'success');
            await Promise.all([loadMessages(), loadOverview(), updateMessageBadges()]);
        } catch (err) {
            showToast('Could not update message: ' + err.message, 'error');
        }
    }

    // Delete message (with confirmation)
    function confirmDeleteMessage(id) {
        const body = '<div class="delete-text">' +
            '<p><i class="fas fa-exclamation-triangle"></i> Are you sure you want to delete this message?</p>' +
            '<p style="margin-top:8px;font-size:13px">This action cannot be undone.</p></div>';
        const footer =
            '<button class="btn btn-secondary" data-close-modal>Cancel</button>' +
            '<button class="btn btn-danger" id="delete-confirm-btn"><i class="fas fa-trash-alt"></i> Delete</button>';
        openModal('Delete Message', body, footer);
        $('#delete-confirm-btn').addEventListener('click', async () => {
            try {
                const { error } = await supabase.from('contact_messages').delete().eq('id', id);
                if (error) throw error;
                closeModal();
                showToast('Message deleted.', 'success');
                await Promise.all([loadMessages(), loadOverview(), updateMessageBadges()]);
            } catch (err) {
                showToast('Could not delete message: ' + err.message, 'error');
            }
        });
    }


    // ==========================================================
    // SETTINGS
    // ==========================================================

    // Load site settings into the settings forms
    async function loadSettings() {
        try {
            const { data, error } = await supabase.from('site_settings').select('setting_key, setting_value');
            if (error) throw error;
            if (!data) return;

            const settings = {};
            data.forEach(s => { settings[s.setting_key] = s.setting_value; });

            // General
            $('#setting-site_name').value = settings.site_name || '';
            $('#setting-site_email').value = settings.site_email || '';
            $('#setting-site_phone').value = settings.site_phone || '';
            $('#setting-site_location').value = settings.site_location || '';
            // Hero
            $('#setting-hero_title').value = settings.hero_title || '';
            $('#setting-hero_description').value = settings.hero_description || '';
            // WhatsApp
            $('#setting-whatsapp_number').value = settings.whatsapp_number || '';
            $('#setting-whatsapp_message').value = settings.whatsapp_message || '';
        } catch (err) {
            console.error('loadSettings error:', err.message);
        }
    }

    // Save a map of setting_key -> value into site_settings (upsert)
    async function saveSettings(pairs) {
        if (!pairs || !Object.keys(pairs).length) return;
        try {
            // Upsert by setting_key (overwrite existing values)
            const rows = Object.keys(pairs).map(key => ({
                setting_key: key,
                setting_value: pairs[key],
                setting_type: 'text'
            }));
            const { error } = await supabase
                .from('site_settings')
                .upsert(rows, { onConflict: 'setting_key' });
            if (error) throw error;
            showToast('Settings saved successfully!', 'success');
            await loadSettings();
        } catch (err) {
            console.error('saveSettings error:', err.message);
            showToast('Could not save settings: ' + err.message, 'error');
        }
    }

    // Wire up the three settings forms
    function bindSettingsForms() {
        const generalForm = $('#settings-general-form');
        if (generalForm) {
            generalForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const btn = generalForm.querySelector('button[type="submit"]');
                setButtonLoading(btn, true, 'Saving...');
                saveSettings({
                    site_name: $('#setting-site_name').value.trim(),
                    site_email: $('#setting-site_email').value.trim(),
                    site_phone: $('#setting-site_phone').value.trim(),
                    site_location: $('#setting-site_location').value.trim()
                }).finally(() => setButtonLoading(btn, false));
            });
        }

        const heroForm = $('#settings-hero-form');
        if (heroForm) {
            heroForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const btn = heroForm.querySelector('button[type="submit"]');
                setButtonLoading(btn, true, 'Saving...');
                saveSettings({
                    hero_title: $('#setting-hero_title').value.trim(),
                    hero_description: $('#setting-hero_description').value.trim()
                }).finally(() => setButtonLoading(btn, false));
            });
        }

        const socialForm = $('#settings-social-form');
        if (socialForm) {
            socialForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const btn = socialForm.querySelector('button[type="submit"]');
                setButtonLoading(btn, true, 'Saving...');
                saveSettings({
                    whatsapp_number: $('#setting-whatsapp_number').value.trim(),
                    whatsapp_message: $('#setting-whatsapp_message').value.trim()
                }).finally(() => setButtonLoading(btn, false));
            });
        }
    }


    // ==========================================================
    // FILTER TABS (reviews + messages)
    // ==========================================================
    function bindFilterTabs() {
        const reviewsTabs = $('#reviews-tabs');
        if (reviewsTabs) {
            reviewsTabs.querySelectorAll('.filter-tab').forEach(tab => {
                tab.addEventListener('click', () => {
                    reviewsTabs.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    reviewsFilter = tab.getAttribute('data-filter');
                    loadReviews();
                });
            });
        }

        const messagesTabs = $('#messages-tabs');
        if (messagesTabs) {
            messagesTabs.querySelectorAll('.filter-tab').forEach(tab => {
                tab.addEventListener('click', () => {
                    messagesTabs.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    messagesFilter = tab.getAttribute('data-filter');
                    loadMessages();
                });
            });
        }
    }

    // ==========================================================
    // GLOBAL EVENT DELEGATION (for dynamically rendered rows)
    // ==========================================================
    function bindDelegatedEvents() {
        document.body.addEventListener('click', (e) => {
            // --- Modal close ---
            if (e.target.closest('[data-close-modal]') || e.target === modalEl) {
                closeModal();
                return;
            }
            if (e.target === sidebarOverlay) {
                closeMobileSidebar();
                return;
            }

            // --- Sidebar / nav ---
            const navLink = e.target.closest('.nav-link[data-page]');
            if (navLink) {
                e.preventDefault();
                switchPage(navLink.getAttribute('data-page'));
                return;
            }

            // --- Projects ---
            const addProject = e.target.closest('#add-project-btn');
            if (addProject) { openProjectModal(null); return; }

            const editProject = e.target.closest('[data-edit-project]');
            if (editProject) {
                const id = editProject.getAttribute('data-edit-project');
                openProjectById(id);
                return;
            }
            const toggleProjectBtn = e.target.closest('[data-toggle-project]');
            if (toggleProjectBtn) { toggleProject(toggleProjectBtn.getAttribute('data-toggle-project')); return; }
            const deleteProject = e.target.closest('[data-delete-project]');
            if (deleteProject) { confirmDeleteProject(deleteProject.getAttribute('data-delete-project')); return; }

            // --- Skills ---
            const addSkill = e.target.closest('#add-skill-btn');
            if (addSkill) { openSkillModal(null); return; }

            const editSkill = e.target.closest('[data-edit-skill]');
            if (editSkill) {
                const id = editSkill.getAttribute('data-edit-skill');
                openSkillById(id);
                return;
            }
            const toggleSkillBtn = e.target.closest('[data-toggle-skill]');
            if (toggleSkillBtn) { toggleSkill(toggleSkillBtn.getAttribute('data-toggle-skill')); return; }
            const deleteSkill = e.target.closest('[data-delete-skill]');
            if (deleteSkill) { confirmDeleteSkill(deleteSkill.getAttribute('data-delete-skill')); return; }

            // --- Reviews ---
            const approveReview = e.target.closest('[data-approve-review]');
            if (approveReview) { setReviewApproved(approveReview.getAttribute('data-approve-review'), true); return; }
            const rejectReview = e.target.closest('[data-reject-review]');
            if (rejectReview) { setReviewApproved(rejectReview.getAttribute('data-reject-review'), false); return; }
            const featureReview = e.target.closest('[data-feature-review]');
            if (featureReview) { toggleReviewFeatured(featureReview.getAttribute('data-feature-review')); return; }
            const viewReviewBtn = e.target.closest('[data-view-review]');
            if (viewReviewBtn) { viewReview(viewReviewBtn.getAttribute('data-view-review')); return; }
            const deleteReview = e.target.closest('[data-delete-review]');
            if (deleteReview) { confirmDeleteReview(deleteReview.getAttribute('data-delete-review')); return; }

            // --- Messages ---
            const viewMessage = e.target.closest('[data-view-message]');
            if (viewMessage) {
                viewMessageDetails(viewMessage.getAttribute('data-view-message'));
                return;
            }
            const readMessage = e.target.closest('[data-read-message]');
            if (readMessage) {
                toggleMessageRead(readMessage.getAttribute('data-read-message'));
                return;
            }
            const deleteMessage = e.target.closest('[data-delete-message]');
            if (deleteMessage) { confirmDeleteMessage(deleteMessage.getAttribute('data-delete-message')); return; }
        });
    }


    // Fetch a single project by id and open the edit modal
    async function openProjectById(id) {
        try {
            const { data, error } = await supabase
                .from('projects').select('*').eq('id', id).maybeSingle();
            if (error) throw error;
            if (!data) { showToast('Project not found.', 'warning'); return; }
            openProjectModal(data);
        } catch (err) {
            showToast('Could not load project: ' + err.message, 'error');
        }
    }

    // Fetch a single skill by id and open the edit modal
    async function openSkillById(id) {
        try {
            const { data, error } = await supabase
                .from('skills').select('*').eq('id', id).maybeSingle();
            if (error) throw error;
            if (!data) { showToast('Skill not found.', 'warning'); return; }
            openSkillModal(data);
        } catch (err) {
            showToast('Could not load skill: ' + err.message, 'error');
        }
    }

    // Show full message details (marks as read)
    async function viewMessageDetails(id) {
        try {
            const { data, error } = await supabase
                .from('contact_messages').select('*').eq('id', id).maybeSingle();
            if (error) throw error;
            if (!data) { showToast('Message not found.', 'warning'); return; }

            // Mark as read in background
            if (!data.is_read) {
                supabase.from('contact_messages').update({ is_read: true }).eq('id', id).then(() => {
                    loadMessages();
                    updateMessageBadges();
                    loadOverview();
                }).catch(() => {});
            }

            const body =
                '<div class="form-group">' +
                    '<label>From</label><div style="color:#fff">' + escapeHtml(data.name) + '</div>' +
                    '<div style="font-size:13px;color:#94a3b8">' + escapeHtml(data.email || '') +
                        (data.phone ? ' Â· ' + escapeHtml(data.phone) : '') + '</div>' +
                '</div>' +
                '<div class="form-group"><label>Subject</label><div style="color:#e2e8f0">' +
                    escapeHtml(data.subject || '(no subject)') + '</div></div>' +
                '<div class="form-group"><label>Message</label><div style="color:#e2e8f0;line-height:1.6">' +
                    escapeHtml(data.message || '') + '</div></div>' +
                '<div class="form-group"><label>Received</label><div>' + escapeHtml(formatDate(data.created_at)) + '</div></div>';
            const footer =
                '<button class="btn btn-secondary" data-close-modal>Close</button>' +
                '<a class="btn btn-primary" href="mailto:' + escapeHtml(data.email || '') +
                    '?subject=' + encodeURIComponent('Re: ' + (data.subject || 'Your message')) +
                    '" target="_blank"><i class="fas fa-reply"></i> Reply</a>' +
                '<button class="btn btn-danger" id="msg-delete-btn"><i class="fas fa-trash-alt"></i> Delete</button>';
            openModal('Message Details', body, footer);
            const delBtn = $('#msg-delete-btn');
            if (delBtn) delBtn.addEventListener('click', () => { closeModal(); confirmDeleteMessage(id); });
        } catch (err) {
            showToast('Could not load message: ' + err.message, 'error');
        }
    }

    // ==========================================================
    // AUTH STATE CHANGE LISTENER
    // ==========================================================
    function bindAuthListener() {
        supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_IN' && session) {
                currentUser = session.user;
                showDashboard();
                loadAllData();
            } else if (event === 'SIGNED_OUT') {
                currentUser = null;
                showLogin();
                loginForm && loginForm.reset();
            } else if (event === 'TOKEN_REFRESHED' && session) {
                currentUser = session.user;
            }
        });
    }

    // ==========================================================
    // STATIC LISTENERS
    // ==========================================================
    function bindStaticListeners() {
        // Password visibility toggle
        const toggleBtn = document.querySelector('.toggle-password');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                const isPassword = loginPassword.type === 'password';
                loginPassword.type = isPassword ? 'text' : 'password';
                toggleBtn.innerHTML = isPassword
                    ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>';
            });
        }

        // Login form
        if (loginForm) loginForm.addEventListener('submit', handleLogin);

        // Logout
        if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

        // Desktop sidebar collapse
        if (sidebarToggle) sidebarToggle.addEventListener('click', toggleSidebarCollapse);

        // Mobile sidebar toggle + overlay
        if (mobileMenuToggle) mobileMenuToggle.addEventListener('click', toggleMobileSidebar);
        if (sidebarOverlay) sidebarOverlay.addEventListener('click', closeMobileSidebar);

        // Modal close button
        if (modalClose) modalClose.addEventListener('click', closeModal);

        // Close modal on Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeModal();
        });
    }

    // ==========================================================
    // INIT
    // ==========================================================
    function init() {
        bindStaticListeners();
        bindFilterTabs();
        bindDelegatedEvents();
        bindSettingsForms();
        bindAuthListener();
        checkSession();
    }

    init();
});

