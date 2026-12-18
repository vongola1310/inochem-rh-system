import type { Prisma } from '@prisma/client'
import { parseDate } from './attendance/dates'

type Params = Record<string, string | string[] | undefined>
function validDate(value: Params[string]) {
  if (typeof value !== 'string') return ''
  try { parseDate(value); return value } catch { return '' }
}

export function approvalFilters(params: Params) {
  const page = Number(params.approvalsPage)
  return {
    name: typeof params.name === 'string' ? params.name.trim().slice(0, 120) : '',
    day: validDate(params.day),
    received: validDate(params.received),
    order: params.order === 'desc' ? 'desc' as const : 'asc' as const,
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  }
}

type Filters = ReturnType<typeof approvalFilters>
export function approvalsHref(filters: Filters, page = filters.page) {
  const query = new URLSearchParams({ view: 'approvals' })
  if (filters.name) query.set('name', filters.name)
  if (filters.day) query.set('day', filters.day)
  if (filters.received) query.set('received', filters.received)
  if (filters.order === 'desc') query.set('order', filters.order)
  if (page > 1) query.set('approvalsPage', String(page))
  return '/?' + query
}

// Only allow known internal destinations after a decision.
export function reviewReturn(value: unknown) {
  if (typeof value !== 'string') return '/'
  if (/^\/planning\?month=\d{4}-(0[1-9]|1[0-2])$/.test(value)) return value
  if (!value.startsWith('/?view=approvals')) return '/'
  return approvalsHref(approvalFilters(Object.fromEntries(new URLSearchParams(value.slice(2)))))
}

const mexicoClock = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Mexico_City', hour: '2-digit', hourCycle: 'h23' })
function mexicoMidnight(utcDay: number) {
  // At 00:00 UTC it is still the preceding evening in Mexico City.
  const localHour = Number(mexicoClock.format(utcDay))
  return new Date(utcDay + (24 - localHour) * 3600000)
}

export function approvalWhere(managerId: string, filters: Filters): Prisma.RequestWhereInput {
  const where: Prisma.RequestWhereInput = {
    status: 'PENDING_BOSS',
    user: { bossId: managerId, ...(filters.name && { name: { contains: filters.name, mode: 'insensitive' } }) },
  }
  if (filters.day) {
    const start = parseDate(filters.day)
    const tomorrow = new Date(start.getTime() + 86400000)
    where.startDate = { lt: tomorrow }
    where.OR = [
      { type: 'VACATION', returnDate: { gte: tomorrow } },
      { OR: [{ type: { not: 'VACATION' } }, { returnDate: null }],
        AND: [{ OR: [{ endDate: { gte: start } }, { startDate: { gte: start } }] }] },
    ]
  }
  if (filters.received) {
    const date = parseDate(filters.received).getTime()
    where.createdAt = { gte: mexicoMidnight(date), lt: mexicoMidnight(date + 86400000) }
  }
  return where
}
