'use client';

import { useState } from 'react';
import SearchForm from '@/components/SearchForm';
import SearchResults from '@/components/SearchResults';
import DashboardSearchForm from '@/components/DashboardSearchForm';
import DashboardResults from '@/components/DashboardResults';
import GoogleSearchForm from '@/components/GoogleSearchForm';
import GoogleResults from '@/components/GoogleResults';
import { SearchResult } from '@/types';

type Tab = 'standard' | 'dashboard' | 'google';

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('standard');
  const [results, setResults] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (request: any) => {
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error(`Search failed: ${response.statusText}`);
      }

      const data = await response.json();
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleDashboardSearch = async (request: any) => {
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/search/dashboard`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error(`Dashboard search failed: ${response.statusText}`);
      }

      const data = await response.json();
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSearch = async (request: any) => {
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/search/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Google search error response:', errorText);
        throw new Error(`Google search failed: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('Google search response:', {
        totalResults: data.metadata?.totalResults,
        allLength: data.all?.length,
        hasAll: !!data.all,
        dataKeys: Object.keys(data),
      });
      setResults(data);
    } catch (err) {
      console.error('Google search error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-5xl font-light mb-12 text-center text-white tracking-tight">
          M-Above
          <span className="block text-2xl font-normal text-gray-400 mt-2">Flight Search</span>
        </h1>

        {/* Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-2 bg-[#1a1a1a] p-1.5 rounded-2xl border border-white/10 inline-flex">
            <button
              onClick={() => {
                setActiveTab('standard');
                setResults(null);
                setError(null);
              }}
              className={`px-6 py-2.5 rounded-xl font-medium text-sm transition-all ${
                activeTab === 'standard'
                  ? 'bg-white/10 text-white shadow-lg'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Standard Search
            </button>
            <button
              onClick={() => {
                setActiveTab('dashboard');
                setResults(null);
                setError(null);
              }}
              className={`px-6 py-2.5 rounded-xl font-medium text-sm transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-white/10 text-white shadow-lg'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Dashboard Search
            </button>
            <button
              onClick={() => {
                setActiveTab('google');
                setResults(null);
                setError(null);
              }}
              className={`px-6 py-2.5 rounded-xl font-medium text-sm transition-all ${
                activeTab === 'google'
                  ? 'bg-white/10 text-white shadow-lg'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Google Search Comparison
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'standard' ? (
          <>
            <SearchForm onSubmit={handleSearch} loading={loading} />
            {error && (
              <div className="mt-8 p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-2xl">
                {error}
              </div>
            )}
            {results && <SearchResults results={results} />}
          </>
        ) : activeTab === 'dashboard' ? (
          <>
            <DashboardSearchForm onSubmit={handleDashboardSearch} loading={loading} />
            {error && (
              <div className="mt-8 p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-2xl">
                {error}
              </div>
            )}
            {results && <DashboardResults results={results} />}
          </>
        ) : (
          <>
            <GoogleSearchForm onSubmit={handleGoogleSearch} loading={loading} />
            {error && (
              <div className="mt-8 p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-2xl">
                {error}
              </div>
            )}
            {results && <GoogleResults results={results} />}
          </>
        )}
      </div>
    </main>
  );
}

