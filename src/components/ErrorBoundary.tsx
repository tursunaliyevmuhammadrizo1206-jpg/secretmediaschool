import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  details: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, details: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      details: error.message || "Kutilmagan xatolik yuz berdi.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = "Ilova ishlashida texnik xatolik yuz berdi. Sahifani yangilab ko'ring.";
      if (this.state.details.includes('Quota exceeded')) {
        friendly = "Bugungi bepul ma'lumotlar bazasi limiti tugadi. Ertangi kunda avtomatik tiklanadi.";
      } else if (this.state.details.includes('Missing or insufficient permissions')) {
        friendly = "Ushbu amal uchun ruxsat yetarli emas. Iltimos, qayta kirib ko'ring.";
      }

      return (
        <div className="min-h-screen bg-[#081c15] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl p-8 text-center shadow-2xl border border-[#d4a017]/30">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">
              Xatolik yuz berdi
            </h2>
            <p className="text-sm text-slate-600 mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0f3d2c] text-white text-sm font-medium rounded-xl hover:bg-[#14503a] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Sahifani yangilash
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
