#!/bin/bash
# Скрипт диагностики FTP подключения для FoodOrder
# Запуск: bash ftp_диагностика.sh

# Настройки (измените если нужно)
FTP_HOST="192.168.0.18"
FTP_PORT="21"

# Цвета
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔══════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   FTP ДИАГНОСТИКА: $FTP_HOST:$FTP_PORT   ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════╝${NC}"
echo ""

CRITICAL_ERRORS=0
WARNINGS=0

# ===============================================
# ТЕСТ 1: PING
# ===============================================
echo -e "${BLUE}[1/7] PING тест...${NC}"
if ping -c 3 -W 3 $FTP_HOST > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} Ping успешен - FTP сервер доступен в сети"
    PING_TIME=$(ping -c 1 $FTP_HOST | grep 'time=' | awk -F'time=' '{print $2}' | awk '{print $1}')
    echo "  Время отклика: $PING_TIME"
else
    echo -e "${RED}✗${NC} Ping FAILED - FTP сервер недоступен!"
    echo -e "${YELLOW}  Возможные причины:${NC}"
    echo "  • FTP сервер выключен или не в сети"
    echo "  • Неправильный IP адрес: $FTP_HOST"
    echo "  • Проблема с сетевым подключением"
    echo "  • Файрвол блокирует ICMP пакеты"
    ((CRITICAL_ERRORS++))
fi
echo ""

# ===============================================
# ТЕСТ 2: ПОРТ 21
# ===============================================
echo -e "${BLUE}[2/7] Проверка порта $FTP_PORT...${NC}"
if timeout 5 bash -c "echo > /dev/tcp/$FTP_HOST/$FTP_PORT" 2>/dev/null; then
    echo -e "${GREEN}✓${NC} Порт $FTP_PORT открыт - FTP сервис работает"
else
    echo -e "${RED}✗${NC} Порт $FTP_PORT ЗАКРЫТ или недоступен!"
    echo -e "${YELLOW}  Возможные причины:${NC}"
    echo "  • FTP сервер не запущен (vsftpd/proftpd)"
    echo "  • Файрвол блокирует порт 21"
    echo "  • FTP сервис слушает другой порт"
    echo ""
    echo "  Решение на FTP сервере:"
    echo "    sudo systemctl start vsftpd"
    echo "    sudo ufw allow 21/tcp"
    ((CRITICAL_ERRORS++))
fi
echo ""

# ===============================================
# ТЕСТ 3: СЕТЕВОЙ ИНТЕРФЕЙС
# ===============================================
echo -e "${BLUE}[3/7] Проверка сетевого интерфейса...${NC}"
LOCAL_IP=$(ip -4 addr show | grep -oP '(?<=inet\s)\d+(\.\d+){3}' | grep -v '127.0.0.1' | head -1)
if [ -n "$LOCAL_IP" ]; then
    echo -e "${GREEN}✓${NC} Локальный IP адрес: $LOCAL_IP"
    
    # Проверка подсети
    LOCAL_SUBNET=$(echo $LOCAL_IP | cut -d. -f1-3)
    FTP_SUBNET=$(echo $FTP_HOST | cut -d. -f1-3)
    
    if [ "$LOCAL_SUBNET" == "$FTP_SUBNET" ]; then
        echo -e "${GREEN}✓${NC} Та же подсеть - прямое подключение возможно"
    else
        echo -e "${YELLOW}⚠${NC} Разные подсети!"
        echo "  Локальная: $LOCAL_SUBNET.x"
        echo "  FTP сервер: $FTP_SUBNET.x"
        echo "  Требуется настройка маршрутизации"
        ((WARNINGS++))
    fi
else
    echo -e "${RED}✗${NC} Не удалось определить локальный IP"
    ((CRITICAL_ERRORS++))
fi
echo ""

# ===============================================
# ТЕСТ 4: МАРШРУТИЗАЦИЯ
# ===============================================
echo -e "${BLUE}[4/7] Проверка маршрута к FTP серверу...${NC}"
ROUTE_CHECK=$(ip route get $FTP_HOST 2>&1)
if echo "$ROUTE_CHECK" | grep -q "via\|dev"; then
    echo -e "${GREEN}✓${NC} Маршрут существует"
    echo "  $ROUTE_CHECK"
else
    echo -e "${RED}✗${NC} Маршрут не найден!"
    echo "  $ROUTE_CHECK"
    echo ""
    echo "  Решение - добавьте default gateway:"
    echo "    sudo ip route add default via 192.168.0.1 dev eth0"
    ((CRITICAL_ERRORS++))
fi
echo ""

# ===============================================
# ТЕСТ 5: DEFAULT GATEWAY
# ===============================================
echo -e "${BLUE}[5/7] Проверка Default Gateway...${NC}"
GATEWAY=$(ip route | grep default | awk '{print $3}' | head -1)
if [ -n "$GATEWAY" ]; then
    echo -e "${GREEN}✓${NC} Default gateway: $GATEWAY"
