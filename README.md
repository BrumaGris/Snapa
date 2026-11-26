# Snapa

Сайт по макетам Figma. React, TypeScript, Vite и Tailwind CSS.
Сейчас опубликована только стартовая страница; перенос макета ещё не выполнен.

## Локальный просмотр

Из папки `snapa` (Node.js 24 или новее):

```sh
npm ci
npm run dev
```

Открой адрес, который напечатает Vite (обычно http://localhost:5173).
Из корня frontend-developer-kit в Windows, если терминал ещё не подхватил Node.js:

```bat
snapa\scripts\npm-windows.cmd ci
snapa\scripts\npm-windows.cmd run dev
```

## Проверки

```sh
npm run lint
npm run build
npm exec -- prettier --check .
npm audit
```

## GitHub Pages

Репозиторий: https://github.com/BrumaGris/Snapa

Сайт: https://brumagris.github.io/Snapa/

Push в `main` запускает `.github/workflows/pages.yml`: сканирование секретов,
установку зависимостей, lint, сборку с `--base=/Snapa/` и публикацию `dist`.
Локальный dev-сервер продолжает работать от `/`. Директорию `dist` не коммитим.
Публикация доступна всем; секреты и приватные данные в исходники не добавлять.

## Защита секретов

Установи Gitleaks и после клонирования выполни:

```sh
git config core.hooksPath .githooks
```

Хук блокирует коммит, если Gitleaks отсутствует. `.env` исключён из Git.
Нельзя помещать секреты в `VITE_`-переменные: они видны в браузере.

## Макеты и порядок работы

Работаем постепенно по блокам, которые пользователь показывает и поручает.
Не начинать вёрстку без указания конкретного блока. Для каждого блока сначала
статика Desktop-1920, Tablet-768 и Mobile-375, затем визуальная сверка.
Анимации — только по отдельному согласованию. Требования: `docs/spec.md`,
`CLAUDE.md` и `.claude/skills/figma-to-code/SKILL.md`.
