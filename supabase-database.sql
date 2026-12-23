-- ============================================================
-- YEMITT TECH - COMPLETE SUPABASE DATABASE SCHEMA
-- ============================================================
-- 1. Run this whole file in: Supabase Dashboard -> SQL Editor -> Run
-- 2. Then create your admin login:
--    Supabase Dashboard -> Authentication -> Users -> Add user
--    Email:    yemitt001@gmail.com
--    Password: Opeyemi001
-- 3. Then run the block at the very bottom of this file to
--    register that Auth login as a site admin.
-- ============================================================

-- ============================================================
-- A. ADMIN USERS (staff accounts that manage the site)
-- ============================================================
CREATE TABLE IF NOT EXISTS admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_id UUID UNIQUE,                -- links to auth.users(id)
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'editor')),
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- B. SKILLS (shown in the Skills section)
-- ============================================================
CREATE TABLE IF NOT EXISTS skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    icon TEXT,
    proficiency INTEGER DEFAULT 50 CHECK (proficiency >= 0 AND proficiency <= 100),
    category TEXT DEFAULT 'general',
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- C. SERVICES (cards in the Services section)
-- ============================================================
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    icon TEXT DEFAULT 'fas fa-code',
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- D. PROJECTS (portfolio project cards)
-- ============================================================
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    demo_url TEXT,
    github_url TEXT,
    tags TEXT[],
    display_order INTEGER DEFAULT 0,
    is_featured BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- E. REVIEWS (client testimonials, moderated)
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_name TEXT NOT NULL,
    client_email TEXT,
    client_role TEXT,
    avatar_url TEXT,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT NOT NULL,
    is_approved BOOLEAN DEFAULT false,
    is_featured BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- F. CONTACT MESSAGES (submitted from the website contact form)
-- ============================================================
CREATE TABLE IF NOT EXISTS contact_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT,
    message TEXT NOT NULL,
    phone TEXT,
    is_read BOOLEAN DEFAULT false,
    is_replied BOOLEAN DEFAULT false,
    replied_at TIMESTAMPTZ,
    replied_by UUID REFERENCES admin_users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- G. SITE SETTINGS (key/value configuration, e.g. hero text)
-- ============================================================
CREATE TABLE IF NOT EXISTS site_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT UNIQUE NOT NULL,
    setting_value TEXT,
    setting_type TEXT DEFAULT 'text' CHECK (setting_type IN ('text', 'number', 'boolean', 'json', 'url')),
    description TEXT,
    group_name TEXT DEFAULT 'general',
    updated_by UUID REFERENCES admin_users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- H. SOCIAL LINKS (github, linkedin, twitter, dribbble...)
-- ============================================================
CREATE TABLE IF NOT EXISTS social_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    platform TEXT NOT NULL,
    platform_name TEXT,
    url TEXT NOT NULL,
    icon TEXT,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- I. SITE STATS (counters shown on the site)
-- ============================================================
CREATE TABLE IF NOT EXISTS site_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stat_key TEXT UNIQUE NOT NULL,
    stat_value INTEGER DEFAULT 0,
    stat_label TEXT,
    stat_icon TEXT,
    display_order INTEGER DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- J. ACTIVITY LOG (audit trail of admin actions)
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES admin_users(id),
    action TEXT NOT NULL,
    table_affected TEXT,
    record_id UUID,
    old_value JSONB,
    new_value JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SEED / DEFAULT DATA  (safe to re-run - uses ON CONFLICT)
-- ============================================================

-- Default skills
INSERT INTO skills (name, icon, proficiency, category, display_order) VALUES
    ('HTML5', 'fab fa-html5', 95, 'frontend', 1),
    ('CSS3', 'fab fa-css3-alt', 90, 'frontend', 2),
    ('JavaScript', 'fab fa-js', 85, 'frontend', 3),
    ('React', 'fab fa-react', 80, 'frontend', 4),
    ('Node.js', 'fab fa-node-js', 75, 'backend', 5),
    ('Python', 'fab fa-python', 70, 'backend', 6)
ON CONFLICT DO NOTHING;

