import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../config/api';
import { PageContainer } from '../components/layouts/PageContainer';
import { DashboardHeader } from '../components/shared/DashboardHeader';
import { StatsCard } from '../components/shared/StatsCard';
import { SearchInput } from '../components/shared/SearchInput';
import { StatusFilterGroup } from '../components/shared/StatusFilterGroup';
import { DataTable } from '../components/shared/DataTable';
import { JobFormModal } from '../components/dashboards/JobFormModal';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ErrorMessage } from '../components/ui/ErrorMessage';
import { mapJobToRowVM, mapJobsToStats } from '../utils/mappers';
import { sortData, applyFilters } from '../utils/tableHelpers';
import { cn } from '../utils/cn';
import { JobStatus } from '../types';
import logoNavbar from '../assets/logo-navbar.png';

/**
 * Receptionist Dashboard Component
 * New UI matching reference design with stats, search, filter, and sortable table
 * Fully responsive for mobile, tablet, and desktop
 * Preserves all existing API calls and business logic
 */
export const ReceptionistDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [doneSubmittingId, setDoneSubmittingId] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  
  // UI state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [sortField, setSortField] = useState('createdDate');
  const [sortDirection, setSortDirection] = useState('desc');

  // Load jobs on mount
  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');
      const data = await apiRequest('/jobs');
      setJobs(data || []);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || 'Failed to load jobs');
      console.error('Error loading jobs:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    loadJobs(true);
  };

  // Transform jobs to view models
  const jobRows = useMemo(() => {
    if (!jobs || jobs.length === 0) return [];
    return jobs.map(job => mapJobToRowVM(job));
  }, [jobs]);

  // Calculate stats
  const stats = useMemo(() => {
    return mapJobsToStats(jobs);
  }, [jobs]);

  // Filter and sort jobs
  const filteredAndSortedJobs = useMemo(() => {
    let result = jobRows;

    // Apply filters
    result = applyFilters(result, {
      search: searchTerm,
      searchFields: ['clientName', 'plateNumber'],
      status: selectedStatus,
      statusField: 'status',
    });

    // Apply sorting
    result = sortData(result, sortField, sortDirection);

    return result;
  }, [jobRows, searchTerm, selectedStatus, sortField, sortDirection]);

  // Handle sort
  const handleSort = (field) => {
    if (sortField === field) {
      // Toggle direction
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // New field, default to ascending
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Handle form submit
  const handleFormSubmit = async (formData) => {
    try {
      setSubmitting(true);
      setError('');

      // Map accessories fields into the structured object expected by the API
      const accessories = {
        spareWheel: !!formData.acc_spare_wheel,
        jack: !!formData.acc_jack,
        wheelSpanner: !!formData.acc_wheel_spanner,
        radio: !!formData.acc_radio,
        sideMirrors: !!formData.acc_side_mirrors,
        headrests: !!formData.acc_headrests,
        toolkit: !!formData.acc_toolkit,
        firstAidKit: !!formData.acc_first_aid_kit,
        numberPlates: !!formData.acc_number_plates,
        notes: formData.accessories_notes || '',
      };

      const payload = {
        ...formData,
        accessories,
      };

      if (editingJob) {
        // Update existing job
        await apiRequest(`/jobs/${editingJob.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        // Create new job
        await apiRequest('/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      setShowForm(false);
      setEditingJob(null);
      loadJobs(); // Reload jobs
    } catch (err) {
      setError(err.message || 'Failed to save job');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle edit
  const handleEdit = async (job) => {
    // Get the actual job ID from the row data
    const jobId = job.raw?.id || job.id;
    
    if (!jobId) {
      setError('Invalid job ID');
      return;
    }

    // Check status - use raw job status if available, otherwise use row status
    const jobStatus = job.raw?.status || job.status;
    const receptionLocked = job.raw?.reception_done_at ?? job.reception_done_at;
    if (jobStatus !== JobStatus.OPEN || receptionLocked) {
      setError(receptionLocked ? 'Reception data is locked (DONE already submitted).' : 'Job can only be edited when status is OPEN');
      return;
    }

    try {
      setError('');
      // Load full job details using the job ID
      const fullJob = await apiRequest(`/jobs/${jobId}`);
      setEditingJob(fullJob);
      setShowForm(true);
    } catch (err) {
      setError(err.message || 'Failed to load job details');
      console.error('Error loading job for edit:', err);
    }
  };

  const handleReceptionDone = async (job) => {
    const jobId = job.raw?.id || job.id;
    if (!jobId) {
      setError('Invalid job ID');
      return;
    }

    if (!confirm('Submit DONE for Receptionist? This will permanently lock receptionist data and move the job to INSPECTED.')) {
      return;
    }

    try {
      setDoneSubmittingId(jobId);
      setError('');
      await apiRequest(`/jobs/${jobId}/reception/done`, { method: 'POST' });
      await loadJobs();
    } catch (err) {
      setError(err.message || 'Failed to submit DONE');
    } finally {
      setDoneSubmittingId(null);
    }
  };

  // Handle new job
  const handleNewJob = () => {
    setEditingJob(null);
    setError('');
    setShowForm(true);
  };

  // Handle logout
  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Table columns configuration - responsive
  const columns = [
    { field: 'id', label: 'Job ID', sortable: true },
    { field: 'clientName', label: 'Client Name', sortable: true },
    { field: 'plateNumber', label: 'Plate Number', sortable: true },
    { field: 'status', label: 'Status', type: 'status', sortable: true },
    { field: 'createdDate', label: 'Created Date', sortable: true },
    {
      field: 'actions',
      label: 'Actions',
      sortable: false,
      render: (value, row) => {
        const receptionLocked = row.raw?.reception_done_at ?? row.reception_done_at;
        const canAct = row.status === JobStatus.OPEN && !receptionLocked;
        if (canAct) {
          return (
            <div className="flex items-center gap-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleEdit(row);
                }}
                className="text-primary hover:text-primary-dark transition-colors text-sm sm:text-base"
              >
                Edit
              </button>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleReceptionDone(row);
                }}
                disabled={doneSubmittingId === (row.raw?.id || row.id)}
                loading={doneSubmittingId === (row.raw?.id || row.id)}
                className={cn(
                  'inline-flex items-center gap-1 text-green-700 hover:text-green-800 text-sm sm:text-base',
                  doneSubmittingId === (row.raw?.id || row.id) && 'opacity-50 cursor-not-allowed'
                )}
                title="DONE (locks receptionist data and advances status)"
              >
                <CheckCircle className="h-4 w-4" />
                DONE
              </Button>
            </div>
          );
        }
        return <span className="text-gray-400 text-sm sm:text-base">-</span>;
      },
    },
  ];

  return (
    <PageContainer>
      {/* Dashboard Header */}
      <DashboardHeader
        title="Receptionist Dashboard"
        subtitle="Manage all service jobs"
        logo={logoNavbar}
        primaryAction={
          <Button onClick={handleNewJob} size="sm" className="w-full sm:w-auto">
            <span className="hidden sm:inline">New Job</span>
            <span className="sm:hidden">New</span>
          </Button>
        }
        extraActions={
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            loading={refreshing}
            className="hidden sm:flex"
            title="Refresh jobs"
          >
            <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
          </Button>
        }
        onLogout={handleLogout}
        showUserInfo={true}
      />

      {/* Error Message */}
      {error && (
        <div className="mb-4 sm:mb-6">
          <ErrorMessage error={error} />
        </div>
      )}

      {/* Stats Cards - Responsive Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
        <StatsCard 
          label="Total Jobs" 
          value={stats.total} 
          color="default"
          className="col-span-2 lg:col-span-1"
        />
        <StatsCard 
          label="Open" 
          value={stats.open} 
          color="green"
        />
        <StatsCard 
          label="In Progress" 
          value={stats.inProgress} 
          color="blue"
        />
        <StatsCard 
          label="Completed" 
          value={stats.completed} 
          color="teal"
        />
      </div>

      {/* Last Updated & Results Count - Professional Details */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 text-xs sm:text-sm text-gray-500">
        <div className="flex items-center gap-4">
          {lastUpdated && (
            <span>
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          {filteredAndSortedJobs.length !== jobs.length && (
            <span className="text-primary font-medium">
              Showing {filteredAndSortedJobs.length} of {jobs.length} jobs
            </span>
          )}
        </div>
        {(searchTerm || selectedStatus) && (
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedStatus(null);
            }}
            className="text-primary hover:text-primary-dark transition-colors underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Search Bar - Full width on mobile */}
      <div className="mb-4 sm:mb-6">
        <SearchInput
          placeholder="Search by client name or plate number"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full"
        />
      </div>

      {/* Status Filter - Responsive */}
      <div className="mb-4 sm:mb-6">
        <label className="block text-sm text-gray-700 mb-2 font-medium">
          Filter by Status
        </label>
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <StatusFilterGroup
            selectedStatus={selectedStatus}
            onStatusChange={setSelectedStatus}
            className="min-w-max sm:min-w-0"
          />
        </div>
      </div>

      {/* Jobs Table - Responsive */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <LoadingSpinner message="Loading jobs..." />
        </div>
      ) : (
        <div className="overflow-hidden">
          <DataTable
            data={filteredAndSortedJobs}
            columns={columns}
            sortField={sortField}
            sortDirection={sortDirection}
            onSort={handleSort}
            emptyMessage="No jobs found"
            className="w-full"
          />
        </div>
      )}

      {/* Job Form Modal */}
      <JobFormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingJob(null);
          setError('');
        }}
        job={editingJob}
        onSubmit={handleFormSubmit}
        loading={submitting}
        error={error}
      />
    </PageContainer>
  );
};
