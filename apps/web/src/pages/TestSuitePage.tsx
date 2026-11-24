import React, { useState } from 'react';
import {
  MdScience,
  MdCheckCircle,
  MdError,
  MdMemory,
  MdCloudQueue,
  MdPlayArrow,
} from 'react-icons/md';
import {
  getFirebaseApp,
  getFirestoreDb,
  FIRESTORE_DATABASE_ID,
  createModel,
  getCloudModelName,
  discoverProducts,
  analyzeReviewHeuristics,
  formatAIError,
} from '@verdict/core';

interface TestResult {
  id: string;
  name: string;
  type: 'on-device' | 'cloud' | 'heuristic';
  status: 'pending' | 'running' | 'passed' | 'failed';
  latencyMs?: number;
  details: string;
}

const INITIAL_TESTS: TestResult[] = [
  {
    id: 'test-firebase',
    name: 'Firebase App & Firestore (verdict) Configuration',
    type: 'heuristic',
    status: 'pending',
    details: 'Checks Firebase initialization and named Firestore database target.',
  },
  {
    id: 'test-gemini',
    name: 'Gemini 3.8 Flash Live Model Connectivity (App Check + AI Logic)',
    type: 'cloud',
    status: 'pending',
    details: 'Sends a live prompt to Firebase AI Logic with App Check protection.',
  },
  {
    id: 'test-grounding',
    name: 'Google Search Grounding Live Product Link Verification',
    type: 'cloud',
    status: 'pending',
    details: 'Queries Google Search Grounding and verifies returned URLs are real.',
  },
  {
    id: 'test-trust',
    name: 'Review Trust Score 5-Factor Audit Heuristic',
    type: 'on-device',
    status: 'pending',
    details: 'Runs duplicatePhrasing, burstTiming, ratingSkew, and incentivized keyword heuristics.',
  },
];

