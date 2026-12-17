import { createPortal } from 'react-dom'

const NOTES = [
  { title: 'الحر لا ينام', body: 'الحرارة ترتفع كل ثانية. الظل والماء والراحة يطيلون بقاءك أكثر من السرعة وحدها.' },
  { title: 'اجمع كل شيء', body: 'امشِ فوق الصناديق والمخلفات لالتقاطها. ماء وطعام وقماش ومعدن وخشب وتقنية — كلها مهمة.' },
  { title: 'اصنع في الورشة', body: 'افتح الصنع وحوّل الخردة لمعدات تبريد وقِرَب وأدوات. الناجي المستعد يعيش أياماً أطول.' },
  { title: 'ست مناطق', body: 'استكشف الخراب. المناطق الجديدة تحمل غنائم أفضل… وحرارة أقسى.' },
  { title: 'اترك مخبأً', body: 'عند نهاية الجولة يمكنك ترك مؤن. قد تجدها في الجولة التالية.' },
  { title: 'سراب الحر', body: 'مرة واحدة في كل جولة تحصل على إحياء مجاني. استخدمه عندما يكون الصندوق على بعد خطوات.' },
  { title: 'سلسلة المهام', body: 'عشرات المهام الميدانية تتوالى: اجمع، استكشف، اصنع، اصمد في العواصف، وأغلق ملجأً.' },
  { title: 'لوحة الملتقطين', body: 'أرسل جولتك للترتيب حسب الموارد المجموعة، وليس النقاط فقط.' },
  { title: 'جاهز بدون نت', body: 'بعد أول تحميل تعمل اللعبة بدون إنترنت. الضيف والسجل محفوظان على الجهاز.' },
  { title: 'قصة العالم', body: 'كان الإنسان على الهضاب، ثم نزل للصحراء قرب النيل. افتح 📬 البريد لقراءة القصة والتحديثات.' },
]

export default function NotesPanel({ onClose }) {
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  if (!host) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      dir="rtl"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full overflow-y-auto rounded-t-3xl scorch-panel p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] rise-in md:max-w-lg md:rounded-3xl md:pb-4"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 3rem)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="font-display text-2xl tracking-wider text-secondary">ملاحظات الميدان</div>
            <div className="text-[10px] text-secondary/40">كيف تصمد يوماً آخر</div>
          </div>
          <button onClick={onClose} className="h-10 w-10 rounded-full border border-white/15 text-secondary/70 active:scale-95">
            ✕
          </button>
        </div>

        <div className="space-y-2">
          {NOTES.map((n) => (
            <div key={n.title} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <div className="font-display text-[15px] tracking-wide text-primary">{n.title}</div>
              <div className="mt-0.5 text-[12px] leading-6 text-secondary/65">{n.body}</div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    host,
  )
}
