import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QuotesPage from './page';

// Mock clipboard API
const mockWriteText = jest.fn();
beforeAll(() => {
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      writeText: mockWriteText,
    },
    writable: true,
  });
});

const mockQuotes = [
  {
    id: 'quote-1',
    name: 'Acme Corp Quote',
    seats: 10,
    termLength: 'ANNUAL',
    discountPercent: 5,
    createdAt: new Date().toISOString(),
    product: { id: 'prod-1', name: 'SaaS Platform' },
    tier: { id: 'tier-1', name: 'Growth', basePricePerSeat: 40 },
    addOnCount: 1,
    monthlyTotal: 380,
    totalContractValue: 4560,
  },
  {
    id: 'quote-2',
    name: 'Stark Industries',
    seats: 5,
    termLength: 'MONTHLY',
    discountPercent: 0,
    createdAt: new Date().toISOString(),
    product: { id: 'prod-1', name: 'SaaS Platform' },
    tier: { id: 'tier-2', name: 'Starter', basePricePerSeat: 20 },
    addOnCount: 0,
    monthlyTotal: 100,
    totalContractValue: 100,
  }
];

// Setup standard fetch mock implementation
const setupFetchMock = (quotesData: any[] = mockQuotes, isOk = true) => {
  let listData = [...quotesData];
  global.fetch = jest.fn().mockImplementation((url: string, init?: any) => {
    if (!isOk) {
      return Promise.resolve({ ok: false });
    }
    if (url.startsWith('/api/quotes')) {
      if (init && init.method === 'DELETE') {
        const id = url.split('/').pop();
        listData = listData.filter(q => q.id !== id);
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({
        ok: true,
        json: async () => listData,
      });
    }
    return Promise.reject(new Error(`Unhandled mock fetch url: ${url}`));
  });
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('QuotesPage', () => {
  it('renders loading spinner initially and calls fetch', async () => {
    setupFetchMock([]);
    const { container } = render(<QuotesPage />);
    
    // Spinner should be visible
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith('/api/quotes');
    
    await waitFor(() => {
      expect(container.querySelector('.animate-spin')).not.toBeInTheDocument();
    });
  });

  it('renders quotes list, stats, and badges on success', async () => {
    setupFetchMock();
    render(<QuotesPage />);

    await waitFor(() => {
      expect(screen.getByText('Acme Corp Quote')).toBeInTheDocument();
      expect(screen.getByText('Stark Industries')).toBeInTheDocument();
    });

    // Verify stats
    expect(screen.getByText('Total Quotes')).toBeInTheDocument();
    expect(screen.getByText('Total Contract Value')).toBeInTheDocument();
    expect(screen.getByText('Avg Monthly')).toBeInTheDocument();
    
    // 10 seats, 5% off, etc.
    expect(screen.getByText('10 seats')).toBeInTheDocument();
    expect(screen.getByText('5% off')).toBeInTheDocument();
    expect(screen.getByText('1 add-on')).toBeInTheDocument();

    // 5 seats
    expect(screen.getByText('5 seats')).toBeInTheDocument();
  });

  it('renders empty state when there are no quotes', async () => {
    setupFetchMock([]);
    render(<QuotesPage />);

    await waitFor(() => {
      expect(screen.getByText('No quotes yet')).toBeInTheDocument();
      expect(screen.getByText('Create your first quote to start building pricing proposals for customers.')).toBeInTheDocument();
    });
  });

  it('renders error state on API failure and retries on clicking Try Again', async () => {
    // Start with error
    setupFetchMock([], false);
    render(<QuotesPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load quotes.')).toBeInTheDocument();
    });

    // Switch to success
    setupFetchMock(mockQuotes, true);

    const retryBtn = screen.getByRole('button', { name: /try again/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText('Acme Corp Quote')).toBeInTheDocument();
    });
  });

  it('shows search bar and filters list when quotes count > 3', async () => {
    const manyQuotes = [
      ...mockQuotes,
      {
        id: 'quote-3',
        name: 'Wayne Enterprises',
        seats: 20,
        termLength: 'TWO_YEAR' as const,
        discountPercent: 10,
        createdAt: new Date().toISOString(),
        product: { id: 'prod-1', name: 'SaaS Platform' },
        tier: { id: 'tier-3', name: 'Enterprise', basePricePerSeat: 100 },
        addOnCount: 2,
        monthlyTotal: 1500,
        totalContractValue: 36000,
      },
      {
        id: 'quote-4',
        name: 'Oscorp',
        seats: 2,
        termLength: 'MONTHLY' as const,
        discountPercent: 0,
        createdAt: new Date().toISOString(),
        product: { id: 'prod-1', name: 'SaaS Platform' },
        tier: { id: 'tier-2', name: 'Starter', basePricePerSeat: 20 },
        addOnCount: 0,
        monthlyTotal: 40,
        totalContractValue: 40,
      }
    ];

    setupFetchMock(manyQuotes);
    render(<QuotesPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Search quotes…')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search quotes…');
    
    // Type search
    await userEvent.type(searchInput, 'Wayne');

    // Wayne should be visible, Acme should be filtered out
    expect(screen.getByText('Wayne Enterprises')).toBeInTheDocument();
    expect(screen.queryByText('Acme Corp Quote')).not.toBeInTheDocument();

    // Clear search and type mismatch
    await userEvent.clear(searchInput);
    await userEvent.type(searchInput, 'Non-existent');
    expect(screen.getByText('No quotes match your search.')).toBeInTheDocument();
  });

  it('handles delete confirmation and deletion successfully', async () => {
    setupFetchMock();
    render(<QuotesPage />);

    await waitFor(() => {
      expect(screen.getByText('Acme Corp Quote')).toBeInTheDocument();
    });

    // Click delete on first quote
    const deleteBtns = screen.getAllByTitle('Delete quote');
    fireEvent.click(deleteBtns[0]);

    // Delete confirmation modal should open
    expect(screen.getByText('Delete quote?')).toBeInTheDocument();
    expect(screen.getByText(/"Acme Corp Quote"/)).toBeInTheDocument();

    // Click delete inside modal
    const confirmDeleteBtn = screen.getByRole('button', { name: /^delete$/i });
    fireEvent.click(confirmDeleteBtn);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/quotes/quote-1', { method: 'DELETE' });
    });

    // Verify modal is closed and quotes are refreshed (Acme Corp is gone)
    await waitFor(() => {
      expect(screen.queryByText('Delete quote?')).not.toBeInTheDocument();
      expect(screen.queryByText('Acme Corp Quote')).not.toBeInTheDocument();
      expect(screen.getByText('Stark Industries')).toBeInTheDocument();
    });
  });

  it('copies share link to clipboard on click', async () => {
    setupFetchMock();
    render(<QuotesPage />);

    await waitFor(() => {
      expect(screen.getByText('Acme Corp Quote')).toBeInTheDocument();
    });

    const copyBtn = screen.getAllByTitle('Copy shareable link')[0];
    fireEvent.click(copyBtn);

    expect(mockWriteText).toHaveBeenCalledWith(
      expect.stringContaining('/quotes/share/quote-1')
    );
  });
});
