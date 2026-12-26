import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Users, 
  Search, 
  ShieldAlert, 
  UserX, 
  UserCheck, 
  Trash2, 
  Edit3, 
  Zap, 
  History, 
  CheckCircle2, 
  AlertCircle,
  X,
  RefreshCw,
  Crown,
  Plus,
  Key,
  Mail,
  Globe,
  Calendar,
  Filter,
  CheckSquare,
  Square,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Clock,
  Lock,
  Shield,
  SlidersHorizontal
} from 'lucide-react';
import { 
  fetchUsers, 
  createUserAccount, 
  updateUserFullProfile, 
  resetUserPassword, 
  updateUserRole, 
  updateUserStatus, 
  deleteUserAccount, 
  updateUserSubscriptionValidity,
  bulkUpdateUsersStatus,
  bulkUpdateUsersRole,
  bulkAssignUserSubscriptions,
  bulkDeleteUsers,
  subscribeToUsersChanges,
  CreateUserPayload
} from '../../../lib/adminService';
import { calculateSubscriptionInfo } from '../../../lib/subscriptionService';
import { AdminUser, UserRole, UserStatus } from '../../../types/admin';
import { useAuth } from '../../../context/AuthContext';
import { ErrorBoundary } from '../../common/ErrorBoundary';

interface ToastState {
  show: boolean;
  message: string;
  type: 'success' | 'error' | 'info';
}

