import { jsPDF } from 'jspdf';
import fs from 'fs';

function generateSupplierManual() {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  let yPos = 20;
  const margin = 20;
  const pageWidth = 210;
  const contentWidth = pageWidth - 2 * margin;

  // Заголовок
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('Инструкция для поставщиков', pageWidth / 2, yPos, { align: 'center' });
  
  yPos += 10;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'normal');
  doc.text('Система FoodOrder', pageWidth / 2, yPos, { align: 'center' });
  
  yPos += 15;
  doc.setFontSize(10);
  doc.text('Версия 1.0 | Октябрь 2025', pageWidth / 2, yPos, { align: 'center' });

  // Новая страница - Содержание
  doc.addPage();
  yPos = 20;
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Содержание', margin, yPos);
  
  yPos += 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  
  const contents = [
    '1. Вход в систему',
    '2. Главная страница - Отчеты',
    '3. Формирование отчета',
    '4. Экспорт отчета в Excel',
    '5. Смена пароля',
    '6. Смена языка интерфейса',
    '7. Выход из системы',
    '8. Часто задаваемые вопросы'
  ];
  
  contents.forEach(item => {
    yPos += 7;
    doc.text(item, margin, yPos);
  });

  // Раздел 1: Вход в систему
  doc.addPage();
  yPos = 20;
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Вход в систему', margin, yPos);
  
  yPos += 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Шаг 1: Откройте страницу входа', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  const loginText1 = 'Откройте веб-приложение FoodOrder в вашем браузере. Вы увидите страницу входа с следующими элементами:';
  const lines1 = doc.splitTextToSize(loginText1, contentWidth);
  doc.text(lines1, margin, yPos);
  yPos += 7 * lines1.length;
  
  yPos += 5;
  const loginElements = [
    '• Логотип системы FoodOrder сверху',
    '• Заголовок "Вход в систему" (Login / Giriş)',
    '• Поле "ID сотрудника" (Employee ID / Çalışan Kimliği)',
    '• Поле "Пароль" (Password / Şifre)',
    '• Кнопка "Войти" (Login / Giriş)',
    '• Переключатель языка в правом верхнем углу (RU / EN / TR)'
  ];
  
  loginElements.forEach(elem => {
    yPos += 6;
    const elemLines = doc.splitTextToSize(elem, contentWidth - 5);
    doc.text(elemLines, margin + 5, yPos);
  });

  yPos += 10;
  doc.setFillColor(240, 240, 240);
  doc.rect(margin, yPos - 5, contentWidth, 35, 'F');
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text('[Здесь должен быть скриншот страницы входа]', pageWidth / 2, yPos + 5, { align: 'center' });
  doc.text('Скриншот 1: Страница входа в систему', pageWidth / 2, yPos + 25, { align: 'center' });
  doc.setTextColor(0, 0, 0);
  
  yPos += 45;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Шаг 2: Введите учетные данные', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  
  const credentials = [
    '1. ID сотрудника: Введите логин, который предоставил вам администратор',
    '   Пример: Post, Supplier123 и т.д.',
    '',
    '2. Пароль: Введите ваш пароль',
    '   • Первый вход: Если вы входите впервые, пароль по умолчанию - "123456"',
    '   • Важно: Система попросит вас сменить пароль при первом входе'
  ];
  
  credentials.forEach(line => {
    yPos += 6;
    if (yPos > 270) {
      doc.addPage();
      yPos = 20;
    }
    doc.text(line, margin, yPos);
  });

  yPos += 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Шаг 3: Нажмите кнопку "Войти"', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('После успешного входа:', margin, yPos);
  yPos += 6;
  doc.text('• Если пароль "123456" - вы будете перенаправлены на страницу смены пароля', margin + 5, yPos);
  yPos += 6;
  doc.text('• Если пароль изменен - вы попадете на главную страницу отчетов', margin + 5, yPos);

  // Раздел 2: Главная страница
  doc.addPage();
  yPos = 20;
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Главная страница - Отчеты', margin, yPos);
  
  yPos += 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  const mainPageText = 'После успешного входа вы попадаете на главную (и единственную) страницу поставщика - страницу отчетов.';
  const mainPageLines = doc.splitTextToSize(mainPageText, contentWidth);
  doc.text(mainPageLines, margin, yPos);
  yPos += 7 * mainPageLines.length;

  yPos += 10;
  doc.setFillColor(240, 240, 240);
  doc.rect(margin, yPos - 5, contentWidth, 35, 'F');
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text('[Здесь должен быть скриншот страницы отчетов]', pageWidth / 2, yPos + 5, { align: 'center' });
  doc.text('Скриншот 2: Главная страница отчетов поставщика', pageWidth / 2, yPos + 25, { align: 'center' });
  doc.setTextColor(0, 0, 0);
  
  yPos += 45;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Элементы интерфейса:', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  
  const elements = [
    'Верхняя панель навигации:',
    '• Слева: Логотип FoodOrder',
    '• В центре: Заголовок "Отчеты"',
    '• Справа: Переключатель языка и меню пользователя',
    '',
    'Панель фильтров отчета:',
    '• Дата начала - календарь для выбора даты начала периода',
    '• Дата окончания - календарь для выбора даты окончания периода',
    '• Тип питания - Завтрак / Обед / Ужин / Ночное питание / Все типы',
    '• Организация - список всех доступных организаций',
    '• Точка выдачи - список всех точек выдачи',
    '• Кнопка "Сформировать отчет"',
    '• Кнопка "Экспорт в Excel" (активна после формирования отчета)'
  ];
  
  elements.forEach(elem => {
    yPos += 6;
    if (yPos > 270) {
      doc.addPage();
      yPos = 20;
    }
    doc.text(elem, margin, yPos);
  });

  yPos += 10;
  doc.setFillColor(255, 250, 200);
  doc.rect(margin, yPos - 3, contentWidth, 20, 'F');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('⚠ Важно для поставщиков с ограниченным доступом:', margin + 2, yPos + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const warningText = 'Если администратор настроил ограничения, вы будете видеть только разрешенные вам типы питания, организации и точки выдачи.';
  const warningLines = doc.splitTextToSize(warningText, contentWidth - 4);
  doc.text(warningLines, margin + 2, yPos + 9);

  // Раздел 3: Формирование отчета
  doc.addPage();
  yPos = 20;
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('3. Формирование отчета', margin, yPos);
  
  yPos += 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Шаг 1: Установите фильтры', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('Выберите параметры отчета в соответствии с вашими задачами.', margin, yPos);
  
  yPos += 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Пример 1: Отчет по всем обедам за неделю', margin, yPos);
  yPos += 6;
  doc.setFont('helvetica', 'normal');
  doc.text('• Дата начала: 24.10.2025', margin + 5, yPos);
  yPos += 5;
  doc.text('• Дата окончания: 31.10.2025', margin + 5, yPos);
  yPos += 5;
  doc.text('• Тип питания: Обед', margin + 5, yPos);
  yPos += 5;
  doc.text('• Организация: Все организации', margin + 5, yPos);
  yPos += 5;
  doc.text('• Точка выдачи: Все точки', margin + 5, yPos);
  
  yPos += 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Пример 2: Отчет по конкретной организации за день', margin, yPos);
  yPos += 6;
  doc.setFont('helvetica', 'normal');
  doc.text('• Дата начала: 31.10.2025', margin + 5, yPos);
  yPos += 5;
  doc.text('• Дата окончания: 31.10.2025', margin + 5, yPos);
  yPos += 5;
  doc.text('• Тип питания: Все типы', margin + 5, yPos);
  yPos += 5;
  doc.text('• Организация: ООО "Компания А"', margin + 5, yPos);
  yPos += 5;
  doc.text('• Точка выдачи: Все точки', margin + 5, yPos);

  yPos += 12;
  doc.setFont('helvetica', 'bold');
  doc.text('Шаг 2: Нажмите "Сформировать отчет"', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('После нажатия кнопки система:', margin, yPos);
  yPos += 6;
  doc.text('1. Покажет индикатор загрузки', margin + 5, yPos);
  yPos += 5;
  doc.text('2. Выполнит запрос к базе данных', margin + 5, yPos);
  yPos += 5;
  doc.text('3. Отобразит результаты в таблице ниже', margin + 5, yPos);

  yPos += 12;
  doc.setFont('helvetica', 'bold');
  doc.text('Шаг 3: Просмотр результатов', margin, yPos);
  
  yPos += 10;
  doc.setFont('helvetica', 'normal');
  doc.text('Таблица с результатами содержит следующие столбцы:', margin, yPos);
  
  yPos += 7;
  const columns = [
    '• Дата - Дата заказа в формате ДД.ММ.ГГГГ',
    '• Тип питания - Завтрак / Обед / Ужин / Ночное питание',
    '• ID сотрудника - Уникальный идентификатор сотрудника',
    '• ФИО сотрудника - Полное имя сотрудника',
    '• Организация - Название организации',
    '• Точка выдачи - Место, где выдавался заказ',
    '• Статус - "Подтвержден" или "Выдан"',
    '• Время выдачи - Дата и время выдачи (если применимо)'
  ];
  
  columns.forEach(col => {
    const colLines = doc.splitTextToSize(col, contentWidth - 5);
    doc.text(colLines, margin + 5, yPos);
    yPos += 6;
  });
  
  yPos += 5;
  
  doc.setFont('helvetica', 'bold');
  doc.text('Дополнительные возможности:', margin, yPos);
  yPos += 6;
  doc.setFont('helvetica', 'normal');
  doc.text('• Сортировка: кликните на заголовок столбца для сортировки', margin + 5, yPos);
  yPos += 5;
  doc.text('• Пагинация: 50 записей на страницу, навигация внизу таблицы', margin + 5, yPos);
  yPos += 5;
  doc.text('• Итоговая информация: количество показанных и общее количество заказов', margin + 5, yPos);

  // Раздел 4: Экспорт в Excel
  doc.addPage();
  yPos = 20;
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('4. Экспорт отчета в Excel', margin, yPos);
  
  yPos += 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Шаг 1: Убедитесь, что отчет сформирован', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('Сначала сформируйте отчет, как описано в предыдущем разделе.', margin, yPos);
  
  yPos += 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Шаг 2: Нажмите кнопку "Экспорт в Excel"', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  const excelText = 'Справа от кнопки "Сформировать отчет" находится зеленая кнопка "Экспорт в Excel" (Export to Excel / Excel\'e Aktar).';
  const excelLines = doc.splitTextToSize(excelText, contentWidth);
  doc.text(excelLines, margin, yPos);
  yPos += 7 * excelLines.length;
  
  yPos += 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Шаг 3: Скачайте файл', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('После нажатия кнопки:', margin, yPos);
  yPos += 6;
  doc.text('1. Браузер автоматически скачает файл Excel', margin + 5, yPos);
  yPos += 5;
  doc.text('2. Имя файла: report_YYYYMMDD_HHMMSS.xlsx', margin + 5, yPos);
  yPos += 5;
  const allRecordsText = '3. Файл содержит ВСЕ записи из отчета (не только текущую страницу)';
  const allRecordsLines = doc.splitTextToSize(allRecordsText, contentWidth - 10);
  doc.text(allRecordsLines, margin + 5, yPos);
  yPos += 5 * allRecordsLines.length;

  yPos += 12;
  doc.setFont('helvetica', 'bold');
  doc.text('Структура Excel-файла:', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('Лист 1: "Отчет о заказах"', margin, yPos);
  
  yPos += 7;
  doc.text('Столбцы: Дата | Тип питания | ID сотрудника | ФИО | Организация |', margin + 5, yPos);
  yPos += 5;
  doc.text('Точка выдачи | Статус | Время выдачи', margin + 5, yPos);
  
  yPos += 10;
  doc.text('Форматирование:', margin, yPos);
  yPos += 6;
  doc.text('• Заголовки выделены жирным шрифтом', margin + 5, yPos);
  yPos += 5;
  doc.text('• Автоматическая ширина столбцов', margin + 5, yPos);
  yPos += 5;
  doc.text('• Все данные в текстовом формате', margin + 5, yPos);

  // Раздел 5: Смена пароля
  doc.addPage();
  yPos = 20;
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('5. Смена пароля', margin, yPos);
  
  yPos += 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Когда нужно менять пароль:', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('1. При первом входе - система автоматически попросит сменить пароль "123456"', margin, yPos);
  yPos += 6;
  doc.text('2. По собственной инициативе - для повышения безопасности', margin, yPos);
  
  yPos += 12;
  doc.setFont('helvetica', 'bold');
  doc.text('Как сменить пароль:', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('Способ 1: Через выпадающее меню', margin, yPos);
  yPos += 6;
  doc.text('1. Нажмите на иконку пользователя в правом верхнем углу', margin + 5, yPos);
  yPos += 5;
  doc.text('2. Выберите "Сменить пароль"', margin + 5, yPos);
  yPos += 5;
  doc.text('3. Откроется диалоговое окно смены пароля', margin + 5, yPos);
  
  yPos += 10;
  doc.text('Способ 2: Принудительная смена при первом входе', margin, yPos);
  yPos += 6;
  const autoText = 'Если вы входите с паролем "123456", система автоматически откроет окно смены пароля.';
  const autoLines = doc.splitTextToSize(autoText, contentWidth - 5);
  doc.text(autoLines, margin + 5, yPos);
  yPos += 6 * autoLines.length;

  yPos += 15;
  doc.setFillColor(240, 240, 240);
  doc.rect(margin, yPos - 5, contentWidth, 35, 'F');
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text('[Здесь должен быть скриншот формы смены пароля]', pageWidth / 2, yPos + 5, { align: 'center' });
  doc.text('Скриншот 3: Форма смены пароля', pageWidth / 2, yPos + 25, { align: 'center' });
  doc.setTextColor(0, 0, 0);
  
  yPos += 45;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Поля формы:', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('1. Текущий пароль - введите ваш действующий пароль', margin, yPos);
  yPos += 6;
  doc.text('2. Новый пароль - введите новый пароль (минимум 6 символов)', margin, yPos);
  yPos += 6;
  doc.text('3. Подтверждение нового пароля - введите новый пароль повторно', margin, yPos);
  
  yPos += 12;
  doc.setFont('helvetica', 'bold');
  doc.text('Правила безопасности пароля:', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 128, 0);
  doc.text('✓ Разрешено:', margin, yPos);
  doc.setTextColor(0, 0, 0);
  yPos += 6;
  doc.text('• Любой пароль длиной от 6 символов', margin + 5, yPos);
  yPos += 5;
  doc.text('• Буквы, цифры, специальные символы', margin + 5, yPos);
  
  yPos += 10;
  doc.setTextColor(255, 0, 0);
  doc.text('✗ Запрещено:', margin, yPos);
  doc.setTextColor(0, 0, 0);
  yPos += 6;
  doc.text('• Пароль короче 6 символов', margin + 5, yPos);
  yPos += 5;
  doc.text('• Пароль "123456" (зарезервирован для новых пользователей)', margin + 5, yPos);

  // Раздел 6: Смена языка
  doc.addPage();
  yPos = 20;
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('6. Смена языка интерфейса', margin, yPos);
  
  yPos += 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Система FoodOrder поддерживает 3 языка:', margin, yPos);
  
  yPos += 7;
  doc.text('• Русский (RU)', margin + 5, yPos);
  yPos += 5;
  doc.text('• Английский (EN)', margin + 5, yPos);
  yPos += 5;
  doc.text('• Турецкий (TR)', margin + 5, yPos);
  
  yPos += 12;
  doc.setFont('helvetica', 'bold');
  doc.text('Как сменить язык:', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('1. Найдите переключатель языка в правом верхнем углу страницы', margin, yPos);
  yPos += 6;
  doc.text('2. Нажмите на выпадающий список с флагом текущего языка', margin, yPos);
  yPos += 6;
  doc.text('3. Выберите нужный язык из списка', margin, yPos);
  yPos += 6;
  doc.text('4. Интерфейс мгновенно переключится на выбранный язык', margin, yPos);
  
  yPos += 12;
  doc.setFillColor(240, 248, 255);
  doc.rect(margin, yPos - 3, contentWidth, 18, 'F');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Примечание:', margin + 2, yPos + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const langNote = 'Выбранный язык сохраняется в памяти браузера. При следующем входе система автоматически использует ваш последний выбор.';
  const langNoteLines = doc.splitTextToSize(langNote, contentWidth - 4);
  doc.text(langNoteLines, margin + 2, yPos + 9);

  // Раздел 7: Выход из системы
  yPos += 30;
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('7. Выход из системы', margin, yPos);
  
  yPos += 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Как выйти:', margin, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('1. Нажмите на иконку пользователя в правом верхнем углу', margin, yPos);
  yPos += 6;
  doc.text('2. Выберите пункт "Выйти" (Logout / Çıkış)', margin, yPos);
  yPos += 6;
  doc.text('3. Система завершит сессию и перенаправит на страницу входа', margin, yPos);
  
  yPos += 12;
  doc.setFillColor(255, 250, 200);
  doc.rect(margin, yPos - 3, contentWidth, 22, 'F');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('⚠ Безопасность:', margin + 2, yPos + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const securityText = 'Всегда выходите из системы по окончании работы, особенно если работаете на общедоступном компьютере или другие люди имеют доступ к вашему рабочему месту.';
  const securityLines = doc.splitTextToSize(securityText, contentWidth - 4);
  doc.text(securityLines, margin + 2, yPos + 9);

  // Раздел 8: FAQ
  doc.addPage();
  yPos = 20;
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('8. Часто задаваемые вопросы (FAQ)', margin, yPos);
  
  yPos += 12;
  doc.setFontSize(11);
  
  const faqs = [
    {
      q: 'Я забыл свой пароль. Что делать?',
      a: 'Обратитесь к администратору системы. Только администратор или суперадминистратор может сбросить ваш пароль.'
    },
    {
      q: 'Почему я вижу не все организации в фильтре?',
      a: 'Администратор мог настроить для вас ограничения доступа. Вы видите только те организации, точки выдачи и типы питания, к которым у вас есть доступ.'
    },
    {
      q: 'Как часто обновляются данные в отчетах?',
      a: 'Данные обновляются в режиме реального времени. Каждый раз при формировании отчета система запрашивает актуальные данные из базы.'
    },
    {
      q: 'Можно ли сохранить фильтры отчета?',
      a: 'В текущей версии фильтры не сохраняются автоматически. Вам нужно выбирать их заново при каждом формировании отчета.'
    },
    {
      q: 'Почему кнопка "Экспорт в Excel" неактивна?',
      a: 'Кнопка становится активной только после формирования отчета. Сначала выберите фильтры и нажмите "Сформировать отчет".'
    },
    {
      q: 'Что означает статус "Подтвержден" и "Выдан"?',
      a: '"Подтвержден" - заказ создан сотрудником, но еще не выдан. "Выдан" - заказ был выдан оператором сотруднику (отображается время выдачи).'
    },
    {
      q: 'Могу ли я изменить данные в отчете?',
      a: 'Нет, поставщики имеют доступ только для чтения. Вы можете только просматривать и экспортировать данные.'
    }
  ];
  
  faqs.forEach((faq, index) => {
    if (yPos > 250) {
      doc.addPage();
      yPos = 20;
    }
    
    doc.setFont('helvetica', 'bold');
    doc.text(`В: ${faq.q}`, margin, yPos);
    yPos += 7;
    
    doc.setFont('helvetica', 'normal');
    const answerLines = doc.splitTextToSize(`О: ${faq.a}`, contentWidth);
    doc.text(answerLines, margin, yPos);
    yPos += 6 * answerLines.length + 8;
  });

  // Техническая поддержка
  if (yPos > 230) {
    doc.addPage();
    yPos = 20;
  }
  
  yPos += 10;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Техническая поддержка', margin, yPos);
  
  yPos += 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Если у вас возникли проблемы или вопросы:', margin, yPos);
  
  yPos += 7;
  doc.text('1. Проверьте эту инструкцию - возможно, ответ есть в FAQ', margin, yPos);
  yPos += 6;
  doc.text('2. Обратитесь к администратору вашей организации', margin, yPos);
  yPos += 6;
  doc.text('3. Сообщите о проблеме с указанием:', margin, yPos);
  yPos += 6;
  doc.text('   • Что вы пытались сделать', margin + 5, yPos);
  yPos += 5;
  doc.text('   • Какую ошибку вы увидели', margin + 5, yPos);
  yPos += 5;
  doc.text('   • Скриншот экрана (если возможно)', margin + 5, yPos);

  // Футер на последней странице
  doc.addPage();
  yPos = 120;
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(128, 128, 128);
  doc.text('─────────────────────────────────────', pageWidth / 2, yPos, { align: 'center' });
  yPos += 10;
  doc.text('Спасибо за использование системы FoodOrder!', pageWidth / 2, yPos, { align: 'center' });
  yPos += 15;
  doc.setFontSize(10);
  doc.text('Версия инструкции: 1.0', pageWidth / 2, yPos, { align: 'center' });
  yPos += 6;
  doc.text('Дата последнего обновления: 31 октября 2025', pageWidth / 2, yPos, { align: 'center' });

  // Сохраняем PDF
  const pdfBuffer = doc.output('arraybuffer');
  fs.writeFileSync('SUPPLIER_MANUAL.pdf', Buffer.from(pdfBuffer));
  
  console.log('✓ PDF-инструкция для поставщиков создана: SUPPLIER_MANUAL.pdf');
}

generateSupplierManual();