else
    echo -e "${RED}✗${NC} Default gateway не настроен!"
    echo "  Это критическая проблема для сетевого подключения"
    echo ""
    echo "  Решение:"
    echo "    sudo ip route add default via 192.168.0.1 dev eth0"
    ((CRITICAL_ERRORS++))
fi
echo ""

# ===============================================
# ТЕСТ 6: TRACEROUTE
# ===============================================
echo -e "${BLUE}[6/7] Трассировка маршрута...${NC}"
if command -v traceroute &> /dev/null; then
    echo "Путь до $FTP_HOST:"
    traceroute -n -m 5 $FTP_HOST 2>&1 | head -6
else
    echo -e "${YELLOW}⚠${NC} traceroute не установлен (необязательно)"
    echo "  Установка: sudo apt install traceroute"
fi
echo ""

# ===============================================
# ТЕСТ 7: FTP BANNER
# ===============================================
echo -e "${BLUE}[7/7] Получение FTP приветствия...${NC}"
FTP_BANNER=$(timeout 3 bash -c "nc $FTP_HOST $FTP_PORT" 2>&1 | head -1)
if [ -n "$FTP_BANNER" ] && echo "$FTP_BANNER" | grep -q "220"; then
    echo -e "${GREEN}✓${NC} FTP сервер отвечает:"
    echo "  $FTP_BANNER"
else
    echo -e "${YELLOW}⚠${NC} Не удалось получить FTP приветствие"
    echo "  (порт может быть открыт, но FTP не отвечает)"
fi
echo ""

# ===============================================
# ИТОГОВЫЙ ОТЧЕТ
# ===============================================
echo -e "${BLUE}╔══════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║           ИТОГОВЫЙ ОТЧЕТ                 ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════╝${NC}"
echo ""

if [ $CRITICAL_ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║  ✓ ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ УСПЕШНО!     ║${NC}"
    echo -e "${GREEN}║  FTP подключение должно работать       ║${NC}"
    echo -e "${GREEN}╚════════════════════════════════════════╝${NC}"
    echo ""
    echo "Следующий шаг:"
    echo "  Проверьте подключение в FoodOrder:"
    echo "  SuperAdmin → FTP Синхронизация → Тест подключения"
    
elif [ $CRITICAL_ERRORS -eq 0 ] && [ $WARNINGS -gt 0 ]; then
    echo -e "${YELLOW}╔════════════════════════════════════════╗${NC}"
    echo -e "${YELLOW}║  ⚠ НАЙДЕНО $WARNINGS ПРЕДУПРЕЖДЕНИЙ             ║${NC}"
    echo -e "${YELLOW}║  Проблемы некритичные                  ║${NC}"
    echo -e "${YELLOW}╚════════════════════════════════════════╝${NC}"
    echo ""
    echo "Попробуйте подключиться в FoodOrder."
    echo "Если не работает, смотрите предупреждения выше."
    
else
    echo -e "${RED}╔════════════════════════════════════════╗${NC}"
    echo -e "${RED}║  ✗ ОБНАРУЖЕНО $CRITICAL_ERRORS КРИТИЧЕСКИХ ПРОБЛЕМ!  ║${NC}"
    echo -e "${RED}║  FTP подключение НЕ будет работать     ║${NC}"
    echo -e "${RED}╚════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${YELLOW}РЕКОМЕНДУЕМЫЕ ДЕЙСТВИЯ:${NC}"
    echo ""
    
    if ! ping -c 1 -W 2 $FTP_HOST > /dev/null 2>&1; then
        echo "1. Проверьте что FTP сервер $FTP_HOST включен"
        echo "2. Проверьте правильность IP адреса"
        echo "3. Проверьте сетевое подключение"
        echo ""
    fi
    
    if ! timeout 3 bash -c "echo > /dev/tcp/$FTP_HOST/$FTP_PORT" 2>/dev/null; then
        echo "На FTP сервере ($FTP_HOST) выполните:"
        echo "  sudo systemctl start vsftpd"
        echo "  sudo systemctl enable vsftpd"
        echo "  sudo ufw allow 21/tcp"
        echo "  sudo ufw allow 20/tcp"
        echo ""
    fi
    
    if [ -z "$GATEWAY" ]; then
        echo "На сервере FoodOrder добавьте gateway:"
        echo "  sudo ip route add default via 192.168.0.1 dev eth0"
        echo ""
    fi
    
    echo "Подробная инструкция: FTP_ДИАГНОСТИКА_И_РЕШЕНИЕ.md"
fi

echo ""
echo -e "${BLUE}═══════════════════════════════════════════${NC}"
echo "Дата: $(date)"
echo "FTP сервер: $FTP_HOST:$FTP_PORT"
echo "Критических ошибок: $CRITICAL_ERRORS"
echo "Предупреждений: $WARNINGS"
echo -e "${BLUE}═══════════════════════════════════════════${NC}"

# Выход с кодом ошибки если есть критические проблемы
exit $CRITICAL_ERRORS
