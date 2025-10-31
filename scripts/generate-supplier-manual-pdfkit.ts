import PDFDocument from 'pdfkit';
import fs from 'fs';

function generateSupplierManual() {
  const doc = new PDFDocument({
    size: 'A4',
    margins: {
      top: 50,
      bottom: 50,
      left: 50,
      right: 50
    }
  });

  const stream = fs.createWriteStream('SUPPLIER_MANUAL.pdf');
  doc.pipe(stream);

  const pageWidth = 595.28;
  const margin = 50;
  const contentWidth = pageWidth - 2 * margin;

  // Титульная страница
  doc.fontSize(28).font('Helvetica-Bold').text('Инструкция для поставщиков', margin, 250, {
    width: contentWidth,
    align: 'center'
  });

  doc.fontSize(18).font('Helvetica').text('Система FoodOrder', margin, 300, {
    width: contentWidth,
    align: 'center'
  });

  doc.fontSize(12).text('Версия 1.0 | Октябрь 2025', margin, 350, {
    width: contentWidth,
    align: 'center'
  });

  // Страница 2: Содержание
  doc.addPage();
  doc.fontSize(20).font('Helvetica-Bold').text('Содержание', margin, 50);

  doc.fontSize(12).font('Helvetica');
  let y = 90;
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
    doc.text(item, margin, y);
    y += 25;
  });

  // Раздел 1: Вход в систему
  doc.addPage();
  doc.fontSize(20).font('Helvetica-Bold').text('1. Вход в систему', margin, 50);

  y = 90;
  doc.fontSize(14).font('Helvetica-Bold').text('Шаг 1: Откройте страницу входа', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica').text(
    'Откройте веб-приложение FoodOrder в вашем браузере. Вы увидите страницу входа с следующими элементами:',
    margin, y, { width: contentWidth, align: 'left' }
  );

  y += 40;
  const loginElements = [
    '• Логотип системы FoodOrder сверху',
    '• Заголовок "Вход в систему" (Login / Giriş)',
    '• Поле "ID сотрудника" (Employee ID / Çalışan Kimliği)',
    '• Поле "Пароль" (Password / Şifre)',
    '• Кнопка "Войти" (Login / Giriş)',
    '• Переключатель языка в правом верхнем углу (🇷🇺 RU / 🇬🇧 EN / 🇹🇷 TR)'
  ];

  loginElements.forEach(elem => {
    doc.text(elem, margin + 10, y, { width: contentWidth - 10 });
    y += 20;
  });

  y += 20;
  // Место для скриншота
  doc.rect(margin, y, contentWidth, 100).fillAndStroke('#f0f0f0', '#cccccc');
  doc.fillColor('#666666').fontSize(10).text(
    '[Здесь должен быть скриншот страницы входа]',
    margin, y + 35, { width: contentWidth, align: 'center' }
  );
  doc.fillColor('#000000').fontSize(9).text(
    'Скриншот 1: Страница входа в систему',
    margin, y + 80, { width: contentWidth, align: 'center' }
  );

  y += 130;
  doc.fontSize(14).font('Helvetica-Bold').text('Шаг 2: Введите учетные данные', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica');
  const credentials = [
    '1. ID сотрудника: Введите логин, который предоставил вам администратор',
    '    Пример: Post, Supplier123 и т.д.',
    '',
    '2. Пароль: Введите ваш пароль',
    '    • Первый вход: Если вы входите впервые, пароль по умолчанию - "123456"',
    '    • Важно: Система попросит вас сменить пароль при первом входе'
  ];

  credentials.forEach(line => {
    if (line === '') {
      y += 10;
    } else {
      doc.text(line, margin, y, { width: contentWidth });
      y += 20;
    }
  });

  y += 20;
  doc.fontSize(14).font('Helvetica-Bold').text('Шаг 3: Нажмите кнопку "Войти"', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica').text('После успешного входа:', margin, y);
  y += 20;
  doc.text('• Если пароль "123456" - вы будете перенаправлены на страницу смены пароля', margin + 10, y, { width: contentWidth - 10 });
  y += 25;
  doc.text('• Если пароль изменен - вы попадете на главную страницу отчетов', margin + 10, y, { width: contentWidth - 10 });

  // Раздел 2: Главная страница
  doc.addPage();
  doc.fontSize(20).font('Helvetica-Bold').text('2. Главная страница - Отчеты', margin, 50);

  y = 90;
  doc.fontSize(11).font('Helvetica').text(
    'После успешного входа вы попадаете на главную (и единственную) страницу поставщика - страницу отчетов.',
    margin, y, { width: contentWidth }
  );

  y += 40;
  // Место для скриншота
  doc.rect(margin, y, contentWidth, 100).fillAndStroke('#f0f0f0', '#cccccc');
  doc.fillColor('#666666').fontSize(10).text(
    '[Здесь должен быть скриншот страницы отчетов]',
    margin, y + 35, { width: contentWidth, align: 'center' }
  );
  doc.fillColor('#000000').fontSize(9).text(
    'Скриншот 2: Главная страница отчетов поставщика',
    margin, y + 80, { width: contentWidth, align: 'center' }
  );

  y += 130;
  doc.fontSize(14).font('Helvetica-Bold').text('Элементы интерфейса:', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica');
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
    if (elem === '') {
      y += 10;
    } else {
      doc.text(elem, margin, y, { width: contentWidth });
      y += 18;
    }
  });

  y += 20;
  doc.rect(margin, y, contentWidth, 60).fillAndStroke('#fffae6', '#e6d68a');
  doc.fillColor('#000000').fontSize(11).font('Helvetica-Bold').text(
    '⚠ Важно для поставщиков с ограниченным доступом:',
    margin + 10, y + 10, { width: contentWidth - 20 }
  );
  doc.fontSize(10).font('Helvetica').text(
    'Если администратор настроил ограничения, вы будете видеть только разрешенные вам типы питания, организации и точки выдачи.',
    margin + 10, y + 30, { width: contentWidth - 20 }
  );

  // Раздел 3: Формирование отчета
  doc.addPage();
  doc.fontSize(20).font('Helvetica-Bold').text('3. Формирование отчета', margin, 50);

  y = 90;
  doc.fontSize(14).font('Helvetica-Bold').text('Шаг 1: Установите фильтры', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica').text(
    'Выберите параметры отчета в соответствии с вашими задачами.',
    margin, y, { width: contentWidth }
  );

  y += 30;
  doc.fontSize(12).font('Helvetica-Bold').text('Пример 1: Отчет по всем обедам за неделю', margin, y);
  y += 25;
  doc.fontSize(11).font('Helvetica');
  ['• Дата начала: 24.10.2025',
   '• Дата окончания: 31.10.2025',
   '• Тип питания: Обед',
   '• Организация: Все организации',
   '• Точка выдачи: Все точки'
  ].forEach(item => {
    doc.text(item, margin + 10, y);
    y += 18;
  });

  y += 20;
  doc.fontSize(12).font('Helvetica-Bold').text('Пример 2: Отчет по конкретной организации за день', margin, y);
  y += 25;
  doc.fontSize(11).font('Helvetica');
  ['• Дата начала: 31.10.2025',
   '• Дата окончания: 31.10.2025',
   '• Тип питания: Все типы',
   '• Организация: ООО "Компания А"',
   '• Точка выдачи: Все точки'
  ].forEach(item => {
    doc.text(item, margin + 10, y);
    y += 18;
  });

  y += 30;
  doc.fontSize(14).font('Helvetica-Bold').text('Шаг 2: Нажмите "Сформировать отчет"', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica').text('После нажатия кнопки система:', margin, y);
  y += 20;
  ['1. Покажет индикатор загрузки',
   '2. Выполнит запрос к базе данных',
   '3. Отобразит результаты в таблице ниже'
  ].forEach(item => {
    doc.text(item, margin + 10, y);
    y += 18;
  });

  y += 30;
  doc.fontSize(14).font('Helvetica-Bold').text('Шаг 3: Просмотр результатов', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica').text('Таблица с результатами содержит следующие столбцы:', margin, y);

  y += 25;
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
    doc.text(col, margin + 10, y, { width: contentWidth - 10 });
    y += 18;
  });

  // Раздел 4: Экспорт в Excel
  doc.addPage();
  doc.fontSize(20).font('Helvetica-Bold').text('4. Экспорт отчета в Excel', margin, 50);

  y = 90;
  doc.fontSize(14).font('Helvetica-Bold').text('Шаг 1: Убедитесь, что отчет сформирован', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica').text(
    'Сначала сформируйте отчет, как описано в предыдущем разделе.',
    margin, y
  );

  y += 30;
  doc.fontSize(14).font('Helvetica-Bold').text('Шаг 2: Нажмите кнопку "Экспорт в Excel"', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica').text(
    'Справа от кнопки "Сформировать отчет" находится зеленая кнопка "Экспорт в Excel" (Export to Excel / Excel\'e Aktar).',
    margin, y, { width: contentWidth }
  );

  y += 40;
  doc.fontSize(14).font('Helvetica-Bold').text('Шаг 3: Скачайте файл', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica').text('После нажатия кнопки:', margin, y);
  y += 20;
  ['1. Браузер автоматически скачает файл Excel',
   '2. Имя файла: report_YYYYMMDD_HHMMSS.xlsx',
   '3. Файл содержит ВСЕ записи из отчета (не только текущую страницу)'
  ].forEach(item => {
    doc.text(item, margin + 10, y, { width: contentWidth - 10 });
    y += 20;
  });

  y += 30;
  doc.fontSize(14).font('Helvetica-Bold').text('Структура Excel-файла:', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica');
  doc.text('Лист 1: "Отчет о заказах"', margin, y);
  y += 25;
  doc.text('Столбцы: Дата | Тип питания | ID сотрудника | ФИО | Организация |', margin + 10, y);
  y += 18;
  doc.text('Точка выдачи | Статус | Время выдачи', margin + 10, y);

  y += 30;
  doc.text('Форматирование:', margin, y);
  y += 20;
  ['• Заголовки выделены жирным шрифтом',
   '• Автоматическая ширина столбцов',
   '• Все данные в текстовом формате'
  ].forEach(item => {
    doc.text(item, margin + 10, y);
    y += 18;
  });

  // Раздел 5: Смена пароля
  doc.addPage();
  doc.fontSize(20).font('Helvetica-Bold').text('5. Смена пароля', margin, 50);

  y = 90;
  doc.fontSize(14).font('Helvetica-Bold').text('Когда нужно менять пароль:', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica');
  doc.text('1. При первом входе - система автоматически попросит сменить пароль "123456"', margin, y, { width: contentWidth });
  y += 25;
  doc.text('2. По собственной инициативе - для повышения безопасности', margin, y);

  y += 35;
  doc.fontSize(14).font('Helvetica-Bold').text('Как сменить пароль:', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica');
  doc.text('Способ 1: Через выпадающее меню', margin, y);
  y += 20;
  ['1. Нажмите на иконку пользователя в правом верхнем углу',
   '2. Выберите "Сменить пароль"',
   '3. Откроется диалоговое окно смены пароля'
  ].forEach(item => {
    doc.text(item, margin + 10, y);
    y += 18;
  });

  y += 25;
  doc.text('Способ 2: Принудительная смена при первом входе', margin, y);
  y += 20;
  doc.text(
    'Если вы входите с паролем "123456", система автоматически откроет окно смены пароля.',
    margin + 10, y, { width: contentWidth - 10 }
  );

  y += 40;
  // Место для скриншота
  doc.rect(margin, y, contentWidth, 100).fillAndStroke('#f0f0f0', '#cccccc');
  doc.fillColor('#666666').fontSize(10).text(
    '[Здесь должен быть скриншот формы смены пароля]',
    margin, y + 35, { width: contentWidth, align: 'center' }
  );
  doc.fillColor('#000000').fontSize(9).text(
    'Скриншот 3: Форма смены пароля',
    margin, y + 80, { width: contentWidth, align: 'center' }
  );

  y += 130;
  doc.fontSize(14).font('Helvetica-Bold').text('Поля формы:', margin, y);

  y += 25;
  doc.fontSize(11).font('Helvetica');
  ['1. Текущий пароль - введите ваш действующий пароль',
   '2. Новый пароль - введите новый пароль (минимум 6 символов)',
   '3. Подтверждение нового пароля - введите новый пароль повторно'
  ].forEach(item => {
    doc.text(item, margin, y, { width: contentWidth });
    y += 20;
  });

  y += 25;
  doc.fontSize(14).font('Helvetica-Bold').text('Правила безопасности пароля:', margin, y);

  y += 25;
  doc.fontSize(11).fillColor('#008000').text('✓ Разрешено:', margin, y);
  doc.fillColor('#000000');
  y += 20;
  ['• Любой пароль длиной от 6 символов',
   '• Буквы, цифры, специальные символы'
  ].forEach(item => {
    doc.text(item, margin + 10, y);
    y += 18;
  });

  y += 20;
  doc.fillColor('#ff0000').text('✗ Запрещено:', margin, y);
  doc.fillColor('#000000');
  y += 20;
  ['• Пароль короче 6 символов',
   '• Пароль "123456" (зарезервирован для новых пользователей)'
  ].forEach(item => {
    doc.text(item, margin + 10, y);
    y += 18;
  });

  // Раздел 6: Смена языка
  doc.addPage();
  doc.fontSize(20).font('Helvetica-Bold').text('6. Смена языка интерфейса', margin, 50);

  y = 90;
  doc.fontSize(11).font('Helvetica').text('Система FoodOrder поддерживает 3 языка:', margin, y);

  y += 25;
  ['• Русский (RU)',
   '• Английский (EN)',
   '• Турецкий (TR)'
  ].forEach(item => {
    doc.text(item, margin + 10, y);
    y += 18;
  });

  y += 25;
  doc.fontSize(14).font('Helvetica-Bold').text('Как сменить язык:', margin, y);

  y += 25;
  doc.fontSize(11).font('Helvetica');
  ['1. Найдите переключатель языка в правом верхнем углу страницы',
   '2. Нажмите на выпадающий список с флагом текущего языка',
   '3. Выберите нужный язык из списка',
   '4. Интерфейс мгновенно переключится на выбранный язык'
  ].forEach(item => {
    doc.text(item, margin, y);
    y += 20;
  });

  y += 30;
  doc.rect(margin, y, contentWidth, 50).fillAndStroke('#f0f8ff', '#add8e6');
  doc.fontSize(11).font('Helvetica-Bold').text('Примечание:', margin + 10, y + 10);
  doc.fontSize(10).font('Helvetica').text(
    'Выбранный язык сохраняется в памяти браузера. При следующем входе система автоматически использует ваш последний выбор.',
    margin + 10, y + 25, { width: contentWidth - 20 }
  );

  // Раздел 7: Выход из системы
  y += 80;
  doc.fontSize(20).font('Helvetica-Bold').text('7. Выход из системы', margin, y);

  y += 30;
  doc.fontSize(14).font('Helvetica-Bold').text('Как выйти:', margin, y);

  y += 25;
  doc.fontSize(11).font('Helvetica');
  ['1. Нажмите на иконку пользователя в правом верхнем углу',
   '2. Выберите пункт "Выйти" (Logout / Çıkış)',
   '3. Система завершит сессию и перенаправит на страницу входа'
  ].forEach(item => {
    doc.text(item, margin, y);
    y += 20;
  });

  y += 30;
  doc.rect(margin, y, contentWidth, 60).fillAndStroke('#fffae6', '#e6d68a');
  doc.fontSize(11).font('Helvetica-Bold').text('⚠ Безопасность:', margin + 10, y + 10);
  doc.fontSize(10).font('Helvetica').text(
    'Всегда выходите из системы по окончании работы, особенно если работаете на общедоступном компьютере или другие люди имеют доступ к вашему рабочему месту.',
    margin + 10, y + 25, { width: contentWidth - 20 }
  );

  // Раздел 8: FAQ
  doc.addPage();
  doc.fontSize(20).font('Helvetica-Bold').text('8. Часто задаваемые вопросы (FAQ)', margin, 50);

  y = 90;
  doc.fontSize(11);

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
    if (y > 700) {
      doc.addPage();
      y = 50;
    }

    doc.font('Helvetica-Bold').text(`В: ${faq.q}`, margin, y, { width: contentWidth });
    y += 25;

    doc.font('Helvetica').text(`О: ${faq.a}`, margin, y, { width: contentWidth });
    y += 35;
  });

  // Техническая поддержка
  if (y > 650) {
    doc.addPage();
    y = 50;
  }

  y += 20;
  doc.fontSize(16).font('Helvetica-Bold').text('Техническая поддержка', margin, y);

  y += 30;
  doc.fontSize(11).font('Helvetica').text('Если у вас возникли проблемы или вопросы:', margin, y);

  y += 25;
  ['1. Проверьте эту инструкцию - возможно, ответ есть в FAQ',
   '2. Обратитесь к администратору вашей организации',
   '3. Сообщите о проблеме с указанием:',
   '    • Что вы пытались сделать',
   '    • Какую ошибку вы увидели',
   '    • Скриншот экрана (если возможно)'
  ].forEach(item => {
    doc.text(item, margin, y, { width: contentWidth });
    y += 18;
  });

  // Футер
  doc.addPage();
  y = 350;

  doc.fontSize(12).font('Helvetica').fillColor('#808080').text(
    '─────────────────────────────────────',
    { align: 'center' }
  );
  y += 20;
  doc.text('Спасибо за использование системы FoodOrder!', { align: 'center' });
  y += 30;
  doc.fontSize(10);
  doc.text('Версия инструкции: 1.0', { align: 'center' });
  y += 15;
  doc.text('Дата последнего обновления: 31 октября 2025', { align: 'center' });

  doc.end();

  stream.on('finish', () => {
    console.log('✓ PDF-инструкция для поставщиков создана: SUPPLIER_MANUAL.pdf');
  });
}

generateSupplierManual();
