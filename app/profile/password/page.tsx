import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { ChangePasswordForm } from '@/components/profile/change-password-form'

export default async function PasswordPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')
  const user = await prisma.user.findUnique({
    where: { id: session.user.id }, select: { passwordChanged: true },
  })
  if (!user) redirect('/login')
  return <main className="min-h-screen bg-[#f5f7f5] px-4 py-10">
    <div className="mx-auto max-w-md">
      <Link href="/profile" className="mb-5 inline-flex items-center gap-2 text-sm text-slate-600"><ArrowLeft className="h-4 w-4" />Volver a mi perfil</Link>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="mb-5 text-xl font-semibold">Seguridad de mi cuenta</h1>
        <ChangePasswordForm isPasswordChanged={user.passwordChanged} />
      </section>
    </div>
  </main>
}
