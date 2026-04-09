import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

/**
 * Проверяет, является ли строка bcrypt хешем
 * @param password - строка для проверки
 * @returns true если это bcrypt хеш, false если plain text
 */
export function isHashed(password: string): boolean {
    // Bcrypt хеши начинаются с $2a$, $2b$ или $2y$
    return /^\$2[aby]\$/.test(password);
}

/**
 * Хеширует пароль с использованием bcrypt
 * @param password - plain text пароль
 * @returns Promise с хешированным паролем
 */
export async function hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Сравнивает plain text пароль с хешем
 * @param password - plain text пароль
 * @param hash - bcrypt хеш
 * @returns Promise<boolean> - true если пароли совпадают
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
}

/**
 * Универсальная функция для проверки пароля
 * Поддерживает как plain text (для миграции), так и хешированные пароли
 * @param inputPassword - введенный пользователем пароль
 * @param storedPassword - пароль из БД (может быть plain text или хеш)
 * @returns Promise<boolean> - true если пароли совпадают
 */
export async function verifyPassword(
    inputPassword: string,
    storedPassword: string
): Promise<boolean> {
    // Если пароль в БД уже хеширован - используем bcrypt compare
    if (isHashed(storedPassword)) {
        return await comparePassword(inputPassword, storedPassword);
    }

    // Иначе это plain text - сравниваем напрямую (для миграции)
    return inputPassword === storedPassword;
}
