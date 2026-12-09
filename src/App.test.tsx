import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';

describe('Oversight Console integration flows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders Overview Dashboard and navigates to Review Queue', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /12 items awaiting review/i })).toBeInTheDocument();
    expect(screen.getAllByText(/TMF Teammate/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Start reviewing/i }));

    expect(screen.getAllByRole('heading', { name: 'Review Queue' }).length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/Search document name, site, or ID/i)).toBeInTheDocument();
  });

  it('supports search, grouping, approval with Undo, and 21 CFR Part 11 correction validation', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Start reviewing/i }));

    const queuePane = screen.getByLabelText(/Review items list/i);
    const detailPane = screen.getByLabelText(/Review item detail/i);

    // Search narrows the queue
    const searchInput = within(queuePane).getByLabelText(/Search document name, site, or ID/i);
    fireEvent.change(searchInput, { target: { value: 'Mayo Clinic' } });
    expect(within(queuePane).getByText(/2 of 12 items/i)).toBeInTheDocument();

    // Clear filters restores all 12 items
    fireEvent.click(within(queuePane).getByRole('button', { name: /Clear all filters/i }));
    expect(within(queuePane).getByText(/12 of 12 items/i)).toBeInTheDocument();

    // Group by study renders grouped headings
    const groupSelect = within(queuePane).getByLabelText(/Group queue/i);
    fireEvent.change(groupSelect, { target: { value: 'study' } });
    expect(within(queuePane).getByRole('listbox', { name: /Items in ONC-301/i })).toBeInTheDocument();
    fireEvent.change(groupSelect, { target: { value: 'none' } });

    // Approve currently selected item (REV-2026-4809 preserved across filter clear) -> decrements pending count & offers Undo
    fireEvent.click(within(detailPane).getByRole('button', { name: /^Approve$/i }));
    expect(screen.getByText(/Approved REV-2026-4809/i)).toBeInTheDocument();
    expect(within(queuePane).getByText(/11 of 12 items/i)).toBeInTheDocument();

    // Undo restores the item and drops the approval from the activity feed
    fireEvent.click(screen.getByRole('button', { name: /Undo \(/i }));
    expect(within(queuePane).getByText(/12 of 12 items/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /^Overview$/i })[0]);
    expect(screen.queryByText(/ClinOps approved/i)).not.toBeInTheDocument();

    // Return to the queue and open Correct… to verify the 15-character reason
    fireEvent.click(screen.getByRole('button', { name: /Start reviewing/i }));
    const detailAfterUndo = screen.getByLabelText(/Review item detail/i);
    fireEvent.click(within(detailAfterUndo).getByRole('button', { name: /Correct…/i }));
    const dialog = screen.getByRole('dialog');
    const textarea = within(dialog).getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Draft' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Save correction/i }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/at least 15 characters/i);

    // Provide valid 21 CFR Part 11 reason and save
    fireEvent.change(textarea, {
      target: { value: 'Unsigned page 4 requires filing as Draft Monitoring Visit Report.' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /Save correction/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(/Correction saved & logged/i)).toBeInTheDocument();
  });

  it('opens a teammates workspace that is separate from the overview', () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /^Teammates$/i })[0]);

    expect(screen.getAllByRole('heading', { name: 'Teammates' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'TMF Teammate' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /items awaiting review/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Review TMF Teammate queue/i }));
    expect(screen.getAllByRole('heading', { name: 'Review Queue' }).length).toBeGreaterThan(0);
  });

  it('supports switching system state preview to Sync Error and displays alert banner', () => {
    render(<App />);
    const stateSelect = screen.getByLabelText(/Preview system state/i);
    fireEvent.change(stateSelect, { target: { value: 'sync_error' } });

    expect(screen.getByRole('alert')).toHaveTextContent(/Couldn't sync with the eTMF/i);
  });
});
