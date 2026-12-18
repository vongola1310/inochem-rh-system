import Link from 'next/link'
import { CalendarDays, CheckCircle2, ChevronRight, Clock3, Inbox, Search, SearchX } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { formatMXTime, formatUTC } from '@/lib/format-date'
import { addDateDays, dateKey } from '@/lib/attendance/dates'
import { approvalFilters, approvalsHref, approvalWhere } from '@/lib/approval-filters'
import { Button } from '@/components/ui/button'

const requestLabels = {
  VACATION: 'Vacaciones', PERMIT_LATE: 'Llegada tarde', PERMIT_EARLY: 'Salida anticipada',
  PERMIT_ABSENCE: 'Permiso de ausencia', PERMIT_BIRTHDAY: 'Cumpleaños',
  PERMIT_HOME_OFFICE: 'Home Office', PERMIT_OTHER: 'Permiso especial',
}
const field = 'mt-1.5 block h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-100'

export async function PendingApprovals({ managerId, totalRequests, searchParams }: {
  managerId: string
  totalRequests: number
  searchParams: Record<string, string | string[] | undefined>
}) {
  const filters = approvalFilters(searchParams)
  const where = approvalWhere(managerId, filters)
  const filtered = !!(filters.name || filters.day || filters.received)
  const count = filtered ? await prisma.request.count({ where }) : totalRequests
  const pageSize = 8
  const pages = Math.max(1, Math.ceil(count / pageSize))
  const page = Math.min(filters.page, pages)
  const offset = (page - 1) * pageSize
  const requests = count ? await prisma.request.findMany({
    where, select: {
      id: true, type: true, createdAt: true, startDate: true, endDate: true, returnDate: true,
      daysRequested: true, permitTime: true, user: { select: { name: true, jobTitle: true, employeeNumber: true } },
    },
    orderBy: [{ createdAt: filters.order }, { id: filters.order }], skip: offset, take: pageSize,
  }) : []
  const returnTo = approvalsHref(filters, page)
  return <section aria-labelledby="approvals-title" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <header className="flex flex-wrap items-center justify-between gap-3 bg-[#203d30] px-4 py-5 text-white sm:px-6">
      <div className="flex items-center gap-3">
        <span className="rounded-xl bg-white/10 p-2.5"><Inbox className="h-5 w-5 text-green-100" /></span>
        <div><h2 id="approvals-title" className="font-semibold">Pendientes de tu firma</h2>
          <p className="mt-1 text-xs text-green-100">{totalRequests} {totalRequests === 1 ? 'solicitud por revisar' : 'solicitudes por revisar'}</p>
        </div>
      </div>
      <Link href="/team/history" className="rounded-lg border border-white/30 px-3 py-2 text-sm font-medium hover:bg-white/10">Ver historial del equipo</Link>
    </header>
    <form key={returnTo} action="/" method="get" className="grid gap-3 border-b border-slate-200 bg-slate-50/80 p-4 text-xs font-medium text-slate-600 sm:grid-cols-2 sm:p-6 xl:grid-cols-[minmax(0,1fr)_165px_165px_195px]">
      <input type="hidden" name="view" value="approvals" />
      <label className="min-w-0">Nombre del colaborador
        <span className="relative block"><Search aria-hidden="true" className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input type="search" name="name" maxLength={120} defaultValue={filters.name} placeholder="Nombre o apellido" className={field + ' pl-9'} />
        </span>
      </label>
      <label className="min-w-0">Día de ausencia<input type="date" name="day" defaultValue={filters.day} className={field} /></label>
      <label className="min-w-0">Recibida el<input type="date" name="received" defaultValue={filters.received} className={field} /></label>
      <label className="min-w-0">Orden de llegada
        <select name="order" defaultValue={filters.order} className={field}>
          <option value="asc">Más antiguas primero</option><option value="desc">Más recientes primero</option>
        </select>
      </label>
      <div className="col-span-full flex flex-wrap items-center justify-between gap-3 pt-1">
        <p role="status" className="text-slate-500">{filtered ? count + ' de ' + totalRequests + ' solicitudes' : 'Todas las pendientes'} · Hora de CDMX</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="ghost" className="text-slate-600"><a href="/?view=approvals">Limpiar</a></Button>
          <Button type="submit" className="bg-[#3e712c] text-white hover:bg-[#315a23]">Aplicar filtros</Button>
        </div>
      </div>
    </form>
    {!requests.length ? <div className="px-5 py-14 text-center">
      {filtered ? <SearchX className="mx-auto mb-3 h-8 w-8 text-slate-400" /> : <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-[#527346]" />}
      <p className="font-semibold">{filtered ? 'Sin coincidencias' : 'Todo al día'}</p>
      <p className="mt-1 text-sm text-slate-500">{filtered ? 'Prueba con otro nombre o ajusta las fechas.' : 'No tienes solicitudes pendientes de aprobación.'}</p>
    </div> : <ul className="divide-y divide-slate-100">{requests.map(request => {
      const vacation = request.type === 'VACATION'
      const start = dateKey(request.startDate)
      const end = vacation && request.returnDate ? addDateDays(dateKey(request.returnDate), -1) : dateKey(request.endDate || start)
      const color = vacation ? 'bg-green-50 text-green-800' : request.type === 'PERMIT_HOME_OFFICE' ? 'bg-teal-50 text-teal-800' : 'bg-blue-50 text-blue-800'
      return <li key={request.id}>
        <Link href={'/dashboard/requests/' + request.id + '?returnTo=' + encodeURIComponent(returnTo)}
          className="group grid items-center gap-4 p-4 transition-colors hover:bg-[#f8fbf6] focus-visible:outline-offset-[-3px] sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:p-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_165px_auto]">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#edf4e9] text-sm font-semibold text-[#345d27]" aria-hidden="true">{request.user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span>
            <div className="min-w-0 break-words"><p className="text-sm font-semibold text-slate-900">{request.user.name}</p><p className="mt-1 text-xs leading-relaxed text-slate-500">#{request.user.employeeNumber} {request.user.jobTitle && '· ' + request.user.jobTitle}</p></div>
          </div>
          <div><span className={'inline-block rounded-md px-2 py-1 text-xs font-semibold ' + color}>{requestLabels[request.type]}</span>
            <p className="mt-2 flex items-start gap-1.5 text-sm font-medium"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{formatUTC(start, 'd MMM yyyy')}{end !== start && ' – ' + formatUTC(end, 'd MMM yyyy')}</p>
            {vacation ? <p className="mt-1 text-xs text-slate-500">{request.daysRequested} {request.daysRequested === 1 ? 'día hábil' : 'días hábiles'}</p> : request.permitTime && <p className="mt-1 text-xs text-slate-600">{request.permitTime}</p>}
          </div>
          <div className="text-xs text-slate-500"><p className="flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5" />Recibida</p><time className="mt-1 block text-slate-700" dateTime={request.createdAt.toISOString()}>{formatMXTime(request.createdAt)}</time></div>
          <span className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-[#cbdcc3] px-3 text-sm font-semibold text-[#345d27] group-hover:bg-[#edf4e9]">Revisar<ChevronRight className="h-4 w-4" /></span>
        </Link>
      </li>
    })}</ul>}
    {pages > 1 && <nav aria-label="Paginación de aprobaciones" className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-4 sm:px-6">
      {page > 1 ? <Button asChild size="sm" variant="outline"><Link href={approvalsHref(filters, page - 1)}>Anterior</Link></Button> : <Button size="sm" variant="outline" disabled>Anterior</Button>}
      <span className="text-xs text-slate-500">{page} de {pages}</span>
      {page < pages ? <Button asChild size="sm" variant="outline"><Link href={approvalsHref(filters, page + 1)}>Siguiente</Link></Button> : <Button size="sm" variant="outline" disabled>Siguiente</Button>}
    </nav>}
  </section>
}
