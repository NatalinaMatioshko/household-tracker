# Household Tracker

Особистий трекер засобів гігієни та догляду. Допомагає фіксувати покупки, ціни й дату закінчення засобу.

Проєкт створений з власної потреби — зручно вести облік домашніх засобів і розуміти, коли що закінчується та скільки коштує повторна покупка.

Дані зберігаються **лише локально в браузері** (`localStorage`). Бекенд, акаунт і база даних не потрібні.

## Можливості

- Додавання засобу: назва, бренд, категорія, дата покупки, ціна, кількість, де куплено, примітка
- Категорії: Гігієна, Догляд, Побутова хімія, Прання, Кухня, Інше
- Історія покупок і повторні закупівлі
- Дата закінчення засобу (кастомний календар uk-UA)
- Згортані картки, зручні для мобільного
- Редагування / видалення засобів і покупок

## Стек

- [Next.js](https://nextjs.org) 16 (static export)
- React 19
- TypeScript
- Tailwind CSS 4

## Запуск

```bash
npm install
npm run dev
```

Відкрий [http://localhost:3000](http://localhost:3000).

Інші команди:

```bash
npm run build   # static export у папку out/
npm run lint
```

## GitHub Pages

Сайт: [https://natalinamatioshko.github.io/household-tracker/](https://natalinamatioshko.github.io/household-tracker/)

Після пушу в `main` GitHub Actions збирає static export і викладає на гілку `gh-pages`.

**Один раз у Settings → Pages:**

1. Source: **Deploy from a branch**
2. Branch: **`gh-pages`** / folder **`/(root)`**
3. Save

Не залишай Source = `main` / root — тоді GitHub може показувати README замість застосунку.

## Структура (коротко)

```
app/
  HouseholdTracker.tsx
  page.tsx
  components/
    useProducts.ts       # стан + localStorage
    AddProductForm.tsx
    ProductCard.tsx
    DatePicker.tsx
    EditProductModal.tsx
    EditPurchaseModal.tsx
    types.ts
```

## Примітки

- Усі дані лишаються в поточному браузері; очищення сайту / іншого профілю їх видалить
- Якщо список неповний після повернення з хмари — використай кнопку **«Відновити / імпорт JSON»** на головній
- Інтерфейс українською, оптимізований під мобільне користування
- Для локальної розробки `basePath` не використовується; для GitHub Pages у CI виставляється `GITHUB_PAGES=true`
- Фото поки не підтримуються
