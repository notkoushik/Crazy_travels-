import React, { useState } from 'react'
import { RouteName } from '../../../types/travel'
import { Icon } from '../../../components/Icon'
import { dataStore } from '../../../services/dataStore'

interface AdminLoginScreenProps {
  onLoginSuccess: () => void
  navigate: (route: RouteName) => void
  onToast: (msg: string) => void
  resetToken?: string
}

export function AdminLoginScreen({ onLoginSuccess, navigate, onToast, resetToken }: AdminLoginScreenProps) {
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>(resetToken === undefined ? 'login' : 'reset')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [status, setStatus] = useState('')

  const switchMode = (next: 'login' | 'forgot') => {
    setMode(next)
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setErrorMessage('')
    setStatus('')
    if (resetToken !== undefined) navigate('admin')
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (mode === 'reset' && password !== confirmPassword) {
      setErrorMessage('The passwords do not match.')
      return
    }
    setIsLoading(true)
    setErrorMessage('')
    setStatus('')
    try {
      if (mode === 'forgot') {
        setStatus(await dataStore.requestAdminPasswordReset(email))
      } else if (mode === 'reset') {
        await dataStore.resetAdminPassword(resetToken || '', password)
        dataStore.adminLogout()
        onToast('Password changed. Sign in with your new password.')
        switchMode('login')
      } else {
        await dataStore.adminLogin(email, password)
        onToast('Signed in to the Operations Console.')
        onLoginSuccess()
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'The request failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0b4941]'
  const labelClass = 'mb-2 block text-xs font-bold text-slate-700'

  return (
    <div className="min-h-screen bg-[#072f2b] flex items-center justify-center p-4 relative overflow-hidden font-inter">
      <div className="absolute w-[600px] h-[600px] rounded-full bg-emerald-500/10 blur-[120px] pointer-events-none -top-40 -left-40" />
      <div className="absolute w-[500px] h-[500px] rounded-full bg-[#ef4934]/10 blur-[100px] pointer-events-none -bottom-20 -right-20" />
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 relative z-10">
        <header className="bg-gradient-to-br from-[#072f2b] via-[#0b4941] to-[#05211e] p-7 text-white text-center">
          <img src="/IMG_1611.PNG" alt="Crazy Tours Travel" className="mx-auto mb-4 h-16 w-16 rounded-2xl object-cover ring-4 ring-white/10" />
          <h2 className="text-2xl font-bold tracking-tight">
            {mode === 'login' ? 'Operations Console' : mode === 'forgot' ? 'Reset your password' : 'Choose a new password'}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#dce9e6]">
            {mode === 'login' ? 'Sign in with your administrator email address.' :
              mode === 'forgot' ? 'Enter your administrator email to receive a reset link.' :
              'Use at least 12 characters for your new password.'}
          </p>
        </header>
        <div className="p-7 space-y-5 bg-[#fbfaf7]/50">
          {errorMessage && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{errorMessage}</p>}
          {status && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{status}</p>}
          {mode === 'reset' && !resetToken ? (
            <p role="alert" className="text-sm text-rose-700">This reset link is incomplete. Request a new link from the sign-in screen.</p>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {mode !== 'reset' && (
                <div>
                  <label htmlFor="admin-email" className={labelClass}>Admin email address</label>
                  <input id="admin-email" type="email" autoComplete="username" required value={email}
                    onChange={(event) => setEmail(event.target.value)} className={inputClass} />
                </div>
              )}
              {mode !== 'forgot' && (
                <div>
                  <label htmlFor="admin-password" className={labelClass}>{mode === 'reset' ? 'New password' : 'Password'}</label>
                  <div className="relative">
                    <input id="admin-password" type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'reset' ? 'new-password' : 'current-password'} required
                      minLength={mode === 'reset' ? 12 : undefined} maxLength={128} value={password}
                      onChange={(event) => setPassword(event.target.value)} className={inputClass + ' pr-12'} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-3 flex items-center text-slate-500">
                      <Icon name="eye" size={16} />
                    </button>
                  </div>
                </div>
              )}
              {mode === 'reset' && (
                <div>
                  <label htmlFor="admin-password-confirm" className={labelClass}>Confirm password</label>
                  <input id="admin-password-confirm" type="password" autoComplete="new-password" required
                    minLength={12} maxLength={128} value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)} className={inputClass} />
                </div>
              )}
              <button type="submit" disabled={isLoading}
                className="w-full rounded-xl bg-[#0b4941] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#072f2b] disabled:opacity-60">
                {isLoading ? 'Please wait...' : mode === 'login' ? 'Authenticate & Unlock Console' :
                  mode === 'forgot' ? 'Send reset link' : 'Save new password'}
              </button>
            </form>
          )}
          <div className="flex flex-wrap justify-between gap-3 border-t border-slate-200/60 pt-4 text-sm">
            <button type="button" onClick={() => mode === 'login' ? switchMode('forgot') : switchMode('login')}
              className="font-semibold text-[#0b4941] hover:underline">
              {mode === 'login' ? 'Forgot password?' : 'Back to sign in'}
            </button>
            <button type="button" onClick={() => navigate('home')} className="text-slate-600 hover:underline">
              Return to website
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
