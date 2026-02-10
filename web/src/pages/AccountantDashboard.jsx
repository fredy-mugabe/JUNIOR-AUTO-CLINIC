import { useEffect, useState, useMemo } from 'react';
import { utils as XLSXUtils, writeFile as writeXlsxFile } from 'xlsx-js-style';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useNavigate } from 'react-router-dom';
import { DashboardHeader } from '../components/shared/DashboardHeader';
import { TabNavigation } from '../components/shared/TabNavigation';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ErrorMessage } from '../components/ui/ErrorMessage';
import { EmptyState } from '../components/ui/EmptyState';
import { StatsCard } from '../components/shared/StatsCard';
import { DataTable } from '../components/shared/DataTable';
import { PageContainer } from '../components/layouts/PageContainer';
import { apiRequest } from '../config/api';
import { useAuth } from '../contexts/AuthContext';
import { Calculator, FileText, DollarSign, History, Printer, Loader2, AlertCircle, CheckCircle, Settings, Trash2, FileSpreadsheet, Download } from 'lucide-react';
import { SearchInput } from '../components/shared/SearchInput';
import { cn } from '../utils/cn';
import logoNavbar from '../assets/logo-navbar.png';

const INVOICE_EXPORT_COLUMNS = [
  { key: 'client_name', label: 'Client Name' },
  { key: 'client_address', label: 'Address' },
  { key: 'client_phone', label: 'Phone Number' },
  { key: 'invoice_number', label: 'Invoice Number' },
  { key: 'invoice_date', label: 'Invoice Date' },
  { key: 'job_id', label: 'Job ID' },
  { key: 'plate_number', label: 'Plate Number' },
  { key: 'subtotal', label: 'Subtotal' },
  { key: 'vat_amount', label: 'VAT Amount' },
  { key: 'grand_total', label: 'Grand Total' },
  { key: 'amount_paid', label: 'Amount Paid' },
  { key: 'balance_due', label: 'Balance Due' },
  { key: 'payment_status', label: 'Payment Status' },
];

const EXCEL_HEADER_BG = 'D3D3D3'; // Light gray for header row

function applyExcelHeaderFormat(worksheet) {
  const ref = worksheet['!ref'];
  if (!ref) return;
  const range = XLSXUtils.decode_range(ref);
  for (let C = range.s.c; C <= range.e.c; ++C) {
    const addr = XLSXUtils.encode_cell({ r: 0, c: C });
    const cell = worksheet[addr];
    if (!cell) continue;
    cell.s = {
      font: { bold: true, sz: 11, color: { rgb: '000000' } },
      fill: { fgColor: { rgb: EXCEL_HEADER_BG }, patternType: 'solid' },
      alignment: { horizontal: 'center', vertical: 'center' },
    };
  }
}

const HISTORY_EXPORT_COLUMNS = [
  { key: 'id', label: 'Job ID' },
  { key: 'status', label: 'Status' },
  { key: 'created_at', label: 'Created At' },
  { key: 'updated_at', label: 'Updated At' },
  { key: 'client_name', label: 'Client Name' },
  { key: 'client_phone', label: 'Client Phone' },
  { key: 'client_address', label: 'Client Address' },
  { key: 'plate_number', label: 'Plate Number' },
  { key: 'brand', label: 'Brand' },
  { key: 'model', label: 'Model' },
  { key: 'color', label: 'Color' },
  { key: 'manufacture_year', label: 'Year' },
  { key: 'mileage', label: 'Mileage' },
  { key: 'problem_description', label: 'Customer Complaint' },
  { key: 'work_to_be_performed', label: 'Work Description' },
  { key: 'team_name', label: 'Team Name' },
  { key: 'expected_release_date', label: 'Expected Release' },
];

