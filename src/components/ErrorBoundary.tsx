import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorNotice: string | null;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorNotice: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    let errorNotice: string | null = null;
    if (error instanceof Error && error.message.startsWith('{')) {
      try {
        const parsed = JSON.parse(error.message) as { error?: string };
        const raw = String(parsed.error || '').toLowerCase();
        if (raw.includes('quota exceeded') || raw.includes('resource-exhausted')) {
          errorNotice =
            'ফ্রি ক্লাউড ডাটাবেজের দৈনিক কোটা পূর্ণ হয়েছে। আপনার অফলাইন ডেটা নিরাপদ আছে—পুনরায় লোড করুন।';
        } else if (raw.includes('permission')) {
          errorNotice =
            'ক্লাউড অ্যাকাউন্ট যাচাই করতে পুনরায় লোড করে গুগল দিয়ে লগইন করুন।';
        }
      } catch {
        // Ignore JSON parse fallback
      }
    }
    return { hasError: true, errorNotice };
  }

  componentDidCatch(error: unknown) {
    console.error('Krishi Mitra runtime recovery:', error);
  }

  handleReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore cache/SW clear failure
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F4F5F2] px-4 py-12 text-zinc-900">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-zinc-900">
            কৃষি মিত্র (Krishi Mitra)
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            {this.state.errorNotice ??
              'পৃষ্ঠাটি লোড করতে সাময়িক সমস্যা হয়েছে। নিচের বোতামে চাপ দিয়ে পুনরায় চালু করুন।'}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#2E7D32] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#256628]"
          >
            <RotateCw className="h-4 w-4" />
            <span>আবার লোড করুন / Reload App</span>
          </button>
        </div>
      </div>
    );
  }
}
