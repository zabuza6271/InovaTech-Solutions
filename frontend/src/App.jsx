import React from 'react'
import LostAndFound from './components/LostAndFound'
import { Toaster } from 'react-hot-toast'

export default function App(){
  return (
    <div data-theme={localStorage.getItem('theme') || 'light'} className="min-h-screen p-6">
      <Toaster position="top-right" />
      <div className="max-w-6xl mx-auto">
        <LostAndFound />
      </div>
    </div>
  )
}
