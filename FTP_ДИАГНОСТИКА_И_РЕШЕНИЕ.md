# 🔧 РЕШЕНИЕ ПРОБЛЕМЫ FTP ПОДКЛЮЧЕНИЯ

## Ошибка: `ENETUNREACH 192.168.0.18:21`

**Дата:** 19 ноября 2025  
**Ошибка:** `FTP connection failed: connect ENETUNREACH 192.168.0.18:21 (control socket)`

---

## 📋 ЧТО ОЗНАЧАЕТ ОШИБКА

`ENETUNREACH` = **Network is unreachable** (Сеть недоступна)

Это означает что ваш сервер FoodOrder (`/home/frodor/foodorder/`) **не может установить сетевое соединение** с FTP сервером `192.168.0.18` на порту `21`.

---

## 🔍 ПОШАГОВАЯ ДИАГНОСТИКА

### ШАГ 1: Проверьте доступность FTP сервера

На сервере FoodOrder выполните:

```bash
# Проверка 1: Пингуется ли FTP сервер?
ping 192.168.0.18 -c 4

# Ожидаемый результат:
# ✅ 4 packets transmitted, 4 received, 0% packet loss
# ❌ Network is unreachable или 100% packet loss
```

**Если пинг НЕ проходит:**
- FTP сервер выключен или недоступен
- Проблема с сетевыми настройками
- Разные подсети/нет маршрута

**Переходите к Шагу 2 ↓**

---

### ШАГ 2: Проверьте открыт ли порт 21

```bash
# Проверка 2: Открыт ли порт 21?
telnet 192.168.0.18 21

# ИЛИ используйте nc (netcat):
nc -zv 192.168.0.18 21

# Ожидаемый результат:
# ✅ "Connection to 192.168.0.18 21 port [tcp/ftp] succeeded!"
# ❌ "Connection refused" - FTP сервер не запущен
# ❌ "No route to host" - проблема с сетью/файрволом
```

**Если подключение не удалось:**
- Порт 21 закрыт файрволом
- FTP сервер не запущен
- Неправильный IP адрес

**Переходите к Шагу 3 ↓**

---

### ШАГ 3: Проверьте сетевые маршруты

```bash
# Проверка 3: Есть ли маршрут к 192.168.0.18?
ip route get 192.168.0.18

# Ожидаемый результат:
# ✅ 192.168.0.18 via 192.168.0.1 dev eth0 src 192.168.0.X
# ❌ RTNETLINK answers: Network is unreachable

# Проверьте таблицу маршрутизации:
ip route show

# Должна быть строка default via:
# default via 192.168.0.1 dev eth0
```

**Если маршрута нет:**
- Нет default gateway
- Неправильная подсеть
- Проблема с сетевыми настройками

**Переходите к Шагу 4 ↓**

---

### ШАГ 4: Проверьте настройки сети на сервере FoodOrder

```bash
# Проверка 4: Какой IP у сервера FoodOrder?
ip addr show

# Найдите ваш основной сетевой интерфейс (обычно eth0 или ens33)
# Должен быть IP из той же подсети, например:
# 192.168.0.X/24 (где X - число от 1 до 254)

# Проверьте что вы в той же подсети что и 192.168.0.18
```

**Если IP сервера FoodOrder не из подсети 192.168.0.x:**
- Сервера в разных подсетях
- Нужна настройка маршрутизации
- Неправильные сетевые настройки

**Переходите к разделу "РЕШЕНИЯ" ↓**

---

## 🔧 РЕШЕНИЯ ПРОБЛЕМ

### РЕШЕНИЕ 1: FTP сервер не запущен или недоступен

**Проблема:** `ping 192.168.0.18` не работает

**На машине 192.168.0.18 выполните:**

```bash
# Проверьте работает ли FTP сервер
sudo systemctl status vsftpd
# ИЛИ
sudo systemctl status proftpd

# Если остановлен, запустите:
sudo systemctl start vsftpd
sudo systemctl enable vsftpd

# Проверьте что FTP слушает порт 21:
sudo netstat -tulpn | grep :21
# Должно показать:
# tcp  0  0  0.0.0.0:21  0.0.0.0:*  LISTEN  1234/vsftpd
```

---

### РЕШЕНИЕ 2: Файрвол блокирует порт 21

**Проблема:** `telnet 192.168.0.18 21` не подключается

**На FTP сервере (192.168.0.18) откройте порты:**

```bash
# Для UFW (Ubuntu/Debian):
sudo ufw allow 21/tcp
sudo ufw allow 20/tcp
sudo ufw reload
sudo ufw status

# Для firewalld (CentOS/RHEL):
sudo firewall-cmd --permanent --add-service=ftp
sudo firewall-cmd --reload
sudo firewall-cmd --list-all

# Для iptables:
sudo iptables -A INPUT -p tcp --dport 21 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 20 -j ACCEPT
sudo iptables-save
```