-- Default services
INSERT INTO services (title, description, icon, display_order) VALUES
    ('Web Development', 'Custom websites built with modern technologies. Responsive, fast, and optimized for search engines.', 'fas fa-code', 1),
    ('UI/UX Design', 'Clean, intuitive interfaces that engage users and enhance their experience with your brand.', 'fas fa-palette', 2),
    ('Responsive Design', 'Mobile-first approach ensuring your website looks and works perfectly on all devices.', 'fas fa-mobile-alt', 3),
    ('Backend Development', 'Robust APIs, database management, and server-side logic to power your web applications.', 'fas fa-server', 4)
ON CONFLICT DO NOTHING;

-- Default social links
INSERT INTO social_links (platform, platform_name, url, icon, display_order) VALUES
    ('github', 'GitHub', 'https://github.com/yemitt', 'fab fa-github', 1),
    ('linkedin', 'LinkedIn', 'https://linkedin.com/in/yemitt', 'fab fa-linkedin', 2),
    ('twitter', 'Twitter', 'https://twitter.com/yemitt', 'fab fa-twitter', 3),
    ('dribbble', 'Dribbble', 'https://dribbble.com/yemitt', 'fab fa-dribbble', 4)
ON CONFLICT DO NOTHING;

-- Default site settings
INSERT INTO site_settings (setting_key, setting_value, setting_type, description, group_name) VALUES
    ('site_name', 'Yemitt Tech', 'text', 'Website name', 'general'),
    ('site_email', 'yemitt001@gmail.com', 'text', 'Contact email', 'general'),
    ('site_phone', '+2349067470700', 'text', 'Contact phone', 'general'),
    ('site_location', 'Nigeria - Available worldwide', 'text', 'Business location', 'general'),
    ('hero_title', 'Building Modern Websites That Bring Ideas to Life', 'text', 'Hero section title', 'hero'),
    ('hero_description', 'I build responsive, user-friendly, and high-performance websites for businesses and individuals.', 'text', 'Hero description', 'hero'),
    ('about_heading', 'Full-Stack Developer & Problem Solver', 'text', 'About section heading', 'about'),
    ('cv_file_url', 'assets/cv.pdf', 'url', 'CV file URL', 'files'),
    ('profile_image_url', 'assets/images/profile.jpg', 'url', 'Profile image URL', 'files'),
    ('about_image_url', 'assets/images/about.jpg', 'url', 'About section image URL', 'files'),
    ('whatsapp_number', '2349067470700', 'text', 'WhatsApp number without +', 'social'),
    ('whatsapp_message', 'Hello Yemitt Tech, I am interested in your services.', 'text', 'WhatsApp default message', 'social')
ON CONFLICT (setting_key) DO NOTHING;

-- Default site stats
INSERT INTO site_stats (stat_key, stat_value, stat_label, stat_icon, display_order) VALUES
    ('projects_completed', 25, 'Projects Completed', 'fas fa-project-diagram', 1),
    ('happy_clients', 15, 'Happy Clients', 'fas fa-smile', 2),
    ('years_experience', 3, 'Years Experience', 'fas fa-calendar', 3),
    ('coffee_cups', 500, 'Coffee Cups', 'fas fa-coffee', 4)
ON CONFLICT (stat_key) DO NOTHING;

-- ============================================================
-- TRIGGER HELPER FUNCTION  (auto-updates updated_at)
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW(); RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply auto-timestamp to every table that has updated_at
CREATE TRIGGER t_admin_users_updated_at    BEFORE UPDATE ON admin_users     FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER t_skills_updated_at           BEFORE UPDATE ON skills           FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER t_services_updated_at      BEFORE UPDATE ON services         FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER t_projects_updated_at         BEFORE UPDATE ON projects        FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER t_reviews_updated_at          BEFORE UPDATE ON reviews         FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER t_site_settings_updated_at     BEFORE UPDATE ON site_settings   FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER t_social_links_updated_at      BEFORE UPDATE ON social_links    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY (all tables)
-- ============================================================
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS POLICIES: ADMIN  (authenticated users = full CRUD)
-- ============================================================
-- Admins (anyone signed in with Supabase Auth) can do anything

