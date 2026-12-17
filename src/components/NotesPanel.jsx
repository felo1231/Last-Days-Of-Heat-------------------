import { createPortal } from 'react-dom'
import { EGYPT_IDENTITY, PROJECT_TAGLINE } from '../game/data/climate'

const NOTES = [
  {
    title: 'ما هذه المحاكاة؟',
    body: PROJECT_TAGLINE + ' النجاة تحت الحر درس تكيّف وترشيد، لا مجرد نقاط.',
  },
  {
    title: 'هوية مصرية',
    body: EGYPT_IDENTITY.lines.join(' '),
  },
  {
    title: 'الحر لا ينام',
    body: 'الحرارة ترتفع كل ثانية — كما تطول موجات الحر في الواقع. الظل والماء والراحة يطيلون البقاء.',
  },
  {
    title: 'ترشيد = بقاء',
    body: 'اشرب وكل عند الحاجة. ابنِ مأوى ومعدات تبريد بكفاءة. في الحياة: رشّد الطاقة والماء.',
  },
  {
    title: 'معلومة بيئية',
    body: 'أثناء الجولة تظهر نوافذ تعليمية (موجة حر، عاصفة، يوم جديد). اقرأها — مربوطة بميكانيك البقاء.',
  },
  {
    title: 'ست مناطق',
    body: 'صحراء وواحة وقرية ووادي ومحطة شمسية وملجأ — رموز لتكيّف الإنسان مع مناخ مصر القاسي.',
  },
  {
    title: 'خدمة المجتمع',
    body: 'شارك المحاكاة للنقاش: ما الذي نفعله لمواجهة الاحتباس الحراري في بيئتنا؟',
  },
  {
    title: 'جاهز بدون نت',
    body: 'بعد أول تحميل تعمل بدون إنترنت. السجل محلي على الجهاز.',
  },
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
            <div className="font-display text-2xl tracking-wider text-secondary">دليل التوعية</div>
            <div className="text-[10px] text-secondary/40">مناخ · مصر · بقاء</div>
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
