/**
 * Route-level loading UI (#942). Next.js streams this skeleton immediately,
 * so the customer never sees a blank screen while the pay page hydrates.
 */
export default function PayLoading() {
  return (
    <div
      className="min-h-screen bg-gray-50 flex items-center justify-center p-4"
      aria-busy="true"
      data-testid="pay-loading-skeleton"
    >
      <div className="card w-full max-w-[92vw] xs:max-w-sm animate-pulse">
        <div className="p-6 border-b border-gray-100 text-center space-y-3">
          <div className="mx-auto h-4 w-16 rounded bg-gray-200" />
          <div className="mx-auto h-8 w-32 rounded bg-gray-200" />
        </div>
        <div className="p-6 space-y-4">
          <div className="mx-auto h-48 w-48 rounded bg-gray-200" />
          <div className="h-4 w-full rounded bg-gray-200" />
          <div className="h-4 w-2/3 rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
