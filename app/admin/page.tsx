
'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  Video,
  ShieldCheck,
  RefreshCw,
  LogOut,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  AlertCircle,
  Menu,
  X,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'

type Profile = {
  id: string
  username: string | null
  full_name: string | null
  created_at?: string
}

type VideoItem = {
  id: string
  title: string
  user_id: string | null
  category: string | null
  created_at: string
}

type VerificationRequest = {
  id: string
  user_id: string
  request_type: string
  status: string
  admin_note: string | null
  created_at: string
}

type Tab = 'overview' | 'users' | 'videos' | 'verification'

export default function AdminPage() {
  const router = useRouter()

  const [tab, setTab] = useState<Tab>('overview')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [requests, setRequests] = useState<VerificationRequest[]>([])
  const [notes, setNotes] = useState<Record<string, string>>({})

  const loadDashboard = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true)
    else setLoading(true)

    setError('')
    setMessage('')

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError) throw authError

      if (!user) {
        router.replace('/auth')
        return
      }

      // Verify the signed-in user's admin role.
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin')
        .maybeSingle()

      if (roleError) throw roleError

      if (!roleData) {
        router.replace('/')
        return
      }

      const [
        profileResult,
        videoResult,
        requestResult,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, username, full_name, created_at')
          .order('created_at', { ascending: false })
          .limit(200),

        supabase
          .from('videos')
          .select('id, title, user_id, category, created_at')
          .order('created_at', { ascending: false })
          .limit(200),

        supabase
          .from('verification_requests')
          .select('id, user_id, request_type, status, admin_note, created_at')
          .order('created_at', { ascending: false })
          .limit(200),
      ])

      if (profileResult.error) throw profileResult.error
      if (videoResult.error) throw videoResult.error
      if (requestResult.error) throw requestResult.error

      setProfiles((profileResult.data || []) as Profile[])
      setVideos((videoResult.data || []) as VideoItem[])
      setRequests((requestResult.data || []) as VerificationRequest[])
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load Admin Dashboard.'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [router])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  async function reviewRequest(
    requestId: string,
    newStatus: 'approved' | 'rejected'
  ) {
    setProcessingId(requestId)
    setError('')
    setMessage('')

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) throw new Error('Please sign in again.')

      // Re-check admin permission before changing a request.
      const { data: role, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin')
        .maybeSingle()

      if (roleError) throw roleError
      if (!role) throw new Error('Admin permission required.')

      const { error: updateError } = await supabase
        .from('verification_requests')
        .update({
          status: newStatus,
          admin_note: notes[requestId]?.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', requestId)
        .eq('status', 'pending')

      if (updateError) throw updateError

      setMessage(
        newStatus === 'approved'
          ? 'Verification request approved.'
          : 'Verification request rejected.'
      )

      await loadDashboard(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not update verification request.'
      )
    } finally {
      setProcessingId(null)
    }
  }

  async function logout() {
    const { error: logoutError } = await supabase.auth.signOut()

    if (logoutError) {
      setError(logoutError.message)
      return
    }

    router.replace('/auth')
    router.refresh()
  }

  const pendingCount = requests.filter(
    (item) => item.status === 'pending'
  ).length

  const approvedCount = requests.filter(
    (item) => item.status === 'approved'
  ).length

  const rejectedCount = requests.filter(
    (item) => item.status === 'rejected'
  ).length

  const tabs: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'videos', label: 'Videos', icon: Video },
    { id: 'verification', label: 'NID Verification', icon: ShieldCheck },
  ]

  function changeTab(nextTab: Tab) {
    setTab(nextTab)
    setMobileMenu(false)
    setError('')
    setMessage('')
  }

  function getUserName(userId: string) {
    const profile = profiles.find((item) => item.id === userId)

    return (
      profile?.full_name ||
      profile?.username ||
      userId.slice(0, 8) + '...'
    )
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-300">
          <Loader2 className="animate-spin" size={22} />
          Checking Admin Access...
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
              <ShieldCheck size={23} />
            </div>
            <div>
              <h1 className="font-bold text-lg">VideoHub Admin</h1>
              <p className="text-xs text-slate-400">Control Center</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
              className="p-2 rounded-lg border border-slate-700 hover:bg-slate-800"
              aria-label="Refresh dashboard"
            >
              <RefreshCw
                size={18}
                className={refreshing ? 'animate-spin' : ''}
              />
            </button>

            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="md:hidden p-2 rounded-lg border border-slate-700"
              aria-label="Toggle menu"
            >
              {mobileMenu ? <X size={20} /> : <Menu size={20} />}
            </button>

            <button
              onClick={logout}
              className="hidden sm:flex items-center gap-2 rounded-lg bg-red-600/15 border border-red-900 px-3 py-2 text-sm text-red-300"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 grid md:grid-cols-[220px_1fr] gap-6">
        <aside
          className={`${mobileMenu ? 'block' : 'hidden'} md:block`}
        >
          <nav className="rounded-2xl border border-slate-800 bg-slate-900 p-3 space-y-2">
            {tabs.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.id}
                  onClick={() => changeTab(item.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${
                    tab === item.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                  {item.id === 'verification' && pendingCount > 0 && (
                    <span className="ml-auto rounded-full bg-yellow-500 text-black px-2 py-0.5 text-xs">
                      {pendingCount}
                    </span>
                  )}
                </button>
              )
            })}

            <div className="border-t border-slate-800 pt-2 mt-2">
              <button
                onClick={() => router.push('/')}
                className="w-full text-left rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-slate-800"
              >
                ← View Website
              </button>

              <button
                onClick={logout}
                className="sm:hidden w-full flex items-center gap-2 rounded-xl px-3 py-3 text-sm text-red-300 hover:bg-slate-800"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          </nav>
        </aside>

        <section className="min-w-0 space-y-6">
          {error && (
            <div className="rounded-xl border border-red-800 bg-red-950/40 p-4 text-red-300 flex gap-2 break-words">
              <AlertCircle size={19} className="shrink-0" />
              {error}
            </div>
          )}

          {message && (
            <div className="rounded-xl border border-green-800 bg-green-950/40 p-4 text-green-300 flex gap-2">
              <CheckCircle2 size={19} className="shrink-0" />
              {message}
            </div>
          )}

          {tab === 'overview' && (
            <>
              <div>
                <h2 className="text-2xl font-bold">Dashboard Overview</h2>
                <p className="text-slate-400 text-sm mt-1">
                  VideoHub platform summary
                </p>
              </div>

              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                {[
                  {
                    label: 'Total Users',
                    value: profiles.length,
                    icon: Users,
                    color: 'text-blue-400',
                  },
                  {
                    label: 'Total Videos',
                    value: videos.length,
                    icon: Video,
                    color: 'text-purple-400',
                  },
                  {
                    label: 'Pending NID',
                    value: pendingCount,
                    icon: Clock,
                    color: 'text-yellow-400',
                  },
                  {
                    label: 'Approved NID',
                    value: approvedCount,
                    icon: CheckCircle2,
                    color: 'text-green-400',
                  },
                ].map((stat) => {
                  const Icon = stat.icon

                  return (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
                    >
                      <Icon className={stat.color} size={23} />
                      <p className="text-2xl font-bold mt-3">
                        {stat.value}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        {stat.label}
                      </p>
                    </div>
                  )
                })}
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <h3 className="font-semibold mb-4">Verification Summary</h3>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="text-xl font-bold text-yellow-400">
                      {pendingCount}
                    </p>
                    <p className="text-xs text-slate-400">Pending</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-green-400">
                      {approvedCount}
                    </p>
                    <p className="text-xs text-slate-400">Approved</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-red-400">
                      {rejectedCount}
                    </p>
                    <p className="text-xs text-slate-400">Rejected</p>
                  </div>
                </div>

                <button
                  onClick={() => changeTab('verification')}
                  className="mt-5 w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-sm font-semibold"
                >
                  Review Verification Requests
                </button>
              </div>
            </>
          )}

          {tab === 'users' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold">User Management</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Registered profiles. Showing up to 200 records.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden">
                {profiles.length === 0 ? (
                  <p className="p-5 text-slate-400">No profiles found.</p>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {profiles.map((profile) => (
                      <div
                        key={profile.id}
                        className="p-4 flex items-center gap-3"
                      >
                        <div className="w-10 h-10 rounded-full bg-indigo-900 flex items-center justify-center shrink-0">
                          <Users size={18} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">
                            {profile.full_name || 'Unnamed User'}
                          </p>
                          <p className="text-xs text-slate-400 truncate">
                            @{profile.username || 'no-username'}
                          </p>
                          <p className="text-xs text-slate-600 truncate">
                            ID: {profile.id}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'videos' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold">Video Management</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Video records from Supabase. Showing up to 200.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden">
                {videos.length === 0 ? (
                  <p className="p-5 text-slate-400">
                    No uploaded videos found.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {videos.map((video) => (
                      <div key={video.id} className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-medium break-words">
                              {video.title}
                            </p>
                            <p className="text-xs text-slate-400 mt-1">
                              {video.category || 'Uncategorized'}
                            </p>
                          </div>
                          <span className="text-xs text-slate-500 shrink-0">
                            {new Date(video.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 break-all">
                          Uploaded by: {video.user_id || 'Unknown'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'verification' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold">NID Verification</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Review optional manual verification requests.
                </p>
              </div>

              <div className="rounded-xl border border-yellow-900 bg-yellow-950/20 p-4 text-sm text-yellow-200">
                This version reviews request status only. It does not
                collect or display NID numbers or card images.
                Use a separate secure verification process if identity
                evidence is required.
              </div>

              {requests.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-slate-400">
                  <ShieldCheck size={32} className="mx-auto mb-3" />
                  No verification requests yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.map((request) => (
                    <article
                      key={request.id}
                      className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold">
                            National ID Request
                          </h3>
                          <p className="text-xs text-slate-400 mt-1">
                            User: {getUserName(request.user_id)}
                          </p>
                          <p className="text-xs text-slate-500 mt-1 break-all">
                            User ID: {request.user_id}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            Submitted: {new Date(
                              request.created_at
                            ).toLocaleString()}
                          </p>
                        </div>

                        <span
                          className={`text-xs rounded-full px-3 py-1 shrink-0 ${
                            request.status === 'approved'
                              ? 'bg-green-950 text-green-300'
                              : request.status === 'rejected'
                                ? 'bg-red-950 text-red-300'
                                : 'bg-yellow-950 text-yellow-300'
                          }`}
                        >
                          {request.status}
                        </span>
                      </div>

                      {request.admin_note && (
                        <p className="text-sm text-slate-400">
                          Previous note: {request.admin_note}
                        </p>
                      )}

                      {request.status === 'pending' && (
                        <>
                          <textarea
                            value={notes[request.id] || ''}
                            onChange={(e) =>
                              setNotes((current) => ({
                                ...current,
                                [request.id]: e.target.value,
                              }))
                            }
                            rows={3}
                            maxLength={500}
                            placeholder="Admin note (optional)"
                            className="w-full rounded-xl bg-slate-800 border border-slate-700 p-3 text-sm outline-none focus:border-indigo-500"
                          />

                          <div className="grid grid-cols-2 gap-3">
                            <button
                              onClick={() =>
                                reviewRequest(request.id, 'approved')
                              }
                              disabled={processingId === request.id}
                              className="rounded-xl bg-green-700 hover:bg-green-600 disabled:opacity-50 py-3 flex items-center justify-center gap-2 text-sm font-semibold"
                            >
                              {processingId === request.id ? (
                                <Loader2 className="animate-spin" size={17} />
                              ) : (
                                <CheckCircle2 size={17} />
                              )}
                              Approve
                            </button>

                            <button
                              onClick={() =>
                                reviewRequest(request.id, 'rejected')
                              }
                              disabled={processingId === request.id}
                              className="rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 py-3 flex items-center justify-center gap-2 text-sm font-semibold"
                            >
                              {processingId === request.id ? (
                                <Loader2 className="animate-spin" size={17} />
                              ) : (
                                <XCircle size={17} />
                              )}
                              Reject
                            </button>
                          </div>
                        </>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