**На сервере FoodOrder проверьте исходящие соединения:**

```bash
# Обычно исходящие соединения разрешены, но проверьте:
sudo iptables -L OUTPUT -n -v | grep -E "21|20"

# Если блокируются, разрешите:
sudo iptables -A OUTPUT -p tcp --dport 21 -j ACCEPT
```

---

### РЕШЕНИЕ 3: Нет маршрута к сети

**Проблема:** `ip route get 192.168.0.18` показывает "Network is unreachable"

**Добавьте default gateway:**

```bash
# Узнайте IP вашего роутера (обычно 192.168.0.1)
ip route show

# Если нет default via, добавьте:
# Замените 192.168.0.1 на IP вашего роутера
# Замените eth0 на ваш интерфейс
sudo ip route add default via 192.168.0.1 dev eth0

# Проверьте:
ip route show
ping 192.168.0.18

# Сделайте настройку постоянной:
# Отредактируйте /etc/netplan/01-netcfg.yaml (Ubuntu) или
# /etc/network/interfaces (Debian)
```

**Пример для netplan:**
```yaml
network:
  version: 2
  ethernets:
    eth0:
      dhcp4: no
      addresses: [192.168.0.X/24]  # Ваш IP
      gateway4: 192.168.0.1
      nameservers:
        addresses: [8.8.8.8, 8.8.4.4]
```

После изменений:
```bash
sudo netplan apply
```

---

### РЕШЕНИЕ 4: Неправильный IP адрес FTP сервера

**Проблема:** IP адрес `192.168.0.18` неправильный или изменился

**Найдите правильный IP FTP сервера:**

```bash
# Сканируйте сеть (установите nmap если нет):
sudo apt install nmap
sudo nmap -p 21 192.168.0.0/24

# Покажет все машины с открытым портом 21

# Или проверьте на FTP сервере:
ip addr show
```

**Обновите настройки в FoodOrder:**

В веб-интерфейсе FoodOrder:
1. Войдите как SuperAdmin
2. Перейдите в "FTP Синхронизация"
3. Обновите поле "Хост FTP сервера" на правильный IP
4. Сохраните настройки
5. Нажмите "Тест подключения"

---

### РЕШЕНИЕ 5: Разные подсети (нужна маршрутизация)

**Проблема:** FoodOrder сервер и FTP сервер в разных подсетях

**Пример:**
- FoodOrder сервер: `192.168.1.100`
- FTP сервер: `192.168.0.18`

**Решение A - Настройка маршрутизации:**

На сервере FoodOrder добавьте маршрут:
```bash
# Добавьте статический маршрут через роутер
# Замените 192.168.1.1 на IP вашего роутера
sudo ip route add 192.168.0.0/24 via 192.168.1.1 dev eth0

# Проверьте:
ping 192.168.0.18
```

**Решение B - Изменить IP одного из серверов:**

Переместите оба сервера в одну подсеть (рекомендуется если возможно).

---

### РЕШЕНИЕ 6: Режим FTP (Active vs Passive)

**Проблема:** Порт 21 открывается, но данные не передаются

FTP использует **два** соединения:
- **Контрольное** (порт 21) - команды
- **Данных** (порт 20 или динамический) - передача файлов

**На FTP сервере настройте Passive режим:**

Отредактируйте `/etc/vsftpd.conf`:
```bash
sudo nano /etc/vsftpd.conf

# Добавьте/измените:
pasv_enable=YES
pasv_min_port=40000
pasv_max_port=40100
pasv_address=192.168.0.18
```

Откройте порты в файрволе:
```bash
sudo ufw allow 40000:40100/tcp
sudo systemctl restart vsftpd
```

**В настройках FoodOrder проверьте:**
- Используется ли passive режим (обычно да для basic-ftp)

---

## 🧪 ТЕСТИРОВАНИЕ ПОДКЛЮЧЕНИЯ

После применения решений, протестируйте:

### Тест 1: Базовая связность
```bash
ping 192.168.0.18 -c 4
```

### Тест 2: Порт 21
```bash
telnet 192.168.0.18 21
# Должны увидеть: 220 Welcome to FTP...
# Нажмите Ctrl+] затем quit для выхода
```

### Тест 3: FTP подключение с командной строки
```bash
ftp 192.168.0.18
# Введите username
# Введите password
# Если успешно: ftp> prompt

# Протестируйте команды:
ls
pwd
quit
```

### Тест 4: Подключение через basic-ftp (node.js)
```bash
cd /home/frodor/foodorder/
node -e "
const ftp = require('basic-ftp');
const client = new ftp.Client();
client.ftp.verbose = true;
(async () => {
  try {
    await client.access({
      host: '192.168.0.18',
      user: 'ваш_логин',
      password: 'ваш_пароль',
      port: 21
    });
    console.log('✓ FTP подключение успешно!');
    await client.list();
    client.close();
  } catch(err) {
    console.error('✗ Ошибка:', err.message);
  }
})();
"
```

