import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Printer, Save, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../config/api';
import { PageContainer } from '../components/layouts/PageContainer';
import { DashboardHeader } from '../components/shared/DashboardHeader';
import { SearchInput } from '../components/shared/SearchInput';
import { TabNavigation } from '../components/shared/TabNavigation';
import { StatusLegend, getStatusDotColor } from '../components/shared/StatusLegend';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ErrorMessage } from '../components/ui/ErrorMessage';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { JobStatus, STATUS_CONFIG } from '../types';
import logoNavbar from '../assets/logo-navbar.png';

/**
 * Manager Dashboard Component
 * New UI matching reference design with master-detail layout, tabs, and print functionality
 * Fully responsive for mobile, tablet, and desktop
 * Preserves all existing API calls and business logic
 */
export const ManagerDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Helper for Manager-only stock labels (no balance/quantity shown to manager)
  const buildManagerStockLabel = (item) => {
    const unitPrice = parseFloat(item?.unit_price || item?.unitPrice || 0);
    return `${item?.name || 'Item'} (${unitPrice.toLocaleString()} RWF)`;
  };

  // Resolve unit price for a selected quotation line (manager override or stock default)
  const getQuotationLineUnitPrice = (sel, stockItem) => {
    if (sel.unitPrice != null && sel.unitPrice !== '') return parseFloat(sel.unitPrice) || 0;
    return parseFloat(stockItem?.unit_price || stockItem?.unitPrice || 0) || 0;
  };
  
  // Data state
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  
  // UI state
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('info');
  const [submitting, setSubmitting] = useState(false);
  const [submittingCosts, setSubmittingCosts] = useState(false);
  const [doneSubmitting, setDoneSubmitting] = useState(false);
  
  // Inspection data
  const [inspectionData, setInspectionData] = useState({
    workToBePerformed: '',
    teamName: '',
    expectedReleaseDate: '',
    quotation: '',
    accessories: {
      spareWheel: false,
      jack: false,
      wheelSpanner: false,
      radio: false,
      sideMirrors: false,
      headrests: false,
      toolkit: false,
      firstAidKit: false,
      numberPlates: false,
      notes: '',
    },
  });
  
  // Costs data (various_costs removed, outside_cost_description added)
  const [costs, setCosts] = useState({
    labourCalculationMode: 'fixed', // 'hourly' or 'fixed' - DEFAULT: 'fixed'
    labourHours: '',
    labourHourlyRate: '',
    labourFixedAmount: '',
    outsideCosts: '',
    outsideCostDescription: '', // NEW FIELD
  });

  // Quotation state
  const [quotationState, setQuotationState] = useState({
    loading: false,
    quotation: null,
    items: [],
  });
  const [quotationError, setQuotationError] = useState('');
  const [quotationSaving, setQuotationSaving] = useState(false);
  
  // Stock items for quotation dropdown
  const [stockItems, setStockItems] = useState([]);
  const [loadingStockItems, setLoadingStockItems] = useState(false);
  
  // Quotation form data (unitPrice per line is manager override; does not change store)
  const [quotationForm, setQuotationForm] = useState({
    selectedStockItems: [], // Array of {stockItemId, quantity, unitPrice?}
    labourCalculationMode: 'fixed',
    labourHours: '',
    labourHourlyRate: '',
    labourFixedAmount: '',
    outsideCosts: '',
    outsideNotes: '',
  });

  // Load jobs on mount
  useEffect(() => {
    loadJobs();
  }, []);

  // Load stock items on mount
  useEffect(() => {
    loadStockItems();
  }, []);

  // Load job details when selected (inspection data, costs, and quotation)
  useEffect(() => {
    if (selectedJob && selectedJob.id) {
      loadJobDetails(selectedJob.id);
      loadJobCosts(selectedJob.id);
      loadQuotation(selectedJob.id);
      setActiveTab('info'); // Reset to first tab
    }
  }, [selectedJob?.id]);

  // Load full job details with all fields
  const loadFullJobDetails = async (jobId) => {
    try {
      setError('');
      const job = await apiRequest(`/jobs/${jobId}`);
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ManagerDashboard.jsx:94',message:'Job loaded from API',data:{job,hasProblemDescription:!!job.problem_description,allKeys:Object.keys(job)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
      // Update selectedJob with all fields, ensuring proper field mapping
      const fullJob = {
        ...job,
        client_address: job.client_address || job.clientAddress || '',
        client_phone: job.client_phone || job.clientPhone || '',
        client_name: job.client_name || job.clientName || '',
        plate_number: job.plate_number || job.plateNumber || '',
        brand: job.brand || '',
        model: job.model || '',
        color: job.color || '',
        manufacture_year: job.manufacture_year || job.manufactureYear || null,
        mileage: job.mileage || null,
        engine_number_or_type: job.engine_number_or_type || job.engineNumberOrType || job.engine_number || '',
        chassis_number: job.chassis_number || job.chassisNumber || '',
        problem_description: job.problem_description || job.problemDescription || '',
        status: job.status || '',
        id: job.id || jobId,
      };
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ManagerDashboard.jsx:113',message:'Full job mapped',data:{fullJob,hasProblemDescription:!!fullJob.problem_description},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
      setSelectedJob(fullJob);
    } catch (err) {
      setError(err.message || 'Failed to load job details');
      console.error('Error loading full job details:', err);
    }
  };

  // Handle job selection - load full details
  const handleJobSelect = async (job) => {
    setSelectedJob(job); // Set immediately for UI responsiveness
    // Then load full details
    await loadFullJobDetails(job.id);
  };

  const loadJobs = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');
      const data = await apiRequest('/jobs');
      // Ensure all jobs have proper field mappings
      const normalizedJobs = (data || []).map(job => ({
        ...job,
        client_address: job.client_address || job.clientAddress || '',
        mileage: job.mileage || null,
        engine_number_or_type: job.engine_number_or_type || job.engineNumberOrType || job.engine_number || '',
        chassis_number: job.chassis_number || job.chassisNumber || '',
      }));
      setJobs(normalizedJobs);
      setLastUpdated(new Date());
      
      // If we have a selected job, update it with the latest data
      if (selectedJob) {
        const updatedJob = normalizedJobs.find(j => j.id === selectedJob.id);
        if (updatedJob) {
          setSelectedJob(updatedJob);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load jobs');
      console.error('Error loading jobs:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadJobDetails = async (jobId) => {
    try {
      setError('');
      const job = await apiRequest(`/jobs/${jobId}`);
      setInspectionData({
        workToBePerformed: job.work_to_be_performed || job.workToBePerformed || '',
        teamName: job.team_name || job.teamName || '',
        expectedReleaseDate: job.expected_release_date || job.expectedReleaseDate || '',
        quotation: job.quotation || '',
        accessories: {
          spareWheel: job.acc_spare_wheel || job.accSpareWheel || false,
          jack: job.acc_jack || job.accJack || false,
          wheelSpanner: job.acc_wheel_spanner || job.accWheelSpanner || false,
          radio: job.acc_radio || job.accRadio || false,
          sideMirrors: job.acc_side_mirrors || job.accSideMirrors || false,
          headrests: job.acc_headrests || job.accHeadrests || false,
          toolkit: job.acc_toolkit || job.accToolkit || false,
          firstAidKit: job.acc_first_aid_kit || job.accFirstAidKit || false,
          numberPlates: job.acc_number_plates || job.accNumberPlates || false,
          notes: job.accessories_notes || job.accessoriesNotes || '',
        },
      });
    } catch (err) {
      setError(err.message || 'Failed to load job details');
      console.error('Error loading job details:', err);
    }
  };

  const loadJobCosts = async (jobId) => {
    try {
      const data = await apiRequest(`/accountant/jobs/${jobId}/details`);
      if (data.costs) {
        // Determine if it's fixed (hours = 1) or hourly
        const isFixed = data.costs.labour_hours === 1 && data.costs.labour_hourly_rate > 0;
        setCosts({
          labourCalculationMode: isFixed ? 'fixed' : 'hourly',
          labourHours: isFixed ? '' : (data.costs.labour_hours || ''),
          labourHourlyRate: isFixed ? '' : (data.costs.labour_hourly_rate || ''),
          labourFixedAmount: isFixed ? (data.costs.labour_hourly_rate || '') : '',
          outsideCosts: data.costs.outside_costs || data.costs.outsideCosts || '',
          outsideCostDescription: data.costs.outside_cost_description || data.costs.outsideCostDescription || '', // NEW FIELD
        });
      } else {
        setCosts({
          labourCalculationMode: 'fixed', // DEFAULT: 'fixed'
          labourHours: '',
          labourHourlyRate: '',
          labourFixedAmount: '',
          outsideCosts: '',
          outsideCostDescription: '',
        });
      }
    } catch (err) {
      // If endpoint fails, reset costs
      setCosts({
        labourCalculationMode: 'fixed', // DEFAULT: 'fixed'
        labourHours: '',
        labourHourlyRate: '',
        labourFixedAmount: '',
        outsideCosts: '',
        outsideCostDescription: '',
      });
    }
  };

  // Load stock items for quotation dropdown
  const loadStockItems = async () => {
    try {
      setLoadingStockItems(true);
      const data = await apiRequest('/stock/stock-items');
      setStockItems(data || []);
      // #region agent log
      try {
        const sample = (data && data.length) ? buildManagerStockLabel(data[0]) : null;
        fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ManagerDashboard.jsx:loadStockItems',message:'Loaded stock items for Manager quotation UI',data:{count:(data||[]).length,sampleLabel:sample,includesBalance:!!(sample && sample.includes('Balance:'))},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      } catch {}
      // #endregion
    } catch (err) {
      console.error('Failed to load stock items:', err);
    } finally {
      setLoadingStockItems(false);
    }
  };

  // Load quotation for a job (Manager-only)
  const loadQuotation = async (jobId) => {
    try {
      setQuotationError('');
      setQuotationState(prev => ({ ...prev, loading: true }));
      const data = await apiRequest(`/jobs/${jobId}/quotation`);
      
      if (data.quotation) {
        // Populate quotation form from loaded quotation
        const stockItemsFromQuotation = (data.items || [])
          .filter(item => item.type === 'STOCK' && item.stock_item_id)
          .map(item => ({
            stockItemId: item.stock_item_id,
            quantity: item.quantity || 1,
            unitPrice: parseFloat(item.unit_price ?? item.unitPrice ?? 0) || undefined,
          }));
        
        // Determine labor calculation mode
        const labourTotal = parseFloat(data.quotation.labour_total || 0);
        const isFixed = labourTotal > 0; // Simplified - will be refined based on actual data
        
        setQuotationForm({
          selectedStockItems: stockItemsFromQuotation,
          labourCalculationMode: 'fixed', // Default, will be updated from costs if available
          labourHours: '',
          labourHourlyRate: '',
          labourFixedAmount: labourTotal.toString(),
          outsideCosts: (parseFloat(data.quotation.external_total || 0)).toString(),
          outsideNotes: data.quotation.notes || '',
        });
      } else {
        // Reset form if no quotation exists
        setQuotationForm({
          selectedStockItems: [],
          labourCalculationMode: 'fixed',
          labourHours: '',
          labourHourlyRate: '',
          labourFixedAmount: '',
          outsideCosts: '',
          outsideNotes: '',
        });
      }
      
      setQuotationState({
        loading: false,
        quotation: data.quotation,
        items: data.items || [],
      });
    } catch (err) {
      setQuotationError(err.message || 'Failed to load quotation');
      setQuotationState(prev => ({ ...prev, loading: false }));
    }
  };

  const handleRefresh = () => {
    loadJobs(true);
    if (selectedJob && selectedJob.id) {
      loadQuotation(selectedJob.id);
    }
  };

  const handleInspectionChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith('accessories.')) {
      const accessoryKey = name.split('.')[1];
      setInspectionData({
        ...inspectionData,
        accessories: {
          ...inspectionData.accessories,
          [accessoryKey]: type === 'checkbox' ? checked : value,
        },
      });
    } else {
      setInspectionData({
        ...inspectionData,
        [name]: value,
      });
    }
  };

  const handleSaveInspection = async () => {
    if (!selectedJob) return;

    setError('');
    setSubmitting(true);

    try {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ManagerDashboard.jsx:258',message:'Saving inspection data',data:{jobId:selectedJob.id,inspectionData,hasWorkToBePerformed:!!inspectionData.workToBePerformed,hasTeamName:!!inspectionData.teamName,hasAccessories:!!inspectionData.accessories,accessoriesKeys:Object.keys(inspectionData.accessories || {})},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      const response = await apiRequest(`/jobs/${selectedJob.id}/inspection`, {
        method: 'PATCH',
        body: JSON.stringify(inspectionData),
      });
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ManagerDashboard.jsx:262',message:'Inspection data saved successfully',data:{response},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      setError('');
      await loadJobs();
      await loadJobDetails(selectedJob.id);
      // Reload full job details to ensure all fields are up to date
      await loadFullJobDetails(selectedJob.id);
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ManagerDashboard.jsx:267',message:'After reloading job details',data:{selectedJobAfterReload:selectedJob},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
    } catch (err) {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ManagerDashboard.jsx:269',message:'Error saving inspection data',data:{error:err.message,stack:err.stack},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      setError(err.message || 'Failed to save inspection data');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCosts = async () => {
    if (!selectedJob) return;

    setError('');
    setSubmittingCosts(true);

    try {
      // Send costs with outside_cost_description (various_costs removed)
      await apiRequest(`/accountant/jobs/${selectedJob.id}/costs`, {
        method: 'PATCH',
        body: JSON.stringify({
          labourCalculationMode: costs.labourCalculationMode,
          labourHours: costs.labourHours,
          labourHourlyRate: costs.labourHourlyRate,
          labourFixedAmount: costs.labourFixedAmount,
          outsideCosts: costs.outsideCosts,
          outsideCostDescription: costs.outsideCostDescription, // NEW FIELD
        }),
      });
      setError('');
      await loadJobs();
      await loadJobCosts(selectedJob.id);
      // Reload full job details to ensure all fields are up to date
      await loadFullJobDetails(selectedJob.id);
    } catch (err) {
      setError(err.message || 'Failed to save costs');
    } finally {
      setSubmittingCosts(false);
    }
  };

  // Quotation helpers (Manager can edit only during OPEN or INSPECTED; locked permanently after DONE)
  const isInspectionLocked = !!selectedJob?.inspection_done_at;
  const canEditQuotation = selectedJob && ['OPEN', 'INSPECTED'].includes(selectedJob.status) && !isInspectionLocked;

  const handleAddStockItemToQuotation = (stockItemId) => {
    const stockItem = stockItems.find(item => item.id === parseInt(stockItemId));
    if (!stockItem) return;
    
    // Check if already added
    if (quotationForm.selectedStockItems.some(item => item.stockItemId === parseInt(stockItemId))) {
      return;
    }
    
    const defaultUnitPrice = parseFloat(stockItem.unit_price || stockItem.unitPrice || 0) || 0;
    setQuotationForm(prev => ({
      ...prev,
      selectedStockItems: [
        ...prev.selectedStockItems,
        { stockItemId: parseInt(stockItemId), quantity: 1, unitPrice: defaultUnitPrice }
      ]
    }));
    // #region agent log
    try {
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ManagerDashboard.jsx:handleAddStockItemToQuotation',message:'Manager added stock item to quotation',data:{stockItemId:parseInt(stockItemId),hasBalanceField:stockItem?.balance!==undefined,uiLabelIncludesBalance:buildManagerStockLabel(stockItem).includes('Balance:')},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    } catch {}
    // #endregion
  };

  const handleRemoveStockItemFromQuotation = (stockItemId) => {
    setQuotationForm(prev => ({
      ...prev,
      selectedStockItems: prev.selectedStockItems.filter(item => item.stockItemId !== stockItemId)
    }));
  };

  const handleUpdateStockItemQuantity = (stockItemId, quantity) => {
    setQuotationForm(prev => ({
      ...prev,
      selectedStockItems: prev.selectedStockItems.map(item =>
        item.stockItemId === stockItemId
          ? { ...item, quantity: parseFloat(quantity) || 1 }
          : item
      )
    }));
  };

  const handleUpdateStockItemUnitPrice = (stockItemId, unitPrice) => {
    setQuotationForm(prev => ({
      ...prev,
      selectedStockItems: prev.selectedStockItems.map(item =>
        item.stockItemId === stockItemId
          ? { ...item, unitPrice: unitPrice === '' ? undefined : parseFloat(unitPrice) }
          : item
      )
    }));
  };

  const handleSaveQuotation = async () => {
    if (!selectedJob) return;
    
    try {
      setQuotationSaving(true);
      setQuotationError('');

      // Calculate labor total
      let labourTotal = 0;
      if (quotationForm.labourCalculationMode === 'fixed') {
        labourTotal = parseFloat(quotationForm.labourFixedAmount) || 0;
      } else {
        labourTotal = (parseFloat(quotationForm.labourHours) || 0) * (parseFloat(quotationForm.labourHourlyRate) || 0);
      }

      const outsideCosts = parseFloat(quotationForm.outsideCosts) || 0;

      // Stock subtotal using manager-override unit prices (does not change store)
      let stockSubtotal = 0;
      quotationForm.selectedStockItems.forEach((sel) => {
        const stockItem = stockItems.find(item => item.id === sel.stockItemId);
        if (stockItem) {
          const unitPrice = getQuotationLineUnitPrice(sel, stockItem);
          stockSubtotal += unitPrice * (sel.quantity || 1);
        }
      });
      // Subtotal = stock + labor + outside (full amount before VAT)
      const subtotal = stockSubtotal + labourTotal + outsideCosts;
      const vatRate = 0.18;
      const vatAmount = Math.round(subtotal * vatRate * 100) / 100;
      const grandTotal = Math.round((subtotal + vatAmount) * 100) / 100;

      // Create or update quotation
      const quotationPayload = {
        notes: quotationForm.outsideNotes || '',
        labour_total: labourTotal,
        external_total: outsideCosts,
        subtotal: subtotal,
        vat_amount: vatAmount,
        grand_total: grandTotal,
      };

      const data = await apiRequest(`/jobs/${selectedJob.id}/quotation`, {
        method: 'POST',
        body: JSON.stringify(quotationPayload),
      });

      // Now save stock items as quotation items
      if (data.quotation && data.quotation.id) {
        // Delete existing quotation items
        const existingItems = quotationState.items || [];
        for (const item of existingItems) {
          try {
            await apiRequest(`/quotations/${data.quotation.id}/items/${item.id}`, {
              method: 'DELETE',
            });
          } catch (err) {
            // Ignore errors for items that don't exist
          }
        }

        // Add new stock items (use manager-override unit price per line)
        for (const sel of quotationForm.selectedStockItems) {
          const stockItem = stockItems.find(item => item.id === sel.stockItemId);
          if (stockItem) {
            const unitPrice = getQuotationLineUnitPrice(sel, stockItem);
            await apiRequest(`/quotations/${data.quotation.id}/items`, {
              method: 'POST',
              body: JSON.stringify({
                stockItemId: sel.stockItemId,
                type: 'STOCK',
                description: stockItem.name,
                quantity: sel.quantity || 1,
                unitPrice: unitPrice,
              }),
            });
          }
        }

        // Add labor if present
        if (labourTotal > 0) {
          await apiRequest(`/quotations/${data.quotation.id}/items`, {
            method: 'POST',
            body: JSON.stringify({
              type: 'LABOR',
              description: 'Labor',
              quantity: 1,
              unitPrice: labourTotal,
            }),
          });
        }

        // Add outside costs if present
        if (outsideCosts > 0) {
          await apiRequest(`/quotations/${data.quotation.id}/items`, {
            method: 'POST',
            body: JSON.stringify({
              type: 'EXTERNAL',
              description: quotationForm.outsideNotes || 'Outside Costs',
              quantity: 1,
              unitPrice: outsideCosts,
            }),
          });
        }
      }

      // Reload quotation
      await loadQuotation(selectedJob.id);
      setError('');
    } catch (err) {
      setQuotationError(err.message || 'Failed to save quotation');
    } finally {
      setQuotationSaving(false);
    }
  };

  const handleOpenEstimatedInvoice = () => {
    if (!quotationState.quotation) return;
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
    const cacheBust = `?t=${Date.now()}`;
    window.open(`${apiBaseUrl}/quotations/${quotationState.quotation.id}/estimated-invoice${cacheBust}`, '_blank');
  };

  const handleManagerDone = async () => {
    if (!selectedJob) return;
    if (!confirm('Submit DONE for Manager? This will permanently lock inspection & quotation and move the job to AWAITING_STOCK.')) {
      return;
    }
    try {
      setDoneSubmitting(true);
      setError('');
      await apiRequest(`/jobs/${selectedJob.id}/inspection/done`, { method: 'POST' });
      await loadJobs();
      await loadJobDetails(selectedJob.id);
      await loadJobCosts(selectedJob.id);
      await loadQuotation(selectedJob.id);
      await loadFullJobDetails(selectedJob.id);
    } catch (err) {
      setError(err.message || 'Failed to submit DONE');
    } finally {
      setDoneSubmitting(false);
    }
  };

  const handlePrintJobCard = () => {
    if (!selectedJob) return;
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
    const cacheBust = `?t=${Date.now()}`;
    window.open(`${apiBaseUrl}/jobs/${selectedJob.id}/job-card${cacheBust}`, '_blank');
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Filter jobs by search term
  const filteredJobs = useMemo(() => {
    if (!searchTerm) return jobs;
    const term = searchTerm.toLowerCase();
    return jobs.filter(job =>
      (job.client_name || '').toLowerCase().includes(term) ||
      (job.plate_number || '').toLowerCase().includes(term) ||
      (job.id?.toString() || '').includes(term)
    );
  }, [jobs, searchTerm]);

  // Tabs for job details
  const detailTabs = [
    { id: 'info', label: 'Job Information' },
    { id: 'work', label: 'Work to be Done' },
    { id: 'accessories', label: 'Accessories' },
    { id: 'quotation', label: 'Quotation' },
    { id: 'costs', label: 'Costs' },
  ];

  // Allow editing inspection data when status is OPEN or INSPECTED and not yet DONE
  const canEdit = selectedJob && ['OPEN', 'INSPECTED'].includes(selectedJob.status) && !isInspectionLocked;
  const canEditCosts = selectedJob && !['AWAITING_STOCK', 'INVOICED', 'PARTIALLY_PAID', 'PAID'].includes(selectedJob.status);
  const canShowDone = selectedJob && selectedJob.status === JobStatus.INSPECTED && !isInspectionLocked;

  return (
    <div className="h-screen flex flex-col bg-gray-50 overflow-hidden">
      {/* Dashboard Header - Matching Image Design */}
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <img src={logoNavbar} alt="J.A.C" className="h-10 w-10" />
          <div>
            <h1 className="text-gray-800 font-semibold text-lg">Manager Dashboard</h1>
            <p className="text-xs text-gray-500 mt-0.5">Job inspection & workflow</p>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          {/* Status Legend */}
          <div className="hidden md:flex items-center gap-4 text-xs text-gray-600">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
              <span>Open</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
              <span>Inspected</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
              <span>Awaiting Stock</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-orange-500"></div>
              <span>Confirmed</span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Status Legend for mobile */}
      <div className="px-4 sm:px-6 mb-4 md:hidden flex-shrink-0">
        <div className="flex items-center gap-4 text-xs text-gray-600 flex-wrap">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
            <span>Open</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
            <span>Inspected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
            <span>Awaiting Stock</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-orange-500"></div>
            <span>Confirmed</span>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="px-4 sm:px-6 mb-4 sm:mb-6 flex-shrink-0">
          <ErrorMessage error={error} />
        </div>
      )}

      {/* Main Layout: Sidebar + Detail View */}
      <div className="flex-1 flex overflow-hidden px-4 sm:px-6 pb-4 sm:pb-6 gap-4 sm:gap-6">
        {/* Left Sidebar: Job List - Matching Image Design */}
        <div className="w-full lg:w-1/3 flex-shrink-0">
          <Card className="h-full flex flex-col bg-white">
            <div className="p-4 border-b border-gray-200">
              <SearchInput
                placeholder="Search jobs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {loading ? (
              <div className="flex-1 flex items-center justify-center p-8">
                <LoadingSpinner message="Loading jobs..." />
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="flex-1 flex items-center justify-center p-8 text-gray-500">
                {searchTerm ? 'No jobs found' : 'No jobs available'}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 300px)' }}>
                <div className="divide-y divide-gray-100">
                  {filteredJobs.map((job) => {
                    const isSelected = selectedJob?.id === job.id;
                    const statusColor = getStatusDotColor(job.status);
                    return (
                      <div
                        key={job.id}
                        onClick={() => handleJobSelect(job)}
                        className={cn(
                          'p-4 cursor-pointer transition-all duration-200',
                          isSelected
                            ? 'bg-green-50 border-l-4 border-green-500'
                            : 'hover:bg-gray-50'
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-gray-800">JOB-{String(job.id).padStart(3, '0')}</span>
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: statusColor }}></div>
                        </div>
                        <div className="text-sm text-gray-600 space-y-0.5">
                          <div>{job.client_name || 'N/A'}</div>
                          <div>{job.plate_number || 'N/A'}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right Main Area: Job Details */}
        <div className="flex-1 min-w-0 overflow-hidden flex flex-col">
          {!selectedJob ? (
            <Card className="h-full flex items-center justify-center p-12">
              <div className="text-center text-gray-500">
                <p className="text-lg mb-2">👈</p>
                <p>Select a job from the list to view details</p>
              </div>
            </Card>
          ) : (
            <div className="flex flex-col h-full overflow-hidden">
              {/* Tab Navigation */}
              <div className="flex-shrink-0">
                <TabNavigation
                  tabs={detailTabs}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                />
              </div>

              {/* Tab Content - Scrollable */}
              <div className="flex-1 overflow-y-auto">
                <Card>
                <div className="p-4 sm:p-6">
                  {/* Job Information Tab - Matching Image Design */}
                  {activeTab === 'info' && (
                    <div className="space-y-6">
                      {/* Job Summary Section */}
                      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                        <h2 className="text-gray-800 mb-6 font-semibold">Job Summary</h2>
                        
                        <div className="grid grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">Job ID</label>
                            <div className="text-gray-800 font-medium">JOB-{String(selectedJob.id).padStart(3, '0')}</div>
                          </div>
                          
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">Status</label>
                            <div className="text-gray-800 font-medium">{STATUS_CONFIG[selectedJob.status]?.label || selectedJob.status}</div>
                          </div>

                          <div>
                            <label className="block text-sm text-gray-500 mb-1">Client Name</label>
                            <div className="text-gray-800 font-medium">{selectedJob.client_name || 'N/A'}</div>
                          </div>

                          <div>
                            <label className="block text-sm text-gray-500 mb-1">Phone</label>
                            <div className="text-gray-800 font-medium">{selectedJob.client_phone || 'N/A'}</div>
                          </div>

                          {selectedJob.client_address && (
                            <div className="col-span-2">
                              <label className="block text-sm text-gray-500 mb-1">Address</label>
                              <div className="text-gray-800 font-medium">{selectedJob.client_address}</div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Vehicle Information Section */}
                      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                        <h3 className="text-gray-800 mb-6 font-semibold">Vehicle Information</h3>
                        
                        <div className="grid grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">Plate Number</label>
                            <div className="text-gray-800 font-medium">{selectedJob.plate_number || 'N/A'}</div>
                          </div>

                          <div>
                            <label className="block text-sm text-gray-500 mb-1">Make & Model</label>
                            <div className="text-gray-800 font-medium">{selectedJob.brand || ''} {selectedJob.model || ''}</div>
                          </div>

                          <div>
                            <label className="block text-sm text-gray-500 mb-1">Color</label>
                            <div className="text-gray-800 font-medium">{selectedJob.color || 'N/A'}</div>
                          </div>

                          <div>
                            <label className="block text-sm text-gray-500 mb-1">Year</label>
                            <div className="text-gray-800 font-medium">{selectedJob.manufacture_year || 'N/A'}</div>
                          </div>

                          <div>
                            <label className="block text-sm text-gray-500 mb-1">Mileage</label>
                            <div className="text-gray-800 font-medium">
                              {selectedJob.mileage 
                                ? `${typeof selectedJob.mileage === 'number' 
                                    ? selectedJob.mileage.toLocaleString() 
                                    : selectedJob.mileage} km` 
                                : 'N/A'}
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm text-gray-500 mb-1">Engine Number</label>
                            <div className="text-gray-800 font-medium">{selectedJob.engine_number_or_type || 'N/A'}</div>
                          </div>

                          {selectedJob.chassis_number && (
                            <div className="col-span-2">
                              <label className="block text-sm text-gray-500 mb-1">Chassis Number</label>
                              <div className="text-gray-800 font-medium">{selectedJob.chassis_number}</div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Customer Complaint Section */}
                      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                        <h3 className="text-gray-800 mb-4 font-semibold">Customer Complaint</h3>
                        <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                          {selectedJob.problem_description || 'N/A'}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Work to be Done Tab */}
                  {activeTab === 'work' && (
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4">Work to be Done</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Work to be Performed
                          </label>
                          <textarea
                            name="workToBePerformed"
                            value={inspectionData.workToBePerformed}
                            onChange={handleInspectionChange}
                            rows="6"
                            disabled={!canEdit}
                            placeholder="Describe the work to be performed..."
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Input
                            label="Team Name"
                            name="teamName"
                            value={inspectionData.teamName}
                            onChange={handleInspectionChange}
                            disabled={!canEdit}
                            placeholder="Enter team name..."
                          />
                          <Input
                            label="Expected Release Date"
                            name="expectedReleaseDate"
                            type="date"
                            value={inspectionData.expectedReleaseDate}
                            onChange={handleInspectionChange}
                            disabled={!canEdit}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Accessories Tab (Manager read-only; input captured by Receptionist) */}
                  {activeTab === 'accessories' && (
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4">Accessories Checklist</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {[
                          { key: 'spareWheel', label: 'Spare Wheel' },
                          { key: 'jack', label: 'Jack' },
                          { key: 'wheelSpanner', label: 'Wheel Spanner' },
                          { key: 'radio', label: 'Radio' },
                          { key: 'sideMirrors', label: 'Side Mirrors' },
                          { key: 'headrests', label: 'Headrests' },
                          { key: 'toolkit', label: 'Toolkit' },
                          { key: 'firstAidKit', label: 'First Aid Kit' },
                          { key: 'numberPlates', label: 'Number Plates' },
                        ].map(({ key, label }) => (
                          <label
                            key={key}
                            className={cn(
                              'flex items-center gap-2 p-3 border rounded-lg cursor-pointer transition-colors',
                              inspectionData.accessories[key]
                                ? 'border-primary bg-primary/5'
                                : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50',
                              !canEdit && 'opacity-50 cursor-not-allowed'
                            )}
                          >
                              <input
                                type="checkbox"
                                name={`accessories.${key}`}
                                checked={inspectionData.accessories[key]}
                                onChange={() => {}}
                                disabled={true}
                                className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-default"
                              />
                            <span className="text-sm text-gray-700">{label}</span>
                          </label>
                        ))}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Accessories Notes
                        </label>
                        <textarea
                          name="accessories.notes"
                          value={inspectionData.accessories.notes}
                          onChange={() => {}}
                          rows="3"
                          disabled={true}
                          placeholder="Accessories notes..."
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all disabled:opacity-50 cursor-default"
                        />
                      </div>
                    </div>
                  )}

                  {/* Quotation Tab - Simplified with stock dropdown, labor, outside costs */}
                  {activeTab === 'quotation' && (
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">Quotation</h3>

                      {quotationError && (
                        <div className="mb-3">
                          <ErrorMessage error={quotationError} />
                        </div>
                      )}

                      {quotationState.loading || loadingStockItems ? (
                        <div className="flex justify-center items-center py-8">
                          <LoadingSpinner message="Loading quotation..." />
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* Stock Items Selection */}
                          <Card className="p-6">
                            <h4 className="text-sm font-medium text-gray-800 mb-4">Select Stock Items</h4>
                            <div className="space-y-3">
                              <Select
                                label="Stock Item (Read-only)"
                                value=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    handleAddStockItemToQuotation(e.target.value);
                                    e.target.value = ''; // Reset dropdown
                                  }
                                }}
                                disabled={!canEditQuotation}
                                options={[
                                  { value: '', label: 'Select a stock item...' },
                                  ...stockItems
                                    .filter(item => !quotationForm.selectedStockItems.some(sel => sel.stockItemId === item.id))
                                    .map(item => ({
                                      value: item.id.toString(),
                                      label: buildManagerStockLabel(item)
                                    }))
                                ]}
                              />
                              
                              {quotationForm.selectedStockItems.length > 0 && (
                                <div className="mt-4 space-y-2">
                                  <h5 className="text-xs font-medium text-gray-600">Selected Items:</h5>
                                  {quotationForm.selectedStockItems.map((sel) => {
                                    const stockItem = stockItems.find(item => item.id === sel.stockItemId);
                                    if (!stockItem) return null;
                                    const unitPrice = getQuotationLineUnitPrice(sel, stockItem);
                                    const qty = sel.quantity ?? 1;
                                    return (
                                      <div key={sel.stockItemId} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                                        <div className="flex-1">
                                          <p className="text-sm font-medium text-gray-800">{stockItem.name}</p>
                                          <p className="text-xs text-gray-500">
                                            Line total: {(unitPrice * qty).toLocaleString()} RWF
                                          </p>
                                        </div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <label className="text-xs text-gray-600">Unit Price (RWF):</label>
                                          <input
                                            type="number"
                                            min="0"
                                            step="any"
                                            value={sel.unitPrice != null ? sel.unitPrice : unitPrice}
                                            onChange={(e) => handleUpdateStockItemUnitPrice(sel.stockItemId, e.target.value)}
                                            disabled={!canEditQuotation}
                                            className="w-24 px-2 py-1 bg-white border border-gray-200 rounded text-right text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent disabled:opacity-50"
                                          />
                                          <label className="text-xs text-gray-600">Qty:</label>
                                          <input
                                            type="number"
                                            min="1"
                                            step="1"
                                            value={qty}
                                            onChange={(e) => handleUpdateStockItemQuantity(sel.stockItemId, e.target.value)}
                                            disabled={!canEditQuotation}
                                            className="w-20 px-2 py-1 bg-white border border-gray-200 rounded text-right text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent disabled:opacity-50"
                                          />
                                          {canEditQuotation && (
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveStockItemFromQuotation(sel.stockItemId)}
                                              className="text-xs text-red-600 hover:text-red-800 px-2"
                                            >
                                              Remove
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </Card>

                          {/* Labor Section */}
                          <Card className="p-6">
                            <h4 className="text-sm font-medium text-gray-800 mb-4">Labor</h4>
                            <div className="space-y-4">
                              <Select
                                label="Calculation Mode"
                                value={quotationForm.labourCalculationMode}
                                onChange={(e) => setQuotationForm({ ...quotationForm, labourCalculationMode: e.target.value })}
                                disabled={!canEditQuotation}
                                options={[
                                  { value: 'hourly', label: 'Hourly (Hours × Rate)' },
                                  { value: 'fixed', label: 'Fixed Amount' },
                                ]}
                              />

                              {quotationForm.labourCalculationMode === 'hourly' ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <Input
                                    label="Labor Hours"
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={quotationForm.labourHours}
                                    onChange={(e) => setQuotationForm({ ...quotationForm, labourHours: e.target.value })}
                                    disabled={!canEditQuotation}
                                    placeholder="0.00"
                                  />
                                  <Input
                                    label="Hourly Rate (RWF)"
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={quotationForm.labourHourlyRate}
                                    onChange={(e) => setQuotationForm({ ...quotationForm, labourHourlyRate: e.target.value })}
                                    disabled={!canEditQuotation}
                                    placeholder="0.00"
                                  />
                                </div>
                              ) : (
                                <Input
                                  label="Fixed Labor Amount (RWF)"
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={quotationForm.labourFixedAmount}
                                  onChange={(e) => setQuotationForm({ ...quotationForm, labourFixedAmount: e.target.value })}
                                  disabled={!canEditQuotation}
                                  placeholder="0.00"
                                />
                              )}
                            </div>
                          </Card>

                          {/* Outside Costs Section */}
                          <Card className="p-6">
                            <h4 className="text-sm font-medium text-gray-800 mb-4">Outside Costs</h4>
                            <div className="space-y-4">
                              <Input
                                label="Outside Cost Amount (RWF)"
                                type="number"
                                min="0"
                                step="any"
                                value={quotationForm.outsideCosts}
                                onChange={(e) => setQuotationForm({ ...quotationForm, outsideCosts: e.target.value })}
                                disabled={!canEditQuotation}
                                placeholder="0.00"
                              />
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  Outside Notes
                                </label>
                                <textarea
                                  value={quotationForm.outsideNotes}
                                  onChange={(e) => setQuotationForm({ ...quotationForm, outsideNotes: e.target.value })}
                                  rows="3"
                                  disabled={!canEditQuotation}
                                  placeholder="Enter notes for outside costs..."
                                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                              </div>
                            </div>
                          </Card>

                          {/* Totals Summary */}
                          <Card className="p-6 bg-gray-50">
                            <h4 className="text-sm font-medium text-gray-800 mb-4">Quotation Summary</h4>
                            <div className="space-y-2 text-sm">
                              {(() => {
                                const stockSubtotal = quotationForm.selectedStockItems.reduce((sum, sel) => {
                                  const stockItem = stockItems.find(item => item.id === sel.stockItemId);
                                  if (!stockItem) return sum;
                                  return sum + getQuotationLineUnitPrice(sel, stockItem) * (sel.quantity ?? 1);
                                }, 0);
                                const labourTotal = quotationForm.labourCalculationMode === 'fixed'
                                  ? (parseFloat(quotationForm.labourFixedAmount) || 0)
                                  : (parseFloat(quotationForm.labourHours) || 0) * (parseFloat(quotationForm.labourHourlyRate) || 0);
                                const outsideCosts = parseFloat(quotationForm.outsideCosts) || 0;
                                const subtotal = stockSubtotal + labourTotal + outsideCosts;
                                const vatAmount = Math.round(subtotal * 0.18 * 100) / 100;
                                const grandTotal = Math.round((subtotal + vatAmount) * 100) / 100;
                                return (
                                  <>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Stock Items Subtotal:</span>
                                      <span className="font-medium text-gray-800">{stockSubtotal.toLocaleString()} RWF</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Labor:</span>
                                      <span className="font-medium text-gray-800">{labourTotal.toLocaleString()} RWF</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Outside Costs:</span>
                                      <span className="font-medium text-gray-800">{outsideCosts.toLocaleString()} RWF</span>
                                    </div>
                                    <div className="flex justify-between pt-2 border-t border-gray-300">
                                      <span className="font-semibold text-gray-800">Subtotal:</span>
                                      <span className="font-semibold text-gray-800">{subtotal.toLocaleString()} RWF</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">VAT (18%):</span>
                                      <span className="font-medium text-gray-800">{vatAmount.toLocaleString()} RWF</span>
                                    </div>
                                    <div className="flex justify-between pt-2 border-t border-gray-300">
                                      <span className="text-lg font-bold text-gray-800">Grand Total:</span>
                                      <span className="text-lg font-bold text-gray-800">{grandTotal.toLocaleString()} RWF</span>
                                    </div>
                                  </>
                                );
                              })()}
                            </div>
                          </Card>

                          {/* Save & Print Estimated Invoice Buttons */}
                          <div className="flex justify-end gap-2">
                            {quotationState.quotation && (
                              <Button
                                onClick={handleOpenEstimatedInvoice}
                                variant="outline"
                                size="sm"
                                type="button"
                              >
                                <Printer className="h-4 w-4 mr-1" />
                                Print Estimated Invoice
                              </Button>
                            )}
                            {canEditQuotation && (
                              <Button
                                onClick={handleSaveQuotation}
                                loading={quotationSaving}
                                disabled={quotationSaving}
                                size="sm"
                              >
                                <Save className="h-4 w-4 mr-1" />
                                Save Quotation
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Costs Tab */}
                  {activeTab === 'costs' && (
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4">Costs</h3>
                      <div className="space-y-4">
                        <Select
                          label="Labor Calculation Mode *"
                          value={costs.labourCalculationMode}
                          onChange={(e) => setCosts({ ...costs, labourCalculationMode: e.target.value })}
                          disabled={!canEditCosts}
                          options={[
                            { value: 'hourly', label: 'Hourly (Hours × Rate)' },
                            { value: 'fixed', label: 'Fixed Amount' },
                          ]}
                        />

                        {costs.labourCalculationMode === 'hourly' ? (
                          <>
                            <Input
                              label="Labor Hours *"
                              name="labourHours"
                              type="number"
                              min="0"
                              step="any"
                              value={costs.labourHours}
                              onChange={(e) => setCosts({ ...costs, labourHours: e.target.value })}
                              disabled={!canEditCosts}
                              placeholder="0.00"
                            />
                            <Input
                              label="Labor Hourly Rate *"
                              name="labourHourlyRate"
                              type="number"
                              min="0"
                              step="any"
                              value={costs.labourHourlyRate}
                              onChange={(e) => setCosts({ ...costs, labourHourlyRate: e.target.value })}
                              disabled={!canEditCosts}
                              placeholder="0.00"
                            />
                          </>
                        ) : (
                          <Input
                            label="Fixed Labor Amount *"
                            name="labourFixedAmount"
                            type="number"
                            min="0"
                            step="any"
                            value={costs.labourFixedAmount}
                            onChange={(e) => setCosts({ ...costs, labourFixedAmount: e.target.value })}
                            disabled={!canEditCosts}
                            placeholder="0.00"
                          />
                        )}

                        <Input
                          label="Outside Costs"
                          name="outsideCosts"
                          type="number"
                          min="0"
                          step="any"
                          value={costs.outsideCosts}
                          onChange={(e) => setCosts({ ...costs, outsideCosts: e.target.value })}
                          disabled={!canEditCosts}
                          placeholder="0.00"
                        />

                        {/* NEW FIELD: Outside Cost Description */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Outside Cost Description
                          </label>
                          <textarea
                            name="outsideCostDescription"
                            value={costs.outsideCostDescription}
                            onChange={(e) => setCosts({ ...costs, outsideCostDescription: e.target.value })}
                            rows="3"
                            disabled={!canEditCosts}
                            placeholder="Enter description for outside costs..."
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          />
                        </div>

                        {/* VARIOUS COSTS REMOVED - No longer displayed */}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
              </div>

              {/* Action Buttons at Bottom - Matching Image Design */}
              <div className="flex flex-wrap gap-2 justify-end pt-4 border-t border-gray-200 mt-6 flex-shrink-0 bg-white">
                {canEdit && (
                  <Button
                    onClick={handleSaveInspection}
                    loading={submitting}
                    disabled={submitting}
                    size="sm"
                    variant="secondary"
                    className="bg-gray-100 text-gray-700 hover:bg-gray-200"
                  >
                    <Save className="h-4 w-4 mr-1" />
                    Save Inspection
                  </Button>
                )}
                {canEditCosts && (
                  <Button
                    onClick={handleSaveCosts}
                    loading={submittingCosts}
                    disabled={submittingCosts}
                    size="sm"
                    variant="secondary"
                    className="bg-gray-100 text-gray-700 hover:bg-gray-200"
                  >
                    <Save className="h-4 w-4 mr-1" />
                    Save Costs
                  </Button>
                )}
                {(selectedJob.status === JobStatus.INSPECTED || 
                  selectedJob.status === JobStatus.AWAITING_STOCK || 
                  selectedJob.status === JobStatus.STOCK_CONFIRMED) && (
                  <Button
                    variant="secondary"
                    onClick={handlePrintJobCard}
                    size="sm"
                    className="bg-gray-100 text-gray-700 hover:bg-gray-200"
                  >
                    <Printer className="h-4 w-4 mr-1" />
                    Print Job Card
                  </Button>
                )}
                {canShowDone && (
                  <Button
                    onClick={handleManagerDone}
                    size="sm"
                    loading={doneSubmitting}
                    disabled={doneSubmitting}
                    className="bg-green-500 text-white hover:bg-green-600"
                    title="DONE (locks inspection & quotation and advances status)"
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    DONE
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