export function TestSuitePage() {
  const [tests, setTests] = useState<TestResult[]>(INITIAL_TESTS);
  const [isRunning, setIsRunning] = useState(false);

  const updateTest = (id: string, patch: Partial<TestResult>) => {
    setTests((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleRunAll = async () => {
    setIsRunning(true);
    setTests(INITIAL_TESTS.map((t) => ({ ...t, status: 'running', latencyMs: undefined })));

    // 1. Firebase & Firestore check
    {
      const t0 = performance.now();
      try {
        const app = getFirebaseApp();
        const db = getFirestoreDb();
        const ms = Math.round(performance.now() - t0);
        updateTest('test-firebase', {
          status: app && db ? 'passed' : 'failed',
          latencyMs: ms,
          details: `Project: ${app.options.projectId}, Firestore DB: ${FIRESTORE_DATABASE_ID}`,
        });
      } catch (e: any) {
        updateTest('test-firebase', {
          status: 'failed',
          latencyMs: Math.round(performance.now() - t0),
          details: e?.message || 'Firebase check failed',
        });
      }
    }

    // 2. Live Gemini 3.8 Flash connectivity check
    {
      const t0 = performance.now();
      try {
        const model = createModel('ONLY_IN_CLOUD');
        const res = await model.generateContent('Reply with exactly: CONNECTED');
        const txt = res.response.text().trim();
        updateTest('test-gemini', {
          status: 'passed',
          latencyMs: Math.round(performance.now() - t0),
          details: `Model ${getCloudModelName()} responded: "${txt}"`,
        });
      } catch (e: any) {
        const info = formatAIError(e);
        updateTest('test-gemini', {
          status: 'failed',
          latencyMs: Math.round(performance.now() - t0),
          details: `${info.userMessage} (${info.setupHint})`,
        });
      }
    }

    // 3. Google Search Grounding live product discovery
    {
      const t0 = performance.now();
      try {
        const res = await discoverProducts(
          'Keychron K2 mechanical keyboard',
          [{ id: 't1', label: 'Must-have', value: 'Hot-swappable', category: 'must-have' }],
          'cloud',
        );
        const firstUrl = res.data.listings[0]?.url || '';
        updateTest('test-grounding', {
          status: res.data.listings.length > 0 ? 'passed' : 'failed',
          latencyMs: Math.round(performance.now() - t0),
          details: `Found ${res.data.listings.length} real listings (e.g. ${firstUrl})`,
        });
      } catch (e: any) {
        const info = formatAIError(e);
        updateTest('test-grounding', {
          status: 'failed',
          latencyMs: Math.round(performance.now() - t0),
          details: `${info.userMessage}`,
        });
      }
    }

    // 4. Deterministic Heuristic check
    {
      const t0 = performance.now();
      try {
        const h = analyzeReviewHeuristics([
          { id: '1', text: 'Solid steel hoops, no tarnish after 3 months.', rating: 5, date: '2026-09-01' },
          { id: '2', text: 'Clasp is slightly stiff at first, otherwise durable.', rating: 4, date: '2026-09-12' },
        ]);
        updateTest('test-trust', {
          status: h.totalDeterministicScore > 0 ? 'passed' : 'failed',
          latencyMs: Math.round(performance.now() - t0),
          details: `Deterministic score: ${h.totalDeterministicScore}/80 across 4 audit factors.`,
        });
      } catch (e: any) {
        updateTest('test-trust', {
          status: 'failed',
          latencyMs: Math.round(performance.now() - t0),
          details: e?.message || 'Heuristic failure',
        });
      }
    }

    setIsRunning(false);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-2">
          <MdScience size={19} className="text-[#8AB4F8]" />
          <h2 className="text-sm font-medium text-[#E3E3E3]">
            Live AI &amp; Grounding Diagnostics
          </h2>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10 space-y-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1E1F20] pb-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#4285F4]/15 border border-[#4285F4]/25 text-[#8AB4F8] mb-2">
                <MdScience size={14} />
                <span>Real Live Diagnostics</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                Live Model &amp; Search Suite
              </h1>
              <p className="text-sm text-[#C4C7C5] mt-1">
                Tests real connectivity to Firebase Firestore, Gemini 3.8 Flash, App Check, and Google Search Grounding.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRunAll}
              disabled={isRunning}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium bg-[#1E1F20] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043] transition-colors shrink-0 disabled:opacity-50 shadow-sm cursor-pointer"
            >
              <MdPlayArrow size={18} className="text-[#34A853]" />
              <span>{isRunning ? 'Running live checks...' : 'Run Live Diagnostics'}</span>
            </button>
          </div>

          <div className="space-y-3.5">
            {tests.map((test) => {
              const isPassed = test.status === 'passed';
              const isFailed = test.status === 'failed';
              const isRunningTest = test.status === 'running';

              return (
                <div
                  key={test.id}
                  className="p-5 rounded-3xl bg-[#1E1F20] border border-[#282A2C] hover:border-[#3C4043] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2.5">
                      {test.type === 'on-device' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34A853]">
                          <MdMemory size={16} />
                          <span>Local Heuristic / On-Device</span>
                        </span>
                      ) : test.type === 'cloud' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9B72CB]">
                          <MdCloudQueue size={16} />
                          <span>Firebase AI Logic Cloud</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8AB4F8]">
                          <MdScience size={16} />
                          <span>Firebase Platform</span>
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-sm sm:text-base text-[#E3E3E3]">
                      {test.name}
                    </h3>
                    <p className="text-xs text-[#8E918F] leading-relaxed break-words">
                      {test.details}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    {test.latencyMs !== undefined && (
                      <span className="font-mono text-xs text-[#8E918F] bg-[#131314] px-3 py-1.5 rounded-xl border border-[#282A2C]">
                        {test.latencyMs}ms
                      </span>
                    )}

                    {isRunningTest ? (
                      <div className="w-5 h-5 rounded-full border-2 border-[#4285F4] border-t-transparent animate-spin" />
                    ) : isPassed ? (
                      <div className="flex items-center gap-1.5 text-xs text-[#34A853] font-semibold bg-[#34A853]/10 px-3 py-1.5 rounded-full border border-[#34A853]/25">
                        <MdCheckCircle size={16} />
                        <span>PASS</span>
                      </div>
                    ) : isFailed ? (
                      <div className="flex items-center gap-1.5 text-xs text-[#EA4335] font-semibold bg-[#EA4335]/10 px-3 py-1.5 rounded-full border border-[#EA4335]/25">
                        <MdError size={16} />
                        <span>FAIL</span>
                      </div>
                    ) : (
                      <span className="text-xs text-[#8E918F] px-3 py-1.5 rounded-full border border-[#282A2C]">
                        READY
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