### Тест 5: Проверка в веб-интерфейсе FoodOrder
1. Войдите как SuperAdmin
2. Перейдите: FTP Синхронизация
3. Нажмите кнопку "Тест подключения"
4. Должно показать успех с зеленой галочкой

---

## 📊 ДИАГНОСТИЧЕСКИЙ СКРИПТ

Создайте файл `ftp_check.sh`:

```bash
#!/bin/bash

FTP_HOST="192.168.0.18"
FTP_PORT="21"

echo "================================"
echo "FTP ДИАГНОСТИКА: $FTP_HOST:$FTP_PORT"
echo "================================"
echo ""

# 1. Ping
echo "1. PING тест:"
if ping -c 2 -W 2 $FTP_HOST > /dev/null 2>&1; then
    echo "✓ Пинг успешен"
else
    echo "✗ Пинг не проходит - FTP сервер недоступен"
    exit 1
fi

# 2. Порт 21
echo ""
echo "2. ПОРТ $FTP_PORT тест:"
if timeout 3 bash -c "echo > /dev/tcp/$FTP_HOST/$FTP_PORT" 2>/dev/null; then
    echo "✓ Порт $FTP_PORT открыт"
else
    echo "✗ Порт $FTP_PORT закрыт или недоступен"
    exit 1
fi

# 3. Маршрут
echo ""
echo "3. МАРШРУТ тест:"
ROUTE=$(ip route get $FTP_HOST 2>&1)
if echo "$ROUTE" | grep -q "via"; then
    echo "✓ Маршрут существует: $ROUTE"
else
    echo "⚠ Маршрут: $ROUTE"
fi

# 4. Сетевой интерфейс
echo ""
echo "4. СЕТЕВЫЕ ИНТЕРФЕЙСЫ:"
ip addr show | grep -E "inet |mtu"

# 5. Таблица маршрутизации
echo ""
echo "5. ТАБЛИЦА МАРШРУТИЗАЦИИ:"
ip route show

echo ""
echo "================================"
echo "ДИАГНОСТИКА ЗАВЕРШЕНА"
echo "================================"
```

Запуск:
```bash
chmod +x ftp_check.sh
./ftp_check.sh
```

---

## 🎯 БЫСТРОЕ РЕШЕНИЕ (ЧЕКЛИСТ)

Выполните по порядку:

```bash
# 1. Проверка связи
ping 192.168.0.18 -c 4

# 2. Проверка порта
telnet 192.168.0.18 21

# 3. На FTP сервере (если у вас есть доступ):
# sudo systemctl status vsftpd
# sudo systemctl start vsftpd
# sudo ufw allow 21/tcp

# 4. Проверка маршрута
ip route get 192.168.0.18

# 5. Если нет маршрута:
# sudo ip route add default via 192.168.0.1 dev eth0

# 6. Тест в FoodOrder
# Веб-интерфейс → FTP Синхронизация → Тест подключения
```

---

## 📞 ЧАСТЫЕ ВОПРОСЫ

### В: Пинг работает, но FTP не подключается
**О:** Проблема с FTP сервером или файрволом. Проверьте:
- `sudo systemctl status vsftpd` на FTP сервере
- `sudo ufw status` - открыт ли порт 21

### В: Работает telnet, но basic-ftp выдает ошибку
**О:** Возможно проблема с passive режимом. Настройте на FTP сервере:
- `pasv_enable=YES` в `/etc/vsftpd.conf`
- Откройте порты 40000-40100 в файрволе

### В: Разные подсети, как подключить?
**О:** Нужна маршрутизация:
```bash
sudo ip route add 192.168.0.0/24 via ROUTER_IP dev eth0
```

### В: IP адрес FTP сервера изменился
**О:** Обновите в FoodOrder:
- SuperAdmin → FTP Синхронизация → Хост FTP сервера

---

## 🆘 ВСЕ ЕЩЕ НЕ РАБОТАЕТ?

Соберите диагностическую информацию:

```bash
# Создайте файл с диагностикой
(
  echo "=== СЕТЕВЫЕ ИНТЕРФЕЙСЫ ==="
  ip addr show
  echo ""
  echo "=== МАРШРУТЫ ==="
  ip route show
  echo ""
  echo "=== PING TEST ==="
  ping -c 4 192.168.0.18
  echo ""
  echo "=== PORT TEST ==="
  nc -zv 192.168.0.18 21 2>&1
  echo ""
  echo "=== TRACEROUTE ==="
  traceroute -n 192.168.0.18 2>&1
) > ftp_diagnostic.txt

cat ftp_diagnostic.txt
```

Отправьте этот файл вашему системному администратору или разработчику.

---

**Дата создания:** 19 ноября 2025  
**Ошибка:** ENETUNREACH 192.168.0.18:21  
**Версия:** 1.0
