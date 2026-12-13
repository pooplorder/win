import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false};
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#180A36] text-white flex items-center justify-center p-6 text-center">
          <div className="max-w-xs space-y-3 rounded-3xl bg-white/10 p-5 border border-white/15">
            <h1 className="text-base font-bold">Uyanık Yeniden Başlatılıyor</h1>
            <p className="text-xs text-violet-200 leading-relaxed">
              Görünüm yüklenirken beklenmeyen bir hata oluştu. Verileriniz yerel
              hafızada korunur.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[42px] rounded-xl bg-white text-[#241152] font-bold text-xs"
            >
              Uygulamayı Yenile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>,
);
