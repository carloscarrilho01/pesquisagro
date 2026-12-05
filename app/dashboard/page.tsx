export const instant = false

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DashboardClient from './DashboardClient'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('name, city, state, plan, consultations_used, consultations_limit')
    .eq('id', user.id)
    .single()

  return (
    <DashboardClient
      userId={user.id}
      name={profile?.name || user.email?.split('@')[0] || 'Produtor'}
      city={profile?.city || ''}
      state={profile?.state || 'SP'}
      plan={profile?.plan || 'free'}
      consultationsUsed={profile?.consultations_used || 0}
      consultationsLimit={profile?.consultations_limit || 5}
    />
  )
}
