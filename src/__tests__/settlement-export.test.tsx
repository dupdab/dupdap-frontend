import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SettlementExport from '../components/SettlementExport';
import * as settlementExportApi from '../api/settlementExport';

jest.mock('../api/settlementExport');

const mockedApi = settlementExportApi as jest.Mocked<typeof settlementExportApi>;

describe('Settlement export download flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('triggers the export API call when the export button is clicked', async () => {
    mockedApi.startSettlementExport.mockResolvedValue({ jobId: 'job-1', status: 'pending' });
    mockedApi.getSettlementExportStatus.mockResolvedValue({ jobId: 'job-1', status: 'pending' });

    render(<SettlementExport />);

    fireEvent.click(screen.getByRole('button', { name: /export/i }));

    await waitFor(() => {
      expect(mockedApi.startSettlementExport).toHaveBeenCalledTimes(1);
    });
  });

  it('shows progress while the export job is pending', async () => {
    mockedApi.startSettlementExport.mockResolvedValue({ jobId: 'job-2', status: 'pending' });
    mockedApi.getSettlementExportStatus.mockResolvedValue({
      jobId: 'job-2',
      status: 'pending',
      progress: 40,
    });

    render(<SettlementExport />);

    fireEvent.click(screen.getByRole('button', { name: /export/i }));

    await waitFor(() => {
      expect(mockedApi.getSettlementExportStatus).toHaveBeenCalled();
    });

    expect(await screen.findByText(/40%/)).toBeInTheDocument();
  });

  it('shows a download link when the export job is ready', async () => {
    mockedApi.startSettlementExport.mockResolvedValue({ jobId: 'job-3', status: 'pending' });
    mockedApi.getSettlementExportStatus.mockResolvedValue({
      jobId: 'job-3',
      status: 'ready',
      downloadUrl: 'https://example.com/settlement-export.csv',
    });

    render(<SettlementExport />);

    fireEvent.click(screen.getByRole('button', { name: /export/i }));

    const link = await screen.findByRole('link', { name: /download/i });
    expect(link).toHaveAttribute('href', 'https://example.com/settlement-export.csv');
  });

  it('shows an error state when the export job fails', async () => {
    mockedApi.startSettlementExport.mockResolvedValue({ jobId: 'job-4', status: 'pending' });
    mockedApi.getSettlementExportStatus.mockResolvedValue({
      jobId: 'job-4',
      status: 'failed',
      error: 'Export failed',
    });

    render(<SettlementExport />);

    fireEvent.click(screen.getByRole('button', { name: /export/i }));

    expect(await screen.findByText(/export failed/i)).toBeInTheDocument();
  });
});