export const AccountantDashboard = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [fullJobDetails, setFullJobDetails] = useState(null);
  const [activeTab, setActiveTab] = useState('costing'); // costing, invoices, payments, history
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Costing form
  const [costs, setCosts] = useState({
    labourCalculationMode: 'fixed', // 'hourly' or 'fixed' - DEFAULT: 'fixed'
    labourHours: '',
    labourHourlyRate: '',
    labourFixedAmount: '',
    outsideCosts: '',
    outsideCostDescription: '', // NEW FIELD - variousCosts removed
  });

  // Payment form
  const [payment, setPayment] = useState({
    amountPaid: '',
  });

  // History filters
  const [historyFilters, setHistoryFilters] = useState({
    month: '',
    status: '',
    excludeOutside: false,
  });
  const [history, setHistory] = useState([]);
  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    client_name: true,
    plate_number: true,
    status: true,
    created_at: true,
    problem_description: false,
    work_to_be_performed: false,
    team_name: false,
    expected_release_date: false,
    outside_work_description: false,
    quotation: false,
    brand: false,
    model: false,
    color: false,
    manufacture_year: false,
    mileage: false,
    // Invoice-related history columns (default visible)
    invoice_number: true,
    invoice_payment_status: true,
    invoice_subtotal: true,
    invoice_vat_amount: true,
    invoice_grand_total: true,
    invoice_amount_paid: true,
    invoice_balance_due: true,
  });
  const [statusFilter, setStatusFilter] = useState('all');
  const [showColumnConfig, setShowColumnConfig] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Invoice tab search/filter
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('all');

  // Payment tab search/filter
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');

  // History page search (vehicle or customer name)
  const [historySearch, setHistorySearch] = useState('');

  // Issued items (from job_stock) for selected job in costing tab
  const issuedItems = fullJobDetails?.stock || [];

  // Quotation for selected job (used for Estimated Invoice)
  const [quotation, setQuotation] = useState(null);

  useEffect(() => {
    loadJobs();
    loadInvoices();
    setLastUpdated(new Date());
  }, []);

  useEffect(() => {
    if (selectedJob && activeTab === 'costing') {
      loadJobDetails(selectedJob.id);
      loadQuotation(selectedJob.id);
    } else {
      setQuotation(null);
    }
  }, [selectedJob, activeTab]);

  const loadQuotation = async (jobId) => {
    try {
      const data = await apiRequest(`/jobs/${jobId}/quotation`);
      setQuotation(data.quotation || null);
    } catch {
      setQuotation(null);
    }
  };

  useEffect(() => {
    if (selectedInvoice && activeTab === 'payments') {
      loadInvoiceDetail(selectedInvoice.id);
    }
  }, [selectedInvoice, activeTab]);

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory();
    }
  }, [activeTab, historyFilters]);

  const loadJobs = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiRequest('/jobs');
      setJobs(data);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const loadInvoices = async () => {
    try {
      setError('');
      const data = await apiRequest('/accountant/invoices');
      setInvoices(data);
      return data;
    } catch (err) {
      setError(err.message || 'Failed to load invoices');
      return [];
    }
  };

  const loadJobDetails = async (jobId) => {
    try {
      setError('');
      let data;
      try {
        data = await apiRequest(`/accountant/jobs/${jobId}/details`);
      } catch (err) {
        if (err.message && err.message.includes('404')) {
          const fallback = await apiRequest(`/jobs/${jobId}`);
          data = {
            ...fallback,
            costs: fallback.costs || null,
            stock: fallback.stock || [],
          };
        } else {
          throw err;
        }
      }

      setFullJobDetails(data);
      
      // Set costs form
      if (data.costs) {
        const isFixed = data.costs.labour_hours === 1 && data.costs.labour_hourly_rate > 0;
        setCosts({
          labourCalculationMode: isFixed ? 'fixed' : 'hourly',
          labourHours: isFixed ? '' : (data.costs.labour_hours || ''),
          labourHourlyRate: isFixed ? '' : (data.costs.labour_hourly_rate || ''),
          labourFixedAmount: isFixed ? (data.costs.labour_hourly_rate || '') : '',
          outsideCosts: data.costs.outside_costs || '',
          outsideCostDescription: data.costs.outside_cost_description || '', // NEW FIELD
        });
      } else {
        setCosts({
          labourCalculationMode: 'fixed', // DEFAULT: 'fixed'
          labourHours: '',
          labourHourlyRate: '',
          labourFixedAmount: '',
          outsideCosts: '',
          outsideCostDescription: '', // NEW FIELD
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load job details');
      setFullJobDetails(null);
    }
  };

  const loadInvoiceDetail = async (invoiceId) => {
    try {
      setError('');
      const data = await apiRequest(`/accountant/invoices/${invoiceId}`);
      setPayment({
        amountPaid: data.invoice.amount_paid || '',
      });
    } catch (err) {
      setError(err.message || 'Failed to load invoice details');
    }
  };

  const loadHistory = async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (historyFilters.month) params.append('month', historyFilters.month);
      if (historyFilters.status) params.append('status', historyFilters.status);
      if (historyFilters.excludeOutside) params.append('excludeOutside', 'true');
      
      const data = await apiRequest(`/accountant/history?${params}`);
      setHistory(data);
    } catch (err) {
      setError(err.message || 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCosts = async () => {
    if (!selectedJob) return;

    // Validation: if outsideCosts > 0, description is required
    if (parseFloat(costs.outsideCosts) > 0 && !costs.outsideCostDescription.trim()) {
      setError('Please provide a description for outside costs when the amount is greater than zero');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await apiRequest(`/accountant/jobs/${selectedJob.id}/costs`, {
        method: 'PATCH',
        body: JSON.stringify({
          labourCalculationMode: costs.labourCalculationMode,
          labourHours: costs.labourHours,
          labourHourlyRate: costs.labourHourlyRate,
          labourFixedAmount: costs.labourFixedAmount,
          outsideCosts: costs.outsideCosts,
          outsideCostDescription: costs.outsideCostDescription, // NEW FIELD - variousCosts removed
        }),
      });
      setError('');
      await loadJobs();
      await loadJobDetails(selectedJob.id);
    } catch (err) {
      setError(err.message || 'Failed to save costs');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateInvoice = async (invoiceType = 'REAL') => {
    if (!selectedJob) return;

    if (selectedJob.status !== 'STOCK_CONFIRMED') {
      setError('Job status must be STOCK_CONFIRMED to generate invoice');
      return;
    }

    const label = invoiceType === 'ESTIMATE' ? 'Estimated' : 'Real';
    if (!confirm(`Generate ${label} invoice for this job? This will use ${invoiceType === 'ESTIMATE' ? 'quotation data' : 'issued items and costs'} and set it as active for payment.`)) {
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const invoice = await apiRequest(`/accountant/jobs/${selectedJob.id}/invoice`, {
        method: 'POST',
        body: JSON.stringify({ invoiceType }),
      });
      setError('');
      setSelectedInvoice({ id: invoice.id });
      await loadJobs();
      await loadInvoices();
      setActiveTab('payments');
    } catch (err) {
      setError(err.message || 'Failed to generate invoice');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectForPayment = async (invoiceId) => {
    try {
      setSubmitting(true);
      setError('');
      await apiRequest(`/accountant/invoices/${invoiceId}/select-for-payment`, { method: 'PATCH' });
      await loadInvoices();
    } catch (err) {
      setError(err.message || 'Failed to select invoice for payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewEstimatedInvoice = () => {
    if (!quotation?.id) return;
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
    window.open(`${apiBaseUrl}/quotations/${quotation.id}/estimated-invoice?t=${Date.now()}`, '_blank');
  };

  const handleViewRealInvoice = (invoiceId) => {
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
    window.open(`${apiBaseUrl}/accountant/invoices/${invoiceId}/print?t=${Date.now()}`, '_blank');
  };

  const jobInvoices = useMemo(() => {
    if (!selectedJob?.id) return [];
    return invoices.filter(inv => inv.job_id === selectedJob.id);
  }, [invoices, selectedJob?.id]);
  const jobRealInvoice = jobInvoices.find(inv => (inv.invoice_type || 'REAL') === 'REAL');
  const jobEstInvoice = jobInvoices.find(inv => (inv.invoice_type || 'REAL') === 'ESTIMATE');

  const handleUpdatePayment = async () => {
    if (!selectedInvoice) return;

    setSubmitting(true);
    setError('');
    try {
      await apiRequest(`/accountant/invoices/${selectedInvoice.id}/payment`, {
        method: 'PATCH',
        body: JSON.stringify(payment),
      });
      setError('');
      await loadInvoices();
      await loadJobs();
      await loadInvoiceDetail(selectedInvoice.id);
    } catch (err) {
      setError(err.message || 'Failed to update payment');
    } finally {
      setSubmitting(false);
    }
  };

  const buildExportRows = () => {
    const formatDate = (val) => val ? new Date(val).toLocaleString() : '';
    const formatCurrency = (val) => {
      if (val === null || val === undefined || val === '') return '';
      const num = Number(val);
      return isNaN(num) ? '' : num.toFixed(2);
    };

    return history.map(item => {
      const invoice = item.invoice || {};
      return {
        id: item.id,
        status: item.status,
        created_at: formatDate(item.created_at),
        updated_at: formatDate(item.updated_at),
        client_name: item.client_name || '',
        client_phone: item.client_phone || '',
        client_address: item.client_address || '',
        plate_number: item.plate_number || '',
        brand: item.brand || '',
        model: item.model || '',
        color: item.color || '',
        manufacture_year: item.manufacture_year || '',
        mileage: item.mileage || '',
        problem_description: item.problem_description || '',
        work_to_be_performed: item.work_to_be_performed || '',
        team_name: item.team_name || '',
        expected_release_date: formatDate(item.expected_release_date),
        outside_work_description: item.outside_work_description || '',
        quotation: item.quotation || '',
        invoice_number: (invoice && invoice.invoice_number) ? invoice.invoice_number : '',
        invoice_payment_status: (invoice && invoice.payment_status) ? invoice.payment_status : '',
        invoice_subtotal: (invoice && invoice.subtotal !== undefined && invoice.subtotal !== null) ? formatCurrency(invoice.subtotal) : '',
        invoice_vat_amount: (invoice && invoice.vat_amount !== undefined && invoice.vat_amount !== null) ? formatCurrency(invoice.vat_amount) : '',
        invoice_grand_total: (invoice && invoice.grand_total !== undefined && invoice.grand_total !== null) ? formatCurrency(invoice.grand_total) : '',
        invoice_amount_paid: (invoice && invoice.amount_paid !== undefined && invoice.amount_paid !== null) ? formatCurrency(invoice.amount_paid) : '',
        invoice_balance_due: (invoice && invoice.balance_due !== undefined && invoice.balance_due !== null) ? formatCurrency(invoice.balance_due) : '',
      };
    });
  };

  const handleExport = async (format) => {
    try {
      setError('');
      if (!history || history.length === 0) {
        await loadHistory();
      }

      const rows = buildExportRows();
      const headers = HISTORY_EXPORT_COLUMNS.map(c => c.label);
      const dataRows = rows.map(row => HISTORY_EXPORT_COLUMNS.map(c => row[c.key] ?? ''));

      if (format === 'excel') {
        const worksheet = XLSXUtils.aoa_to_sheet([headers, ...dataRows]);
        applyExcelHeaderFormat(worksheet);
        const columnWidths = [
          { wch: 8 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 20 }, { wch: 15 },
          { wch: 25 }, { wch: 12 }, { wch: 15 }, { wch: 15 }, { wch: 10 }, { wch: 6 },
          { wch: 10 }, { wch: 30 }, { wch: 30 }, { wch: 15 }, { wch: 18 }, { wch: 30 },
          { wch: 30 }, { wch: 15 }, { wch: 18 }, { wch: 15 }, { wch: 12 }, { wch: 15 },
          { wch: 15 }, { wch: 15 },
        ];
        worksheet['!cols'] = columnWidths;
        worksheet['!freeze'] = { xSplit: 0, ySplit: 1 };
        const workbook = XLSXUtils.book_new();
        XLSXUtils.book_append_sheet(workbook, worksheet, 'History');
        writeXlsxFile(workbook, `history-export-${new Date().toISOString().slice(0,10)}.xlsx`);
      } else if (format === 'pdf') {
        const doc = new jsPDF({ orientation: 'landscape' });
        autoTable(doc, {
          head: [headers],
          body: dataRows,
          styles: { fontSize: 8 },
          headStyles: { fillColor: [102, 126, 234], textColor: 255 },
          startY: 10,
          margin: { left: 10, right: 10 },
        });
        doc.save(`history-export-${new Date().toISOString().slice(0,10)}.pdf`);
      }
    } catch (err) {
      setError(err.message || 'Export failed');
    }
  };

  const handleExportInvoiceHistory = async () => {
    try {
      setError('');
      // Ensure invoices are loaded (mirrors History: load if empty)
      let invoicesData = invoices;
      if (!invoicesData || invoicesData.length === 0) {
        invoicesData = await loadInvoices();
      }
      if (!invoicesData || invoicesData.length === 0) {
        setError('No invoices to export');
        return;
      }
      // Apply filters (invoice-specific)
      let invoicesToExport = invoicesData;
      if (invoiceSearch.trim()) {
        const q = invoiceSearch.toLowerCase();
        invoicesToExport = invoicesToExport.filter(inv =>
          (inv.invoice_number && inv.invoice_number.toLowerCase().includes(q)) ||
          (inv.client_name && inv.client_name.toLowerCase().includes(q)) ||
          (inv.plate_number && inv.plate_number.toLowerCase().includes(q)) ||
          (inv.job_id != null && String(inv.job_id).includes(q))
        );
      }
      if (invoiceStatusFilter !== 'all') {
        invoicesToExport = invoicesToExport.filter(inv => inv.payment_status === invoiceStatusFilter);
      }
      if (!invoicesToExport.length) {
        setError('No invoices match the current filters. Clear filters to export all invoices.');
        return;
      }
      // Build rows (invoice-specific, same pattern as buildExportRows)
      const formatCurrency = (val) => {
        if (val === null || val === undefined || val === '') return '';
        const num = Number(val);
        return isNaN(num) ? '' : num.toFixed(2);
      };
      const rows = invoicesToExport.map(inv => ({
        client_name: inv.client_name || '',
        client_address: inv.client_address || '',
        client_phone: inv.client_phone || '',
        invoice_number: inv.invoice_number || '',
        invoice_date: inv.invoice_date ? new Date(inv.invoice_date).toLocaleDateString() : '',
        job_id: inv.job_id ?? '',
        plate_number: inv.plate_number || '',
        subtotal: formatCurrency(inv.subtotal),
        vat_amount: formatCurrency(inv.vat_amount),
        grand_total: formatCurrency(inv.grand_total),
        amount_paid: formatCurrency(inv.amount_paid),
        balance_due: formatCurrency(inv.balance_due),
        payment_status: inv.payment_status || '',
      }));
      const headers = INVOICE_EXPORT_COLUMNS.map(c => c.label);
      const dataRows = rows.map(row => INVOICE_EXPORT_COLUMNS.map(c => row[c.key] ?? ''));
      // Excel export — identical flow to History export
      const worksheet = XLSXUtils.aoa_to_sheet([headers, ...dataRows]);
      applyExcelHeaderFormat(worksheet);
      const columnWidths = [
        { wch: 18 }, { wch: 25 }, { wch: 16 }, { wch: 18 }, { wch: 14 }, { wch: 10 },
        { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 16 },
      ];
      worksheet['!cols'] = columnWidths;
      worksheet['!freeze'] = { xSplit: 0, ySplit: 1 };
      const workbook = XLSXUtils.book_new();
      XLSXUtils.book_append_sheet(workbook, worksheet, 'Invoice History');
      writeXlsxFile(workbook, `invoice-history-export-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (err) {
      setError(err?.message || 'Export failed');
    }
  };

  const handleDeleteHistory = async () => {
    if (!confirm('WARNING: This will delete all history data. This action cannot be undone. Are you absolutely sure?')) {
      return;
    }

    if (!confirm('Final confirmation: Delete all history data?')) {
      return;
    }

    try {
      setError('');
      await apiRequest('/accountant/history', {
        method: 'DELETE',
        body: JSON.stringify({ confirm: true }),
      });
      await loadHistory();
      await loadJobs();
      await loadInvoices();
    } catch (err) {
      setError(err.message || 'Failed to delete history');
    }
  };

  const toggleColumn = (column) => {
    setVisibleColumns(prev => ({
      ...prev,
      [column]: !prev[column],
    }));
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
      navigate('/login');
    }
  };

  const handleRefresh = () => {
    if (activeTab === 'costing' || activeTab === 'invoices') {
      loadJobs();
      loadInvoices();
    } else if (activeTab === 'payments') {
      loadInvoices();
    } else if (activeTab === 'history') {
      loadHistory();
    }
    setLastUpdated(new Date());
  };

  // Filter jobs for costing tab
  const printableJobs = useMemo(() => {
    const relevant = jobs.filter(j => ['STOCK_CONFIRMED', 'INVOICED', 'PARTIALLY_PAID', 'PAID'].includes(j.status));
    if (statusFilter === 'all') return relevant;
    return relevant.filter(j => j.status === statusFilter);
  }, [jobs, statusFilter]);

  // Filter invoices for Invoice tab (search + status)
  const filteredInvoices = useMemo(() => {
    let list = invoices;
    if (invoiceSearch.trim()) {
      const q = invoiceSearch.toLowerCase();
      list = list.filter(inv =>
        (inv.invoice_number && inv.invoice_number.toLowerCase().includes(q)) ||
        (inv.client_name && inv.client_name.toLowerCase().includes(q)) ||
        (inv.plate_number && inv.plate_number.toLowerCase().includes(q)) ||
        (inv.job_id != null && String(inv.job_id).includes(q))
      );
    }
    if (invoiceStatusFilter !== 'all') {
      list = list.filter(inv => inv.payment_status === invoiceStatusFilter);
    }
    return list;
  }, [invoices, invoiceSearch, invoiceStatusFilter]);

  // Filter invoices for Payment tab (search + status)
  const filteredPayments = useMemo(() => {
    let list = invoices;
    if (paymentSearch.trim()) {
      const q = paymentSearch.toLowerCase();
      list = list.filter(inv =>
        (inv.invoice_number && inv.invoice_number.toLowerCase().includes(q)) ||
        (inv.client_name && inv.client_name.toLowerCase().includes(q)) ||
        (inv.plate_number && inv.plate_number.toLowerCase().includes(q)) ||
        (inv.job_id != null && String(inv.job_id).includes(q))
      );
    }
    if (paymentStatusFilter !== 'all') {
      list = list.filter(inv => inv.payment_status === paymentStatusFilter);
    }
    return list;
  }, [invoices, paymentSearch, paymentStatusFilter]);

  // Filter history by vehicle or customer name (client-side, on top of API filters)
  const filteredHistory = useMemo(() => {
    if (!historySearch.trim()) return history;
    const q = historySearch.toLowerCase();
    return history.filter(item =>
      (item.client_name && item.client_name.toLowerCase().includes(q)) ||
      (item.plate_number && item.plate_number.toLowerCase().includes(q))
    );
  }, [history, historySearch]);

  // Only active invoices affect payment status, totals, and history
  const activeInvoices = useMemo(() =>
    invoices.filter(inv => inv.active_for_payment !== false),
  [invoices]);

  const invoiceStats = useMemo(() => {
    const totalInvoiced = activeInvoices.reduce((sum, inv) => sum + (parseFloat(inv.grand_total) || 0), 0);
    const totalPaid = activeInvoices.reduce((sum, inv) => sum + (parseFloat(inv.amount_paid) || 0), 0);
    const balanceDue = activeInvoices.reduce((sum, inv) => sum + (parseFloat(inv.balance_due) || 0), 0);
    const paidCount = activeInvoices.filter(i => i.payment_status === 'PAID').length;
    return { totalInvoiced, totalPaid, balanceDue, paidCount, totalCount: activeInvoices.length };
  }, [activeInvoices]);

  // Calculate labor cost
  const calculateLabourCost = () => {
    if (costs.labourCalculationMode === 'hourly') {
      return (parseFloat(costs.labourHours) || 0) * (parseFloat(costs.labourHourlyRate) || 0);
    }
    return parseFloat(costs.labourFixedAmount) || 0;
  };

  const canEditCosts = selectedJob && !['INVOICED', 'PARTIALLY_PAID', 'PAID'].includes(selectedJob.status);
  const canEditPricing = selectedJob && selectedJob.status === 'STOCK_CONFIRMED';

  const tabs = [
    { id: 'costing', label: 'Job Costing', icon: <Calculator className="w-4 h-4" /> },
    { id: 'invoices', label: 'Invoices', icon: <FileText className="w-4 h-4" /> },
    { id: 'payments', label: 'Payments', icon: <DollarSign className="w-4 h-4" /> },
    { id: 'history', label: 'History', icon: <History className="w-4 h-4" /> },
  ];

  return (
    <PageContainer>
      <DashboardHeader
        title="Accountant Dashboard"
        subtitle="Financial management and reporting"
        logo={logoNavbar}
        onLogout={handleLogout}
        showUserInfo={true}
        extraActions={
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            className="flex items-center gap-2"
          >
            <Loader2 className="w-4 h-4" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        }
      />

      {lastUpdated && (
        <div className="text-xs text-gray-500 mb-4">
          Last updated: {lastUpdated.toLocaleTimeString()}
        </div>
      )}

      {error && <ErrorMessage message={error} className="mb-4" />}

      <TabNavigation
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        className="mb-6"
      />

      {/* Job Costing Tab */}
      {activeTab === 'costing' && (
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 h-[calc(100vh-280px)] lg:h-[calc(100vh-240px)]">
          {/* Left Panel - Jobs List */}
          <div className="w-full lg:w-80 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col">
            <div className="px-4 py-4 border-b border-gray-200">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Filter by Status</h3>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'STOCK_CONFIRMED', label: 'Stock Confirmed' },
                  { value: 'INVOICED', label: 'Invoiced' },
                  { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
                  { value: 'PAID', label: 'Paid' },
                ]}
              />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <LoadingSpinner />
                </div>
              ) : printableJobs.length === 0 ? (
                <EmptyState
                  icon={<Calculator className="w-12 h-12 text-gray-300" />}
                  message="No jobs ready for costing"
                />
              ) : (
                printableJobs.map(job => (
                  <button
                    key={job.id}
                    onClick={() => setSelectedJob(job)}
                    className={`w-full text-left p-3 rounded-lg transition-all ${
                      selectedJob?.id === job.id
                        ? 'bg-[#e4f6de] ring-2 ring-primary'
                        : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="font-medium text-gray-800 text-sm">Job #{job.id}</div>
                      <StatusBadge status={job.status} />
                    </div>
                    <div className="text-sm text-gray-600 mb-1">{job.client_name || 'N/A'}</div>
                    <div className="text-xs text-gray-500">{job.plate_number || 'N/A'}</div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right Panel - Costing Form */}
          <div className="flex-1 overflow-y-auto">
            {!selectedJob ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <Calculator className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 mb-1">Select a job to start costing</p>
                  <p className="text-sm text-gray-400">Choose from the list on the left</p>
                </div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto p-4 lg:p-6 space-y-6">
                {/* Job Summary Card */}
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-gray-800">Job Summary</h2>
                    <StatusBadge status={selectedJob.status} />
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-gray-500 mb-1">Job ID</div>
                      <div className="text-gray-800 font-medium">#{selectedJob.id}</div>
                    </div>
                    <div>
                      <div className="text-gray-500 mb-1">Vehicle</div>
                      <div className="text-gray-800 font-medium">{selectedJob.plate_number || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-gray-500 mb-1">Client</div>
                      <div className="text-gray-800 font-medium">{selectedJob.client_name || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-gray-500 mb-1">Current Status</div>
                      <div className="text-gray-800 font-medium">
                        {selectedJob.status.replace(/_/g, ' ')}
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Labor Cost Section */}
                <Card className="p-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Labor Cost</h3>
                  
                  <div className="space-y-4">
                    <Select
                      label="Calculation Mode"
                      required
                      value={costs.labourCalculationMode}
                      onChange={(e) => setCosts({ ...costs, labourCalculationMode: e.target.value })}
                      disabled={!canEditCosts}
                      options={[
                        { value: 'hourly', label: 'Hourly (Hours × Rate)' },
                        { value: 'fixed', label: 'Fixed Amount' },
                      ]}
                    />

                    {costs.labourCalculationMode === 'hourly' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input
                          label="Labor Hours"
                          type="number"
                          min="0"
                          step="any"
                          value={costs.labourHours}
                          onChange={(e) => setCosts({ ...costs, labourHours: e.target.value })}
                          required
                          disabled={!canEditCosts}
                          placeholder="0.00"
                        />
                        <Input
                          label="Hourly Rate (RWF)"
                          type="number"
                          min="0"
                          step="any"
                          value={costs.labourHourlyRate}
                          onChange={(e) => setCosts({ ...costs, labourHourlyRate: e.target.value })}
                          required
                          disabled={!canEditCosts}
                          placeholder="0.00"
                        />
                      </div>
                    ) : (
                      <Input
                        label="Fixed Labor Amount (RWF)"
                        type="number"
                        min="0"
                        step="any"
                        value={costs.labourFixedAmount}
                        onChange={(e) => setCosts({ ...costs, labourFixedAmount: e.target.value })}
                        required
                        disabled={!canEditCosts}
                        placeholder="0.00"
                      />
                    )}

                    <div className="pt-3 border-t border-gray-200">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Labor Cost Total</span>
                        <span className="text-lg font-medium text-gray-800">
                          {calculateLabourCost().toLocaleString()} RWF
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Outside Costs Section */}
                <Card className="p-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Outside Costs</h3>
                  
                  <div className="space-y-4">
                    <Input
                      label="Outside Cost Amount (RWF)"
                      type="number"
                      min="0"
                      step="1000"
                      value={costs.outsideCosts}
                      onChange={(e) => setCosts({ ...costs, outsideCosts: e.target.value })}
                      disabled={!canEditCosts}
                      placeholder="0.00"
                    />

                    <div>
                      <label className="block text-sm text-gray-700 mb-2">
                        Description {parseFloat(costs.outsideCosts) > 0 && <span className="text-red-500">*</span>}
                      </label>
                      <textarea
                        value={costs.outsideCostDescription}
                        onChange={(e) => setCosts({ ...costs, outsideCostDescription: e.target.value })}
                        placeholder="e.g., Brake disc resurfacing, Specialized welding..."
                        rows={3}
                        disabled={!canEditCosts}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                      {parseFloat(costs.outsideCosts) > 0 && !costs.outsideCostDescription.trim() && (
                        <p className="mt-1.5 text-xs text-red-600">Description required when cost is greater than zero</p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-gray-200">
                      <Button
                        onClick={handleSaveCosts}
                        disabled={submitting || !canEditCosts}
                        loading={submitting}
                        variant="secondary"
                      >
                        Save Costs
                      </Button>
                    </div>
                  </div>
                </Card>

                {/* Issued Items & Pricing Overrides */}
                <Card className="p-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Issued Items &amp; Pricing</h3>
                  {(!issuedItems || issuedItems.length === 0) ? (
                    <p className="text-sm text-gray-500">
                      No stock has been issued for this job yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs text-gray-600">Item</th>
                            <th className="px-4 py-2 text-right text-xs text-gray-600">Qty</th>
                            <th className="px-4 py-2 text-right text-xs text-gray-600">Original Unit</th>
                            <th className="px-4 py-2 text-right text-xs text-gray-600">Override Unit</th>
                            <th className="px-4 py-2 text-right text-xs text-gray-600">Effective Line</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {issuedItems.map((item) => {
                            const quantity = Number(item.quantity || 0);
                            const originalUnit = Number(item.unit_price || 0);
                            const overrideUnit =
                              item.accountant_unit_price !== null && item.accountant_unit_price !== undefined
                                ? Number(item.accountant_unit_price)
                                : null;
                            const effectiveUnit = overrideUnit !== null ? overrideUnit : originalUnit;
                            const overrideLine =
                              item.accountant_line_total !== null && item.accountant_line_total !== undefined
                                ? Number(item.accountant_line_total)
                                : null;
                            const effectiveLine =
                              overrideLine !== null ? overrideLine : effectiveUnit * quantity;

                            return (
                              <tr key={item.id}>
                                <td className="px-4 py-2 text-gray-800">
                                  {item.item_name || item.itemName || 'Item'}
                                </td>
                                <td className="px-4 py-2 text-right text-gray-800">
                                  {quantity}
                                </td>
                                <td className="px-4 py-2 text-right text-xs text-gray-600">
                                  {originalUnit.toLocaleString()} RWF
                                </td>
                                <td className="px-4 py-2 text-right">
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    defaultValue={overrideUnit !== null ? overrideUnit : originalUnit}
                                    disabled={!canEditPricing}
                                    onBlur={async (e) => {
                                      if (!canEditPricing || !selectedJob) return;
                                      const value = e.target.value;
                                      const parsed = value === '' ? null : Number(value);
                                      const current =
                                        overrideUnit !== null ? overrideUnit : originalUnit;
                                      if ((parsed === null && overrideUnit === null) || parsed === current) {
                                        return;
                                      }
                                      try {
                                        setSubmitting(true);
                                        setError('');
                                        await apiRequest(`/accountant/jobs/${selectedJob.id}/stock-pricing`, {
                                          method: 'PATCH',
                                          body: JSON.stringify({
                                            lines: [
                                              {
                                                jobStockId: item.id,
                                                accountantUnitPrice: parsed,
                                              },
                                            ],
                                          }),
                                        });
                                        await loadJobDetails(selectedJob.id);
                                      } catch (err) {
                                        setError(err.message || 'Failed to update pricing');
                                      } finally {
                                        setSubmitting(false);
                                      }
                                    }}
                                    className="w-24 px-2 py-1 bg-white border border-gray-200 rounded text-right text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                                  />
                                </td>
                                <td className="px-4 py-2 text-right text-gray-800">
                                  {Number(effectiveLine || 0).toLocaleString()} RWF
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {!canEditPricing && issuedItems.length > 0 && (
                    <p className="mt-3 text-xs text-gray-500">
                      Pricing overrides can only be changed while job status is <strong>STOCK_CONFIRMED</strong>.
                    </p>
                  )}
                </Card>

                {/* Invoice comparison: only total (Real vs Estimated); select which invoice is used for payment */}
                {(quotation || jobRealInvoice || jobEstInvoice || selectedJob?.status === 'STOCK_CONFIRMED') && (
                  <Card className="p-6">
                    <h3 className="text-sm font-medium text-gray-700 mb-2">Invoice Comparison</h3>
                    <p className="text-xs text-gray-600 mb-4">
                      Compare by total only. Select which invoice (Real or Estimated) is used for payment.
                    </p>
                    
                    {jobRealInvoice && jobEstInvoice ? (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Estimated Invoice — total only */}
                          <div
                            className={cn(
                              'border-2 rounded-lg p-4',
                              (jobEstInvoice.active_for_payment !== false) ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-white'
                            )}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-semibold text-sm text-gray-800">Estimated Invoice</h4>
                              {(jobEstInvoice.active_for_payment !== false) && (
                                <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">Active</span>
                              )}
                            </div>
                            <div className="mb-4">
                              <span className="text-xs text-gray-500 block mb-1">Total</span>
                              <div className="text-xl font-bold text-gray-900">
                                {Number(jobEstInvoice.grand_total ?? 0).toLocaleString()} RWF
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex-1 text-xs"
                                onClick={handleViewEstimatedInvoice}
                              >
                                <Printer className="w-3 h-3 mr-1" />
                                View
                              </Button>
                              {(jobEstInvoice.active_for_payment === false) && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  className="text-xs"
                                  onClick={() => handleSelectForPayment(jobEstInvoice.id)}
                                  disabled={submitting}
                                  loading={submitting}
                                >
                                  Use for Payment
                                </Button>
                              )}
                            </div>
                          </div>
                          
                          {/* Real Invoice — total only */}
                          <div
                            className={cn(
                              'border-2 rounded-lg p-4',
                              (jobRealInvoice.active_for_payment !== false) ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-white'
                            )}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-semibold text-sm text-gray-800">Real Invoice</h4>
                              {(jobRealInvoice.active_for_payment !== false) && (
                                <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">Active</span>
                              )}
                            </div>
                            <div className="mb-4">
                              <span className="text-xs text-gray-500 block mb-1">Total</span>
                              <div className="text-xl font-bold text-gray-900">
                                {Number(jobRealInvoice.grand_total ?? 0).toLocaleString()} RWF
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex-1 text-xs"
                                onClick={() => handleViewRealInvoice(jobRealInvoice.id)}
                              >
                                <Printer className="w-3 h-3 mr-1" />
                                View
                              </Button>
                              {(jobRealInvoice.active_for_payment === false) && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  className="text-xs"
                                  onClick={() => handleSelectForPayment(jobRealInvoice.id)}
                                  disabled={submitting}
                                  loading={submitting}
                                >
                                  Use for Payment
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-3 mb-4">
                          <Button
                            onClick={() => handleGenerateInvoice('REAL')}
                            disabled={selectedJob?.status !== 'STOCK_CONFIRMED' || !!jobRealInvoice || submitting}
                            loading={submitting}
                            className="flex items-center gap-2"
                          >
                            <FileText className="w-4 h-4" />
                            Generate Real Invoice
                          </Button>
                        </div>
                        {(quotation?.id || jobRealInvoice) && (
                          <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200">
                            {quotation?.id && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={handleViewEstimatedInvoice}
                                className="flex items-center gap-1"
                              >
                                <Printer className="w-4 h-4" />
                                View Estimated Invoice
                              </Button>
                            )}
                            {jobRealInvoice && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewRealInvoice(jobRealInvoice.id)}
                                className="flex items-center gap-1"
                              >
                                <Printer className="w-4 h-4" />
                                View Real Invoice
                              </Button>
                            )}
                          </div>
                        )}
                        {selectedJob?.status !== 'STOCK_CONFIRMED' && (
                          <p className="text-xs text-gray-500 mt-2">
                            Invoice can only be generated when job status is &quot;Stock Confirmed&quot;.
                          </p>
                        )}
                        {selectedJob?.status === 'STOCK_CONFIRMED' && !quotation?.id && (
                          <p className="text-xs text-amber-600 mt-2">
                            Save a quotation (Manager) first to generate an Estimated Invoice.
                          </p>
                        )}
                      </>
                    )}
                  </Card>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatsCard
              label="Total Invoiced"
              value={`${invoiceStats.totalInvoiced.toLocaleString()} RWF`}
              color="default"
            />
            <StatsCard
              label="Total Paid"
              value={`${invoiceStats.totalPaid.toLocaleString()} RWF`}
              color="green"
            />
            <StatsCard
              label="Balance Due"
              value={`${invoiceStats.balanceDue.toLocaleString()} RWF`}
              color="red"
            />
            <StatsCard
              label="Paid Invoices"
              value={`${invoiceStats.paidCount} / ${invoiceStats.totalCount}`}
              color="blue"
            />
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-wrap">
            <SearchInput
              placeholder="Search by invoice #, client, plate, or job ID..."
              value={invoiceSearch}
              onChange={(e) => setInvoiceSearch(e.target.value)}
              className="flex-1 min-w-[200px]"
            />
            <Select
              value={invoiceStatusFilter}
              onChange={(e) => setInvoiceStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'UNPAID', label: 'Unpaid' },
                { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
                { value: 'PAID', label: 'Paid' },
              ]}
            />
            <Button
              variant="secondary"
              onClick={handleExportInvoiceHistory}
              className="flex items-center gap-2 shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Invoice History
            </Button>
          </div>

          {/* Invoices Table */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <LoadingSpinner />
            </div>
          ) : invoices.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-12 h-12 text-gray-300" />}
              message="No invoices yet"
              description="Generate invoices from the Job Costing tab"
            />
          ) : filteredInvoices.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-12 h-12 text-gray-300" />}
              message="No invoices match your search"
              description="Try adjusting your search or filter"
            />
          ) : (
            <DataTable
              data={filteredInvoices.map(inv => ({
                id: inv.id,
                invoice_number: inv.invoice_number,
                job_id: inv.job_id,
                invoice_type: inv.invoice_type || 'REAL',
                active_for_payment: inv.active_for_payment !== false,
                client_name: inv.client_name || 'N/A',
                plate_number: inv.plate_number || 'N/A',
                invoice_date: new Date(inv.invoice_date).toLocaleDateString(),
                grand_total: `RWF ${Number(inv.grand_total || 0).toFixed(2)}`,
                amount_paid: `RWF ${Number(inv.amount_paid || 0).toFixed(2)}`,
                balance_due: `RWF ${Number(inv.balance_due || 0).toFixed(2)}`,
                payment_status: inv.payment_status,
                actions: inv,
              }))}
              columns={[
                { field: 'invoice_number', label: 'Invoice #', sortable: true },
                { field: 'job_id', label: 'Job ID', sortable: true },
                { field: 'invoice_type', label: 'Type', sortable: true },
                { field: 'client_name', label: 'Client', sortable: true },
                { field: 'plate_number', label: 'Plate', sortable: true },
                { field: 'invoice_date', label: 'Date', sortable: true },
                { field: 'grand_total', label: 'Grand Total', sortable: true },
                { field: 'amount_paid', label: 'Amount Paid', sortable: true },
                { field: 'balance_due', label: 'Balance', sortable: true },
                { field: 'payment_status', label: 'Status', type: 'status', sortable: true },
                {
                  field: 'actions',
                  label: 'Actions',
                  sortable: false,
                  render: (row) => (
                    <div className="flex items-center gap-2 flex-wrap">
                      {!row.active_for_payment && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleSelectForPayment(row.id)}
                          disabled={submitting}
                          loading={submitting}
                          className="text-xs"
                        >
                          Select for Payment
                        </Button>
                      )}
                      {row.active_for_payment && (
                        <span className="text-xs text-green-600 font-medium">Active</span>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setSelectedInvoice(row); setActiveTab('payments'); }}
                        className="text-primary hover:text-primary-dark"
                      >
                        Edit Payment
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewRealInvoice(row.id)}
                        className="flex items-center gap-1"
                      >
                        <Printer className="w-4 h-4" />
                        Print
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </div>
      )}

      {/* Payments Tab */}
      {activeTab === 'payments' && (
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 h-[calc(100vh-280px)] lg:h-[calc(100vh-240px)]">
          {/* Left Panel - Invoices List */}
          <div className="w-full lg:w-80 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col">
            <div className="px-4 py-4 border-b border-gray-200 space-y-3">
              <h3 className="text-sm font-medium text-gray-700 mb-1">Select Invoice</h3>
              <p className="text-xs text-gray-500">{filteredPayments.length} of {invoices.length} invoices</p>
              <SearchInput
                placeholder="Search by invoice, client, plate..."
                value={paymentSearch}
                onChange={(e) => setPaymentSearch(e.target.value)}
              />
              <Select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'UNPAID', label: 'Unpaid' },
                  { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
                  { value: 'PAID', label: 'Paid' },
                ]}
              />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {invoices.length === 0 ? (
                <EmptyState
                  icon={<DollarSign className="w-12 h-12 text-gray-300" />}
                  message="No invoices"
                />
              ) : filteredPayments.length === 0 ? (
                <EmptyState
                  icon={<DollarSign className="w-12 h-12 text-gray-300" />}
                  message="No invoices match your search"
                />
              ) : (
                filteredPayments.map(inv => {
                  const isActive = inv.active_for_payment !== false;
                  const invType = inv.invoice_type || 'REAL';
                  return (
                    <div
                      key={inv.id}
                      className={`w-full text-left p-3 rounded-lg transition-all border ${
                        selectedInvoice?.id === inv.id
                          ? 'bg-[#e4f6de] ring-2 ring-primary border-primary/30'
                          : 'bg-gray-50 hover:bg-gray-100 border-transparent'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(inv)}
                        className="w-full text-left"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="font-medium text-gray-800 text-sm">{inv.invoice_number}</div>
                          <StatusBadge status={inv.payment_status} />
                        </div>
                        <div className="text-xs text-gray-600 mb-1">
                          Job #{inv.job_id} · {(invType === 'ESTIMATE' ? 'Estimated' : 'Real')}
                          {isActive && <span className="ml-1 text-green-600 font-medium">(Active)</span>}
                        </div>
                        <div className="flex justify-between items-center text-xs mt-2 pt-2 border-t border-gray-200">
                          <span className="text-gray-500">Total:</span>
                          <span className="font-medium text-gray-800">
                            {Number(inv.grand_total || 0).toLocaleString()} RWF
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-xs mt-1">
                          <span className="text-gray-500">Paid:</span>
                          <span className="text-green-700">
                            {Number(inv.amount_paid || 0).toLocaleString()} RWF
                          </span>
                        </div>
                      </button>
                      {!isActive && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="w-full mt-2"
                          onClick={(e) => { e.stopPropagation(); handleSelectForPayment(inv.id); }}
                          disabled={submitting}
                          loading={submitting}
                        >
                          Select for Payment
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel - Payment Form */}
          <div className="flex-1 overflow-y-auto">
            {!selectedInvoice ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 mb-1">Select an invoice to update payment</p>
                  <p className="text-sm text-gray-400">Choose from the list on the left</p>
                </div>
              </div>
            ) : (
              <div className="max-w-2xl mx-auto p-4 lg:p-6 space-y-6">
                {/* Invoice Summary Card */}
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-gray-800">Invoice Summary</h2>
                    <StatusBadge status={selectedInvoice.payment_status} />
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                      <span className="text-sm text-gray-600">Invoice Number</span>
                      <span className="text-sm font-medium text-gray-800">{selectedInvoice.invoice_number}</span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                      <span className="text-sm text-gray-600">Job ID</span>
                      <span className="text-sm font-medium text-gray-800">{selectedInvoice.job_id}</span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                      <span className="text-sm text-gray-600">Client</span>
                      <span className="text-sm font-medium text-gray-800">{selectedInvoice.client_name || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                      <span className="text-sm text-gray-600">Vehicle</span>
                      <span className="text-sm font-medium text-gray-800">{selectedInvoice.plate_number || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                      <span className="text-sm text-gray-600">Grand Total</span>
                      <span className="text-lg font-medium text-gray-800">
                        {Number(selectedInvoice.grand_total || 0).toLocaleString()} RWF
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                      <span className="text-sm text-gray-600">Current Amount Paid</span>
                      <span className="text-lg font-medium text-green-700">
                        {Number(selectedInvoice.amount_paid || 0).toLocaleString()} RWF
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-sm font-medium text-gray-700">Balance Due</span>
                      <span className={`text-xl font-medium ${
                        Number(selectedInvoice.balance_due || 0) > 0 ? 'text-red-700' : 'text-green-700'
                      }`}>
                        {Number(selectedInvoice.balance_due || 0).toLocaleString()} RWF
                      </span>
                    </div>
                  </div>
                </Card>

                {/* Payment Form Card */}
                <Card className="p-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Update Payment</h3>

                  <div className="space-y-4">
                    <Input
                      label="Amount Paid (RWF)"
                      type="number"
                      min="0"
                      step="any"
                      max={selectedInvoice.grand_total}
                      value={payment.amountPaid}
                      onChange={(e) => setPayment({ amountPaid: e.target.value })}
                      required
                      placeholder="0.00"
                    />
                    <p className="text-xs text-gray-500">
                      Maximum: {Number(selectedInvoice.grand_total || 0).toLocaleString()} RWF
                    </p>

                    {/* Quick Amount Buttons */}
                    <div>
                      <label className="block text-sm text-gray-700 mb-2">Quick Actions</label>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setPayment({ amountPaid: selectedInvoice.balance_due?.toString() || '0' })}
                          disabled={Number(selectedInvoice.balance_due || 0) === 0}
                        >
                          Pay Balance ({Number(selectedInvoice.balance_due || 0).toLocaleString()})
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setPayment({ amountPaid: (Number(selectedInvoice.grand_total || 0) / 2).toString() })}
                          disabled={selectedInvoice.payment_status === 'PAID'}
                        >
                          Pay Half
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setPayment({ amountPaid: '0' })}
                          disabled={(Number(selectedInvoice.amount_paid) || 0) > 0}
                          title={(Number(selectedInvoice.amount_paid) || 0) > 0 ? 'Payment cannot be decreased' : 'Clear'}
                        >
                          Clear Payment
                        </Button>
                      </div>
                    </div>

                    <Button
                      onClick={handleUpdatePayment}
                      disabled={submitting}
                      loading={submitting}
                      className="w-full flex items-center justify-center gap-2"
                    >
                      <DollarSign className="w-4 h-4" />
                      Update Payment
                    </Button>
                  </div>
                </Card>

                {/* Payment Info */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800">
                    <strong>Note:</strong> Enter the total amount paid to date, not just the new payment. 
                    The system will automatically calculate the balance due and update the payment status.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {/* Header with Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">Job History</h2>
              <p className="text-sm text-gray-500 mt-0.5">
                Export and manage historical job records
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => handleExport('excel')}
                className="flex items-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export to Excel
              </Button>
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs text-gray-600 mb-2">Search Vehicle / Customer</label>
              <SearchInput
                placeholder="Search by plate or customer name..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-2">Month</label>
              <Input
                type="month"
                value={historyFilters.month}
                onChange={(e) => setHistoryFilters({ ...historyFilters, month: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-2">Status</label>
              <Select
                value={historyFilters.status}
                onChange={(e) => setHistoryFilters({ ...historyFilters, status: e.target.value })}
                options={[
                  { value: '', label: 'All' },
                  { value: 'OPEN', label: 'OPEN' },
                  { value: 'INSPECTED', label: 'INSPECTED' },
                  { value: 'AWAITING_STOCK', label: 'AWAITING_STOCK' },
                  { value: 'STOCK_CONFIRMED', label: 'STOCK_CONFIRMED' },
                  { value: 'INVOICED', label: 'INVOICED' },
                  { value: 'PARTIALLY_PAID', label: 'PARTIALLY_PAID' },
                  { value: 'PAID', label: 'PAID' },
                ]}
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors h-[42px]">
                <input
                  type="checkbox"
                  checked={historyFilters.excludeOutside}
                  onChange={(e) => setHistoryFilters({ ...historyFilters, excludeOutside: e.target.checked })}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <span className="text-sm text-gray-700">Exclude Outside Items</span>
              </label>
            </div>
            <div className="flex items-end">
              <Button
                variant="secondary"
                onClick={() => setShowColumnConfig(!showColumnConfig)}
                className="flex items-center gap-2 w-full"
              >
                <Settings className="w-4 h-4" />
                Columns
              </Button>
            </div>
          </div>

          {/* Column Visibility */}
          {showColumnConfig && (
            <Card className="p-4">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Show/Hide Columns</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {Object.keys(visibleColumns).map(col => (
                  <label key={col} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibleColumns[col]}
                      onChange={() => toggleColumn(col)}
                      className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                    />
                    <span className="text-sm text-gray-700">
                      {col.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </span>
                  </label>
                ))}
              </div>
            </Card>
          )}

          {/* History Table */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <LoadingSpinner />
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px]">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      {visibleColumns.id && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">ID</th>}
                      {visibleColumns.client_name && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Client</th>}
                      {visibleColumns.plate_number && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Plate</th>}
                      {visibleColumns.brand && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Brand</th>}
                      {visibleColumns.model && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Model</th>}
                      {visibleColumns.color && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Color</th>}
                      {visibleColumns.manufacture_year && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Year</th>}
                      {visibleColumns.mileage && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Mileage</th>}
                      {visibleColumns.status && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Status</th>}
                      {visibleColumns.created_at && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Created</th>}
                      {visibleColumns.problem_description && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Customer Complaint</th>}
                      {visibleColumns.work_to_be_performed && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Work Description</th>}
                      {visibleColumns.team_name && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Team</th>}
                      {visibleColumns.expected_release_date && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Expected Release</th>}
                      {visibleColumns.outside_work_description && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Outside Work Desc</th>}
                      {visibleColumns.quotation && <th className="px-6 py-3 text-left text-xs text-gray-600 font-medium">Quotation</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredHistory.length === 0 ? (
                      <tr>
                        <td colSpan={Object.values(visibleColumns).filter(v => v).length} className="px-6 py-12 text-center">
                          <EmptyState
                            icon={<Download className="w-12 h-12 text-gray-300" />}
                            message={history.length === 0 ? 'No history data' : 'No jobs match your search'}
                            description="Try adjusting your filters or search (vehicle plate, customer name)"
                          />
                        </td>
                      </tr>
                    ) : filteredHistory.map(item => (
                      <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                        {visibleColumns.id && <td className="px-6 py-4 text-sm font-medium text-gray-800">{item.id}</td>}
                        {visibleColumns.client_name && <td className="px-6 py-4 text-sm text-gray-600">{item.client_name || 'N/A'}</td>}
                        {visibleColumns.plate_number && <td className="px-6 py-4 text-sm text-gray-600">{item.plate_number || 'N/A'}</td>}
                        {visibleColumns.brand && <td className="px-6 py-4 text-sm text-gray-600">{item.brand || 'N/A'}</td>}
                        {visibleColumns.model && <td className="px-6 py-4 text-sm text-gray-600">{item.model || 'N/A'}</td>}
                        {visibleColumns.color && <td className="px-6 py-4 text-sm text-gray-600">{item.color || 'N/A'}</td>}
                        {visibleColumns.manufacture_year && <td className="px-6 py-4 text-sm text-gray-600">{item.manufacture_year || 'N/A'}</td>}
                        {visibleColumns.mileage && <td className="px-6 py-4 text-sm text-gray-600">{item.mileage || 'N/A'}</td>}
                        {visibleColumns.status && (
                          <td className="px-6 py-4">
                            <StatusBadge status={item.status} />
                          </td>
                        )}
                        {visibleColumns.created_at && (
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {new Date(item.created_at).toLocaleDateString()}
                          </td>
                        )}
                        {visibleColumns.problem_description && <td className="px-6 py-4 text-sm text-gray-600">{item.problem_description || 'N/A'}</td>}
                        {visibleColumns.work_to_be_performed && <td className="px-6 py-4 text-sm text-gray-600">{item.work_to_be_performed || 'N/A'}</td>}
                        {visibleColumns.team_name && <td className="px-6 py-4 text-sm text-gray-600">{item.team_name || 'N/A'}</td>}
                        {visibleColumns.expected_release_date && (
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {item.expected_release_date ? new Date(item.expected_release_date).toLocaleDateString() : 'N/A'}
                          </td>
                        )}
                        {visibleColumns.outside_work_description && <td className="px-6 py-4 text-sm text-gray-600">{item.outside_work_description || 'N/A'}</td>}
                        {visibleColumns.quotation && <td className="px-6 py-4 text-sm text-gray-600">{item.quotation || 'N/A'}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Export Info */}
          {history.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                <strong>{history.length}</strong> jobs will be exported with <strong>{Object.values(visibleColumns).filter(v => v).length}</strong> columns visible.
                Only the selected columns will appear in the exported file.
              </p>
            </div>
          )}
        </div>
      )}

    </PageContainer>
  );
};
