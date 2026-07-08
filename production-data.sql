-- ===============================================
-- Минимальные данные для Production базы
-- ===============================================

-- 1. Вставка администратора
INSERT INTO users (username, password, role, full_name, email, created_at)
VALUES ('admin', 'admin123', 'admin', 'Системный администратор', 'admin@system.local', NOW())
ON CONFLICT (username) DO NOTHING;

-- 2. Вставка основных организаций
INSERT INTO organizations (name, code, locations, active, created_at) VALUES
('ООО ИСК', 'ОООИСК', ARRAY['90VJA', 'Silifke OSB', '10UMX'], true, NOW()),
('OOO VEGA', 'OOOVEG', ARRAY['Silifke OSB'], true, NOW()),
('Тест (Стройлогистика Турция)', 'ТЕСТСТРОЙЛ', ARRAY['Основная'], true, NOW())
ON CONFLICT (code) DO NOTHING;

-- 3. Вставка тестового пользователя
INSERT INTO users (username, password, role, organization_id, employee_id, full_name, created_at)
SELECT 'ОООИСК-5522', '123456', 'user', o.id, '5522', 'Федосеенков Сергей Александрович', NOW()
FROM organizations o WHERE o.code = 'ОООИСК'
ON CONFLICT (username) DO NOTHING;

-- 4. Проверка результата
SELECT 'Организации:' as info, COUNT(*) as count FROM organizations
UNION ALL
SELECT 'Пользователи:', COUNT(*) FROM users;
