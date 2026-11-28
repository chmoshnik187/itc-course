<div align="center">

<img src="assets/icon.png" width="120" alt="Иконка курса «Сети и Linux»">

# Сети и Linux с нуля

**Понятный офлайн-курс по сетям и Linux: теория, тренажёры и виртуальный терминал в одном приложении.**

[![Windows](https://img.shields.io/badge/Windows-10%2F11-0078D6?style=flat-square&logo=windows&logoColor=white)](#скачать-и-запустить)
[![Electron](https://img.shields.io/badge/Electron-45-47848F?style=flat-square&logo=electron&logoColor=white)](#как-это-устроено)
[![License: MIT](https://img.shields.io/badge/license-MIT-3DA639?style=flat-square)](LICENSE)
[![Offline](https://img.shields.io/badge/offline-100%25-2EA043?style=flat-square)](#приватность)
[![Release](https://img.shields.io/github/v/release/chmoshnik187/itc-course?style=flat-square)](https://github.com/chmoshnik187/itc-course/releases/latest)
[![Build](https://github.com/chmoshnik187/itc-course/actions/workflows/build.yml/badge.svg)](https://github.com/chmoshnik187/itc-course/actions/workflows/build.yml)

</div>

> **Коротко:** 16 уроков, 116 вопросов с разборами, 60 терминов простыми словами, 79 карточек, 12 заданий в виртуальном Linux и личный кабинет с локальным прогрессом.
>
> Это не курс «выучи ответы к собеседованию». Это курс «пойми, как работает, и попробуй руками».
>
> Оформление — учебный конспект: бумага, чернила, красная ручка и зелёная обложка. Без неона, глянца и эмодзи.

## Почему этот курс

Большинство курсов по сетям начинаются с семи уровней OSI и таблицы масок. Здесь всё начинается с простого вопроса: **что происходит, когда ты открываешь сайт?**

- Сначала — понятная картина: пакет, IP, роутер, DNS, порт.
- Потом — детали: маски, TCP/UDP, DHCP, NAT, Linux.
- После каждой темы — тест с объяснением каждого ответа.
- После теории — блок «Сделай сам» с безопасными командами на своём компьютере.
- Незнакомые слова — в словаре на 60 терминов, а не в десяти вкладках браузера.
- Всё работает офлайн: интернет не нужен.

## Скриншоты

| Главная | Мой прогресс |
|:---:|:---:|
| ![Главная](docs/screenshots/home.png) | ![Мой прогресс](docs/screenshots/progress.png) |
| **Схемы в уроках** | **Словарь простыми словами** |
| ![Схемы в уроках](docs/screenshots/diagram.png) | ![Словарь](docs/screenshots/glossary.png) |
| **Путь пакета** | **Виртуальный терминал** |
| ![Путь пакета](docs/screenshots/lesson.png) | ![Виртуальный терминал](docs/screenshots/terminal.png) |

## Что внутри

| Модуль | Уроки | О чём |
|---|---|---|
| Сети | 1–7 | пакет, IP, маски, TCP/UDP, порты, DNS/DHCP/NAT, диагностика |
| Linux | 8–14 | файловая система, команды, `df`/`du`, права `rwx`, процессы, SSH |
| Практика | 15–16 | 10 жизненных ситуаций и своя лаборатория на 30 минут |

**Интерактив:**

- **12 ручных схем в уроках** — путь пакета, OSI, маски, TCP/UDP, порты, DORA, TTL, диагностика, дерево Linux, права, диски, SSH.
- **Путь пакета** — пошаговая схема от браузера до сервера.
- **Калькулятор подсетей** и тренажёр задач на маски.
- **Тренажёр портов** — 27 служб, два режима.
- **Виртуальный терминал** — 12 заданий: файлы, права, диски, порты, `sudo chown`, поиск логов.
- **Словарь** — 60 терминов с поиском и категориями.
- **79 карточек** — повторение «знаю / не знаю».
- **Финальный тест** — 30 случайных вопросов, 30 минут.
- **Шпаргалка** — можно распечатать.

**Прогресс:**

- общий процент курса, XP и уровни;
- цель дня и серия дней;
- график активности за 14 дней;
- результаты тестов и число попыток по каждому уроку;
- статистика практики;
- история действий и достижения;
- экспорт и импорт прогресса в JSON.

Всё сохраняется **локально**, без аккаунта и облака.

## Скачать и запустить

1. Открой [последний релиз](https://github.com/chmoshnik187/itc-course/releases/latest).
2. Скачай `ITC-Course-win32-x64.zip`.
3. Распакуй в любую папку.
4. Запусти `ITC-Course.exe`.

Установка и права администратора не нужны. Windows может показать SmartScreen, потому что у пет-проекта нет платной цифровой подписи: **«Подробнее» → «Выполнить в любом случае»**.

> Требуется Windows 10/11 x64. Размер установленной программы — около 360 МБ: внутри Electron и Chromium, поэтому так много.

## Для кого

- тем, кто забыл всё после вуза и хочет вернуть базу;
- новичкам в IT-поддержке и системном администрировании;
- тем, кто хочет понять свою домашнюю сеть, а не просто «перезагрузить роутер»;
- тем, кто делает первые шаги в Linux и хочет безопасно потренироваться.

Курс не заменяет практику на реальных серверах. Но после него ты не теряешься, когда слышишь «DNS», «маска», «порт» и «права 644».

## Быстрый старт из исходников

Нужен Node.js 22+.

```bash
npm ci
npm start          # запуск из исходников
npm run package    # сборка portable-приложения в dist/
```

Сборка появится в `dist/ITC-Course-win32-x64`. CI собирает то же самое на Windows-раннере.

## Приватность

- Приложение **не делает сетевых запросов** и не собирает телеметрию.
- Прогресс лежит в `%APPDATA%\ITC-Course\progress.json`, резервная копия — рядом.
- В разделе «Мой прогресс» есть экспорт/импорт JSON и кнопка «Папка данных».
- Никаких аккаунтов, подписок и облачной синхронизации.

## Как это устроено

- **Electron 45** + ванильный JavaScript, без фреймворков и CDN.
- Контент курса — обычные JS-данные, уроки рендерятся на клиенте.
- Прогресс сохраняется через preload/IPC в JSON; `contextIsolation: true`, `nodeIntegration: false`, CSP.
- Терминал — **имитация**, а не настоящий Linux. Команды `rm`, `chmod`, `chown` в нём безопасны.
- Сборка — `@electron/packager`, Windows x64.

```
itc-course/
├── index.html
├── main.js                 # окно Electron, IPC, файл прогресса
├── preload.js              # безопасный мост к сохранению
├── package.json
├── js/
│   ├── app.js              # навигация, прогресс, дашборд
│   ├── quiz.js             # тесты
│   ├── tools.js            # подсети, порты, карточки, путь пакета
│   ├── terminal.js         # виртуальный Linux
│   ├── data-network*.js    # уроки по сетям
│   ├── data-linux*.js      # уроки по Linux
│   ├── data-work.js        # практика
│   ├── data-cards.js       # карточки
│   └── data-glossary.js    # словарь
├── assets/
│   ├── diagrams/           # 12 ручных SVG-схем
│   ├── notebook.css        # бумажная тема
│   └── icon.*              # иконка приложения
├── docs/screenshots/
└── .github/workflows/      # сборка Windows-релиза
```

## Как помочь

- Нашёл ошибку в тексте или неточность — открой issue.
- Есть идея урока или тренажёра — напиши в issue.
- Pull request приветствуется: сначала коротко опиши изменение, потом код.

Старайся сохранять главный принцип: **объяснять простыми словами и не пугать терминами**.

## Лицензия

- **Код** — [MIT](LICENSE).
- **Текст курса и материалы** — [CC BY 4.0](LICENSE-CONTENT.md): можно использовать и адаптировать с указанием авторства.

## English

**Networking & Linux from Scratch** — a beginner-friendly, offline Windows desktop course in Russian. 16 lessons, 116 quiz questions, 60-term plain-language glossary, subnet/port trainers, a safe virtual Linux terminal, flashcards, final test, and a local progress dashboard. Built with Electron and vanilla JavaScript. No network calls, no telemetry. Download the latest release, unzip, run `ITC-Course.exe`.

> This is an independent educational project. It is not affiliated with any employer or organization. The terminal is a simulation; be careful with real `rm`, `chmod`, and `chown` commands.
