import React from 'react';

export function DashboardSkeleton() {
  return (
    <section aria-label="Loading overview dashboard" aria-busy="true" className="flex flex-col gap-gutter-lg">
      <div className="h-[132px] bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm animate-pulse flex flex-col justify-between">
        <div className="h-4 w-40 bg-light-surface-container-high rounded" />
        <div className="h-8 w-64 bg-light-surface-container rounded" />
        <div className="h-4 w-96 max-w-full bg-light-surface-container-low rounded" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-gutter-md">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-[168px] bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md animate-pulse"
          >
            <div className="h-4 w-1/2 bg-light-surface-container-high rounded" />
            <div className="h-8 w-1/3 bg-light-surface-container rounded" />
            <div className="h-4 w-full bg-light-surface-container-low rounded" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function QueueWorkspaceSkeleton() {
  return (
    <main
      aria-label="Loading review queue"
      aria-busy="true"
      className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[600px]"
    >
      <div className="lg:col-span-5 border-r border-light-outline-variant bg-light-surface-container-lowest p-gutter-md flex flex-col gap-gutter-md">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm animate-pulse"
          >
            <div className="flex justify-between">
              <div className="h-4 w-1/2 bg-light-surface-container-high rounded" />
              <div className="h-4 w-16 bg-light-surface-container rounded-full" />
            </div>
            <div className="h-3 w-2/3 bg-light-surface-container-low rounded" />
            <div className="h-3 w-1/3 bg-light-surface-container-low rounded" />
          </div>
        ))}
      </div>
      <div className="hidden lg:flex lg:col-span-7 p-gutter-xl flex-col gap-gutter-lg">
        <div className="h-40 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl animate-pulse" />
        <div className="h-64 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl animate-pulse" />
      </div>
    </main>
  );
}