export const UserManagementPageContent: React.FC = () => {
  const { currentUser: authUser, role: authRole } = useAuth();
  const isSuperAdmin = authRole === 'super_admin' || authUser?.role === 'super_admin';

  // Data & Loading state
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Search & Filter States
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Bulk Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Toast Notification State
  const [toast, setToast] = useState<ToastState>({ show: false, message: '', type: 'info' });

  // Modals state
  const [editModalOpen, setEditModalOpen] = useState<boolean>(false);
  const [subModalOpen, setSubModalOpen] = useState<boolean>(false);
  const [resetPassModalOpen, setResetPassModalOpen] = useState<boolean>(false);
  const [historyModalOpen, setHistoryModalOpen] = useState<boolean>(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [bulkSubModalOpen, setBulkSubModalOpen] = useState<boolean>(false);

  // Active user selection for single modals
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

  // Form states for Edit User
  const [editUserData, setEditUserData] = useState<Partial<AdminUser>>({});

  // Form states for Manage Subscription
  const [selectedPlanName, setSelectedPlanName] = useState<string>('Pro Contributor');
  const [validityDays, setValidityDays] = useState<number>(30);
  const [isLifetime, setIsLifetime] = useState<boolean>(false);

  // Password reset temporary state
  const [generatedTempPass, setGeneratedTempPass] = useState<string | null>(null);
  const [copiedPass, setCopiedPass] = useState<boolean>(false);

  const showToastNotification = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'info' });
    }, 4000);
  }, []);

  const loadUsersData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load users:', err);
      showToastNotification('Failed to fetch users from database', 'error');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [showToastNotification]);

  // Initial load and Realtime listener setup
  useEffect(() => {
    loadUsersData();

    // Subscribe to Supabase profiles database changes for real-time table sync
    const unsubscribe = subscribeToUsersChanges(() => {
      fetchUsers().then(data => setUsers(Array.isArray(data) ? data : []));
    });

    return () => {
      unsubscribe();
    };
  }, [loadUsersData]);

  // Handle single user action safety checks
  const canModifyTargetUser = (target: AdminUser): boolean => {
    if (!target) return false;
    // Super Admin can edit anyone except cannot delete themselves
    if (isSuperAdmin) return true;
    // Normal Admin cannot modify Super Admin or other Admin accounts
    if (target.role === 'super_admin' || target.role === 'admin') return false;
    return true;
  };

  // User list filtering
  const filteredUsers = useMemo(() => {
    const searchLower = (search || '').toLowerCase().trim();
    const now = new Date();

    return (users || []).filter((u) => {
      if (!u) return false;

      // Search match
      const fullName = String(u.full_name || u.display_name || '').toLowerCase();
      const email = String(u.email || '').toLowerCase();
      const id = String(u.id || '').toLowerCase();
      const username = String(u.username || '').toLowerCase();
      const plan = String(u.subscription_plan || '').toLowerCase();

      const matchesSearch = !searchLower || (
        fullName.includes(searchLower) ||
        email.includes(searchLower) ||
        id.includes(searchLower) ||
        username.includes(searchLower) ||
        plan.includes(searchLower)
      );

      // Role match
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;

      // Status match
      const matchesStatus = statusFilter === 'all' || u.status === statusFilter;

      // Subscription Plan match
      const matchesPlan = planFilter === 'all' || (
        planFilter === 'lifetime' ? u.is_lifetime :
        u.subscription_plan?.toLowerCase().includes(planFilter.toLowerCase())
      );

      // Region match
      const matchesRegion = regionFilter === 'all' || u.region === regionFilter;

      // Date match
      let matchesDate = true;
      if (dateFilter !== 'all' && u.created_at) {
        const createdDate = new Date(u.created_at);
        const diffMs = now.getTime() - createdDate.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        if (dateFilter === 'today') {
          matchesDate = diffDays <= 1;
        } else if (dateFilter === '7days') {
          matchesDate = diffDays <= 7;
        } else if (dateFilter === '30days') {
          matchesDate = diffDays <= 30;
        }
      }

      return matchesSearch && matchesRole && matchesStatus && matchesPlan && matchesRegion && matchesDate;
    });
  }, [users, search, roleFilter, statusFilter, planFilter, regionFilter, dateFilter]);

  // Pagination math
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  // Reset page when search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, roleFilter, statusFilter, planFilter, regionFilter, dateFilter, pageSize]);

  // Selection handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredUsers.map(u => u.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectUser = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // Quick Role Change Handler
  const handleRoleChange = async (targetUser: AdminUser, newRole: UserRole) => {
    if (!canModifyTargetUser(targetUser)) {
      showToastNotification('Safety restriction: Normal admins cannot modify Super Admin or Admin roles', 'error');
      return;
    }

    try {
      await updateUserRole(targetUser.id, newRole);
      setUsers(prev => prev.map(u => u.id === targetUser.id ? { ...u, role: newRole } : u));
      showToastNotification(`Updated ${targetUser.full_name}'s role to ${newRole}`);
    } catch (err) {
      showToastNotification('Failed to update role', 'error');
    }
  };

  // Quick Status Toggle Handler
  const handleStatusToggle = async (targetUser: AdminUser) => {
    if (!canModifyTargetUser(targetUser)) {
      showToastNotification('Safety restriction: You cannot modify this user account status', 'error');
      return;
    }

    try {
      const nextStatus: UserStatus = targetUser.status === 'suspended' ? 'active' : 'suspended';
      await updateUserStatus(targetUser.id, nextStatus);
      setUsers(prev => prev.map(u => u.id === targetUser.id ? { ...u, status: nextStatus } : u));
      showToastNotification(`Account status set to ${nextStatus} for ${targetUser.full_name}`);
    } catch (err) {
      showToastNotification('Failed to update status', 'error');
    }
  };

  // Edit User Handler
  const handleEditUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    if (!canModifyTargetUser(selectedUser)) {
      showToastNotification('Safety restriction: You cannot edit this account', 'error');
      return;
    }

    try {
      const res = await updateUserFullProfile(selectedUser.id, editUserData);
      if (res.success) {
        showToastNotification(res.message);
        setEditModalOpen(false);
        setSelectedUser(null);
        loadUsersData();
      } else {
        showToastNotification(res.message, 'error');
      }
    } catch (err) {
      showToastNotification('Error updating user profile', 'error');
    }
  };

  // Manage Subscription Submit
  const handleUpdateSubscriptionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    try {
      await updateUserSubscriptionValidity(selectedUser.id, selectedPlanName, validityDays, isLifetime);
      showToastNotification(`Assigned ${selectedPlanName} to ${selectedUser.full_name}`);
      setSubModalOpen(false);
      setSelectedUser(null);
      loadUsersData();
    } catch (err) {
      showToastNotification('Failed to update subscription', 'error');
    }
  };

  // Password Reset Handlers
  const handleSendResetEmail = async () => {
    if (!selectedUser) return;
    try {
      const res = await resetUserPassword(selectedUser.id, selectedUser.email);
      showToastNotification(res.message);
      if (res.tempPassword) {
        setGeneratedTempPass(res.tempPassword);
      } else {
        setResetPassModalOpen(false);
      }
    } catch (err) {
      showToastNotification('Failed to initiate password reset', 'error');
    }
  };

  const handleGenerateTempPass = async () => {
    if (!selectedUser) return;
    const temp = `MetaPass_${Math.random().toString(36).substring(2, 8)}!`;
    try {
      const res = await resetUserPassword(selectedUser.id, selectedUser.email, temp);
      setGeneratedTempPass(temp);
      showToastNotification('Temporary password generated', 'success');
    } catch (err) {
      showToastNotification('Failed generating temporary password', 'error');
    }
  };

  // Delete User Handler
  const handleDeleteUser = async () => {
    if (!selectedUser) return;

    if (authUser && selectedUser.id === authUser.id) {
      showToastNotification('Safety error: You cannot delete your own logged-in account!', 'error');
      return;
    }

    if (!isSuperAdmin && (selectedUser.role === 'admin' || selectedUser.role === 'super_admin')) {
      showToastNotification('Safety error: Only Super Admin can delete Admin accounts', 'error');
      return;
    }

    try {
      await deleteUserAccount(selectedUser.id);
      showToastNotification(`Permanently deleted user ${selectedUser.full_name}`);
      setDeleteModalOpen(false);
      setSelectedUser(null);
      setSelectedIds(prev => prev.filter(id => id !== selectedUser.id));
      loadUsersData();
    } catch (err) {
      showToastNotification('Failed to delete user account', 'error');
    }
  };

  // Bulk Handlers
  const handleBulkStatusChange = async (status: UserStatus) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkUpdateUsersStatus(selectedIds, status);
      showToastNotification(`Set status to ${status} for ${selectedIds.length} users`);
      setSelectedIds([]);
      loadUsersData();
    } catch (err) {
      showToastNotification('Failed bulk status update', 'error');
    }
  };

  const handleBulkRoleChange = async (role: UserRole) => {
    if (selectedIds.length === 0) return;
    if (role === 'super_admin' && !isSuperAdmin) {
      showToastNotification('Only Super Admin can assign Super Admin role in bulk', 'error');
      return;
    }

    try {
      await bulkUpdateUsersRole(selectedIds, role);
      showToastNotification(`Updated role to ${role} for ${selectedIds.length} users`);
      setSelectedIds([]);
      loadUsersData();
    } catch (err) {
      showToastNotification('Failed bulk role update', 'error');
    }
  };

  const handleBulkSubscriptionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;

    try {
      await bulkAssignUserSubscriptions(selectedIds, selectedPlanName, validityDays, isLifetime);
      showToastNotification(`Assigned ${selectedPlanName} to ${selectedIds.length} users`);
      setBulkSubModalOpen(false);
      setSelectedIds([]);
      loadUsersData();
    } catch (err) {
      showToastNotification('Failed bulk subscription assign', 'error');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!isSuperAdmin) {
      showToastNotification('Safety error: Only Super Admin can perform bulk deletions', 'error');
      return;
    }

    if (authUser && selectedIds.includes(authUser.id)) {
      showToastNotification('Safety error: Selection includes your current account. Deselect yourself before bulk delete.', 'error');
      return;
    }

    if (confirm(`Are you sure you want to PERMANENTLY delete ${selectedIds.length} selected users?`)) {
      try {
        await bulkDeleteUsers(selectedIds);
        showToastNotification(`Deleted ${selectedIds.length} users`);
        setSelectedIds([]);
        loadUsersData();
      } catch (err) {
        showToastNotification('Failed bulk deletion', 'error');
      }
    }
  };

  // Metrics summary
  const metrics = useMemo(() => {
    const total = users.length;
    const active = users.filter(u => u.status === 'active').length;
    const suspended = users.filter(u => u.status === 'suspended').length;
    const superAdmins = users.filter(u => u.role === 'super_admin').length;
    const admins = users.filter(u => u.role === 'admin').length;
    const paidSubs = users.filter(u => u.is_lifetime || (u.subscription_plan && !u.subscription_plan.toLowerCase().includes('free'))).length;
    return { total, active, suspended, superAdmins, admins, paidSubs };
  }, [users]);

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border transition-all transform animate-bounce ${
          toast.type === 'error'
            ? 'bg-rose-950/90 text-rose-200 border-rose-800'
            : toast.type === 'success'
            ? 'bg-emerald-950/90 text-emerald-200 border-emerald-800'
            : 'bg-zinc-900/90 text-zinc-200 border-zinc-700'
        }`}>
          {toast.type === 'error' ? <AlertCircle className="w-5 h-5 text-rose-400" /> : <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          <span className="text-xs font-medium">{toast.message}</span>
          <button onClick={() => setToast({ show: false, message: '', type: 'info' })} className="ml-2 text-zinc-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-2">
              <Users className="w-3.5 h-3.5" /> Live Supabase Database Sync
            </div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              Admin User Management System
              {isSuperAdmin && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-mono">
                  SUPER ADMIN
                </span>
              )}
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Manage accounts, roles, subscription validities, and security status fully synchronized with Supabase.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <button
              onClick={loadUsersData}
              title="Refresh directory from Supabase"
              className="px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium border border-zinc-200 dark:border-zinc-800 transition flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-500' : ''}`} />
              <span>Reload Directory</span>
            </button>
          </div>
        </div>

        {/* Quick Metrics Cards - High Contrast in Light & Dark Mode */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 pt-2">
          <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800/80 shadow-xs">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Total Users</div>
            <div className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{metrics.total}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/30 shadow-xs">
            <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">Active Status</div>
            <div className="text-xl font-bold text-emerald-900 dark:text-emerald-300 mt-0.5">{metrics.active}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-rose-50/80 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30 shadow-xs">
            <div className="text-[11px] font-medium text-rose-700 dark:text-rose-400">Suspended</div>
            <div className="text-xl font-bold text-rose-900 dark:text-rose-300 mt-0.5">{metrics.suspended}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-purple-50/80 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/30 shadow-xs">
            <div className="text-[11px] font-medium text-purple-700 dark:text-purple-400">Paid / Pro Subscribers</div>
            <div className="text-xl font-bold text-purple-900 dark:text-purple-300 mt-0.5">{metrics.paidSubs}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 shadow-xs">
            <div className="text-[11px] font-medium text-amber-700 dark:text-amber-400">Super Admins</div>
            <div className="text-xl font-bold text-amber-900 dark:text-amber-300 mt-0.5">{metrics.superAdmins}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/30 shadow-xs">
            <div className="text-[11px] font-medium text-blue-700 dark:text-blue-400">Admins</div>
            <div className="text-xl font-bold text-blue-900 dark:text-blue-300 mt-0.5">{metrics.admins}</div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 p-4 rounded-2xl space-y-3 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search Box */}
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search Name, Email, Username, ID, Plan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition"
            />
          </div>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="all">All Roles</option>
            <option value="super_admin">Super Admins</option>
            <option value="admin">Admins</option>
            <option value="user">Normal Users</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="pending">Pending Google Sign-In</option>
          </select>

          {/* Subscription Filter */}
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="all">All Subscriptions</option>
            <option value="pro">Pro Contributor</option>
            <option value="studio">Studio Agency</option>
            <option value="free">Free Contributor</option>
            <option value="lifetime">Lifetime Plan</option>
          </select>

          {/* Region Filter */}
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="all">All Regions</option>
            <option value="local">Local</option>
            <option value="international">International</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 pt-1 border-t border-zinc-200 dark:border-zinc-800/60 gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
            <span>Showing <strong className="text-zinc-900 dark:text-zinc-200">{filteredUsers.length}</strong> of <strong className="text-zinc-900 dark:text-zinc-200">{users.length}</strong> accounts</span>
          </div>

          <div className="flex items-center gap-2">
            <span>Date Registered:</span>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-2 py-1 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-700 dark:text-zinc-300 focus:outline-none cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="today">Joined Today</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bulk Action Sticky Bar */}
      {selectedIds.length > 0 && (
        <div className="sticky top-2 z-20 bg-blue-950/90 border border-blue-500/30 backdrop-blur-md p-3.5 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-3 text-xs animate-fadeIn">
          <div className="flex items-center gap-2 font-bold text-blue-200">
            <CheckSquare className="w-4 h-4 text-blue-400" />
            <span>{selectedIds.length} user(s) selected for bulk action</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleBulkStatusChange('active')}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition cursor-pointer"
            >
              Bulk Activate
            </button>

            <button
              onClick={() => handleBulkStatusChange('suspended')}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold transition cursor-pointer"
            >
              Bulk Suspend
            </button>

            <button
              onClick={() => setBulkSubModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition flex items-center gap-1 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" /> Bulk Subscription
            </button>

            <select
              onChange={(e) => {
                if (e.target.value) handleBulkRoleChange(e.target.value as UserRole);
              }}
              defaultValue=""
              className="px-3 py-1.5 rounded-xl bg-zinc-900 text-zinc-200 font-semibold border border-zinc-700 cursor-pointer"
            >
              <option value="" disabled>Change Role...</option>
              <option value="user">User</option>
              <option value="admin">Admin</option>
              {isSuperAdmin && <option value="super_admin">Super Admin</option>}
            </select>

            {isSuperAdmin && (
              <button
                onClick={handleBulkDelete}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold transition cursor-pointer"
              >
                Bulk Delete
              </button>
            )}

            <button
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* User Table Card */}
      <div className="bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 dark:bg-zinc-900/90 text-zinc-600 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800 font-semibold sticky top-0 z-10">
              <tr>
                <th className="p-4 w-10">
                  <input
                    type="checkbox"
                    checked={filteredUsers.length > 0 && selectedIds.length === filteredUsers.length}
                    onChange={handleSelectAll}
                    className="rounded border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-blue-600 focus:ring-0 cursor-pointer"
                  />
                </th>
                <th className="p-4">User Info</th>
                <th className="p-4">Email</th>
                <th className="p-4">Role</th>
                <th className="p-4">Status</th>
                <th className="p-4">Subscription & Validity</th>
                <th className="p-4">Region / Country</th>
                <th className="p-4">Joined Date</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800/60">
              {loading ? (
                // Skeletons
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="p-4"><div className="w-4 h-4 bg-zinc-200 dark:bg-zinc-800 rounded"></div></td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-zinc-200 dark:bg-zinc-800 rounded-full"></div>
                        <div className="space-y-1">
                          <div className="w-28 h-3 bg-zinc-200 dark:bg-zinc-800 rounded"></div>
                          <div className="w-20 h-2.5 bg-zinc-200/60 dark:bg-zinc-800/60 rounded"></div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4"><div className="w-32 h-3 bg-zinc-200 dark:bg-zinc-800 rounded"></div></td>
                    <td className="p-4"><div className="w-16 h-6 bg-zinc-200 dark:bg-zinc-800 rounded-lg"></div></td>
                    <td className="p-4"><div className="w-16 h-5 bg-zinc-200 dark:bg-zinc-800 rounded-full"></div></td>
                    <td className="p-4"><div className="w-32 h-3 bg-zinc-200 dark:bg-zinc-800 rounded"></div></td>
                    <td className="p-4"><div className="w-20 h-3 bg-zinc-200 dark:bg-zinc-800 rounded"></div></td>
                    <td className="p-4"><div className="w-20 h-3 bg-zinc-200 dark:bg-zinc-800 rounded"></div></td>
                    <td className="p-4 text-right"><div className="w-20 h-6 bg-zinc-200 dark:bg-zinc-800 rounded-lg inline-block"></div></td>
                  </tr>
                ))
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-12 text-center text-zinc-500 space-y-3">
                    <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center mx-auto text-zinc-400">
                      <Users className="w-6 h-6" />
                    </div>
                    <div className="text-sm font-semibold text-zinc-800 dark:text-zinc-300">No matching users found</div>
                    <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                      Try adjusting your search keywords, role filters, or subscription settings.
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const subInfo = calculateSubscriptionInfo(u);
                  const isSelected = selectedIds.includes(u.id);

                  return (
                    <tr key={u.id} className={`hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition ${isSelected ? 'bg-blue-50/80 dark:bg-blue-950/20' : ''}`}>
                      <td className="p-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectUser(u.id)}
                          className="rounded border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-blue-600 focus:ring-0 cursor-pointer"
                        />
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={u.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                            alt="Avatar"
                            className="w-9 h-9 rounded-full object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                              <span>{u.full_name || 'Member'}</span>
                              {u.role === 'super_admin' && (
                                <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-500 font-mono">
                              @{u.username || u.id.substring(0, 8)}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="p-4 font-mono text-zinc-800 dark:text-zinc-300">
                        {u.email}
                      </td>

                      <td className="p-4">
                        <select
                          value={u.role || 'user'}
                          disabled={!canModifyTargetUser(u)}
                          onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                            !canModifyTargetUser(u) ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                          } ${
                            u.role === 'super_admin'
                              ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                              : u.role === 'admin'
                              ? 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-300'
                              : 'bg-zinc-100 dark:bg-zinc-800/80 border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-300'
                          }`}
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                          {isSuperAdmin && <option value="super_admin">Super Admin</option>}
                        </select>
                      </td>

                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            u.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                              : u.status === 'pending'
                              ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {u.status === 'active' ? (
                            <UserCheck className="w-3 h-3" />
                          ) : u.status === 'pending' ? (
                            <Clock className="w-3 h-3" />
                          ) : (
                            <ShieldAlert className="w-3 h-3" />
                          )}
                          <span className="capitalize">{u.status === 'pending' ? 'Pending Sign-In' : (u.status || 'active')}</span>
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 font-bold text-zinc-200">
                            <span>{subInfo.planName}</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${subInfo.badgeColor}`}>
                              {subInfo.displayStatus}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-blue-400 font-semibold">
                            {subInfo.displayDays}
                          </div>
                        </div>
                      </td>

                      <td className="p-4 text-zinc-300">
                        <div className="flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-zinc-500" />
                          <span>{u.country || 'Global'}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 uppercase font-mono">
                            {u.region || 'local'}
                          </span>
                        </div>
                      </td>

                      <td className="p-4 text-zinc-400 font-mono text-[11px]">
                        {u.created_at && !isNaN(new Date(u.created_at).getTime())
                          ? new Date(u.created_at).toLocaleDateString()
                          : 'Recent'}
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Edit User Button */}
                          <button
                            title="Edit User Profile"
                            onClick={() => {
                              setSelectedUser(u);
                              setEditUserData({
                                full_name: u.full_name,
                                display_name: u.display_name,
                                username: u.username,
                                email: u.email,
                                role: u.role,
                                status: u.status,
                                country: u.country,
                                region: u.region,
                                avatar_url: u.avatar_url,
                                subscription_plan: u.subscription_plan,
                                subscription_start_date: u.subscription_start_date ? u.subscription_start_date.substring(0, 10) : '',
                                subscription_end_date: u.subscription_end_date ? u.subscription_end_date.substring(0, 10) : '',
                                is_lifetime: u.is_lifetime,
                                notes: u.notes,
                              });
                              setEditModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-blue-600/20 text-zinc-300 hover:text-blue-400 transition cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Reset Password Button */}
                          <button
                            title="Reset Password / Auth Options"
                            onClick={() => {
                              setSelectedUser(u);
                              setGeneratedTempPass(null);
                              setResetPassModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-amber-600/20 text-zinc-300 hover:text-amber-400 transition cursor-pointer"
                          >
                            <Key className="w-3.5 h-3.5" />
                          </button>

                          {/* Manage Subscription Button */}
                          <button
                            title="Quick Manage Subscription"
                            onClick={() => {
                              setSelectedUser(u);
                              setSelectedPlanName(subInfo.planName);
                              setIsLifetime(subInfo.isLifetime);
                              setValidityDays(subInfo.remainingDays > 0 && !subInfo.isLifetime ? subInfo.remainingDays : 30);
                              setSubModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-purple-600/20 text-zinc-300 hover:text-purple-400 transition cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />
                          </button>

                          {/* Login History */}
                          <button
                            title="View Security & Login Log"
                            onClick={() => {
                              setSelectedUser(u);
                              setHistoryModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>

                          {/* Status Toggle Button */}
                          <button
                            title={u.status === 'suspended' ? 'Activate User' : 'Suspend User'}
                            onClick={() => handleStatusToggle(u)}
                            className={`p-1.5 rounded-lg transition cursor-pointer ${
                              u.status === 'suspended'
                                ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                                : 'bg-zinc-800 hover:bg-amber-500/20 text-zinc-300 hover:text-amber-400'
                            }`}
                          >
                            <UserX className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete Account Button */}
                          <button
                            title="Delete Account"
                            disabled={!canModifyTargetUser(u)}
                            onClick={() => {
                              setSelectedUser(u);
                              setDeleteModalOpen(true);
                            }}
                            className={`p-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:text-rose-400 hover:bg-rose-600/20 transition ${
                              !canModifyTargetUser(u) ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-4 bg-zinc-900/40 text-xs">
          <div className="flex items-center gap-2 text-zinc-400">
            <span>Per Page:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 focus:outline-none cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <span className="ml-2">
              Page <strong className="text-zinc-100">{currentPage}</strong> of <strong className="text-zinc-100">{totalPages}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-800 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ========================================== */}
      {/* MODAL 2: EDIT USER MODAL */}
      {/* ========================================== */}
      {editModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#09090b] border border-zinc-800 rounded-2xl w-full max-w-2xl p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
                  <Edit3 className="w-5 h-5 text-blue-400" /> Edit User Profile & Subscription
                </h3>
                <p className="text-xs text-zinc-400">Update account info, role, status, and subscription parameters</p>
              </div>
              <button onClick={() => setEditModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditUserSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-300 font-medium mb-1">Full Name</label>
                  <input
                    type="text"
                    value={editUserData.full_name || ''}
                    onChange={(e) => setEditUserData({ ...editUserData, full_name: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-300 font-medium mb-1">Email Address</label>
                  <input
                    type="email"
                    value={editUserData.email || ''}
                    onChange={(e) => setEditUserData({ ...editUserData, email: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-300 font-medium mb-1">Username</label>
                  <input
                    type="text"
                    value={editUserData.username || ''}
                    onChange={(e) => setEditUserData({ ...editUserData, username: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-300 font-medium mb-1">Account Role</label>
                  <select
                    value={editUserData.role || 'user'}
                    disabled={!isSuperAdmin && editUserData.role === 'super_admin'}
                    onChange={(e) => setEditUserData({ ...editUserData, role: e.target.value as UserRole })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                    {isSuperAdmin && <option value="super_admin">Super Admin</option>}
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-300 font-medium mb-1">Account Status</label>
                  <select
                    value={editUserData.status || 'active'}
                    onChange={(e) => setEditUserData({ ...editUserData, status: e.target.value as UserStatus })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-300 font-medium mb-1">Subscription Plan</label>
                  <select
                    value={editUserData.subscription_plan || 'Free Contributor'}
                    onChange={(e) => setEditUserData({ ...editUserData, subscription_plan: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="Free Contributor">Free Contributor</option>
                    <option value="Pro Contributor">Pro Contributor</option>
                    <option value="Studio Agency">Studio Agency</option>
                    <option value="Enterprise Access">Enterprise Access</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-300 font-medium mb-1">Subscription Start Date</label>
                  <input
                    type="date"
                    value={editUserData.subscription_start_date || ''}
                    onChange={(e) => setEditUserData({ ...editUserData, subscription_start_date: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-300 font-medium mb-1">Subscription End Date</label>
                  <input
                    type="date"
                    disabled={Boolean(editUserData.is_lifetime)}
                    value={editUserData.subscription_end_date || ''}
                    onChange={(e) => setEditUserData({ ...editUserData, subscription_end_date: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500 disabled:opacity-40"
                  />
                </div>

                <div>
                  <label className="block text-zinc-300 font-medium mb-1">Country</label>
                  <input
                    type="text"
                    value={editUserData.country || ''}
                    onChange={(e) => setEditUserData({ ...editUserData, country: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-300 font-medium mb-1">Region</label>
                  <select
                    value={editUserData.region || 'local'}
                    onChange={(e) => setEditUserData({ ...editUserData, region: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="local">Local</option>
                    <option value="international">International</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl">
                <input
                  type="checkbox"
                  id="lifetime_edit_check"
                  checked={Boolean(editUserData.is_lifetime)}
                  onChange={(e) => setEditUserData({ ...editUserData, is_lifetime: e.target.checked })}
                  className="rounded border-zinc-700 bg-zinc-900 text-purple-600 focus:ring-0 cursor-pointer"
                />
                <label htmlFor="lifetime_edit_check" className="text-xs font-semibold text-purple-400 cursor-pointer">
                  Lifetime Subscription Access (Bypasses expire date)
                </label>
              </div>

              <div>
                <label className="block text-zinc-300 font-medium mb-1">Admin Notes</label>
                <textarea
                  rows={2}
                  value={editUserData.notes || ''}
                  onChange={(e) => setEditUserData({ ...editUserData, notes: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 font-medium hover:bg-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-lg shadow-blue-600/30 cursor-pointer"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* MODAL 3: MANAGE SUBSCRIPTION QUICK MODAL */}
      {/* ========================================== */}
      {subModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#09090b] border border-zinc-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                <Zap className="w-4 h-4 text-purple-400" /> Assign & Extend Subscription
              </h3>
              <button onClick={() => setSubModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateSubscriptionSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Target Member</label>
                <div className="text-xs font-bold text-zinc-100">{selectedUser.full_name} ({selectedUser.email})</div>
              </div>

              <div>
                <label className="block font-medium text-zinc-300 mb-1">Select Subscription Plan</label>
                <select
                  value={selectedPlanName}
                  onChange={(e) => setSelectedPlanName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Pro Contributor">Pro Contributor ($29/mo)</option>
                  <option value="Studio Agency">Studio Agency ($99/mo)</option>
                  <option value="Enterprise Access">Enterprise Access</option>
                  <option value="Free Contributor">Free Contributor</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-medium text-zinc-300">Set Duration (Days)</label>
                  <label className="flex items-center gap-1.5 text-purple-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isLifetime}
                      onChange={(e) => setIsLifetime(e.target.checked)}
                      className="rounded border-zinc-700 bg-zinc-900 text-purple-600 focus:ring-0"
                    />
                    <span>Lifetime Access</span>
                  </label>
                </div>

                {!isLifetime && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {[30, 90, 180, 365].map((d) => (
                        <button
                          type="button"
                          key={d}
                          onClick={() => setValidityDays(d)}
                          className={`px-3 py-1 rounded-lg border transition cursor-pointer ${
                            validityDays === d
                              ? 'bg-purple-600 border-purple-500 text-white font-bold'
                              : 'bg-zinc-800 border-zinc-700 text-zinc-300'
                          }`}
                        >
                          {d} Days
                        </button>
                      ))}
                    </div>

                    <input
                      type="number"
                      min={1}
                      max={3650}
                      value={validityDays}
                      onChange={(e) => setValidityDays(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setSubModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold cursor-pointer"
                >
                  Apply Subscription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* MODAL 4: BULK SUBSCRIPTION MODAL */}
      {/* ========================================== */}
      {bulkSubModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#09090b] border border-zinc-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                <Zap className="w-4 h-4 text-purple-400" /> Bulk Assign Subscription ({selectedIds.length} users)
              </h3>
              <button onClick={() => setBulkSubModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBulkSubscriptionSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-zinc-300 mb-1">Target Subscription Plan</label>
                <select
                  value={selectedPlanName}
                  onChange={(e) => setSelectedPlanName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Pro Contributor">Pro Contributor ($29/mo)</option>
                  <option value="Studio Agency">Studio Agency ($99/mo)</option>
                  <option value="Enterprise Access">Enterprise Access</option>
                  <option value="Free Contributor">Free Contributor</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-medium text-zinc-300">Validity Period</label>
                  <label className="flex items-center gap-1.5 text-purple-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isLifetime}
                      onChange={(e) => setIsLifetime(e.target.checked)}
                      className="rounded border-zinc-700 bg-zinc-900 text-purple-600 focus:ring-0"
                    />
                    <span>Lifetime Access</span>
                  </label>
                </div>

                {!isLifetime && (
                  <div className="flex flex-wrap gap-2">
                    {[30, 90, 180, 365].map((d) => (
                      <button
                        type="button"
                        key={d}
                        onClick={() => setValidityDays(d)}
                        className={`px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                          validityDays === d
                            ? 'bg-purple-600 border-purple-500 text-white font-bold'
                            : 'bg-zinc-800 border-zinc-700 text-zinc-300'
                        }`}
                      >
                        {d} Days
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setBulkSubModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold cursor-pointer"
                >
                  Assign To All Selected
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* MODAL 5: PASSWORD RESET MODAL */}
      {/* ========================================== */}
      {resetPassModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#09090b] border border-zinc-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                <Key className="w-4 h-4 text-amber-400" /> Password & Security Management
              </h3>
              <button onClick={() => setResetPassModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-zinc-400">Account:</span>
                <div className="font-bold text-zinc-100">{selectedUser.full_name} ({selectedUser.email})</div>
              </div>

              {generatedTempPass ? (
                <div className="p-3 bg-amber-950/20 border border-amber-800/40 rounded-xl space-y-2">
                  <div className="text-amber-400 font-bold">Temporary Password Generated:</div>
                  <div className="flex items-center justify-between bg-zinc-900 p-2 rounded-lg font-mono text-zinc-200 border border-zinc-800">
                    <span>{generatedTempPass}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(generatedTempPass);
                        setCopiedPass(true);
                        setTimeout(() => setCopiedPass(false), 2000);
                      }}
                      className="text-blue-400 hover:text-blue-300 font-sans text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedPass ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedPass ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-amber-300/80">
                    Provide this temporary key to the user. They can change it upon sign-in.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 pt-2">
                  <button
                    onClick={handleSendResetEmail}
                    className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-blue-500 text-zinc-200 text-left transition flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="font-bold text-blue-400 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5" /> Send Password Reset Email
                      </div>
                      <div className="text-[11px] text-zinc-400">Dispatch a secure reset link to {selectedUser.email}</div>
                    </div>
                  </button>

                  <button
                    onClick={handleGenerateTempPass}
                    className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-amber-500 text-zinc-200 text-left transition flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="font-bold text-amber-400 flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5" /> Generate Temporary Password
                      </div>
                      <div className="text-[11px] text-zinc-400">Create a instant temporary key for immediate access</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-zinc-800">
              <button
                onClick={() => setResetPassModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* MODAL 6: SECURITY & LOGIN HISTORY */}
      {/* ========================================== */}
      {historyModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#09090b] border border-zinc-800 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                <History className="w-4 h-4 text-blue-400" /> User Security & Login Log
              </h3>
              <button onClick={() => setHistoryModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="font-bold text-zinc-200">{selectedUser.full_name} ({selectedUser.email})</div>
              
              <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-2.5">
                <div className="flex justify-between text-zinc-400">
                  <span>User ID:</span>
                  <span className="font-mono text-zinc-200">{selectedUser.id}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Last Active Login:</span>
                  <span className="font-mono text-zinc-200">
                    {selectedUser.last_login_at && !isNaN(new Date(selectedUser.last_login_at).getTime())
                      ? new Date(selectedUser.last_login_at).toLocaleString()
                      : 'Recent'}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Account Created:</span>
                  <span className="font-mono text-zinc-200">
                    {selectedUser.created_at && !isNaN(new Date(selectedUser.created_at).getTime())
                      ? new Date(selectedUser.created_at).toLocaleDateString()
                      : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Authentication Engine:</span>
                  <span className="font-semibold text-emerald-400">Supabase Auth (Google OAuth & Email)</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Total Successful Logins:</span>
                  <span className="font-mono text-zinc-200">{selectedUser.login_count ?? 1}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-zinc-800">
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-semibold cursor-pointer"
              >
                Close Log
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* MODAL 7: DELETE CONFIRMATION MODAL */}
      {/* ========================================== */}
      {deleteModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#09090b] border border-rose-900/40 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400 border-b border-zinc-800 pb-3">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold">Delete User Account?</h3>
            </div>

            <p className="text-xs text-zinc-300">
              Are you sure you want to permanently delete <span className="font-semibold text-white">{selectedUser.full_name}</span> ({selectedUser.email})? This action removes their profile from Supabase and cannot be undone.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteUser}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/30 cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const UserManagementPage: React.FC = () => {
  return (
    <ErrorBoundary fallbackTitle="User Management Page Error">
      <UserManagementPageContent />
    </ErrorBoundary>
  );
};
