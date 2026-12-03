
'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  UserCircle,
  Mail,
  ShieldCheck,
  Camera,
  Save,
  LogOut,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  FileCheck,
  LockKeyhole,
} from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

type Profile = {
  id: string
  username: string | null
  full_name: string | null
  avatar_url: string | null
}

type VerificationRequest = {
  id: string
  status: string
  created_at: string
  admin_note?: string | null
}

export default function ProfilePage() {
  const router = useRouter()

  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)

  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')

  const [verification, setVerification] =
    useState<VerificationRequest | null>(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)
  const [requestingNid, setRequestingNid] = useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const emailVerified = Boolean(user?.email_confirmed_at)

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError) throw authError

      if (!currentUser) {
        router.replace('/auth')
        return
      }

      setUser(currentUser)

      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .eq('id', currentUser.id)
        .maybeSingle()

      if (profileError) throw profileError

      let currentProfile = data as Profile | null

      if (!currentProfile) {
        const { data: newProfile, error: insertError } =
          await supabase
            .from('profiles')
            .insert({ id: currentUser.id })
            .select('id, username, full_name, avatar_url')
            .single()

        if (insertError) throw insertError
        currentProfile = newProfile as Profile
      }

      setProfile(currentProfile)
      setUsername(currentProfile.username || '')
      setFullName(currentProfile.full_name || '')
      setAvatarUrl(currentProfile.avatar_url || '')

      // Load the latest optional manual NID request.
      // This requires the verification_requests table.
      const { data: requestData, error: requestError } =
        await supabase
          .from('verification_requests')
          .select('id, status, created_at, admin_note')
          .eq('user_id', currentUser.id)
          .eq('request_type', 'nid')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

      if (requestError) {
        console.warn(
          'Verification requests table is not ready yet:',
          requestError.message
        )
      } else {
        setVerification(requestData as VerificationRequest | null)
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load your profile.'
      )
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('')
    setError('')

    if (!user) return

    const cleanUsername = username.trim().toLowerCase()
    const cleanName = fullName.trim()
    const cleanAvatar = avatarUrl.trim()

    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      setError(
        'Username must be 3–24 characters and contain only lowercase letters, numbers, or underscores.'
      )
      return
    }

    if (cleanName.length < 2 || cleanName.length > 60) {
      setError('Full Name must contain 2–60 characters.')
      return
    }

    if (cleanAvatar && !/^https?:\/\/.+/i.test(cleanAvatar)) {
      setError('Avatar URL must start with https:// or http://')
      return
    }

    setSaving(true)

    try {
      const { data, error: updateError } = await supabase
        .from('profiles')
        .update({
          username: cleanUsername,
          full_name: cleanName,
          avatar_url: cleanAvatar || null,
        })
        .eq('id', user.id)
        .select('id, username, full_name, avatar_url')
        .single()

      if (updateError) throw updateError

      setProfile(data as Profile)

      // Also update the user's display name in Supabase Auth metadata.
      const { error: metadataError } = await supabase.auth.updateUser({
        data: { full_name: cleanName },
      })

      if (metadataError) {
        console.warn('Auth metadata update:', metadataError.message)
      }

      setMessage('Your profile has been saved successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function resendVerificationEmail() {
    if (!user?.email) return

    setSendingEmail(true)
    setMessage('')
    setError('')

    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: user.email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (resendError) throw resendError

      setMessage('Verification email sent. Check your inbox.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not send verification email.'
      )
    } finally {
      setSendingEmail(false)
    }
  }

  async function requestNidVerification() {
    if (!user) return

    setRequestingNid(true)
    setMessage('')
    setError('')

    try {
      if (verification?.status === 'pending') {
        setError('You already have a pending NID verification request.')
        return
      }

      const { data, error: requestError } = await supabase
        .from('verification_requests')
        .insert({
          user_id: user.id,
          request_type: 'nid',
          status: 'pending',
        })
        .select('id, status, created_at, admin_note')
        .single()

      if (requestError) throw requestError

      setVerification(data as VerificationRequest)
      setMessage(
        'Your optional NID verification request has been submitted.'
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not submit verification request. The verification database may not be configured yet.'
      )
    } finally {
      setRequestingNid(false)
    }
  }

  async function logout() {
    setError('')

    const { error: logoutError } = await supabase.auth.signOut()

    if (logoutError) {
      setError(logoutError.message)
      return
    }

    router.replace('/auth')
    router.refresh()
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-300">
          <Loader2 className="animate-spin" size={22} />
          Loading your profile...
        </div>
      </main>
    )
  }

  if (!user) return null

  const verificationLabel =
    verification?.status === 'approved'
      ? 'Verified'
      : verification?.status === 'rejected'
        ? 'Rejected'
        : verification?.status === 'pending'
          ? 'Pending review'
          : 'Not submitted'

  return (
    <main className="min-h-screen bg-slate-950 text-white px-4 py-8">
      <div className="max-w-3xl mx-auto space-y-6">

        <header className="flex items-center justify-between gap-4">
          <div>
            <button
              onClick={() => router.push('/')}
              className="text-sm text-slate-400 hover:text-white mb-2"
            >
              ← Back to VideoHub
            </button>
            <h1 className="text-3xl font-bold">My Profile</h1>
            <p className="text-slate-400 mt-1">
              Manage your account and verification settings.
            </p>
          </div>

          <div className="w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center overflow-hidden">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Profile avatar"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            ) : (
              <UserCircle size={28} />
            )}
          </div>
        </header>

        {message && (
          <div className="rounded-xl border border-green-800 bg-green-950/40 p-4 text-green-300 flex gap-2">
            <CheckCircle2 size={20} className="shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-800 bg-red-950/40 p-4 text-red-300 flex gap-2 break-words">
            <AlertCircle size={20} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form
          onSubmit={saveProfile}
          className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7 space-y-5"
        >
          <div className="flex items-center gap-3">
            <UserCircle className="text-indigo-400" size={23} />
            <h2 className="text-xl font-semibold">Personal Information</h2>
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-2">
              Username
            </label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="your_username"
              maxLength={24}
              required
              className="w-full rounded-xl bg-slate-800 border border-slate-700 px-4 py-3 outline-none focus:border-indigo-500"
            />
            <p className="text-xs text-slate-500 mt-1">
              3–24 characters. Letters, numbers and underscores only.
            </p>
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-2">
              Full Name
            </label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              maxLength={60}
              required
              className="w-full rounded-xl bg-slate-800 border border-slate-700 px-4 py-3 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-2">
              Email Address
            </label>
            <div className="flex items-center gap-3 rounded-xl bg-slate-800 border border-slate-700 px-4 py-3 break-all">
              <Mail size={19} className="text-slate-400 shrink-0" />
              <span className="text-slate-200 flex-1">
                {user.email}
              </span>
              {emailVerified ? (
                <span className="text-green-400 text-xs flex items-center gap-1 shrink-0">
                  <CheckCircle2 size={16} />
                  Verified
                </span>
              ) : (
                <span className="text-yellow-400 text-xs shrink-0">
                  Unverified
                </span>
              )}
            </div>

            {!emailVerified && (
              <button
                type="button"
                onClick={resendVerificationEmail}
                disabled={sendingEmail}
                className="mt-3 flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2 text-sm"
              >
                {sendingEmail ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <RefreshCw size={16} />
                )}
                Resend Verification Email
              </button>
            )}
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm text-slate-300 mb-2">
              <Camera size={17} />
              Avatar Image URL
            </label>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="w-full rounded-xl bg-slate-800 border border-slate-700 px-4 py-3 outline-none focus:border-indigo-500"
            />
            {avatarUrl && (
              <div className="mt-3 flex items-center gap-3">
                <img
                  src={avatarUrl}
                  alt="Avatar preview"
                  className="w-16 h-16 rounded-full object-cover border border-slate-700"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
                <span className="text-xs text-slate-500">
                  Avatar preview
                </span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 py-3 font-semibold flex items-center justify-center gap-2"
          >
            {saving ? (
              <Loader2 className="animate-spin" size={19} />
            ) : (
              <Save size={19} />
            )}
            Save Profile
          </button>
        </form>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7 space-y-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-indigo-400" size={24} />
            <div>
              <h2 className="text-xl font-semibold">
                Identity Verification
              </h2>
              <p className="text-sm text-slate-400">
                Optional manual verification by VideoHub Admin.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-800 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileCheck className="text-slate-400" size={20} />
              <span className="text-sm">National ID Verification</span>
            </div>
            <span className="text-sm text-yellow-300">
              {verificationLabel}
            </span>
          </div>

          {verification?.admin_note && (
            <div className="rounded-lg bg-slate-800 p-3 text-sm text-slate-300">
              Admin note: {verification.admin_note}
            </div>
          )}

          <div className="rounded-xl border border-slate-700 p-4 text-sm text-slate-400 space-y-2">
            <p>
              NID verification is optional. You can use VideoHub without
              submitting an NID verification request.
            </p>
            <p>
              Do not send your NID number, card photo, password or
              sensitive identity details through this profile form.
              An administrator will provide a separate secure process
              if additional evidence is required.
            </p>
          </div>

          <button
            type="button"
            onClick={requestNidVerification}
            disabled={
              requestingNid ||
              verification?.status === 'pending' ||
              verification?.status === 'approved'
            }
            className="w-full rounded-xl border border-indigo-500 text-indigo-300 hover:bg-indigo-950/50 disabled:opacity-50 py-3 flex items-center justify-center gap-2"
          >
            {requestingNid ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <FileCheck size={18} />
            )}
            {verification?.status === 'pending'
              ? 'Request Pending'
              : verification?.status === 'approved'
                ? 'Identity Verified'
                : 'Request Optional NID Verification'}
          </button>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-3">
            <LockKeyhole className="text-slate-400" size={22} />
            <h2 className="font-semibold">Account Security</h2>
          </div>

          <p className="text-sm text-slate-400">
            Your account is connected to Supabase Authentication.
            Keep your password private and use only official
            VideoHub pages.
          </p>

          <button
            type="button"
            onClick={logout}
            className="w-full rounded-xl bg-red-600/15 border border-red-800 text-red-300 hover:bg-red-600/25 py-3 flex items-center justify-center gap-2"
          >
            <LogOut size={18} />
            Logout
          </button>
        </section>

        <footer className="text-center text-xs text-slate-600 pb-4">
          VideoHub Account Center
        </footer>
      </div>
    </main>
  )
}
