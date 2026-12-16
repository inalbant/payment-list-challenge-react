import { NuqsAdapter } from "nuqs/adapters/react";
import { I18N } from "./constants/i18n";
import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { reportPaymentFailure } from "./observability/reportPaymentFailure";
import { PaymentsPage } from "./components/PaymentsPage";

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError(error, query) {
      if (query.queryKey[0] === "payments") reportPaymentFailure(error);
    },
  }),
  defaultOptions: {
    queries: { retry: false },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold text-gray-900">{I18N.APP_TITLE}</h1>
          </div>
        </header>
        <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <NuqsAdapter>
            <PaymentsPage />
          </NuqsAdapter>
        </main>
      </div>
    </QueryClientProvider>
  );
}

export default App;
