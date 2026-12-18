'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, CalendarDays, List, Clock3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { displayDate, displayWeekday, parseDate } from '@/lib/attendance/dates'
import { planningWeek, PLANNING_TYPES, type PlanningEvent, type planningMonth } from '@/lib/planning'

type Props = {
  calendar: ReturnType<typeof planningMonth>; today: string
  people: { id: string; name: string; employeeNumber: string }[]
  events: PlanningEvent[]; holidays: { date: string; name: string }[]
}

export function PlanningCalendar({ calendar, today, people, events, holidays }: Props) {
  const router = useRouter()
  const [person, setPerson] = useState('all'), [category, setCategory] = useState('all'), [pending, setPending] = useState(true)
  const [view, setView] = useState<'month' | 'agenda'>('month'), [selected, setSelected] = useState<PlanningEvent | null>(null)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  useEffect(() => { setSelected(null); setSelectedDay(null) }, [calendar.month])
  const reviewHref = (requestId: string) => '/dashboard/requests/' + encodeURIComponent(requestId) +
    '?returnTo=' + encodeURIComponent('/planning?month=' + calendar.month)
  const shown = useMemo(() => events.filter(event => (person === 'all' || event.userId === person) && (category === 'all' || event.category === category) && (pending || !event.pending)), [events, person, category, pending])
  const byDay = useMemo(() => new Map(calendar.days.map(day => [
    day, shown.filter(event => event.start <= day && event.end >= day)
      .sort((a, b) => Number(b.pending) - Number(a.pending) || a.name.localeCompare(b.name, 'es')),
  ])), [shown, calendar])
  const weeks = useMemo(() => Array.from({ length: 6 }, (_, index) => ({ days: calendar.days.slice(index * 7, index * 7 + 7), ...planningWeek(shown, calendar.days[index * 7]) })), [shown, calendar])
  const monthName = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(parseDate(calendar.month + '-01'))
  const holidayMap = new Map(holidays.map(h => [h.date, h.name]))
  const label = (event: PlanningEvent) => `${event.name} · ${event.label}${event.pending ? ' · Pendiente' : ''}${event.time ? ' · ' + event.time : ''}`
  const monthEvents = shown.filter(event => event.start.slice(0, 7) <= calendar.month && event.end.slice(0, 7) >= calendar.month).sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name, 'es'))
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2"><Button asChild variant="outline" size="icon" disabled={calendar.month === '1901-01'}><Link href={`/planning?month=${calendar.previous}`} aria-label="Mes anterior" aria-disabled={calendar.month === '1901-01'}><ChevronLeft className="h-4 w-4" /></Link></Button><Button asChild variant="outline" size="icon" disabled={calendar.month === '2199-12'}><Link href={`/planning?month=${calendar.next}`} aria-label="Mes siguiente" aria-disabled={calendar.month === '2199-12'}><ChevronRight className="h-4 w-4" /></Link></Button><Button asChild variant="outline"><Link href={`/planning?month=${today.slice(0, 7)}`}>Hoy</Link></Button><h2 aria-live="polite" className="ml-1 text-xl font-semibold capitalize">{monthName}</h2></div>
      <div className="flex flex-wrap items-center gap-3"><label className="text-xs text-slate-500"><span className="sr-only">Elegir mes</span><input aria-label="Elegir mes" type="month" min="1901-01" max="2199-12" value={calendar.month} onChange={event => { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value)) router.push('/planning?month=' + event.target.value) }} className="h-10 max-w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800" /></label><div className="flex rounded-lg border border-slate-200 p-1"><Button type="button" variant={view === 'month' ? 'secondary' : 'ghost'} size="sm" aria-pressed={view === 'month'} onClick={() => setView('month')} className="gap-1"><CalendarDays className="h-4 w-4" />Mes</Button><Button type="button" variant={view === 'agenda' ? 'secondary' : 'ghost'} size="sm" aria-pressed={view === 'agenda'} onClick={() => setView('agenda')} className="gap-1"><List className="h-4 w-4" />Agenda</Button></div></div>
    </div>
    <div className="flex flex-wrap items-end gap-3"><label className="min-w-0 basis-full space-y-1 text-xs text-slate-600 sm:flex-1"><span className="block">Colaborador</span><select value={person} onChange={event => setPerson(event.target.value)} className="h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="all">Todo mi equipo</option>{people.map(p => <option key={p.id} value={p.id}>{p.name} · {p.employeeNumber}</option>)}</select></label><label className="min-w-0 basis-full space-y-1 text-xs text-slate-600 sm:flex-1"><span className="block">Tipo de ausencia</span><select value={category} onChange={event => setCategory(event.target.value)} className="h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="all">Todos los tipos</option>{Object.entries(PLANNING_TYPES).map(([key, type]) => <option key={key} value={key}>{type.label}</option>)}</select></label><label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={pending} onChange={event => setPending(event.target.checked)} />Mostrar pendientes</label></div>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600" aria-label="Colores del calendario">{Object.entries(PLANNING_TYPES).map(([key, type]) => <span key={key} className="inline-flex items-center gap-1.5"><span className={'h-2.5 w-2.5 rounded-full ' + type.dot} />{type.label}</span>)}<span className="inline-flex items-center gap-1.5"><span className="h-3 w-5 rounded border-2 border-dashed border-slate-500" />Pendiente del jefe</span></div>
    {view === 'month' ? <>
      <p className="text-xs text-slate-500 lg:hidden">Desliza el calendario horizontalmente o usa “Agenda” para consultar los nombres completos.</p>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white" tabIndex={0} aria-label="Calendario mensual de planeación">
        <div className="min-w-[980px]">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">{['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map(day => <div key={day} className="px-3 py-3 text-xs font-semibold text-slate-600">{day}</div>)}</div>
          {weeks.map(week => <section key={week.days[0]} aria-label={`Semana del ${displayDate(week.days[0])}`} className="relative border-b border-slate-200 last:border-b-0" style={{ minHeight: `max(112px, calc((100dvh - 320px) / 6), ${44 + week.lanes * 28}px)` }}>
            <div className="absolute inset-0 grid grid-cols-7">{week.days.map((date, index) => <div key={date} className={'min-w-0 border-r border-slate-100 px-2 py-1.5 last:border-r-0 ' + (date.slice(0, 7) !== calendar.month ? 'bg-slate-100/70 text-slate-400' : index > 4 ? 'bg-slate-50 text-slate-500' : 'text-slate-700')}><div className="flex items-center gap-1"><span className={'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm ' + (date === today ? 'bg-[#3e712c] font-bold text-white' : '')} aria-label={`${displayWeekday(date)} ${displayDate(date)}${date === today ? ', hoy' : ''}`}>{Number(date.slice(8))}</span>{holidayMap.has(date) && <span title={holidayMap.get(date)} className="truncate text-[10px] font-medium text-amber-800">{holidayMap.get(date)}</span>}
              {!!byDay.get(date)?.length && <button type="button" onClick={() => setSelectedDay(date)}
                aria-label={'Ver más del ' + displayDate(date)}
                className="relative z-10 ml-auto shrink-0 rounded-md px-1.5 py-1.5 text-xs font-semibold text-[#345d27] hover:bg-green-100 focus-visible:ring-2 focus-visible:ring-green-800">
                Ver más <span className="tabular-nums">({byDay.get(date)?.length})</span>
              </button>}
            </div></div>)}</div>
            <div className="relative grid grid-cols-7 gap-x-1 px-1 pb-2 pt-10" style={{ gridTemplateRows: `repeat(${Math.max(1, week.lanes)}, 28px)` }}>{week.bars.map(bar => <button key={bar.event.id} type="button" onClick={() => setSelected(bar.event)} title={label(bar.event)} aria-label={`${label(bar.event)}, del ${displayDate(bar.event.start)} al ${displayDate(bar.event.end)}`} className={'flex min-w-0 items-center gap-1 self-start overflow-hidden rounded border-l-4 px-2 py-1 text-left text-xs font-medium hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 ' + PLANNING_TYPES[bar.event.category].color + (bar.event.pending ? ' border border-dashed' : '')} style={{ gridColumn: `${bar.column + 1} / span ${bar.span}`, gridRow: bar.lane + 1 }}>{bar.continuesBefore && <span aria-hidden="true">‹</span>}{bar.event.pending && <Clock3 aria-hidden="true" className="h-3 w-3 shrink-0" />}<span className="truncate">{label(bar.event)}</span>{bar.continuesAfter && <span aria-hidden="true" className="ml-auto">›</span>}</button>)}</div>
          </section>)}
        </div>
      </div>
      {!monthEvents.length && <p role="status" className="rounded-lg bg-white p-4 text-center text-sm text-slate-500">No hay vacaciones, permisos o ausencias en este mes con los filtros seleccionados.</p>}
    </> : <section aria-label="Agenda de planeación" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{monthEvents.map(event => <button type="button" key={event.id} onClick={() => setSelected(event)} className={'min-w-0 rounded-xl border-l-4 p-4 text-left ' + PLANNING_TYPES[event.category].color + (event.pending ? ' border border-dashed' : '')}><span className="block break-words font-semibold">{event.name}</span><span className="mt-1 block text-sm">{event.label} {event.pending ? '· Pendiente' : ''}</span><span className="mt-2 block text-xs">{displayDate(event.start)} — {displayDate(event.end)}{event.time ? ' · ' + event.time : ''}</span></button>)}{!monthEvents.length && <p className="rounded-xl bg-white p-6 text-sm text-slate-500">No hay eventos con estos filtros.</p>}</section>}
    <p className="text-xs leading-relaxed text-slate-500">Las vacaciones terminan el día anterior al regreso. Las solicitudes firmadas por el jefe se muestran como autorizadas aunque RH esté pendiente. Los permisos de llegada o salida cubren únicamente su horario.</p>
    <Dialog open={!!selectedDay && !selected} onOpenChange={open => { if (!open) setSelectedDay(null) }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw_-_24px)] overflow-y-auto rounded-xl p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="pr-6">{selectedDay && displayWeekday(selectedDay) + ' ' + displayDate(selectedDay)}</DialogTitle>
          <DialogDescription>Ausencias del equipo. Las pendientes de tu firma aparecen primero.</DialogDescription>
        </DialogHeader>
        <ul className="min-w-0 space-y-3">
          {selectedDay && byDay.get(selectedDay)?.map(event => <li key={event.id} className="min-w-0 rounded-xl border border-slate-200 p-3">
            <p className="break-words text-sm font-semibold">{event.name}</p>
            <span className={'mt-2 inline-block rounded-md border-l-4 px-2 py-1 text-xs ' + PLANNING_TYPES[event.category].color}>{event.label}{event.time && ' · ' + event.time}</span>
            <p className="mt-2 text-xs text-slate-600">{event.status}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setSelected(event)}>Ver detalle</Button>
              {event.pending && event.requestId && <Button asChild size="sm" className="bg-[#3e712c] text-white hover:bg-[#315a23]">
                <Link href={reviewHref(event.requestId)}>Revisar y aprobar</Link>
              </Button>}
            </div>
          </li>)}
        </ul>
      </DialogContent>
    </Dialog>
    <Dialog open={!!selected} onOpenChange={open => { if (!open) setSelected(null) }}><DialogContent className="max-h-[90dvh] w-[calc(100vw_-_24px)] overflow-y-auto rounded-xl"><DialogHeader><DialogTitle className="break-words pr-5">{selected?.name}</DialogTitle><DialogDescription>Empleado #{selected?.employeeNumber} · Planeación del equipo</DialogDescription></DialogHeader>{selected && <div className="space-y-4"><span className={'inline-block rounded-lg border-l-4 px-3 py-2 text-sm font-semibold ' + PLANNING_TYPES[selected.category].color}>{selected.label}</span><dl className="grid grid-cols-2 gap-4 text-sm"><div><dt className="text-xs text-slate-500">Desde</dt><dd className="mt-1 font-medium">{displayDate(selected.start)}</dd></div><div><dt className="text-xs text-slate-500">Hasta</dt><dd className="mt-1 font-medium">{displayDate(selected.end)}</dd></div>{selected.returnDate && <div><dt className="text-xs text-slate-500">Regreso a labores</dt><dd className="mt-1 font-medium">{displayDate(selected.returnDate)}</dd></div>}{selected.time && <div><dt className="text-xs text-slate-500">Horario del permiso</dt><dd className="mt-1 font-medium">{selected.time}</dd></div>}</dl><p className="rounded-lg bg-slate-50 p-3 text-sm">{selected.status}</p><div className="flex flex-wrap gap-2">
      {selectedDay && <Button type="button" variant="outline" onClick={() => setSelected(null)}>Volver al día</Button>}
      {selected.pending && selected.requestId && <Button asChild className="bg-[#3e712c] text-white hover:bg-[#315a23]">
        <Link href={reviewHref(selected.requestId)}>Revisar y aprobar</Link>
      </Button>}
    </div></div>}</DialogContent></Dialog>
  </div>
}
