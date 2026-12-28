import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WarehousesPage } from './WarehousesPage';

function renderWarehouses() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <WarehousesPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('WarehousesPage', () => {
  afterEach(cleanup);

  it('adds a new warehouse', () => {
    renderWarehouses();

    fireEvent.click(screen.getByRole('button', { name: /add warehouse/i }));
    fireEvent.change(screen.getByPlaceholderText(/main central warehouse/i), {
      target: { value: 'West Coast Depot' },
    });
    fireEvent.change(screen.getByPlaceholderText(/wh-main/i), {
      target: { value: 'WH-WEST' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save warehouse/i }));

    expect(screen.getByText('West Coast Depot')).toBeTruthy();
    expect(screen.getByText('WH-WEST')).toBeTruthy();
  });

  it('edits an existing warehouse', () => {
    renderWarehouses();

    fireEvent.click(screen.getByRole('button', { name: /edit main central warehouse/i }));
    const nameInput = screen.getByDisplayValue('Main Central Warehouse');
    fireEvent.change(nameInput, { target: { value: 'Updated Central Hub' } });
    fireEvent.click(screen.getByRole('button', { name: /save warehouse/i }));

    expect(screen.getByText('Updated Central Hub')).toBeTruthy();
  });
});