CREATE POLICY admin_full ON admin_users        FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY admin_full ON skills            FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY admin_full ON services           FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY admin_full ON projects           FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY admin_full ON reviews            FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY admin_full ON contact_messages    FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY admin_full ON site_settings      FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY admin_full ON social_links       FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY admin_full ON site_stats         FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY admin_full ON activity_log        FOR ALL USING (auth.role() = 'authenticated');

-- ============================================================
-- RLS POLICIES: PUBLIC  (read-only for site, form submits)
-- ============================================================
-- Anyone can READ skills, services, projects (shown on site)
CREATE POLICY public_read_skills ON skills   FOR SELECT USING (true);
CREATE POLICY public_read_services ON services FOR SELECT USING (is_active = true);
CREATE POLICY public_read_projects ON projects  FOR SELECT USING (is_active = true);
-- Anyone can READ approved reviews
CREATE POLICY public_read_reviews ON reviews   FOR SELECT USING (is_approved = true);
-- Anyone can READ site settings and stats
CREATE POLICY public_read_settings ON site_settings FOR SELECT USING (true);
CREATE POLICY public_read_social_links ON social_links FOR SELECT USING (is_active = true);
CREATE POLICY public_read_stats ON site_stats FOR SELECT USING (true);
-- Anyone can SUBMIT contact form and review form
CREATE POLICY public_insert_contact ON contact_messages FOR INSERT WITH CHECK (true);
CREATE POLICY public_insert_review ON reviews  FOR INSERT WITH CHECK (true);

-- ============================================================
-- PERFORMANCE INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_reviews_approved  ON reviews(is_approved) WHERE is_approved = true;
CREATE INDEX IF NOT EXISTS idx_reviews_featured ON reviews(is_featured);
CREATE INDEX IF NOT EXISTS idx_messages_read     ON contact_messages(is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_projects_active    ON projects(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_services_active    ON services(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_skills_active     ON skills(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_activity_user     ON activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_time    ON activity_log(created_at DESC);
--
-- USEFUL VIEWS
--
CREATE OR REPLACE VIEW approved_reviews AS
  SELECT * FROM reviews WHERE is_approved = true ORDER BY is_featured DESC, created_at DESC;

CREATE OR REPLACE VIEW active_services AS
  SELECT * FROM services WHERE is_active = true ORDER BY display_order;

CREATE OR REPLACE VIEW active_projects AS
  SELECT * FROM projects WHERE is_active = true ORDER BY display_order;

CREATE OR REPLACE VIEW active_skills AS
  SELECT * FROM skills WHERE is_active = true ORDER BY display_order;

CREATE OR REPLACE VIEW dashboard_stats AS
SELECT
  (SELECT COUNT(*) FROM contact_messages WHERE NOT is_read) AS unread_messages,
  (SELECT COUNT(*) FROM reviews WHERE NOT is_approved) AS pending_reviews,
  (SELECT COUNT(*) FROM projects) AS total_projects,
  (SELECT COUNT(*) FROM skills WHERE is_active) AS total_skills,
  (SELECT COUNT(*) FROM reviews WHERE is_approved) AS approved_reviews,
  (SELECT COUNT(*) FROM contact_messages) AS total_messages;
-- ============================================================
-- ADMIN SETUP
-- ============================================================
-- Step 1: Create the Auth user in Supabase Dashboard:
--    Authentication -> Users -> Add user
--    Email:    yemitt001@gmail.com
--    Password: Opeyemi001
--    (Enable Auto Confirm so email verification is skipped)
--
-- Step 2: After creating the user, run the INSERT below to
--    link the Auth user to admin_users with super_admin role:

INSERT INTO admin_users (auth_id, email, full_name, role)
SELECT id, email,
       SPLIT_PART(email, '@', 1) || 'Admin',
       'super_admin'
FROM auth.users
WHERE email = 'yemitt001@gmail.com'
ON CONFLICT (email) DO NOTHING;

-- ============================================================
-- SCHEMA COMPLETE - YEMITT TECH
-- ============================================================

