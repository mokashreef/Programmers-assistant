# مساعد المبرمج | Programmers Assistant

تطبيق ويب عربي لمساعدة المبرمجين: محادثة ذكاء اصطناعي عبر DeepSeek API مع محرر أكواد Monaco مدمج، بأوضاع توليد الكود وحل الأخطاء وشرحه وتحسينه والمحادثة الحرة، وحفظ سجل المحادثات في متصفح المستخدم (Local Storage).

> لا توجد نسخة منشورة حية مثبتة لهذا المشروع؛ التشغيل محلي ويتطلب مفتاح DeepSeek API خاصًا بك.

## التقنيات (من package.json)

- Next.js 14 وReact 18 (App Router في `src/app/`).
- `@monaco-editor/react` لمحرر الأكواد.
- `react-markdown` و`remark-gfm` و`react-syntax-highlighter` لعرض الردود والأكواد.
- مسار API داخلي `src/app/api/chat/` للاتصال بـ DeepSeek.

## التشغيل محليًا

المتطلبات: Node.js 18+ ومفتاح DeepSeek API.

```bash
git clone https://github.com/mokashreef/Programmers-assistant.git
cd Programmers-assistant
npm install
# أنشئ .env.local وضع فيه: DEEPSEEK_API_KEY=مفتاحك
npm run dev
# افتح http://localhost:3000
```

## البنية

```text
src/app/
├── api/chat/      # مسار الاتصال بـ DeepSeek API
├── components/    # مكونات الواجهة والمحادثة والمحرر
├── globals.css
├── layout.js
└── page.js
```

## الترخيص

لا يوجد ملف LICENSE في المستودع حاليًا رغم إشارة نسخة سابقة إلى MIT؛ جميع الحقوق محفوظة لصاحبه ما لم يضف رخصة صريحة.

بواسطة Mohammad Abu Kashreef — Code Elta6ur.
