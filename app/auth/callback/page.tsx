
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function AuthCallbackPage() {
  const router = useRouter()
  const [message, setMessage] = useState('Verifying your email...')

  useEffect(() => {
    async function verifyEmail() {
      const code = new URLSearchParams(window.location.search).get('code')

      if (!code) {
        setMessage('Verification code is missing or invalid.')
        return
      }

      const { error } = await supabase.auth.exchangeCodeForSession(code)

      if (error) {
        setMessage(error.message)
        return
      }

      setMessage('Email verified successfully. Redirecting...')

      router.replace('/')
      router.refresh()
    }

    verifyEmail()
  }, [router])

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-950 p-5 text-white">
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center">
        <h1 className="mb-3 text-2xl font-bold">VideoHub</h1>
        <p className="text-gray-300">{message}</p>
      </div>
    </main>
  )
}
