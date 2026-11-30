import { Megaphone, Clock3, MapPin } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { dateKey, displayDate, displayTime, parseDate, todayInMexico } from '@/lib/attendance/dates'
import { SITE_LABELS } from '@/lib/attendance/workday'

export async function ReducedWorkdayNotices() {
  const today = todayInMexico()
  const schedules = await prisma.reducedWorkday.findMany({
    where: { cancelledAt: null, endDate: { gte: parseDate(today) } },
    select: { id: true, site: true, startDate: true, endDate: true, startSeconds: true, endSeconds: true, notes: true },
    orderBy: [{ startDate: 'asc' }, { site: 'asc' }, { id: 'asc' }],
  })
  if (!schedules.length) return null

  return <section aria-labelledby="reduced-workday-notices-title" className="overflow-hidden rounded-xl border border-amber-200 bg-amber-50">
    <div className="flex items-start gap-3 px-4 pt-4 sm:px-5">
      <Megaphone aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
      <div>
        <h2 id="reduced-workday-notices-title" className="font-semibold text-amber-950">Avisos de jornada reducida</h2>
        <p className="mt-1 text-sm text-amber-900">Consulta las fechas y el horario especial de tu sede. Aplica únicamente en días hábiles.</p>
      </div>
    </div>
    <ul className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
      {schedules.map(schedule => {
        const start = dateKey(schedule.startDate), end = dateKey(schedule.endDate)
        return <li key={schedule.id} className="min-w-0 rounded-lg border border-amber-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"><MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-700" />{schedule.site === 'BOTH' ? 'Ajusco y Periférico' : SITE_LABELS[schedule.site]}</h3>
            <span className={'rounded-full px-2.5 py-1 text-xs font-medium ' + (start <= today ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-900')}>{start <= today ? 'Periodo vigente' : 'Próximamente'}</span>
          </div>
          <p className="mt-3 text-sm text-slate-700">{start === end ? displayDate(start) : `${displayDate(start)} al ${displayDate(end)}`}</p>
          <p className="mt-2 flex items-center gap-2 text-xl font-semibold text-slate-900"><Clock3 aria-hidden="true" className="h-5 w-5 shrink-0 text-amber-700" />{displayTime(schedule.startSeconds).slice(0, 5)} — {displayTime(schedule.endSeconds).slice(0, 5)}</p>
          {schedule.notes && <p className="mt-3 whitespace-pre-line break-words text-sm text-slate-600">{schedule.notes}</p>}
        </li>
      })}
    </ul>
  </section>
}
