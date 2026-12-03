
'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import type { EmailOtpType } from '@supabase/supabase-js'

export default function AuthCallbackPage() {
  const router = useRouter()
  const started = useRef(false)
  const [message, setMessage] = useState('Verifying your email...')

  useEffect(() => {
    if (started.current) return
    started.current = true

    async function verifyEmail() {
      const params = new URLSearchParams(window.location.search)
      const code = params.get('code')
      const tokenHash = params.get('token_hash')
      const type = params.get('type') as EmailOtpType | null

      let error = null

      if (code) {
        const result = await supabase.auth.exchangeCodeForSession(code)
        error = result.error
      } else if (tokenHash && type) {
        const result = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type,
        })
        error = result.error
      } else {
        setMessage('Verification link is missing required information. Request a new confirmation email.')
        return
      }

      if (error) {
        setMessage(error.message)
        return
      }

      setMessage('Email verified successfully! Redirecting...')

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

