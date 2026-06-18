import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NewQuotePage from './page';

// Mock useRouter
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: mockPush,
    };
  },
}));

// Mock catalog data
const mockProducts = [
  { id: 'prod-1', name: 'Monetizely Cloud' }
];

const mockTiers = [
  { id: 'tier-1', name: 'Growth', basePricePerSeat: 40, productId: 'prod-1' },
  { id: 'tier-2', name: 'Enterprise', basePricePerSeat: 80, productId: 'prod-1' }
];

const mockFeatures = [
  {
    name: 'Advanced Analytics',
    featureTiers: [
      { id: 'ft-1', tierId: 'tier-1', availability: 'ADD_ON', pricingModel: 'PER_SEAT', price: 10 },
      { id: 'ft-2', tierId: 'tier-2', availability: 'INCLUDED', pricingModel: null, price: null }
    ]
  },
  {
    name: 'Dedicated Support',
    featureTiers: [
      { id: 'ft-3', tierId: 'tier-1', availability: 'ADD_ON', pricingModel: 'FIXED_MONTHLY', price: 200 }
    ]
  }
];

// Setup standard fetch mock implementation
const setupFetchMock = (saveResponse: any = { id: 'new-quote-id' }) => {
  global.fetch = jest.fn().mockImplementation((url: string, init?: any) => {
    if (url.startsWith('/api/products')) {
      return Promise.resolve({
        ok: true,
        json: async () => mockProducts,
      });
    }
    if (url.startsWith('/api/tiers')) {
      return Promise.resolve({
        ok: true,
        json: async () => mockTiers,
      });
    }
    if (url.startsWith('/api/features')) {
      return Promise.resolve({
        ok: true,
        json: async () => mockFeatures,
      });
    }
    if (url.startsWith('/api/quotes')) {
      if (init && init.method === 'POST') {
        return Promise.resolve({
          ok: true,
          json: async () => saveResponse,
        });
      }
    }
    return Promise.reject(new Error(`Unhandled mock fetch url: ${url}`));
  });
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('NewQuotePage', () => {
  it('renders loading state on mount', () => {
    global.fetch = jest.fn().mockReturnValue(new Promise(() => {})); // never resolves
    const { container } = render(<NewQuotePage />);
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('renders form fields with default values after catalog data loads', async () => {
    setupFetchMock();
    const { container } = render(<NewQuotePage />);

    await waitFor(() => {
      expect(container.querySelector('.animate-spin')).not.toBeInTheDocument();
    });

    expect(screen.getByLabelText('Quote Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Product')).toBeInTheDocument();
    expect(screen.getByLabelText('Tier')).toBeInTheDocument();
    expect(screen.getByLabelText('Number of Seats')).toBeInTheDocument();
    expect(screen.getByText('Term Length')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('0')).toHaveValue(0); // discount percent
  });

  it('calculates price preview correctly on input changes', async () => {
    setupFetchMock();
    render(<NewQuotePage />);

    await waitFor(() => {
      expect(screen.getByLabelText('Number of Seats')).toBeInTheDocument();
    });

    // Default price preview for 1 seat * $40 = $40.00
    await waitFor(() => {
      expect(screen.getByText('Monthly total')).toBeInTheDocument();
      expect(screen.getAllByText('$40.00').length).toBeGreaterThan(0);
    });

    // Update seat count to 10
    const seatsInput = screen.getByLabelText('Number of Seats');
    fireEvent.change(seatsInput, { target: { value: '10' } });

    // 10 seats * $40 = $400.00
    await waitFor(() => {
      expect(screen.getAllByText('$400.00').length).toBeGreaterThan(0);
    });

    // Toggle Term to Annual (15% discount)
    const annualBtn = screen.getByRole('button', { name: /annual/i });
    fireEvent.click(annualBtn);

    // 10 seats * $40 * 0.85 = $340.00
    await waitFor(() => {
      expect(screen.getAllByText('$340.00').length).toBeGreaterThan(0);
    });
  });

  it('loads and toggles add-ons and updates preview price', async () => {
    setupFetchMock();
    render(<NewQuotePage />);

    // Wait for add-ons to load for tier-1
    await waitFor(() => {
      expect(screen.getByText('Advanced Analytics')).toBeInTheDocument();
      expect(screen.getByText('Dedicated Support')).toBeInTheDocument();
    });

    // Check first add-on (Advanced Analytics - PER_SEAT, $10/seat/mo)
    const checkboxLabel = screen.getByText('Advanced Analytics');
    const checkboxBtn = checkboxLabel.closest('.flex')?.querySelector('button');
    if (!checkboxBtn) throw new Error('Checkbox button not found');
    fireEvent.click(checkboxBtn);

    // It should render the seats input for PER_SEAT add-on
    await waitFor(() => {
      expect(screen.getByText('Seats:')).toBeInTheDocument();
    });

    // With 1 seat: Base ($40) + Addon ($10 * 1 seat) = $50.00 total
    await waitFor(() => {
      expect(screen.getAllByText('$50.00').length).toBeGreaterThan(0);
    });
  });

  it('displays validation errors and saves quote successfully', async () => {
    setupFetchMock();
    render(<NewQuotePage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /save quote/i })).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText('Quote Name');
    const saveBtn = screen.getByRole('button', { name: /save quote/i });

    // Save with empty name -> should show validation error or keep button disabled/handled
    expect(saveBtn).toBeDisabled();

    // Type a quote name
    await userEvent.type(nameInput, 'Acme Proposal');
    expect(saveBtn).not.toBeDisabled();

    // Click save
    fireEvent.click(saveBtn);

    // Verify submission call
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/quotes', expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Acme Proposal',
          tierId: 'tier-1',
          seats: 1,
          termLength: 'MONTHLY',
          discountPercent: 0,
          addOns: []
        })
      }));
    });

    // Verify redirection on success
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/quotes/new-quote-id');
    });
  });
});
