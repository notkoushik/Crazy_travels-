import { useEffect, useRef } from 'react'
import type { Currency } from '../../types/travel'
import { Icon } from '../Icon'

interface CurrencyModalProps {
  isOpen: boolean
  onClose: () => void
  currentCurrency: Currency
  onSelectCurrency: (currency: Currency) => void
  onToast: (msg: string) => void
}

export function CurrencyModal({
  isOpen,
  onClose,
  currentCurrency,
  onSelectCurrency,
  onToast,
}: CurrencyModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (isOpen && !element.open) element.showModal()
    if (!isOpen && element.open) element.close()
  }, [isOpen])

  const currencyList: { code: Currency; name: string; symbol: string; country: string }[] = [
    { code: 'INR', name: 'Indian Rupee', symbol: '₹', country: 'India' },
    { code: 'USD', name: 'United States Dollar', symbol: '$', country: 'United States' },
    { code: 'EUR', name: 'Euro', symbol: '€', country: 'European Union' },
    { code: 'GBP', name: 'British Pound', symbol: '£', country: 'United Kingdom' },
    { code: 'AED', name: 'UAE Dirham', symbol: 'AED', country: 'United Arab Emirates' },
  ]

  return (
    <dialog
      ref={dialog}
      aria-labelledby="currency-heading"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-3xl border border-gray-100 bg-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="bg-[#072f2b] p-6 text-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Icon name="globe" size={22} className="text-[#ef4934]" />
          <div>
            <h2 id="currency-heading" className="font-bold text-lg font-serif">Display currency</h2>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close currency picker"
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-white/10 text-white transition-colors"
        >
          <Icon name="x" size={18} />
        </button>
      </div>

      <div className="grid gap-2 p-6">
        {currencyList.map((item) => (
          <button
            key={item.code}
            type="button"
            aria-pressed={currentCurrency === item.code}
            onClick={() => {
              onSelectCurrency(item.code)
              onToast(`Prices now displayed in ${item.name} (${item.symbol})`)
              onClose()
            }}
            className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all ${
              currentCurrency === item.code
                ? 'border-[#ef4934] bg-[#ef4934]/5 shadow-sm'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center font-bold text-gray-700 text-sm">
                {item.symbol}
              </span>
              <div>
                <span className="font-bold text-sm text-gray-900 block">{item.name}</span>
                <span className="text-xs text-gray-500">{item.country}</span>
              </div>
            </div>
            {currentCurrency === item.code && (
              <span className="text-[#ef4934] font-bold text-xs flex items-center gap-1">
                <Icon name="check" size={16} /> Active
              </span>
            )}
          </button>
        ))}
      </div>
    </dialog>
  )
}
